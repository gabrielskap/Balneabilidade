using System.Security.Claims;
using System.Text;
using Balneabilidade.Application;

internal static class ReportRoutes
{
    public static void MapReports(this RouteGroupBuilder api)
    {
        var reports = api.MapGroup("/relatorios").RequireAuthorization("BAL_OPERAR").WithTags("Relatórios");
        reports.MapGet("/anos", ([AsParameters] PageQuery page, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => page.Read(s.AnnualSnapshots.Select(a => a.Year).Distinct().OrderDescending().Select(y => y.ToString())), ct));
        reports.MapGet("/consolidado/{year:int}/versoes/{version:int}", (int year, int version, IOfficeStore store, CancellationToken ct) =>
            store.Read<IResult>(s => s.AnnualSnapshots.SingleOrDefault(a => a.Year == year && a.Version == version) is { } snapshot
                ? Results.Ok(snapshot) : Results.NotFound(), ct)).Produces<AnnualSnapshot>().Produces(404);
        reports.MapGet("/{kind}/{year:int}", async (string kind, int year, string? municipios, string? ugrhis, Guid? grupo,
            string? anos, string? origem, string? formato, int? primeiroMes, int? ultimoMes,
            [AsParameters] PageQuery page, TechnicalReports query, IOfficeStore store, CancellationToken ct) =>
        {
            var first = primeiroMes ?? 1;
            var last = ultimoMes ?? 12;
            if (first is < 1 or > 12 || last is < 1 or > 12 || first > last)
                throw new WorkflowException("Selecione um intervalo de meses válido.");
            var report = await store.Read(s => query.Read(s, kind, year, municipios, ugrhis, grupo, anos, origem, first, last), ct);
            var name = $"balneabilidade-{kind}-{year}";
            return formato switch
            {
                "csv" => Results.File(Csv([report.Columns, ..report.Rows]), "text/csv; charset=utf-8", name + ".csv"),
                "pdf" => Results.File(BulletinFiles.Pdf(["CETESB · Balneabilidade", $"Consulta {kind} · {year}"],
                    report.Rows.SelectMany(row => report.Columns.Zip(row, (label, value) => $"{label}: {value}").Append(""))), "application/pdf"),
                null => Results.Ok(new ReportView(report.Columns, page.Read(report.Rows), report.Rows.Length)),
                _ => Results.NotFound()
            };
        }).Produces<ReportView>();
        reports.MapPost("/consolidado/{year:int}", (int year, TechnicalReports query, ClaimsPrincipal user, CancellationToken ct) =>
            query.Consolidate(year, EndpointSupport.Actor(user), ct));
    }

    internal static byte[] Csv(IEnumerable<string[]> rows)
    {
        static string Cell(string value)
        {
            var prefix = value.TrimStart().FirstOrDefault();
            if (prefix is '=' or '+' or '-' or '@' || value.StartsWith('\t') || value.StartsWith('\r') || value.StartsWith('\n')) value = "'" + value;
            return "\"" + value.Replace("\"", "\"\"") + "\"";
        }
        return Encoding.UTF8.GetBytes("\uFEFF" + string.Join("\r\n", rows.Select(row => string.Join(';', row.Select(Cell)))));
    }

    private sealed record ReportView(string[] Columns, PageResult<string[]> Page, int Total);
}
