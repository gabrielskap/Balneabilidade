using System.Security.Claims;
using Balneabilidade.Application;

internal static class SampleRoutes
{
    public static void MapSampleRecords(this RouteGroupBuilder api, IConfiguration configuration)
    {
        var results = api.MapGroup("/resultados").RequireAuthorization("BAL_IMPORTAR");
        results.MapGet("", (IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) => store.Read(s =>
            SampleRecords.Current(s).Where(r => CanRead(r, user, configuration)).OrderByDescending(r => r.EnteredAt)
                .Select(View).ToArray(), ct));
        results.MapGet("/tipos-coleta", () => SampleRecords.CollectionTypes);
        results.MapGet("/laboratorios", (IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) => store.Read(s =>
            s.Laboratories.Where(l => l.Active == true && (user.HasClaim("func", "BAL_OPERAR") || LabId(configuration) == l.Id))
                .Select(l => new { l.Id, l.Name }).ToArray(), ct));
        results.MapPost("/manual", async (ResultEntry input, SampleRecords records, ClaimsPrincipal user, CancellationToken ct) =>
            View(await records.Add(SampleRecords.Manual, input, EndpointSupport.Actor(user), null, ct))).RequireAuthorization("BAL_OPERAR");
        results.MapPost("/conveniado", async (ResultEntry input, SampleRecords records, ClaimsPrincipal user, CancellationToken ct) =>
        {
            Guid? scope = user.HasClaim("func", "BAL_OPERAR") ? null : LabId(configuration) ?? throw new WorkflowException("O laboratório da conta ainda não está vinculado.", 403);
            return View(await records.Add(SampleRecords.Partner, input, EndpointSupport.Actor(user), scope, ct));
        });
        results.MapPost("/{id:guid}/correcoes", async (Guid id, ResultCorrection input, SampleRecords records, ClaimsPrincipal user, CancellationToken ct) =>
            View(await records.Correct(id, input, EndpointSupport.Actor(user), ct))).RequireAuthorization("BAL_OPERAR");
        results.MapGet("/{id:guid}/laudos/{index:int}", (Guid id, int index, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            store.Read<IResult>(s => s.LaboratoryResults.SingleOrDefault(r => r.Id == id && CanRead(r, user, configuration)) is { } result &&
                index >= 0 && index < result.Files.Length
                ? Results.File(Convert.FromBase64String(result.Files[index].Base64), "application/pdf", result.Files[index].Name)
                : Results.NotFound(), ct));
        results.MapGet("/duplicidades", (IOfficeStore store, CancellationToken ct) => store.Read(s => SampleRecords.Comparisons(s)
            .Where(g => SampleRecords.HasDistinctResults(g)).Select(g => new { g.Key, Results = g.Select(View).ToArray(),
                Selected = SampleRecords.Preferred(g)?.Id }).ToArray(), ct)).RequireAuthorization("BAL_OPERAR");
        var imports = api.MapGroup("/importacao").RequireAuthorization("BAL_OPERAR");
        imports.MapGet("/catalogo", () => new[]
        {
            new { Code = "CSV-FORMATO", Stage = "Carga", Description = "Estrutura ou quantidade de colunas inválida",
                Reprocess = "Corrigir arquivo", Note = "Enviar novo lote com o cabeçalho e os campos no formato esperado." },
            new { Code = "CSV-DOMINIO", Stage = "Consistência", Description = "Ponto, data, parâmetro, unidade ou resultado inválido",
                Reprocess = "Corrigir registro", Note = "Conferir as referências e valores. O arquivo recebido permanece no lote." },
            new { Code = "CSV-DUPLICADO", Stage = "Consistência", Description = "Identificador de resultado duplicado",
                Reprocess = "Conferir duplicidade", Note = "Conferir o resultado já aprovado e tratar a correção pela operação específica." },
            new { Code = "AUTOLAB-UNIDADE", Stage = "Conversão", Description = "Inconsistência na conversão da unidade",
                Reprocess = "Revisar regras de conversão", Note = "A unidade exige um único fator ativo com destino padrão." },
            new { Code = "AUTOLAB-DOMINIO", Stage = "Consistência", Description = "Identificação ou valor incompatível",
                Reprocess = "Corrigir arquivo", Note = "Conferir referências e campos do arquivo local." },
            new { Code = "AUTOLAB-DUPLICADO", Stage = "Consistência", Description = "Identificador da origem duplicado",
                Reprocess = "Conferir identificador", Note = "O mesmo registro externo só pode ser promovido uma vez." },
        });
        imports.MapGet("/inconsistencias", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.Batches
            .OrderByDescending(b => b.CreatedAt).SelectMany(b => b.IssueDetails is { } details
                ? details.Select(issue => new { b.Id, b.CreatedAt, Number = issue.Row, issue.Stage,
                    Reprocess = issue.Code, issue.Message })
                : b.Issues.Select((message, index) => new { b.Id, b.CreatedAt, Number = index + 1,
                    Stage = message.Contains("formato CSV") || message.Contains("colunas") ? "Carga" : "Consistência",
                    Reprocess = message.Contains("duplicado") ? "Conferir duplicidade" : "Corrigir e enviar novo lote",
                    Message = message })).ToArray(), ct));
    }

    private static Guid? LabId(IConfiguration configuration) =>
        Guid.TryParse(configuration["Balneabilidade:Local:LaboratorioId"], out var id) ? id : null;
    private static bool CanRead(LaboratoryResult result, ClaimsPrincipal user, IConfiguration configuration) =>
        user.HasClaim("func", "BAL_OPERAR") || result.Origin == SampleRecords.Partner &&
            LabId(configuration) is { } id && result.LaboratoryId == id;
    private static object View(LaboratoryResult row) => new { row.Id, row.SeriesId, row.Supersedes, row.Origin, row.Sample,
        row.CollectedAt, row.EnteredAt, row.SampleCode, row.ReportCode, row.ServiceOrder, row.CollectionType,
        Files = row.Files.Select(f => f.Name).ToArray(), row.Reason, row.SourceId, row.ReferenceSunday };
}
