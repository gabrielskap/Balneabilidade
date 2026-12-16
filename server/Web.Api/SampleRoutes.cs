using System.Security.Claims;
using Balneabilidade.Application;
using Balneabilidade.Domain;

internal static class SampleRoutes
{
    public static void MapSampleRecords(this RouteGroupBuilder api, IConfiguration configuration)
    {
        var results = api.MapGroup("/resultados").RequireAuthorization("BAL_IMPORTAR").WithTags("Resultados");
        results.MapGet("", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location, [AsParameters] PeriodQuery period,
            string? origem, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
        {
            period.Validate();
            return store.Read(s =>
            {
                var codes = location.MatchingCodes(s.Points);
                var duplicates = user.HasClaim("func", "BAL_OPERAR")
                    ? SampleRecords.Comparisons(s).Where(SampleRecords.HasDistinctResults).SelectMany(g => g).Select(r => r.Id).ToHashSet()
                    : [];
                return page.Read(SampleRecords.Current(s).Where(r => CanRead(r, user, configuration) &&
                    Matches(r, location, period, codes) && EndpointSupport.Contains(r.Origin, origem))
                    .OrderByDescending(r => r.EnteredAt).ThenBy(r => r.Id).Select(r => View(r) with { Divergent = duplicates.Contains(r.Id) }));
            }, ct);
        });
        results.MapGet("/tipos-coleta", ([AsParameters] PageQuery page, string? busca) => page.Read(SampleRecords.CollectionTypes
            .Where(t => EndpointSupport.Contains(t.Name, busca)).OrderBy(t => t.Code)));
        results.MapGet("/laboratorios", ([AsParameters] PageQuery page, string? busca, IOfficeStore store,
            ClaimsPrincipal user, CancellationToken ct) => store.Read(s => page.Read(s.Laboratories
            .Where(l => l.Active == true && (user.HasClaim("func", "BAL_OPERAR") || LabId(configuration) == l.Id)
                && EndpointSupport.Contains(l.Name, busca)).OrderBy(l => l.Name).ThenBy(l => l.Id).Select(l => new LaboratoryOption(l.Id, l.Name))), ct));
        results.MapPost("/manual", async (ResultEntry input, SampleRecords records, ClaimsPrincipal user, CancellationToken ct) =>
            View(await records.Add(SampleRecords.Manual, input, EndpointSupport.Actor(user), null, ct))).RequireAuthorization("BAL_OPERAR");
        results.MapPost("/conveniado", async (ResultEntry input, SampleRecords records, ClaimsPrincipal user, CancellationToken ct) =>
        {
            Guid? scope = user.HasClaim("func", "BAL_OPERAR") ? null : LabId(configuration) ?? throw new WorkflowException("O laboratório da conta ainda não está vinculado.", 403);
            return View(await records.Add(SampleRecords.Partner, input, EndpointSupport.Actor(user), scope, ct));
        });
        results.MapPost("/{id:guid}/correcoes", async (Guid id, ResultCorrection input, SampleRecords records, ClaimsPrincipal user, CancellationToken ct) =>
            View(await records.Correct(id, input, EndpointSupport.Actor(user), ct))).RequireAuthorization("BAL_OPERAR");
        results.MapGet("/{id:guid}/laudos/{index:int}", (Guid id, int index, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            store.Read<IResult>(s => s.LaboratoryResults.SingleOrDefault(r => r.Id == id && CanRead(r, user, configuration)) is { } result &&
                index >= 0 && index < result.Files.Length
                ? Results.File(Convert.FromBase64String(result.Files[index].Base64), "application/pdf", result.Files[index].Name)
                : Results.NotFound(), ct)).Produces(StatusCodes.Status200OK, typeof(byte[]), "application/pdf").Produces(404);
        results.MapGet("/duplicidades", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            [AsParameters] PeriodQuery period, IOfficeStore store, CancellationToken ct) =>
        {
            period.Validate();
            return store.Read(s =>
            {
                var codes = location.MatchingCodes(s.Points);
                return page.Read(SampleRecords.Comparisons(s).Where(g => SampleRecords.HasDistinctResults(g) &&
                    g.Any(r => Matches(r, location, period, codes))).OrderByDescending(g => g.Key.CollectedAt)
                    .ThenBy(g => g.Key.PointCode).ThenBy(g => g.Key.SampleCode).ThenBy(g => g.Key.ReportCode).ThenBy(g => g.Key.Indicator)
                    .Select(g => new DuplicateView(new(g.Key.PointCode, g.Key.SampleCode, g.Key.ReportCode, g.Key.CollectedAt,
                        g.Key.Indicator), g.Select(View).ToArray(), SampleRecords.Preferred(g)?.Id)));
            }, ct);
        }).RequireAuthorization("BAL_OPERAR");
    }

    private static bool Matches(LaboratoryResult row, LocationQuery location, PeriodQuery period, HashSet<string>? codes) =>
        location.MatchesCode(row.Sample.PointCode) && (codes is null || codes.Contains(row.Sample.PointCode)) &&
        period.Includes(row.Sample.CollectedOn);

    private static Guid? LabId(IConfiguration configuration) =>
        Guid.TryParse(configuration["Balneabilidade:Local:LaboratorioId"], out var id) ? id : null;
    private static bool CanRead(LaboratoryResult result, ClaimsPrincipal user, IConfiguration configuration) =>
        user.HasClaim("func", "BAL_OPERAR") || result.Origin == SampleRecords.Partner &&
            LabId(configuration) is { } id && result.LaboratoryId == id;
    private static SampleView View(LaboratoryResult r) => new(r.Id, r.SeriesId, r.Supersedes, r.Origin, r.Sample,
        r.CollectedAt, r.EnteredAt, r.SampleCode, r.ReportCode, r.ServiceOrder, r.CollectionType,
        r.Files.Select(f => f.Name).ToArray(), r.Reason, r.SourceId, r.ReferenceSunday);

    private sealed record LaboratoryOption(Guid Id, string Name);
    private sealed record DuplicateKey(string PointCode, string SampleCode, string ReportCode, DateTimeOffset CollectedAt, string Indicator);
    private sealed record DuplicateView(DuplicateKey Key, SampleView[] Results, Guid? Selected);
    private sealed record SampleView(Guid Id, Guid SeriesId, Guid? Supersedes, string Origin, Sample Sample,
        DateTimeOffset CollectedAt, DateTimeOffset EnteredAt, string SampleCode, string ReportCode, string? ServiceOrder, int? CollectionType,
        string[] Files, string? Reason, string? SourceId, DateOnly? ReferenceSunday, bool Divergent = false);
}
