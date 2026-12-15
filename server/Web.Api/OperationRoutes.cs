using System.Security.Claims;
using Balneabilidade.Application;

internal static class OperationRoutes
{
    public static void MapOperation(this RouteGroupBuilder api)
    {
        api.MapGet("/bandeiras", (int? page, IOfficeStore store, CancellationToken ct) =>
            store.Read(s =>
            {
                var current = Workflow.Current(s);
                return EndpointSupport.Page(s.Flags.Where(f => f.BulletinId == current?.Id).OrderBy(f => f.PointCode), page);
            }, ct))
            .RequireAuthorization("BAL_SINALIZAR");
        api.MapPut("/bandeiras/{code}", (string code, FlagReport input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.UpdateFlag(code, input.Installed, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_SINALIZAR");
        api.MapGet("/consolidado/{year:int}", (int year, Workflow flow, CancellationToken ct) => flow.Annual(year, ct))
            .RequireAuthorization("BAL_OPERAR");
        api.MapGet("/consolidado/{year:int}/simulacao", (int year, AnnualSimulation simulation, CancellationToken ct) => simulation.Run(year, ct))
            .RequireAuthorization("BAL_OPERAR");
        api.MapGet("/auditoria", (int? page, string? usuario, string? funcionalidade, string? acao, DateTimeOffset? de, DateTimeOffset? ate,
            IOfficeStore store, CancellationToken ct) =>
            store.Read(s => EndpointSupport.Page(s.Audits.Where(a => EndpointSupport.Contains(a.User, usuario) && EndpointSupport.Contains(a.Function ?? a.Action, funcionalidade) &&
                EndpointSupport.Contains(a.Action, acao) && (de is null || a.At >= de) && (ate is null || a.At <= ate)).OrderByDescending(a => a.At), page), ct))
            .RequireAuthorization("BAL_OPERAR");
        api.MapGet("/avisos", (int? page, string? assunto, DateTimeOffset? de, DateTimeOffset? ate, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => EndpointSupport.Page(s.Notices.Where(n => EndpointSupport.Contains(n.Subject, assunto) && (de is null || n.At >= de) &&
                (ate is null || n.At <= ate)).OrderByDescending(n => n.At), page), ct)).RequireAuthorization("BAL_OPERAR");
    }

    private sealed record FlagReport(string Installed);
}
