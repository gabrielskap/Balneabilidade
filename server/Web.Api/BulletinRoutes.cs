using System.Security.Claims;
using Balneabilidade.Application;

internal static class BulletinRoutes
{
    public static void MapBulletin(this RouteGroupBuilder api)
    {
        api.MapPut("/ocorrencias", (Restriction input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.SaveRestriction(input, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            [AsParameters] PeriodQuery period, string? tipo, string? situacao, IOfficeStore store, CancellationToken ct) =>
        {
            period.Validate();
            return store.Read(s => page.Read(s.Bulletins.Where(b => Matches(b, location, period, tipo) &&
                EndpointSupport.Contains(b.Status, situacao)).OrderByDescending(b => b.CreatedAt).ThenBy(b => b.Id)
                .Select(b => new BulletinSummary(b.Id, b.Code, b.End, b.Status, b.Revision, b.PublishedAt, b.Type, b.MunicipalityId))), ct);
        }).RequireAuthorization("BAL_OPERAR").WithTags("Boletins");
        api.MapGet("/boletins/{id:guid}", async (Guid id, IOfficeStore store, CancellationToken ct) =>
            await store.Read<IResult>(s => s.Bulletins.SingleOrDefault(b => b.Id == id) is { } b
                ? Results.Ok(b) : Results.NotFound(), ct)).RequireAuthorization("BAL_OPERAR").Produces<Bulletin>().Produces(404);
        api.MapPost("/boletins", (BulletinRequest input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Generate(input, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins/preparacao", (DateOnly? referencia, [AsParameters] PageQuery page,
            [AsParameters] LocationQuery location, IOfficeStore store, CancellationToken ct) =>
        {
            var date = referencia ?? BulletinPreparation.LastSunday(Workflow.Today);
            if (date < new DateOnly(1900, 2, 5) || date > Workflow.Today) throw new WorkflowException("Data de referência inválida.");
            return store.Read(s =>
            {
                var codes = location.MatchingCodes(s.Points);
                return page.Read(BulletinPreparation.Inspect(s, date).Where(p => location.MatchesCode(p.Code) &&
                    (codes is null || codes.Contains(p.Code))));
            }, ct);
        }).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins/{id:guid}/revisao", (Guid id, BulletinReview input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Transition(id, input.Approve ? "aprovar" : "descartar", EndpointSupport.Actor(user), ct, input.Checklist)).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins/{id:guid}/encaminhamento", (Guid id, ReviewNote input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Transition(id, "corrigir", EndpointSupport.Actor(user), ct, reviewNote: input.Note)).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins/{id:guid}/publicacao", (Guid id, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Transition(id, "publicar", EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_PUBLICAR");
    }

    internal static bool Matches(Bulletin bulletin, LocationQuery location, PeriodQuery period, string? type) =>
        period.Includes(bulletin.End) && EndpointSupport.Contains(bulletin.Type, type) &&
        (!location.HasFilter() || bulletin.Points.Any(row => location.Matches(row.Point)));

    private sealed record BulletinSummary(Guid Id, string Code, DateOnly End, string Status, int Revision,
        DateTimeOffset? PublishedAt, string Type, int? MunicipalityId);
    private sealed record BulletinReview(bool Approve, ReviewChecklist? Checklist);
    private sealed record ReviewNote(string Note);
}
