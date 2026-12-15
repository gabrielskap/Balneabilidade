using System.Security.Claims;
using Balneabilidade.Application;

internal static class RegistryRoutes
{
    public static void MapRegistry(this RouteGroupBuilder api)
    {
        var catalogs = api.MapGroup("/cadastros").RequireAuthorization("BAL_OPERAR");
        catalogs.MapGet("/municipios", (Registry registry) => registry.Towns.OrderBy(t => t.Name));
        catalogs.MapGet("/praias", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.Beaches.OrderBy(p => p.Name).ToArray(), ct));
        catalogs.MapPost("/praias", (Beach data, Registry registry, ClaimsPrincipal user, CancellationToken ct) => registry.SaveBeach(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/praias/{id:guid}", (Guid id, Beach data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveBeach(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/laboratorios", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.Laboratories.OrderBy(l => l.Name).ToArray(), ct));
        catalogs.MapPost("/laboratorios", (Laboratory data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveLaboratory(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/laboratorios/{id:guid}", (Guid id, Laboratory data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveLaboratory(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/grupos", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.Groups.OrderBy(g => g.Description).ToArray(), ct));
        catalogs.MapPost("/grupos", (PointGroup data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveGroup(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/grupos/{id:guid}", (Guid id, PointGroup data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveGroup(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/operadores", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.FlagOperators.OrderBy(o => o.Name).ToArray(), ct));
        catalogs.MapPost("/operadores", (FlagOperator data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveOperator(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/operadores/{id:guid}", (Guid id, FlagOperator data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveOperator(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/criterios/{kind}", (string kind, IOfficeStore store, CancellationToken ct) => store.Read(s =>
            s.Rules.Where(r => r.Kind == kind).OrderBy(r => r.Indicator).ThenByDescending(r => r.Start).ToArray(), ct));
        catalogs.MapPost("/criterios/{kind}", (string kind, ClassificationRule data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.Save(kind, null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/criterios/{kind}/{id:guid}", (string kind, Guid id, ClassificationRule data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.Save(kind, id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/conversoes", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.Conversions.OrderBy(c => c.Source).ToArray(), ct));
        catalogs.MapPost("/conversoes", (UnitConversion data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.SaveConversion(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/conversoes/{id:guid}", (Guid id, UnitConversion data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.SaveConversion(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/tipos-boletim", () => Communications.Kinds);
        catalogs.MapGet("/destinatarios/{kind}", (string kind, IOfficeStore store, CancellationToken ct) => store.Read(s =>
            s.Recipients.Where(r => r.Kind == kind).OrderBy(r => r.Name).ToArray(), ct));
        catalogs.MapPost("/destinatarios/{kind}", (string kind, Recipient data, Communications contact, ClaimsPrincipal user, CancellationToken ct) =>
            contact.Save(kind, null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/destinatarios/{kind}/{id:guid}", (string kind, Guid id, Recipient data, Communications contact, ClaimsPrincipal user, CancellationToken ct) =>
            contact.Save(kind, id, data, EndpointSupport.Actor(user), ct));
        api.MapGet("/pontos", (string? busca, int? page, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => EndpointSupport.Page(s.Points.Where(p => string.IsNullOrWhiteSpace(busca) ||
                (p.Code + " " + p.Beach + " " + p.Municipality).Contains(busca, StringComparison.OrdinalIgnoreCase))
                .OrderBy(p => p.Code), page), ct)).RequireAuthorization("BAL_IMPORTAR");

        api.MapPost("/pontos", (NewMonitoringPoint data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.CreatePoint(data, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapPut("/pontos/{code}", (string code, EditMonitoringPoint data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.EditPoint(code, data, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        var memberships = api.MapGroup("/pontos/{code}/vinculos").RequireAuthorization("BAL_OPERAR");
        memberships.MapPost("", (string code, MembershipChange data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveMembership(code, null, data, EndpointSupport.Actor(user), ct));
        memberships.MapPut("/{id:guid}", (string code, Guid id, MembershipChange data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveMembership(code, id, data, EndpointSupport.Actor(user), ct));
        memberships.MapPost("/{id:guid}/encerramento", (string code, Guid id, MembershipEnd data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.CloseMembership(code, id, data.End, EndpointSupport.Actor(user), ct));
    }

    private sealed record MembershipEnd(DateOnly End);
}
