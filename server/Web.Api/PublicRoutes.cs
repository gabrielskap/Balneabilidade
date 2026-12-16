using Balneabilidade.Application;

internal static class PublicRoutes
{
    public static void MapPublic(this RouteGroupBuilder api)
    {
        var portal = api.MapGroup("/publico").WithTags("Portal público");
        portal.MapGet("/boletim", (IOfficeStore store, CancellationToken ct) => store.Read(s => new PortalView(
            Workflow.Current(s) is { } current ? PublicBulletin(current) : null,
            Published(s).Take(30).Select(Summary).ToArray()), ct));
        portal.MapGet("/boletins", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            [AsParameters] PeriodQuery period, string? tipo, IOfficeStore store, CancellationToken ct) =>
        {
            period.Validate();
            return store.Read(s => page.Read(Published(s).Where(b => BulletinRoutes.Matches(b, location, period, tipo)).Select(Summary)), ct);
        });
        portal.MapGet("/boletins/{id:guid}/{format}", (Guid id, string format, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => s.Bulletins.SingleOrDefault(b => b.Id == id && b.Status == "PUBLICADO") is { } b
                ? BulletinFiles.Export(b, format, s.PublicationDocuments.GetValueOrDefault(id)) : Results.NotFound(), ct))
            .Produces(StatusCodes.Status200OK, typeof(byte[]), "application/pdf",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "text/html").Produces(404);
        portal.MapGet("/boletins/{id:guid}", async (Guid id, IOfficeStore store, CancellationToken ct) =>
            await store.Read<IResult>(s => s.Bulletins.SingleOrDefault(b => b.Id == id && b.Status == "PUBLICADO") is { } b
                ? Results.Ok(PublicBulletin(b)) : Results.NotFound(), ct)).Produces<PublicBulletinView>().Produces(404);
        portal.MapGet("/municipios", ([AsParameters] PageQuery page, string? busca, Registry registry) =>
            page.Read(registry.Towns.Where(t => t.Active && EndpointSupport.Contains(t.Name, busca)).OrderBy(t => t.Name)
                .ThenBy(t => t.Id).Select(t => new TownOption(t.Id, t.Name))));
        portal.MapPost("/inscricoes", async (PublicSubscription data, Communications contact, CancellationToken ct) =>
        {
            await contact.Subscribe(data, ct);
            return TypedResults.Accepted((string?)null, new SubscriptionReceipt("RECEBIDA"));
        }).RequireRateLimiting("external");
    }

    private static IEnumerable<Bulletin> Published(OfficeState state) => state.Bulletins.Where(b => b.Status == "PUBLICADO")
        .OrderByDescending(b => b.End).ThenByDescending(b => b.PublishedAt).ThenBy(b => b.Id);

    private static BulletinReference Summary(Bulletin b) => new(b.Id, b.Code, b.Revision, b.End, b.Type);

    private static PublicBulletinView PublicBulletin(Bulletin b) => new(b.Id, b.Code, b.End, b.Revision, b.PublishedAt,
        b.Type, b.OwnPeriod, b.PartnerPeriod, b.IntensivePeriod, b.Points.Select(r => new PublicPoint(r.Point.Code, r.Point.Beach,
            r.Point.Municipality, r.Point.Latitude, r.Point.Longitude, r.Classification.Status,
            r.Classification.Category, r.Classification.Reason)).ToArray());

    private sealed record TownOption(int Id, string Name);
    private sealed record SubscriptionReceipt(string Status);
    private sealed record PortalView(PublicBulletinView? Bulletin, BulletinReference[] History);
    private sealed record BulletinReference(Guid Id, string Code, int Revision, DateOnly End, string Type);
    private sealed record PublicBulletinView(Guid Id, string Code, DateOnly End, int Revision, DateTimeOffset? PublishedAt,
        string Type, BulletinPeriod? OwnPeriod, BulletinPeriod? PartnerPeriod, BulletinPeriod? IntensivePeriod, PublicPoint[] Points);
    private sealed record PublicPoint(string Code, string Beach, string Municipality, double Latitude, double Longitude,
        string Status, string? Category, string Reason);
}
