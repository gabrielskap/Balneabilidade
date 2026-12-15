using System.Security.Claims;
using Balneabilidade.Application;

internal static class BulletinRoutes
{
    public static void MapBulletin(this RouteGroupBuilder api)
    {
        api.MapPut("/ocorrencias", (Restriction input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.SaveRestriction(input, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins", (int? page, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => EndpointSupport.Page(s.Bulletins.OrderByDescending(b => b.CreatedAt)
                .Select(b => new { b.Id, b.Code, b.End, b.Status, b.Revision, b.PublishedAt, b.Type, b.MunicipalityId }), page), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins/{id:guid}", async (Guid id, IOfficeStore store, CancellationToken ct) =>
            await store.Read<IResult>(s => s.Bulletins.SingleOrDefault(b => b.Id == id) is { } b
                ? Results.Ok(b) : Results.NotFound(), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins", (BulletinRequest input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Generate(input, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins/preparacao", (DateOnly? referencia, IOfficeStore store, CancellationToken ct) =>
        {
            var date = referencia ?? BulletinPreparation.LastSunday(Workflow.Today);
            if (date < new DateOnly(1900, 2, 5) || date > Workflow.Today) throw new WorkflowException("Data de referência inválida.");
            return store.Read(s => BulletinPreparation.Inspect(s, date), ct);
        }).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins/{id:guid}/revisao", (Guid id, BulletinReview input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Transition(id, input.Approve ? "aprovar" : "descartar", EndpointSupport.Actor(user), ct, input.Checklist)).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins/{id:guid}/encaminhamento", (Guid id, ReviewNote input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Transition(id, "corrigir", EndpointSupport.Actor(user), ct, reviewNote: input.Note)).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins/{id:guid}/publicacao", (Guid id, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Transition(id, "publicar", EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_PUBLICAR");
    }

    private sealed record BulletinReview(bool Approve, ReviewChecklist? Checklist);
    private sealed record ReviewNote(string Note);
}
