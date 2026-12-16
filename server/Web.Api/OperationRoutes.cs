using System.Security.Claims;
using Balneabilidade.Application;

internal static class OperationRoutes
{
    public static void MapOperation(this RouteGroupBuilder api)
    {
        api.MapGet("/bandeiras", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            IOfficeStore store, CancellationToken ct) =>
            store.Read(s =>
            {
                var current = Workflow.Current(s);
                var codes = location.MatchingCodes(current?.Points.Select(row => row.Point) ?? []);
                return page.Read(s.Flags.Where(f => f.BulletinId == current?.Id && location.MatchesCode(f.PointCode) &&
                    (codes is null || codes.Contains(f.PointCode))).OrderBy(f => f.PointCode));
            }, ct))
            .RequireAuthorization("BAL_SINALIZAR");
        api.MapPut("/bandeiras/{code}", (string code, FlagReport input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.UpdateFlag(code, input.Installed, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_SINALIZAR");
        api.MapGet("/consolidado/{year:int}", async (int year, [AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            Workflow flow, CancellationToken ct) => page.Read(await flow.Annual(year, ct, location.Matches)))
            .RequireAuthorization("BAL_OPERAR");
        api.MapGet("/consolidado/{year:int}/simulacao", async (int year, [AsParameters] PageQuery page,
            [AsParameters] LocationQuery location, AnnualSimulation simulation, CancellationToken ct) =>
            page.Read(await simulation.Run(year, ct, location.Matches)))
            .RequireAuthorization("BAL_OPERAR");
        api.MapGet("/auditoria", ([AsParameters] PageQuery page, string? usuario, string? funcionalidade, string? acao,
            DateTimeOffset? de, DateTimeOffset? ate, IOfficeStore store, CancellationToken ct) =>
        {
            ValidateInterval(de, ate);
            return store.Read(s => page.Read(s.Audits.Where(a => EndpointSupport.Contains(a.User, usuario) &&
                EndpointSupport.Contains(a.Function ?? a.Action, funcionalidade) && EndpointSupport.Contains(a.Action, acao) &&
                (de is null || a.At >= de) && (ate is null || a.At <= ate)).OrderByDescending(a => a.At).ThenBy(a => a.Id)), ct);
        })
            .RequireAuthorization("BAL_OPERAR");
        api.MapGet("/avisos", ([AsParameters] PageQuery page, string? assunto, DateTimeOffset? de, DateTimeOffset? ate,
            IOfficeStore store, CancellationToken ct) =>
        {
            ValidateInterval(de, ate);
            return store.Read(s => page.Read(s.Notices.Where(n => EndpointSupport.Contains(n.Subject, assunto) &&
                (de is null || n.At >= de) && (ate is null || n.At <= ate)).OrderByDescending(n => n.At).ThenBy(n => n.Id)), ct);
        }).RequireAuthorization("BAL_OPERAR");
    }

    private static void ValidateInterval(DateTimeOffset? start, DateTimeOffset? end)
    {
        if (start > end) throw new WorkflowException("A data inicial deve ser anterior ou igual à data final.");
    }

    private sealed record FlagReport(string Installed);
}
