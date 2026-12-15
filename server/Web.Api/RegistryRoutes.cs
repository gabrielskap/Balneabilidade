using System.Security.Claims;
using System.Text.Json;
using Balneabilidade.Application;

internal static class RegistryRoutes
{
    public static void MapRegistry(this RouteGroupBuilder api)
    {
        var catalogs = api.MapGroup("/cadastros").RequireAuthorization("BAL_OPERAR");
        catalogs.MapGet("/municipios", (Registry registry) => registry.Towns.OrderBy(t => t.Name));
        catalogs.MapGet("/praias", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.Beaches.OrderBy(p => p.Name).ToArray(), ct));
        catalogs.MapPost("/praias", (Beach data, Registry registry, ClaimsPrincipal user, CancellationToken ct) => registry.SaveBeach(null, data, Actor(user), ct));
        catalogs.MapPut("/praias/{id:guid}", (Guid id, Beach data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveBeach(id, data, Actor(user), ct));
        catalogs.MapGet("/laboratorios", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.Laboratories.OrderBy(l => l.Name).ToArray(), ct));
        catalogs.MapPost("/laboratorios", (Laboratory data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveLaboratory(null, data, Actor(user), ct));
        catalogs.MapPut("/laboratorios/{id:guid}", (Guid id, Laboratory data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveLaboratory(id, data, Actor(user), ct));
        catalogs.MapGet("/grupos", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.Groups.OrderBy(g => g.Description).ToArray(), ct));
        catalogs.MapPost("/grupos", (PointGroup data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveGroup(null, data, Actor(user), ct));
        catalogs.MapPut("/grupos/{id:guid}", (Guid id, PointGroup data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveGroup(id, data, Actor(user), ct));
        catalogs.MapGet("/operadores", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.FlagOperators.OrderBy(o => o.Name).ToArray(), ct));
        catalogs.MapPost("/operadores", (FlagOperator data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveOperator(null, data, Actor(user), ct));
        catalogs.MapPut("/operadores/{id:guid}", (Guid id, FlagOperator data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveOperator(id, data, Actor(user), ct));
        catalogs.MapGet("/criterios/{kind}", (string kind, IOfficeStore store, CancellationToken ct) => store.Read(s =>
            s.Rules.Where(r => r.Kind == kind).OrderBy(r => r.Indicator).ThenByDescending(r => r.Start).ToArray(), ct));
        catalogs.MapPost("/criterios/{kind}", (string kind, ClassificationRule data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.Save(kind, null, data, Actor(user), ct));
        catalogs.MapPut("/criterios/{kind}/{id:guid}", (string kind, Guid id, ClassificationRule data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.Save(kind, id, data, Actor(user), ct));
        catalogs.MapGet("/conversoes", (IOfficeStore store, CancellationToken ct) => store.Read(s => s.Conversions.OrderBy(c => c.Source).ToArray(), ct));
        catalogs.MapPost("/conversoes", (UnitConversion data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.SaveConversion(null, data, Actor(user), ct));
        catalogs.MapPut("/conversoes/{id:guid}", (Guid id, UnitConversion data, Parameters parameters, ClaimsPrincipal user, CancellationToken ct) =>
            parameters.SaveConversion(id, data, Actor(user), ct));
        catalogs.MapGet("/tipos-boletim", () => Communications.Kinds);
        catalogs.MapGet("/destinatarios/{kind}", (string kind, IOfficeStore store, CancellationToken ct) => store.Read(s =>
            s.Recipients.Where(r => r.Kind == kind).OrderBy(r => r.Name).ToArray(), ct));
        catalogs.MapPost("/destinatarios/{kind}", (string kind, Recipient data, Communications contact, ClaimsPrincipal user, CancellationToken ct) =>
            contact.Save(kind, null, data, Actor(user), ct));
        catalogs.MapPut("/destinatarios/{kind}/{id:guid}", (string kind, Guid id, Recipient data, Communications contact, ClaimsPrincipal user, CancellationToken ct) =>
            contact.Save(kind, id, data, Actor(user), ct));
        api.MapGet("/publico/municipios", (Registry registry) => registry.Towns.Where(t => t.Active).OrderBy(t => t.Name)
            .Select(t => new { t.Id, t.Name }));
        api.MapPost("/publico/inscricoes", async (PublicSubscription data, Communications contact, CancellationToken ct) =>
        {
            await contact.Subscribe(data, ct);
            return Results.Accepted(value: new { status = "RECEBIDA" });
        }).RequireRateLimiting("external");

        api.MapPost("/pontos", (NewMonitoringPoint data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.CreatePoint(data, Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapPut("/pontos/{code}", (string code, EditMonitoringPoint data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.EditPoint(code, data, Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        var memberships = api.MapGroup("/pontos/{code}/vinculos").RequireAuthorization("BAL_OPERAR");
        memberships.MapPost("", (string code, MembershipChange data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveMembership(code, null, data, Actor(user), ct));
        memberships.MapPut("/{id:guid}", (string code, Guid id, MembershipChange data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.SaveMembership(code, id, data, Actor(user), ct));
        memberships.MapPost("/{id:guid}/encerramento", (string code, Guid id, MembershipEnd data, Registry registry, ClaimsPrincipal user, CancellationToken ct) =>
            registry.CloseMembership(code, id, data.End, Actor(user), ct));
    }

    private static string Actor(ClaimsPrincipal user) => user.Identity?.Name ?? throw new InvalidOperationException();

    public static IReadOnlyList<CoastalTown> LoadTowns(IConfiguration configuration, bool development)
    {
        var file = configuration["Balneabilidade:MunicipalReferenceFile"];
        if (!string.IsNullOrWhiteSpace(file))
        {
            var towns = JsonSerializer.Deserialize<CoastalTown[]>(File.ReadAllText(file), new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? [];
            if (towns.Any(t => t is null || t.Id <= 0 || string.IsNullOrWhiteSpace(t.Name) ||
                string.IsNullOrWhiteSpace(t.Abbreviation) || t.Abbreviation.Length > 10 ||
                t.Abbreviation.Any(c => !char.IsAsciiLetterOrDigit(c))) ||
                towns.Select(t => t.Id).Distinct().Count() != towns.Length ||
                towns.Select(t => t.Abbreviation).Distinct(StringComparer.OrdinalIgnoreCase).Count() != towns.Length)
                throw new InvalidDataException("A referência municipal possui identificação ou sigla inválida ou repetida.");
            return towns.Select(t => t with { Abbreviation = t.Abbreviation.ToUpperInvariant() }).ToArray();
        }
        return development ? DevelopmentTowns : [];
    }

    // Local reference values from the demonstrative prototype supplied with Balneabilidade.
    private static readonly CoastalTown[] DevelopmentTowns =
    [
        new(485, "Santos", "ST", true, true, "UGRHI-07", "Baixada Santista"),
        new(410, "Praia Grande", "PG", false, true, "UGRHI-07", "Baixada Santista"),
        new(510, "São Vicente", "SV", false, true, "UGRHI-07", "Baixada Santista"),
        new(187, "Guarujá", "GRJ", false, true, "UGRHI-07", "Baixada Santista"),
        new(63, "Bertioga", "BTG", false, true, "UGRHI-07", "Baixada Santista"),
        new(554, "Ubatuba", "UBT", false, true, "UGRHI-03", "Litoral Norte"),
        new(507, "São Sebastião", "SS", false, true, "UGRHI-03", "Litoral Norte"),
        new(204, "Ilhabela", "ILH", true, true, "UGRHI-03", "Litoral Norte"),
        new(105, "Caraguatatuba", "CRG", false, true, "UGRHI-03", "Litoral Norte"),
        new(221, "Itanhaém", "ITN", false, true, "UGRHI-07", "Baixada Santista"),
        new(311, "Mongaguá", "MNG", false, true, "UGRHI-07", "Baixada Santista"),
        new(376, "Peruíbe", "PRB", false, true, "UGRHI-11", "Ribeira de Iguape e Litoral Sul"),
        new(203, "Iguape", "IGP", false, true, "UGRHI-11", "Ribeira de Iguape e Litoral Sul"),
        new(2044, "Ilha Comprida", "IC", false, true, "UGRHI-11", "Ribeira de Iguape e Litoral Sul"),
        new(99, "Cananéia", "CNN", false, false, "UGRHI-11", "Ribeira de Iguape e Litoral Sul")
    ];
}

internal record MembershipEnd(DateOnly End);
