using System.Security.Claims;
using Balneabilidade.Application;
using Balneabilidade.Domain;

internal static class RegistryRoutes
{
    public static void MapRegistry(this RouteGroupBuilder api)
    {
        var catalogs = api.MapGroup("/cadastros").RequireAuthorization("BAL_OPERAR").WithTags("Cadastros");
        catalogs.MapGet("/municipios", ([AsParameters] PageQuery page, string? busca, Registry registry) =>
            page.Read(registry.Towns.Where(t => EndpointSupport.Contains(t.Name + " " + t.Abbreviation + " " + t.UgrhiName, busca))
                .OrderBy(t => t.Name).ThenBy(t => t.Id)));
        catalogs.MapGet("/praias", ([AsParameters] PageQuery page, string? busca, int? municipio, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => page.Read(s.Beaches.Where(p => EndpointSupport.Contains(p.Name + " " + p.Abbreviation, busca)
                && (municipio is null || p.MunicipalityIds.Contains(municipio.Value))).OrderBy(p => p.Name).ThenBy(p => p.Id)), ct));
        catalogs.MapPost("/praias", (Beach data, Registry registry, ClaimsPrincipal user, CancellationToken ct) => registry.SaveBeach(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/praias/{id:guid}", (Guid id, Beach data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveBeach(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/laboratorios", ([AsParameters] PageQuery page, string? busca, int? municipio, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => page.Read(s.Laboratories.Where(l => EndpointSupport.Contains(l.Name + " " + l.Email, busca)
                && (municipio is null || l.MunicipalityId == municipio)).OrderBy(l => l.Name).ThenBy(l => l.Id)), ct));
        catalogs.MapPost("/laboratorios", (Laboratory data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveLaboratory(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/laboratorios/{id:guid}", (Guid id, Laboratory data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveLaboratory(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/grupos", ([AsParameters] PageQuery page, [AsParameters] PeriodQuery period,
            string? busca, IOfficeStore store, CancellationToken ct) =>
        {
            period.Validate();
            return store.Read(s =>
            {
                var today = Workflow.Today;
                var counts = s.Points.Where(p => p.Active).SelectMany(p => (p.Registration?.Memberships ?? [])
                    .Where(m => m.Start <= today && (m.End is null || m.End >= today)).Select(m => m.GroupId).Distinct())
                    .ToLookup(id => id);
                return page.Read(s.Groups.Where(g => EndpointSupport.Contains(g.Description, busca) && period.Overlaps(g.Start, g.End))
                    .OrderBy(g => g.Description).ThenBy(g => g.Id).Select(g => new
                    {
                        g.Id, g.Description, g.Publish, g.SundayFromAutoLab, g.Exclusive, g.Reason, g.Start, g.End,
                        PointCount = g.Includes(today) ? counts[g.Id].Count() : 0
                    }));
            }, ct);
        });
        catalogs.MapPost("/grupos", (PointGroup data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveGroup(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/grupos/{id:guid}", (Guid id, PointGroup data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveGroup(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/operadores", ([AsParameters] PageQuery page, string? busca, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => page.Read(s.FlagOperators.Where(o => EndpointSupport.Contains(o.Name, busca)
                || o.Emails.Any(email => EndpointSupport.Contains(email, busca))).OrderBy(o => o.Name).ThenBy(o => o.Id)), ct));
        catalogs.MapPost("/operadores", (FlagOperator data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveOperator(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/operadores/{id:guid}", (Guid id, FlagOperator data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveOperator(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/criterios/{kind}", (string kind, [AsParameters] PageQuery page, [AsParameters] PeriodQuery period,
            string? busca, IOfficeStore store, CancellationToken ct) =>
        {
            period.Validate();
            return store.Read(s => page.Read(s.Rules.Where(r => (r.Kind == kind ||
                (kind == "legal" || kind == "anual") && r.Kind.StartsWith(kind + "-", StringComparison.Ordinal)) &&
                period.Overlaps(r.Start, r.End) &&
                EndpointSupport.Contains(string.Join(" ", r.Description, r.Indicator, r.Category, r.Subcategory, r.Grade), busca))
                .OrderByDescending(r => r.Kind).ThenBy(r => r.Indicator).ThenByDescending(r => r.Start).ThenBy(r => r.Id)), ct);
        });
        catalogs.MapPost("/criterios/{kind}", (string kind, ClassificationRule data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.Save(kind, null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/criterios/{kind}/{id:guid}", (string kind, Guid id, ClassificationRule data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.Save(kind, id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPost("/criterios/{kind}/{id:guid}/versoes", (string kind, Guid id, ClassificationRule data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.Version(kind, id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/conversoes", ([AsParameters] PageQuery page, string? busca, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => page.Read(s.Conversions.Where(c => EndpointSupport.Contains(string.Join(" ", c.Source, c.Destination, c.Description), busca))
                .OrderBy(c => c.Source).ThenBy(c => c.Id)), ct));
        catalogs.MapPost("/conversoes", (UnitConversion data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.SaveConversion(null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/conversoes/{id:guid}", (Guid id, UnitConversion data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.SaveConversion(id, data, EndpointSupport.Actor(user), ct));
        catalogs.MapGet("/tipos-boletim", ([AsParameters] PageQuery page, string? busca) => page.Read(Communications.Kinds
            .Where(k => EndpointSupport.Contains(k.Code + " " + k.Name, busca)).OrderBy(k => k.Code)));
        catalogs.MapGet("/destinatarios/{kind}", (string kind, [AsParameters] PageQuery page, string? busca,
            int? municipio, Registry registry, IOfficeStore store, CancellationToken ct) => store.Read(s => page.Read(s.Recipients
            .Where(r => r.Kind == kind && (municipio is null || r.MunicipalityId == municipio) &&
                EndpointSupport.Contains(string.Join(" ", r.Name, r.Email, r.Organisation,
                    registry.Towns.FirstOrDefault(t => t.Id == r.MunicipalityId)?.Name), busca)).OrderBy(r => r.Name).ThenBy(r => r.Id)), ct));
        catalogs.MapPost("/destinatarios/{kind}", (string kind, Recipient data, Communications contact, ClaimsPrincipal user, CancellationToken ct) =>
            contact.Save(kind, null, data, EndpointSupport.Actor(user), ct));
        catalogs.MapPut("/destinatarios/{kind}/{id:guid}", (string kind, Guid id, Recipient data, Communications contact, ClaimsPrincipal user, CancellationToken ct) =>
            contact.Save(kind, id, data, EndpointSupport.Actor(user), ct));
        api.MapGet("/pontos", (string? busca, string? classificacao, [AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            IOfficeStore store, CancellationToken ct) => store.Read(s =>
            {
                var classes = classificacao is null ? null : Workflow.Current(s)?.Points.ToDictionary(p => p.Point.Code, p => p.Classification.Status) ?? [];
                return page.Read(s.Points.Where(p => location.Matches(p) && (classes is null ||
                    (classes.GetValueOrDefault(p.Code) ?? "INDETERMINADA") == classificacao) &&
                    EndpointSupport.Contains(p.Code + " " + p.Beach + " " + p.Municipality, busca)).OrderBy(p => p.Code));
            }, ct))
            .RequireAuthorization("BAL_IMPORTAR").WithTags("Pontos");

        api.MapPost("/pontos", (NewMonitoringPoint data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.CreatePoint(data, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapPut("/pontos/{code}", (string code, EditMonitoringPoint data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.EditPoint(code, data, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/vinculos", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location, IOfficeStore store, CancellationToken ct) =>
            store.Read(s =>
            {
                var names = s.Groups.ToDictionary(g => g.Id, g => g.Description);
                return page.Read(s.Points.Where(p => location.Matches(p)).OrderBy(p => p.Code)
                    .SelectMany(p => (p.Registration?.Memberships ?? []).OrderByDescending(m => m.Start).ThenBy(m => m.Id)
                        .Select(m => new MembershipView(p.Code, names.GetValueOrDefault(m.GroupId) ?? "Grupo não localizado", m))));
            }, ct)).RequireAuthorization("BAL_OPERAR").WithTags("Pontos");
        var memberships = api.MapGroup("/pontos/{code}/vinculos").RequireAuthorization("BAL_OPERAR");
        memberships.MapPost("", (string code, MembershipChange data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveMembership(code, null, data, EndpointSupport.Actor(user), ct));
        memberships.MapPut("/{id:guid}", (string code, Guid id, MembershipChange data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveMembership(code, id, data, EndpointSupport.Actor(user), ct));
        memberships.MapPost("/{id:guid}/encerramento", (string code, Guid id, MembershipEnd data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.CloseMembership(code, id, data.End, EndpointSupport.Actor(user), ct));
    }

    private sealed record MembershipEnd(DateOnly End);
    private sealed record MembershipView(string PointCode, string Group, PointMembership Membership);
}
