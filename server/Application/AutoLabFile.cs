using Balneabilidade.Domain;

namespace Balneabilidade.Application;

public record AutoLabInput(string ExternalId, int InfoAguasNumber, string SampleCode, string ReportCode,
    DateTimeOffset CollectedAt, DateTimeOffset EnteredAt, string Laboratory, string Indicator, string Unit,
    string Sign, decimal Value, int CollectionType, DateOnly? ReferenceSunday);
public record AutoLabStage(AutoLabInput Original, LaboratoryResult Result, Guid? ConversionId);
public record ImportIssue(int Row, string? ExternalId, string Stage, string Code, string Message);

public sealed class AutoLabFile(IOfficeStore store)
{
    public Task<Batch> Stage(AutoLabInput[]? input, string actor, CancellationToken token)
    {
        if (input is null || input.Length is < 1 or > 2_000)
            throw new WorkflowException("Informe de 1 a 2.000 registros no formato de carga local.");
        return store.Write(state => Stage(state, input, actor), token);
    }

    public Task<Batch> Retry(Guid id, string actor, CancellationToken token) => store.Write(state =>
    {
        var index = state.Batches.FindIndex(b => b.Id == id);
        if (index < 0) throw new WorkflowException("Lote não encontrado.", 404);
        var previous = state.Batches[index];
        if (previous.Status != "INCONSISTENTE" || previous.AutoLabSource is not { Length: > 0 } input)
            throw new WorkflowException("Apenas lotes AutoLab com inconsistências e registros de origem podem ser reprocessados.", 409);
        var next = Stage(state, input, actor);
        state.Batches[index] = previous with { Status = "REPROCESSADO" };
        OfficeAudit.Record(state, actor, "Reprocessar lote AutoLab", id.ToString(), previous.Status, new { next.Id, next.Status });
        return next;
    }, token);

    private static Batch Stage(OfficeState state, AutoLabInput[] input, string actor)
    {
        var points = state.Points.Where(p => p.Active && p.Registration is not null).ToDictionary(p => p.Registration!.InfoAguasNumber);
        var groups = state.Groups.ToDictionary(g => g.Id);
        var sourceIds = state.LaboratoryResults.Where(r => r.Origin == SampleRecords.AutoLab)
            .Select(r => r.SourceId).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var rows = new List<AutoLabStage>();
        var issues = new List<ImportIssue>();
        for (var index = 0; index < input.Length; index++)
        {
            var row = input[index];
            try
            {
                if (row is null) throw new WorkflowException("Registro vazio.");
                var id = Registry.Text(row.ExternalId, 120, "identificador de origem");
                if (!sourceIds.Add(id))
                {
                    issues.Add(new(index + 1, id, "Consistência", "AUTOLAB-DUPLICADO", "Identificador de origem já recebido."));
                    continue;
                }
                if (!points.TryGetValue(row.InfoAguasNumber, out var point))
                {
                    issues.Add(new(index + 1, id, "Consistência", "AUTOLAB-PONTO", "Ponto ativo com número InfoÁguas informado não encontrado."));
                    continue;
                }
                if (row.CollectedAt < new DateTimeOffset(1900, 1, 1, 3, 0, 0, TimeSpan.Zero) ||
                    row.EnteredAt < row.CollectedAt || row.EnteredAt > DateTimeOffset.UtcNow ||
                    row.Sign is not ("=" or "<" or ">") || row.Value is < 0 or > 1_000_000_000 ||
                    !SampleRecords.CollectionTypes.Any(t => t.Code == row.CollectionType))
                    throw new WorkflowException("Confira as datas, o sinal, o valor e o tipo de coleta.");
                var date = DateOnly.FromDateTime(row.CollectedAt.ToOffset(TimeSpan.FromHours(-3)).DateTime);
                if (row.ReferenceSunday is { } sunday && (sunday.DayOfWeek != DayOfWeek.Sunday ||
                    !point.Registration!.Memberships.Any(m => m.Start <= date && (m.End is null || m.End >= date) &&
                        groups.GetValueOrDefault(m.GroupId) is { SundayFromAutoLab: true } group && group.Includes(date))))
                    throw new WorkflowException("O domingo informado exige uma data de domingo e grupo vigente habilitado.");
                var indicator = Registry.Text(row.Indicator, 35, "parâmetro").ToUpperInvariant();
                if (!Conama274.Recognizes(indicator)) throw new WorkflowException("Parâmetro de monitoramento desconhecido.");
                var unit = NormalizeUnit(row.Unit);
                var value = row.Value;
                UnitConversion? conversion = null;
                if (!Standard(unit))
                {
                    var candidates = state.Conversions.Where(c => c.Active == true && NormalizeUnit(c.Source) == unit &&
                        Standard(NormalizeUnit(c.Destination))).ToArray();
                    if (candidates.Length != 1 || row.Value > 0 && candidates[0].Factor > 1_000_000_000m / row.Value)
                    {
                        issues.Add(new(index + 1, id, "Conversão", "AUTOLAB-UNIDADE", "Conversão única para unidade padrão ausente ou fora do limite."));
                        continue;
                    }
                    conversion = candidates[0];
                    unit = NormalizeUnit(conversion.Destination);
                    value *= conversion.Factor;
                }
                var resultId = Guid.NewGuid();
                var sample = new Sample(resultId.ToString(), point.Code, date, indicator, value, row.Sign, unit,
                    Registry.Text(row.Laboratory, 120, "laboratório"), row.ReferenceSunday);
                var result = new LaboratoryResult(resultId, resultId, null, SampleRecords.AutoLab, sample,
                    row.CollectedAt, row.EnteredAt, actor, Registry.Text(row.SampleCode, 80, "amostra"),
                    Registry.Text(row.ReportCode, 80, "laudo"), null, row.CollectionType, null, [], null, id, row.ReferenceSunday);
                rows.Add(new(row, result, conversion?.Id));
            }
            catch (WorkflowException error)
            {
                issues.Add(new(index + 1, row?.ExternalId, "Consistência", "AUTOLAB-DOMINIO", error.Message));
            }
        }
        var batch = new Batch(Guid.NewGuid(), DateTimeOffset.UtcNow, actor, [],
            issues.Select(i => $"Registro {i.Row}: {i.Message}").ToArray(),
            issues.Count == 0 ? "PENDENTE" : "INCONSISTENTE", null, [.. rows], [.. issues], input);
        state.Batches.Add(batch);
        OfficeAudit.Record(state, actor, "Importação AutoLab · Carga de arquivo local", batch.Id.ToString(), null,
            new { Accepted = rows.Count, Rejected = issues.Count, batch.Status });
        if (issues.Count > 0) Communications.Notice(state, "Importação", "Arquivo local AutoLab com inconsistências.", batch.Id.ToString());
        return batch;
    }

    public static void Promote(OfficeState state, AutoLabStage[] rows)
    {
        var ids = state.LaboratoryResults.Where(r => r.Origin == SampleRecords.AutoLab).Select(r => r.SourceId)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        if (rows.Any(row => !ids.Add(row.Result.SourceId) || !state.Points.Any(p => p.Active && p.Code == row.Result.Sample.PointCode)))
            throw new WorkflowException("A carga possui identificador já promovido ou ponto desativado. Revise o lote.", 409);
        state.LaboratoryResults.AddRange(rows.Select(row => row.Result));
    }

    private static string NormalizeUnit(string value) => Registry.Text(value, 35, "unidade").ToUpperInvariant().Replace(" ", "");
    private static bool Standard(string value) => value is "UFC/100ML" or "NMP/100ML";
}
