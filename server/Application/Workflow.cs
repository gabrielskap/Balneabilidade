using System.Globalization;
using Balneabilidade.Domain;
using Microsoft.VisualBasic.FileIO;

namespace Balneabilidade.Application;

public sealed class Workflow(IOfficeStore store, BulletinPreparation preparation, WhoPercentile95 who, IReadOnlyList<CoastalTown> towns,
    IPublicationDocumentRenderer publicationDocuments)
{
    public static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow.AddHours(-3));
    public static IEnumerable<Sample> Approved(OfficeState state) => state.Batches
        .Where(b => b.Status == "APROVADO").SelectMany(b => b.Samples).Concat(SampleRecords.Eligible(state));

    public Task<Batch> Import(string csv, string actor, CancellationToken token)
    {
        if (!Valid(csv, 250_000)) throw new WorkflowException("Envie um CSV de até 250 mil caracteres.");
        return store.Write(state =>
        {
            using var parser = new TextFieldParser(new StringReader(csv.TrimStart('\uFEFF')));
            parser.SetDelimiters(";");
            parser.HasFieldsEnclosedInQuotes = true;
            var header = parser.ReadFields();
            string[] expected = ["amostra", "ponto", "data", "indicador", "resultado", "unidade", "laboratorio"];
            if (header is null || !header.SequenceEqual(expected, StringComparer.OrdinalIgnoreCase))
                throw new WorkflowException("Cabeçalho esperado: " + string.Join(";", expected));
            var samples = new List<Sample>();
            var issues = new List<string>();
            var previous = Approved(state).Select(s => s.Id).ToHashSet(StringComparer.OrdinalIgnoreCase);
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var row = 1;
            while (!parser.EndOfData)
            {
                if (++row > 2001) throw new WorkflowException("O lote comporta até 2.000 linhas.");
                string[] fields;
                try { fields = parser.ReadFields() ?? []; }
                catch (MalformedLineException) { issues.Add($"Registro {row}: formato CSV inválido."); continue; }
                if (fields.Length != expected.Length)
                {
                    issues.Add($"Registro {row}: quantidade incorreta de colunas.");
                    continue;
                }
                var code = fields[1].ToUpperInvariant();
                var indicator = fields[3].ToUpperInvariant();
                var raw = fields[4].Trim();
                var qualifier = raw.StartsWith('<') || raw.StartsWith('>') ? raw[..1] : "=";
                var numeric = qualifier == "=" ? raw : raw[1..].Trim();
                var unit = fields[5].ToUpperInvariant().Replace(" ", "");
                if (!Valid(fields[0], 80) || !Valid(fields[6], 120) ||
                    !state.Points.Any(p => p.Code == code && p.Active) ||
                    !DateOnly.TryParseExact(fields[2], "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date) ||
                    date < new DateOnly(1900, 1, 1) || date > Today || !Conama274.Recognizes(indicator) ||
                    !decimal.TryParse(numeric.Replace(',', '.'), NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var value) ||
                    value < 0 || value > 1_000_000_000 || unit is not ("NMP/100ML" or "UFC/100ML"))
                {
                    issues.Add($"Registro {row}: verifique amostra, ponto ativo, data, indicador, resultado, unidade e laboratório.");
                    continue;
                }
                if (!seen.Add(fields[0]) || previous.Contains(fields[0]))
                {
                    issues.Add($"Registro {row}: identificador de resultado duplicado.");
                    continue;
                }
                samples.Add(new(fields[0], code, date, indicator, value, qualifier, unit, fields[6]));
            }
            if (samples.Count == 0 && issues.Count == 0) throw new WorkflowException("O CSV está vazio.");
            var batch = new Batch(Guid.NewGuid(), DateTimeOffset.UtcNow, actor, [.. samples], [.. issues],
                issues.Count == 0 ? "PENDENTE" : "INCONSISTENTE", csv);
            state.Batches.Add(batch);
            OfficeAudit.Record(state, actor, "Importar lote", batch.Id.ToString(), null, new { batch.Status, Accepted = samples.Count, Errors = issues.Count });
            if (issues.Count != 0)
                Communications.Notice(state, "Importação", $"Lote com {issues.Count} inconsistência(s). Consulte os registros da carga.", batch.Id.ToString());
            return batch;
        }, token);
    }

    public Task<Batch> ReviewBatch(Guid id, bool approve, string actor, CancellationToken token) => store.Write(state =>
    {
        var index = state.Batches.FindIndex(b => b.Id == id);
        if (index < 0) throw new WorkflowException("Lote não encontrado.", 404);
        var batch = state.Batches[index];
        if (batch.Status is not ("PENDENTE" or "INCONSISTENTE") || (approve && batch.Status != "PENDENTE"))
            throw new WorkflowException("O estado atual do lote impede a operação.", 409);
        if (approve)
        {
            var ids = Approved(state).Select(s => s.Id).ToHashSet(StringComparer.OrdinalIgnoreCase);
            if (batch.Samples.Any(s => ids.Contains(s.Id) || !state.Points.Any(p => p.Code == s.PointCode && p.Active)))
                throw new WorkflowException("Há amostra já aprovada ou ponto desativado. Revise o lote.", 409);
            if (batch.AutoLabRows is { } autoLabRows) AutoLabFile.Promote(state, autoLabRows);
        }
        var updated = batch with { Status = approve ? "APROVADO" : "REJEITADO" };
        state.Batches[index] = updated;
        OfficeAudit.Record(state, actor, "Revisar lote", id.ToString(), batch.Status, updated.Status);
        return updated;
    }, token);

    public Task<Restriction> SaveRestriction(Restriction restriction, string actor, CancellationToken token)
    {
        if (!Valid(restriction.Reason, 240) || restriction.End < new DateOnly(1900, 2, 5) || restriction.End > Today)
            throw new WorkflowException("Informe uma data válida e o motivo sanitário.");
        return store.Write(state =>
        {
            if (!state.Points.Any(p => p.Code == restriction.PointCode && p.Active))
                throw new WorkflowException("Ponto ativo não encontrado.", 404);
            var previous = state.Restrictions.Find(r => r.PointCode == restriction.PointCode && r.End == restriction.End);
            if (previous is not null) state.Restrictions.Remove(previous);
            state.Restrictions.Add(restriction);
            OfficeAudit.Record(state, actor, "Registrar ocorrência sanitária", restriction.PointCode, previous, restriction);
            return restriction;
        }, token);
    }

    public Task<Bulletin> Generate(BulletinRequest request, string actor, CancellationToken token)
    {
        var reason = Registry.Optional(request.Reason, 240, "justificativa");
        if (request.DraftId is not null && request.Revises is not null || request.Revises is not null && reason is null)
            throw new WorkflowException("Informe uma única versão de origem e justifique a reemissão publicada.");
        return store.Write(state =>
        {
            var draft = state.Bulletins.SingleOrDefault(b => b.Id == request.DraftId && b.Status is "EM_REVISAO" or "APROVADO" or "EM_CORRECAO");
            var published = state.Bulletins.SingleOrDefault(b => b.Id == request.Revises && b.Status == "PUBLICADO");
            if (request.DraftId is not null && draft is null || request.Revises is not null && published is null)
                throw new WorkflowException("A versão indicada não aceita reemissão.", 409);
            var source = draft ?? published;
            var type = source?.Type ?? request.Type ?? "SEMANAL";
            if (type is not ("SEMANAL" or "EMERGENCIAL" or "CONVENIADO" or "INTENSIFICADO"))
                throw new WorkflowException("Selecione um tipo de boletim operacional.");
            var municipality = source?.MunicipalityId ?? request.MunicipalityId;
            if (type == "CONVENIADO" && !towns.Any(t => t.Id == municipality && t.Active && t.Partner))
                throw new WorkflowException("Selecione um município conveniado ativo.");
            if (type != "CONVENIADO") municipality = null;
            var end = source?.End ?? request.End ?? (type is "EMERGENCIAL" or "INTENSIFICADO" ? Today : BulletinPreparation.LastSunday(Today));
            if (end < new DateOnly(1900, 2, 5) || end > Today || source is null && type is ("SEMANAL" or "CONVENIADO") && end.DayOfWeek != DayOfWeek.Sunday)
                throw new WorkflowException("Informe uma data de referência válida. Boletins semanais e conveniados usam domingo.");
            var versions = state.Bulletins.Where(b => b.End == end && b.Type == type && b.MunicipalityId == municipality).ToArray();
            if (versions.Any(b => b.Id != draft?.Id && (b.Status is "EM_REVISAO" or "APROVADO" or "EM_CORRECAO")) ||
                source is null && versions.Any(b => b.Status == "PUBLICADO"))
                throw new WorkflowException("Já existe boletim para o tipo e período. Use a operação de reemissão.", 409);
            var own = request.OwnPeriod ?? source?.OwnPeriod ?? new BulletinPeriod(end.AddDays(-34), end);
            var partner = request.PartnerPeriod ?? source?.PartnerPeriod ?? (type == "CONVENIADO" ? own : null);
            var intensive = request.IntensivePeriod ?? source?.IntensivePeriod;
            var periods = new[] { own, partner, intensive };
            if (periods.OfType<BulletinPeriod>().Any(p => p.Start > p.End || p.Start < new DateOnly(1900, 1, 1) || p.End > end))
                throw new WorkflowException("Os períodos de coleta devem terminar até a data de referência.");
            var rows = preparation.Calculate(state, type, municipality, end, own, partner, intensive);
            var prefix = type switch { "EMERGENCIAL" => "EME", "CONVENIADO" => $"CON-{municipality}", "INTENSIFICADO" => "INT", _ => "SEM" };
            var bulletin = new Bulletin(Guid.NewGuid(), $"{prefix}-{end:yyyyMMdd}", end, versions.Length + 1,
                "EM_REVISAO", DateTimeOffset.UtcNow, null, rows, published?.Id ?? draft?.Revises, source is null ? null : reason, null,
                type, municipality, actor, source?.GenerationReason ?? (source is null ? reason : null), own, partner, intensive, draft?.Id,
                Calculation: new(Guid.NewGuid(), BulletinPreparation.EngineVersion, DateTimeOffset.UtcNow, actor, BulletinPreparation.Origins(state, rows)));
            if (draft is not null)
                state.Bulletins[state.Bulletins.IndexOf(draft)] = draft with { Status = "REEMITIDO", Schedule = null };
            state.Bulletins.Add(bulletin);
            OfficeAudit.Record(state, actor, source is null ? "Gerar boletim" : "Reemitir boletim", bulletin.Code, source?.Id, new { bulletin.Id, bulletin.Revision, reason });
            foreach (var point in BulletinPreparation.Inspect(state, end))
            {
                var title = point.NewPoint ? "Ponto novo" : null;
                if (point.UnconditionallyUnsuitable is not null && point.SampleCount < 5) title = "Ponto incondicionalmente impróprio";
                if (title is not null && !state.Notices.Any(n => n.Subject == title && n.Entity == $"{point.Code}/{end:yyyy-MM-dd}"))
                    Communications.Notice(state, title, $"{point.Code} tem {point.SampleCount} coleta(s) na janela de referência.",
                        $"{point.Code}/{end:yyyy-MM-dd}");
            }
            return bulletin;
        }, token);
    }

    public Task<Bulletin> Transition(Guid id, string action, string actor, CancellationToken token, ReviewChecklist? checklist = null,
        string? reviewNote = null, PublicationSchedule? scheduled = null) => store.Write(state =>
    {
        var previous = state.Bulletins.SingleOrDefault(b => b.Id == id) ?? throw new WorkflowException("Boletim não encontrado.", 404);
        if (scheduled is not null && (previous.Schedule != scheduled || scheduled.At > DateTimeOffset.UtcNow))
            throw new WorkflowException("A programação mudou.", 409);
        var status = (action, previous.Status) switch
        {
            ("aprovar", "EM_REVISAO") => "APROVADO",
            ("descartar", "EM_REVISAO" or "APROVADO" or "EM_CORRECAO") => "DESCARTADO",
            ("corrigir", "EM_REVISAO") => "EM_CORRECAO",
            ("publicar", "APROVADO") => "PUBLICADO",
            _ => throw new WorkflowException("Transição de boletim não permitida.", 409)
        };
        if (status == "APROVADO" && !Complete(checklist) || status == "PUBLICADO" && !CanPublish(previous))
            throw new WorkflowException("Conclua todos os itens do checklist técnico antes de prosseguir.", 409);
        var note = status == "EM_CORRECAO" ? Registry.Text(reviewNote, 500, "orientação de correção") : previous.ReviewNote;
        var updated = previous with { Status = status, Checklist = checklist ?? previous.Checklist, ReviewNote = note, Schedule = null };
        if (status == "PUBLICADO")
        {
            var original = state.Bulletins.SingleOrDefault(b => b.Id == previous.Revises);
            if (original is not null)
            {
                if (original.Status != "PUBLICADO") throw new WorkflowException("A revisão original não está mais vigente.", 409);
                state.Bulletins[state.Bulletins.IndexOf(original)] = original with { Status = "SUBSTITUIDO" };
                OfficeAudit.Record(state, actor, "Substituir boletim", original.Id.ToString(), original.Status, "SUBSTITUIDO");
            }
            var plan = FlagOperations.CurrentPlan(state, id);
            foreach (var row in previous.Points)
            {
                var expected = FlagOperations.Color(row.Classification.Status);
                if (expected is null) continue;
                var installed = state.Flags.LastOrDefault(f => f.PointCode == row.Point.Code && f.Installed != null)?.Installed;
                state.Flags.Add(new(id, row.Point.Code, expected, installed, null,
                    PlanId: plan?.Rows.Any(p => p.Code == row.Point.Code) == true ? plan.Id : null));
            }
            updated = updated with { PublishedAt = DateTimeOffset.UtcNow };
            var pdf = publicationDocuments.Render(updated);
            state.PublicationDocuments.Add(id, new(pdf, Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(pdf))));
            Communications.Notice(state, "Boletim publicado", $"{updated.Code}, versão {updated.Revision}, disponível no portal.", updated.Code);
        }
        state.Bulletins[state.Bulletins.IndexOf(previous)] = updated;
        OfficeAudit.Record(state, actor, action + " boletim", id.ToString(), previous.Status,
            new { updated.Status, updated.Checklist, updated.ReviewNote });
        return updated;
    }, token);

    public static bool CanPublish(Bulletin bulletin) => bulletin.Status == "APROVADO" && Complete(bulletin.Checklist) &&
        bulletin.Activities?.Any(a => a.Blocking && a.CompletedAt is null) != true;

    public Task<Flag> UpdateFlag(string code, string installed, string actor, CancellationToken token,
        Guid? bulletinId = null, string? mastStatus = null, string? observation = null, DateTimeOffset? executedAt = null,
        bool? swapped = null) => store.Write(state =>
    {
        if (installed is not ("VERDE" or "VERMELHA" or "SEM_BANDEIRA"))
            throw new WorkflowException("Informe a bandeira instalada.");
        var current = Current(state);
        if (bulletinId is not null && current?.Id != bulletinId)
            throw new WorkflowException("O boletim vigente mudou. Reabra a consulta antes de registrar o retorno.", 409);
        if (observation?.Length > 500 || executedAt > DateTimeOffset.UtcNow ||
            mastStatus is not (null or "OK" or "MANUTENCAO" or "SEM_MASTRO"))
            throw new WorkflowException("Confira a data de execução, a situação do mastro e a observação.");
        if (swapped == false && string.IsNullOrWhiteSpace(observation))
            throw new WorkflowException("Informe o motivo da troca não executada.");
        var index = state.Flags.FindIndex(f => f.BulletinId == current?.Id && f.PointCode == code);
        if (index < 0) throw new WorkflowException("Ponto sem sinalização no boletim vigente.", 404);
        var previous = state.Flags[index];
        var updated = previous with { Installed = installed, UpdatedAt = DateTimeOffset.UtcNow, ExecutedAt = executedAt,
            MastStatus = mastStatus ?? previous.MastStatus, Observation = observation?.Trim() ?? previous.Observation,
            Swapped = swapped ?? previous.Swapped };
        state.Flags[index] = updated;
        OfficeAudit.Record(state, actor, "Registrar bandeira em campo", code, previous, updated);
        return updated;
    }, token);

    public Task<AnnualResult[]> Annual(int year, CancellationToken token, Func<Point, bool>? filter = null)
    {
        if (year < 1900 || year > Today.Year) throw new WorkflowException("Informe um ano válido.");
        return store.Read(state =>
        {
            var samples = Approved(state).Where(s => s.CollectedOn.Year == year).ToLookup(s => s.PointCode);
            return state.Points.Where(p => filter is null || filter(p)).OrderBy(p => p.Code)
                .Select(p => who.Calculate(p, year, samples[p.Code])).ToArray();
        }, token);
    }

    public static Bulletin? Current(OfficeState state) => state.Bulletins.Where(b => b.Status == "PUBLICADO")
        .OrderByDescending(b => b.PublishedAt).ThenByDescending(b => b.Revision).FirstOrDefault();

    public static bool Valid(string? value, int max) => !string.IsNullOrWhiteSpace(value) && value.Length <= max;

    private static bool Complete(ReviewChecklist? checklist) =>
        checklist is { SamplesChecked: true, ClassificationsChecked: true, ReadyForPortal: true };

}
