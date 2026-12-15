using System.Security.Claims;
using Balneabilidade.Application;

internal static class ImportRoutes
{
    public static void MapImport(this RouteGroupBuilder api)
    {
        api.MapGet("/lotes", (int? page, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            store.Read(s => EndpointSupport.Page(s.Batches.Where(b => user.HasClaim("func", "BAL_OPERAR") || b.CreatedBy == EndpointSupport.Actor(user))
                .OrderByDescending(b => b.CreatedAt).Select(b =>
                    new { b.Id, b.CreatedAt, b.CreatedBy, b.Status, Count = b.AutoLabRows?.Length ?? b.Samples.Length, b.Issues }), page), ct))
            .RequireAuthorization("BAL_IMPORTAR");
        api.MapGet("/lotes/{id:guid}", (Guid id, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            store.Read<IResult>(s =>
            {
                var b = s.Batches.SingleOrDefault(b => b.Id == id && (user.HasClaim("func", "BAL_OPERAR") || b.CreatedBy == EndpointSupport.Actor(user)));
                return b is null ? Results.NotFound() : Results.Ok(BatchDetails(b));
            }, ct)).RequireAuthorization("BAL_IMPORTAR");
        api.MapPost("/lotes", async (CsvUpload upload, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            BatchDetails(await flow.Import(upload.Csv, EndpointSupport.Actor(user), ct))).RequireAuthorization("BAL_IMPORTAR");
        api.MapPost("/lotes/autolab-arquivo", async (AutoLabInput[] input, AutoLabFile importer, ClaimsPrincipal user, CancellationToken ct) =>
            BatchDetails(await importer.Stage(input, EndpointSupport.Actor(user), ct))).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/lotes/{id:guid}/revisao", async (Guid id, Review input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            BatchDetails(await flow.ReviewBatch(id, input.Approve, EndpointSupport.Actor(user), ct))).RequireAuthorization("BAL_OPERAR");
    }

    private static object BatchDetails(Batch b) => new { b.Id, b.CreatedAt, b.CreatedBy, b.Status,
        Samples = b.AutoLabRows?.Select(row => row.Result.Sample).ToArray() ?? b.Samples, b.Issues, b.AutoLabRows, b.IssueDetails };

    private sealed record CsvUpload(string Csv);
    private sealed record Review(bool Approve);
}
