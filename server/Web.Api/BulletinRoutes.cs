using System.Security.Claims;
using Balneabilidade.Application;

internal static class BulletinRoutes
{
    public static void MapBulletin(this RouteGroupBuilder api)
    {
        api.MapPut("/ocorrencias", (Restriction input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.SaveRestriction(input, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            [AsParameters] PeriodQuery period, string? tipo, string? situacao, string? busca, IOfficeStore store, CancellationToken ct) =>
        {
            period.Validate();
            return store.Read(s => page.Read(s.Bulletins.Where(b => Matches(b, location, period, tipo) &&
                EndpointSupport.Contains(b.Status, situacao) && EndpointSupport.Contains($"{b.Code} {b.End:yyyy-MM-dd} {b.End:dd/MM/yyyy}", busca))
                .OrderByDescending(b => b.CreatedAt).ThenBy(b => b.Id)
                .Select(b => new BulletinSummary(b.Id, b.Code, b.End, b.Status, b.Revision, b.PublishedAt, b.Type, b.MunicipalityId,
                    b.CreatedAt, b.OwnPeriod, b.Revises, b.ReissuesDraft))), ct);
        }).RequireAuthorization("BAL_OPERAR").WithTags("Boletins");
        api.MapGet("/boletins/{id:guid}", async (Guid id, IOfficeStore store, CancellationToken ct) =>
            await store.Read<IResult>(s => s.Bulletins.SingleOrDefault(b => b.Id == id) is { } b
                ? Results.Ok(b) : Results.NotFound(), ct)).RequireAuthorization("BAL_OPERAR").Produces<Bulletin>().Produces(404);
        api.MapPost("/boletins", (BulletinRequest input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Generate(input, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins/{id:guid}/documento/{format}", (Guid id, string format, IOfficeStore store, CancellationToken ct) =>
            store.Read<IResult>(s => s.Bulletins.SingleOrDefault(b => b.Id == id) is { } b ? BulletinFiles.Export(b, format) : Results.NotFound(), ct))
            .RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins/calculo", (DateOnly? referencia, BulletinPreparation preparation, IOfficeStore store, CancellationToken ct) =>
        {
            var date = ReferenceDate(referencia);
            var window = new BulletinPeriod(date.AddDays(-34), date);
            return store.Read(s => Memory(s, date, preparation.Calculate(s, "SEMANAL", null, date, window, null, null)), ct);
        }).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins/{id:guid}/memoria", (Guid id, IOfficeStore store, CancellationToken ct) =>
            store.Read<IResult>(s => s.Bulletins.SingleOrDefault(b => b.Id == id) is { } b
                ? Results.Ok(Memory(s, b.End, b.Points)) : Results.NotFound(), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/boletins/preparacao", (DateOnly? referencia, string? categoria, [AsParameters] PageQuery page,
            [AsParameters] LocationQuery location, IOfficeStore store, CancellationToken ct) =>
        {
            var date = ReferenceDate(referencia);
            return store.Read(s =>
            {
                var codes = location.MatchingCodes(s.Points);
                return page.Read(BulletinPreparation.Inspect(s, date, categoria == "novos").Where(p => location.MatchesCode(p.Code) &&
                    (categoria != "novos" || p.NewPoint) && (categoria != "improprios" || p.UnconditionallyUnsuitable is not null) &&
                    (codes is null || codes.Contains(p.Code))));
            }, ct);
        }).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins/{id:guid}/revisao", (Guid id, BulletinReview input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Transition(id, input.Approve ? "aprovar" : "descartar", EndpointSupport.Actor(user), ct, input.Checklist)).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins/{id:guid}/encaminhamento", (Guid id, ReviewNote input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Transition(id, "corrigir", EndpointSupport.Actor(user), ct, reviewNote: input.Note)).RequireAuthorization("BAL_OPERAR");
        api.MapPost("/boletins/{id:guid}/publicacao", (Guid id, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.Transition(id, "publicar", EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_PUBLICAR");
        var publication = api.MapGroup("/boletins/{id:guid}").WithTags("Publicação");
        publication.MapPut("/checklist", (Guid id, ReviewChecklist input, PublicationControl control, ClaimsPrincipal user, CancellationToken ct) =>
            control.Review(id, input, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        publication.MapPost("/atividades", (Guid id, Activity input, PublicationControl control, ClaimsPrincipal user, CancellationToken ct) =>
            control.AddActivity(id, input.Title, input.Blocking, input.Responsible, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        publication.MapPut("/atividades/{activityId:guid}", (Guid id, Guid activityId, ActivityState input, PublicationControl control, ClaimsPrincipal user, CancellationToken ct) =>
            control.CompleteActivity(id, activityId, input.Completed, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        publication.MapPut("/programacao", (Guid id, Schedule input, PublicationControl control, ClaimsPrincipal user, CancellationToken ct) =>
            control.Schedule(id, input.At, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_PUBLICAR");
    }

    private static DateOnly ReferenceDate(DateOnly? reference)
    {
        var date = reference ?? BulletinPreparation.LastSunday(Workflow.Today);
        if (date < new DateOnly(1900, 2, 5) || date > Workflow.Today) throw new WorkflowException("Data de referência inválida.");
        return date;
    }

    private static CalculationMemory Memory(OfficeState state, DateOnly end, BulletinPoint[] points)
    {
        var origins = state.LaboratoryResults.ToLookup(r => r.Sample.Id, r => r.Origin);
        var csv = state.Batches.Where(b => b.SourceCsv is not null).SelectMany(b => b.Samples).Select(s => s.Id).ToHashSet();
        return new(end, points, points.SelectMany(p => p.Classification.Evidence).DistinctBy(s => s.Id)
            .ToDictionary(s => s.Id, s => origins[s.Id].FirstOrDefault() ?? (csv.Contains(s.Id) ? "CSV" : null)),
            points.ToDictionary(p => p.Point.Code, p => TechnicalReports.Five(p, end)));
    }

    internal static bool Matches(Bulletin bulletin, LocationQuery location, PeriodQuery period, string? type) =>
        period.Includes(bulletin.End) && EndpointSupport.Contains(bulletin.Type, type) &&
        (!location.HasFilter() || bulletin.Points.Any(row => location.Matches(row.Point)));

    private sealed record BulletinSummary(Guid Id, string Code, DateOnly End, string Status, int Revision,
        DateTimeOffset? PublishedAt, string Type, int? MunicipalityId, DateTimeOffset CreatedAt,
        BulletinPeriod? OwnPeriod, Guid? Revises, Guid? ReissuesDraft);
    private sealed record BulletinReview(bool Approve, ReviewChecklist? Checklist);
    private sealed record ReviewNote(string Note);
    private sealed record Activity(string Title, bool Blocking, string Responsible);
    private sealed record ActivityState(bool Completed);
    private sealed record Schedule(DateTimeOffset? At);
    private sealed record CalculationMemory(DateOnly End, BulletinPoint[] Points, Dictionary<string, string?> Origins, Dictionary<string, string[]> Series);
}
