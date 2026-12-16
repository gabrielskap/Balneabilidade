using System.Security.Claims;
using Balneabilidade.Application;
using Balneabilidade.Domain;

internal static class ImportRoutes
{
    public static void MapImport(this RouteGroupBuilder api)
    {
        api.MapGet("/lotes", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location, [AsParameters] PeriodQuery period,
            string? situacao, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
        {
            period.Validate();
            return store.Read(s => page.Read(Filter(s, location, period).Where(b => CanRead(b, user) &&
                EndpointSupport.Contains(b.Status, situacao)).Select(b => new BatchSummary(b.Id, b.CreatedAt, b.CreatedBy, b.Status,
                    b.AutoLabRows?.Length ?? b.Samples.Length, b.Issues))), ct);
        }).RequireAuthorization("BAL_IMPORTAR").WithTags("Importação");
        api.MapGet("/lotes/{id:guid}", (Guid id, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            store.Read<IResult>(s =>
            {
                var b = s.Batches.SingleOrDefault(b => b.Id == id && CanRead(b, user));
                return b is null ? Results.NotFound() : Results.Ok(BatchDetails(b));
            }, ct)).RequireAuthorization("BAL_IMPORTAR").WithTags("Importação").Produces<BatchView>().Produces(404);
        api.MapPost("/lotes", async (CsvUpload upload, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            BatchDetails(await flow.Import(upload.Csv, EndpointSupport.Actor(user), ct))).RequireAuthorization("BAL_IMPORTAR").WithTags("Importação");
        api.MapPost("/lotes/autolab-arquivo", async (AutoLabInput[] input, AutoLabFile importer, ClaimsPrincipal user, CancellationToken ct) =>
            BatchDetails(await importer.Stage(input, EndpointSupport.Actor(user), ct))).RequireAuthorization("BAL_OPERAR").WithTags("Importação");
        api.MapPost("/lotes/{id:guid}/revisao", async (Guid id, Review input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            BatchDetails(await flow.ReviewBatch(id, input.Approve, EndpointSupport.Actor(user), ct))).RequireAuthorization("BAL_OPERAR").WithTags("Importação");

        var imports = api.MapGroup("/importacao").RequireAuthorization("BAL_OPERAR").WithTags("Importação");
        imports.MapGet("/catalogo", ([AsParameters] PageQuery page, string? busca) => page.Read(Catalog.Where(item =>
            EndpointSupport.Contains(item.Code + " " + item.Stage + " " + item.Description, busca))));
        imports.MapGet("/inconsistencias", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            [AsParameters] PeriodQuery period, string? etapa, string? busca, IOfficeStore store, CancellationToken ct) =>
        {
            period.Validate();
            return store.Read(s => page.Read(Filter(s, location, period).SelectMany(Issues).Where(item =>
                EndpointSupport.Contains(item.Stage, etapa) &&
                EndpointSupport.Contains(item.Reprocess + " " + item.Message, busca))), ct);
        });
    }

    private static bool CanRead(Batch b, ClaimsPrincipal user) =>
        user.HasClaim("func", "BAL_OPERAR") || b.CreatedBy == EndpointSupport.Actor(user);

    private static IEnumerable<Batch> Filter(OfficeState state, LocationQuery location, PeriodQuery period)
    {
        var batches = state.Batches.Where(b => period.Includes(b.CreatedAt));
        if (location.HasFilter())
        {
            var points = state.Points.Where(location.Matches).ToArray();
            var codes = points.Select(p => p.Code).ToHashSet(StringComparer.OrdinalIgnoreCase);
            var numbers = points.Select(p => p.Registration?.InfoAguasNumber).OfType<int>().ToHashSet();
            batches = batches.Where(b => b.Samples.Any(s => codes.Contains(s.PointCode)) ||
                b.AutoLabRows?.Any(row => codes.Contains(row.Result.Sample.PointCode)) == true ||
                b.AutoLabSource?.Any(row => row is not null && numbers.Contains(row.InfoAguasNumber)) == true);
        }

        return batches.OrderByDescending(b => b.CreatedAt).ThenBy(b => b.Id);
    }

    private static IEnumerable<IssueView> Issues(Batch b) => b.IssueDetails is { } details
        ? details.Select(issue => new IssueView(b.Id, b.CreatedAt, issue.Row, issue.Stage, issue.Code, issue.Message))
        : b.Issues.Select((message, index) => new IssueView(b.Id, b.CreatedAt, index + 1,
            message.Contains("formato CSV") || message.Contains("colunas") ? "Carga" : "Consistência",
            message.Contains("duplicado") ? "Conferir duplicidade" : "Corrigir e enviar novo lote", message));

    private static readonly IssueType[] Catalog =
    [
        new("CSV-FORMATO", "Carga", "Estrutura ou quantidade de colunas inválida", "Corrigir arquivo", "Enviar novo lote com o cabeçalho e os campos no formato esperado."),
        new("CSV-DOMINIO", "Consistência", "Ponto, data, parâmetro, unidade ou resultado inválido", "Corrigir registro", "Conferir as referências e valores. O arquivo recebido permanece no lote."),
        new("CSV-DUPLICADO", "Consistência", "Identificador de resultado duplicado", "Conferir duplicidade", "Conferir o resultado já aprovado e tratar a correção pela operação específica."),
        new("AUTOLAB-UNIDADE", "Conversão", "Inconsistência na conversão da unidade", "Revisar regras de conversão", "A unidade exige um único fator ativo com destino padrão."),
        new("AUTOLAB-DOMINIO", "Consistência", "Identificação ou valor incompatível", "Corrigir arquivo", "Conferir referências e campos do arquivo local."),
        new("AUTOLAB-DUPLICADO", "Consistência", "Identificador da origem duplicado", "Conferir identificador", "O mesmo registro externo só pode ser promovido uma vez.")
    ];

    private static BatchView BatchDetails(Batch b) => new(b.Id, b.CreatedAt, b.CreatedBy, b.Status,
        b.AutoLabRows?.Select(row => row.Result.Sample).ToArray() ?? b.Samples, b.Issues, b.AutoLabRows, b.IssueDetails);

    private sealed record CsvUpload(string Csv);
    private sealed record Review(bool Approve);
    private sealed record BatchSummary(Guid Id, DateTimeOffset CreatedAt, string CreatedBy, string Status, int Count, string[] Issues);
    private sealed record BatchView(Guid Id, DateTimeOffset CreatedAt, string CreatedBy, string Status, Sample[] Samples,
        string[] Issues, AutoLabStage[]? AutoLabRows, ImportIssue[]? IssueDetails);
    private sealed record IssueType(string Code, string Stage, string Description, string Reprocess, string Note);
    private sealed record IssueView(Guid Id, DateTimeOffset CreatedAt, int Number, string Stage, string Reprocess, string Message);
}
