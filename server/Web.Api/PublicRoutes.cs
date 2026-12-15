using Balneabilidade.Application;

internal static class PublicRoutes
{
    public static void MapPublic(this RouteGroupBuilder api)
    {
        api.MapGet("/publico/boletim", (IOfficeStore store, CancellationToken ct) => store.Read(s => new
        {
            bulletin = Workflow.Current(s) is { } current ? PublicBulletin(current) : null,
            history = s.Bulletins.Where(b => b.Status == "PUBLICADO").OrderByDescending(b => b.End)
                .Take(30).Select(b => new { b.Id, b.Code, b.Revision, b.End, b.Type }).ToArray()
        }, ct));
        api.MapGet("/publico/boletins/{id:guid}/{format}", (Guid id, string format, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => s.Bulletins.SingleOrDefault(b => b.Id == id && b.Status == "PUBLICADO") is { } b
                ? BulletinFiles.Export(b, format) : Results.NotFound(), ct));
        api.MapGet("/publico/boletins/{id:guid}", async (Guid id, IOfficeStore store, CancellationToken ct) =>
            await store.Read<IResult>(s => s.Bulletins.SingleOrDefault(b => b.Id == id && b.Status == "PUBLICADO") is { } b
                ? Results.Ok(PublicBulletin(b)) : Results.NotFound(), ct));
        api.MapGet("/publico/municipios", (Registry registry) => registry.Towns.Where(t => t.Active).OrderBy(t => t.Name)
            .Select(t => new { t.Id, t.Name }));
        api.MapPost("/publico/inscricoes", async (PublicSubscription data, Communications contact, CancellationToken ct) =>
        {
            await contact.Subscribe(data, ct);
            return Results.Accepted(value: new { status = "RECEBIDA" });
        }).RequireRateLimiting("external");
    }

    private static object PublicBulletin(Bulletin b) => new
    {
        b.Id, b.Code, b.End, b.Revision, b.PublishedAt, b.Type, b.OwnPeriod, b.PartnerPeriod, b.IntensivePeriod,
        points = b.Points.Select(r => new { r.Point.Code, r.Point.Beach, r.Point.Municipality, r.Point.Latitude, r.Point.Longitude,
            r.Classification.Status, r.Classification.Category, r.Classification.Reason }).ToArray()
    };
}
