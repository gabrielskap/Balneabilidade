using Balneabilidade.Domain;

namespace Balneabilidade.Application;

public record SampleFile(string Name, string Base64);
public record ResultEntry(string PointCode, DateTimeOffset CollectedAt, string SampleCode, string ReportCode,
    Guid? LaboratoryId, string? LaboratoryName, string Indicator, string Unit, string Sign, decimal Value,
    int? CollectionType, string? ServiceOrder, SampleFile[]? Files);
public record LaboratoryResult(Guid Id, Guid SeriesId, Guid? Supersedes, string Origin, Sample Sample, DateTimeOffset CollectedAt,
    DateTimeOffset EnteredAt, string EnteredBy, string SampleCode, string ReportCode, Guid? LaboratoryId,
    int? CollectionType, string? ServiceOrder, SampleFile[] Files, string? Reason,
    string? SourceId = null, DateOnly? ReferenceSunday = null);
public record ResultCorrection(string Sign, decimal Value, string Reason);
public record CollectionType(int Code, string Name);

public sealed class SampleRecords(IOfficeStore store)
{
    public const string Partner = "CONVENIADO";
    public const string Manual = "MANUAL_CETESB";
    public const string AutoLab = "AUTOLAB";
    public static readonly CollectionType[] CollectionTypes =
    [
        new(0, "Simples"), new(1, "Composta"), new(2, "Perfil"), new(3, "Feita pelo cliente"), new(4, "Inspeção/Vistoria")
    ];

    public Task<LaboratoryResult> Add(string origin, ResultEntry input, string actor, Guid? scopedLab, CancellationToken token)
    {
        if (origin is not (Partner or Manual)) throw new WorkflowException("Origem de registro inválida.");
        if (input.CollectedAt == default || input.CollectedAt > DateTimeOffset.UtcNow)
            throw new WorkflowException("Informe data e hora de coleta válidas.");
        var code = Registry.Text(input.PointCode, 64, "ponto").ToUpperInvariant();
        var sampleCode = Registry.Text(input.SampleCode, 80, "código da amostra");
        var reportCode = Registry.Text(input.ReportCode, 80, "código do laudo");
        var indicator = Registry.Text(input.Indicator, 35, "parâmetro").ToUpperInvariant();
        var unit = Registry.Text(input.Unit, 35, "unidade").ToUpperInvariant().Replace(" ", "");
        if (!Conama274.Recognizes(indicator) || unit is not ("NMP/100ML" or "UFC/100ML"))
            throw new WorkflowException("Informe um parâmetro e unidade microbiológica padrão.");
        CheckValue(input.Sign, input.Value);
        var serviceOrder = origin == Manual ? Registry.Text(input.ServiceOrder, 100, "ordem de serviço") : null;
        if (origin == Manual && !CollectionTypes.Any(t => t.Code == input.CollectionType))
            throw new WorkflowException("Selecione um tipo de coleta documentado.");
        var files = CheckFiles(input.Files ?? [], origin == Partner);
        return store.Write(state =>
        {
            if (!state.Points.Any(p => p.Code == code && p.Active)) throw new WorkflowException("Ponto ativo não encontrado.", 404);
            var lab = state.Laboratories.SingleOrDefault(l => l.Id == input.LaboratoryId && l.Active == true);
            if (origin == Partner && (lab is null || scopedLab is not null && scopedLab != lab.Id))
                throw new WorkflowException("O laboratório conveniado precisa estar ativo e autorizado para o registro.", scopedLab is null ? 400 : 403);
            var name = lab?.Name ?? Registry.Text(input.LaboratoryName, 120, "laboratório");
            if (Current(state).Any(r => r.Origin == origin && r.LaboratoryId == input.LaboratoryId &&
                r.Sample.PointCode == code && r.SampleCode == sampleCode && r.ReportCode == reportCode &&
                r.CollectedAt == input.CollectedAt && r.Sample.Indicator == indicator))
                throw new WorkflowException("Já existe resultado da mesma origem com essa identificação de amostra e laudo.", 409);
            var id = Guid.NewGuid();
            var date = DateOnly.FromDateTime(input.CollectedAt.ToOffset(TimeSpan.FromHours(-3)).DateTime);
            var sample = new Sample(id.ToString(), code, date, indicator, input.Value, input.Sign, unit, name);
            var row = new LaboratoryResult(id, id, null, origin, sample, input.CollectedAt, DateTimeOffset.UtcNow,
                actor, sampleCode, reportCode, lab?.Id, input.CollectionType, serviceOrder, files, null);
            state.LaboratoryResults.Add(row);
            OfficeAudit.Record(state, actor, "Resultados laboratoriais · Registro", id.ToString(), null, new { row.Origin, row.Sample });
            return row;
        }, token);
    }

    public Task<LaboratoryResult> Correct(Guid id, ResultCorrection correction, string actor, CancellationToken token)
    {
        CheckValue(correction.Sign, correction.Value);
        var reason = Registry.Text(correction.Reason, 500, "motivo da correção");
        return store.Write(state =>
        {
            var previous = Current(state).SingleOrDefault(r => r.Id == id && r.Origin == Partner)
                ?? throw new WorkflowException("Resultado conveniado atual não encontrado.", 404);
            var series = state.LaboratoryResults.Where(r => r.SeriesId == previous.SeriesId).Select(r => r.Sample.Id).ToHashSet();
            var last = state.Bulletins.Where(b => b.PublishedAt is not null &&
                b.Points.Any(p => p.Classification.Evidence.Any(s => series.Contains(s.Id))))
                .OrderByDescending(b => b.End).FirstOrDefault();
            var weekStart = Workflow.Today.AddDays(-(((int)Workflow.Today.DayOfWeek + 6) % 7));
            if (last is not null && (last.End < weekStart.AddDays(-7) || last.End >= weekStart))
                throw new WorkflowException("A correção de resultado publicado é restrita ao boletim da semana anterior.", 409);
            var version = Guid.NewGuid();
            var updated = previous with { Id = version, Supersedes = previous.Id, EnteredAt = DateTimeOffset.UtcNow,
                EnteredBy = actor, Reason = reason, Sample = previous.Sample with { Id = version.ToString(), Value = correction.Value, Qualifier = correction.Sign } };
            state.LaboratoryResults.Add(updated);
            OfficeAudit.Record(state, actor, "Resultados laboratoriais · Correção conveniada", id.ToString(), previous.Sample, new { updated.Sample, updated.Reason });
            return updated;
        }, token);
    }

    public static IEnumerable<LaboratoryResult> Current(OfficeState state)
        => state.LaboratoryResults.GroupBy(r => r.SeriesId).Select(g => g.Last());

    public static bool HasDistinctResults(IEnumerable<LaboratoryResult> group) =>
        group.Select(r => r.Origin).Distinct().Skip(1).Any() &&
        group.Select(r => (r.Sample.Qualifier, r.Sample.Value, r.Sample.Unit)).Distinct().Skip(1).Any();

    public static IEnumerable<IGrouping<(string PointCode, string SampleCode, string ReportCode, DateTimeOffset CollectedAt, string Indicator), LaboratoryResult>>
        Comparisons(OfficeState state) => Current(state)
        .GroupBy(r => (r.Sample.PointCode, r.SampleCode, r.ReportCode, r.CollectedAt, r.Sample.Indicator));

    public static IEnumerable<Sample> Eligible(OfficeState state)
    {
        foreach (var group in Comparisons(state))
        {
            if (HasDistinctResults(group))
            {
                var resolved = Preferred(group);
                if (resolved is not null) yield return WithCollection(resolved);
            }
            else
            {
                yield return WithCollection(group.OrderByDescending(r => r.EnteredAt).First());
            }
        }
    }

    private static Sample WithCollection(LaboratoryResult row) => row.Sample with
    {
        CollectionKey = System.Text.Json.JsonSerializer.Serialize(new object?[]
        {
            row.Origin, row.LaboratoryId?.ToString() ?? row.Sample.Laboratory.ToUpperInvariant(),
            row.SampleCode.ToUpperInvariant(), row.CollectedAt.UtcTicks
        })
    };

    public static LaboratoryResult? Preferred(IEnumerable<LaboratoryResult> entries)
    {
        var ordered = entries.OrderByDescending(r => r.EnteredAt).ToArray();
        return ordered.Any(r => r.Origin == Partner) || (ordered.Length > 1 && ordered[0].EnteredAt == ordered[1].EnteredAt) ? null : ordered.FirstOrDefault();
    }

    private static SampleFile[] CheckFiles(SampleFile[] files, bool required)
    {
        if (required && files.Length == 0 || files.Length > 4)
            throw new WorkflowException("Informe de um a quatro laudos PDF para o resultado conveniado.");
        var total = 0;
        return files.Select(file =>
        {
            var name = Registry.Text(file.Name, 120, "nome do PDF").Replace('\\', '/').Split('/').Last();
            if (!name.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase) || file.Base64 is null || file.Base64.Length > 1_300_000)
                throw new WorkflowException("Envie apenas PDFs dentro do limite conjunto de 900 KB.");
            byte[] bytes;
            try { bytes = Convert.FromBase64String(file.Base64); }
            catch (FormatException) { throw new WorkflowException("Não foi possível ler um dos PDFs."); }
            total += bytes.Length;
            if (total > 900_000 || !bytes.AsSpan().StartsWith("%PDF-"u8))
                throw new WorkflowException("Envie PDFs válidos dentro do limite conjunto de 900 KB.");
            return new SampleFile(name, file.Base64);
        }).ToArray();
    }

    private static void CheckValue(string sign, decimal value)
    {
        if (sign is not ("=" or "<" or ">") || value < 0 || value > 1_000_000_000)
            throw new WorkflowException("Informe sinal e valor microbiológico válidos.");
    }
}
