using System.Globalization;
using Balneabilidade.Domain;

namespace Balneabilidade.Application;

public record AnnualSnapshot(Guid Id, int Year, int Version, DateTimeOffset At, string Actor, int Points,
    int Samples, int Suitable, int Unsuitable, AnnualPointSnapshot[]? PointDetails = null, AnnualAreaSnapshot[]? Areas = null,
    AnnualSource[]? Sources = null);
public record AnnualPointSnapshot(string Code, string Beach, string Municipality, string Basin, int Collections,
    int Suitable, int Unsuitable, int Indeterminate, string[] SampleIds);
public record AnnualAreaSnapshot(string Level, string Name, int Points, int Collections, int Suitable, int Unsuitable, int Indeterminate);
public record AnnualSource(Guid BulletinId, string Code, int Version, DateOnly End, string PointCode, string Status,
    string? Category, Guid? InheritedFrom, string? EngineVersion, string[] Criteria, ClassificationRule[]? CriteriaSnapshot);
public record TechnicalReport(string[] Columns, string[][] Rows);

public sealed class TechnicalReports(IOfficeStore store, IReadOnlyList<CoastalTown> towns, WhoPercentile95 who)
{
    private static readonly CultureInfo Culture = CultureInfo.GetCultureInfo("pt-BR");

    public Task<AnnualSnapshot> Consolidate(int year, string actor, CancellationToken token)
    {
        ValidateYear(year);
        return store.Write(state =>
        {
            var versions = state.AnnualSnapshots.Where(item => item.Year == year).ToArray();
            if (versions.Length > 0 && state.AnnualSnapshots.Any(item => item.Year > year))
                throw new WorkflowException("Somente o último ano consolidado pode ser reemitido.", 409);
            var samples = Workflow.Approved(state).Where(item => item.CollectedOn.Year == year).ToArray();
            var published = Publications(state, year).Where(item => item.Type == "SEMANAL")
                .SelectMany(b => b.Points.Select(p => (Bulletin: b, Row: p))).ToArray();
            if (samples.Length == 0 && published.Length == 0) throw new WorkflowException("Não há dados para consolidar neste ano.", 409);
            var publications = published.ToLookup(p => p.Row.Point.Code);
            var readings = samples.ToLookup(s => s.PointCode);
            var codes = readings.Select(g => g.Key).Concat(publications.Select(g => g.Key)).Distinct().Order();
            var pointDetails = codes.Select(code =>
            {
                var rows = publications[code];
                var point = rows.LastOrDefault().Row?.Point ?? state.Points.FirstOrDefault(p => p.Code == code);
                var basin = towns.FirstOrDefault(t => t.Id == point?.Registration?.MunicipalityId || t.Name == point?.Municipality)?.UgrhiName;
                return new AnnualPointSnapshot(code, point?.Beach ?? "—", point?.Municipality ?? "—", basin ?? "—",
                    Sample.CountCollections(readings[code]), rows.Count(p => p.Row.Classification.Status == "PROPRIA"),
                    rows.Count(p => p.Row.Classification.Status == "IMPROPRIA"), rows.Count(p => p.Row.Classification.Status == "INDETERMINADA"),
                    readings[code].Select(s => s.Id).Distinct().Order().ToArray());
            }).ToArray();
            var areas = pointDetails.SelectMany(p => new[] { (Level: "Litoral", Name: "Litoral", Point: p),
                (Level: "UGRHI", Name: p.Basin, Point: p), (Level: "Município", Name: p.Municipality, Point: p) })
                .GroupBy(r => (r.Level, r.Name))
                .Select(g => new AnnualAreaSnapshot(g.Key.Level, g.Key.Name, g.Count(), g.Sum(r => r.Point.Collections),
                    g.Sum(r => r.Point.Suitable), g.Sum(r => r.Point.Unsuitable), g.Sum(r => r.Point.Indeterminate))).ToArray();
            var sources = published.Select(p => new AnnualSource(p.Bulletin.Id, p.Bulletin.Code, p.Bulletin.Revision, p.Bulletin.End,
                p.Row.Point.Code, p.Row.Classification.Status, p.Row.Classification.Category, p.Row.InheritedFrom,
                p.Row.EngineVersion, p.Row.Classification.Criteria ?? [], p.Row.CriteriaSnapshot)).ToArray();
            var next = new AnnualSnapshot(Guid.NewGuid(), year, versions.Length + 1, DateTimeOffset.UtcNow, actor,
                pointDetails.Length, pointDetails.Sum(p => p.Collections), pointDetails.Sum(p => p.Suitable), pointDetails.Sum(p => p.Unsuitable),
                pointDetails, areas, sources);
            state.AnnualSnapshots.Add(next);
            OfficeAudit.Record(state, actor, "Consolidar ano", year.ToString(), versions.LastOrDefault()?.Id,
                new { next.Id, next.Version, next.Points, next.Samples, next.Suitable, next.Unsuitable });
            return next;
        }, token);
    }

    public TechnicalReport Read(OfficeState state, string kind, int year, string? municipalityIds, string? watershedCodes,
        Guid? group, string? years, string? origin, int firstMonth, int lastMonth)
    {
        ValidateYear(year);
        var townIds = Split(municipalityIds);
        var basins = Split(watershedCodes);
        var until = new DateOnly(year, 12, 31);
        var from = new DateOnly(year, 1, 1);
        var published = Publications(state, year);
        var publishedPoints = published.SelectMany(b => b.Points).Select(p => p.Point).ToArray();
        CoastalTown? Town(Point point) => towns.FirstOrDefault(t => t.Id == point.Registration?.MunicipalityId || t.Name == point.Municipality);
        string Basin(Point p) => Town(p)?.UgrhiName ?? "—";
        var points = state.Points.Concat(publishedPoints).DistinctBy(p => p.Code)
            .Where(p => (townIds.Count == 0 || townIds.Contains(Town(p)?.Id.ToString() ?? "")) &&
                (basins.Count == 0 || basins.Contains(Town(p)?.UgrhiCode ?? "")) &&
                (group is null || p.Registration?.Memberships.Any(m => m.GroupId == group && m.Start <= until && (m.End is null || m.End >= from)) == true))
            .OrderBy(Basin).ThenBy(p => p.Municipality).ThenBy(p => p.Registration?.NorthDistance).ThenBy(p => p.Code).ToArray();
        var codes = points.Select(p => p.Code).ToHashSet();
        var order = points.Select((p, index) => (p.Code, index)).ToDictionary(p => p.Code, p => p.index);
        var pointLookup = points.ToDictionary(p => p.Code);
        var groups = state.Groups.ToDictionary(g => g.Id);
        var snapshotYears = Split(years);
        var publishedCodes = publishedPoints.Select(p => p.Code).ToHashSet();
        var samples = Workflow.Approved(state).Where(s => s.CollectedOn.Year == year && codes.Contains(s.PointCode)).ToLookup(s => s.PointCode);
        var results = published.SelectMany(b => b.Points.Select(p => (Date: b.End, b.Type, Row: p)))
            .Where(p => codes.Contains(p.Row.Point.Code)).ToLookup(p => p.Row.Point.Code);
        var months = Enumerable.Range(firstMonth, lastMonth - firstMonth + 1).ToArray();
        string[] monthColumns = ["Ponto / Periodicidade", "UGRHI / Município", .. months.Select(m => new DateOnly(year, m, 1).ToString("MMM/yy", Culture).ToUpper(Culture))];
        int Count(Point p, string status) => results[p.Code].Where(r => r.Type == "SEMANAL").Count(r => r.Row.Classification.Status == status);
        var snapshots = state.AnnualSnapshots.OrderByDescending(a => a.Year).ThenByDescending(a => a.Version);
        return kind switch
        {
            "mensal" => new(monthColumns, points.Select(p => new[] { PointLabel(p), Basin(p) + " · " + p.Municipality }
                .Concat(months.Select(m => Values(samples[p.Code].Where(s => s.CollectedOn.Month == m).GroupBy(s => s.Indicator)
                    .Select(g => g.OrderByDescending(s => s.CollectedOn).ThenBy(s => s.Id).First())))).ToArray()).ToArray()),
            "publico" or "anual-mensal" => new(monthColumns, points.Where(p => publishedCodes.Contains(p.Code)).Select(p => new[] { PointLabel(p), Basin(p) + " · " + p.Municipality }
                .Concat(months.Select(m => results[p.Code].LastOrDefault(r => r.Date.Month == m).Row?.Classification.Status ?? "—")).ToArray()).ToArray()),
            "anual-semanal" => new(["Ponto", "Município", "Próprias", "Impróprias", "% própria"],
                points.Select(p => new[] { PointLabel(p), p.Municipality, Count(p, "PROPRIA").ToString(), Count(p, "IMPROPRIA").ToString(),
                    Percentage(Count(p, "PROPRIA"), Count(p, "IMPROPRIA")) }).ToArray()),
            "area" => new(["Abrangência", "Próprias", "Impróprias", "% própria"], points
                .SelectMany(p => new[] { (Name: "Litoral", Point: p), (Name: "UGRHI · " + Basin(p), Point: p), (Name: "Município · " + p.Municipality, Point: p) })
                .GroupBy(p => p.Name).Select(g =>
                {
                    var good = g.Sum(p => Count(p.Point, "PROPRIA"));
                    var bad = g.Sum(p => Count(p.Point, "IMPROPRIA"));
                    return new[] { g.Key, good.ToString(), bad.ToString(), Percentage(good, bad) };
                }).ToArray()),
            "cientifico" or "anual-oms" or "anual-geometrica" => new(
                kind == "anual-geometrica" ? ["Ponto", "Município", "Amostras", "Média geométrica"] :
                kind == "anual-oms" ? ["Ponto", "Município", "Amostras", "P95 de enterococos", "Faixa de referência"] :
                ["Ponto", "Município", "Amostras", "P95 de enterococos", "Faixa de referência", "Média geométrica"],
                points.Select<Point, string[]>(p =>
                {
                    var annual = who.Calculate(p, year, samples[p.Code]);
                    var series = samples[p.Code].Where(s => s.Indicator == "ENTEROCOCOS").ToArray();
                    var mixedUnits = series.Select(s => s.Unit).Distinct().Skip(1).Any();
                    var geom = series.Length == 0 || mixedUnits ||
                        series.Any(s => s.Value <= 0 || s.Qualifier != "=")
                        ? "—" : Math.Exp(series.Average(s => Math.Log((double)s.Value))).ToString("N2", Culture) + " " + series[0].Unit;
                    string[] common = [PointLabel(p), p.Municipality, annual.SampleCount.ToString()];
                    if (kind == "anual-geometrica") return [.. common, geom];
                    string[] oms = [.. common, mixedUnits ? "—" : annual.Percentile95?.ToString("N2", Culture) ?? "—",
                        mixedUnits ? "—" : annual.Grade ?? "—"];
                    return kind == "anual-oms" ? oms : [.. oms, geom];
                }).ToArray()),
            "cadastro" => new(["Código", "Município / Praia", "Coordenadas (SIRGAS 2000)", "Situação"], points
                .Where(p => publishedCodes.Contains(p.Code) || (p.Registration?.RegisteredOn ?? from) <= until && p.Active)
                .Select(p => new[] { p.Code, p.Municipality + " / " + p.Beach,
                    p.Latitude.ToString("F6", Culture) + " / " + p.Longitude.ToString("F6", Culture), p.Active ? "Ativo" : "Inativo · publicado no ano" }).ToArray()),
            "vinculos" => new(["Ponto", "Grupo", "Início", "Motivo"], points.SelectMany(p =>
                (p.Registration?.Memberships ?? []).Where(m => m.End is null && m.Start <= until && (group is null || m.GroupId == group))
                    .Select(m => new[] { p.Code, state.Groups.FirstOrDefault(g => g.Id == m.GroupId)?.Description ?? "—",
                        m.Start.ToString("dd/MM/yyyy"), m.Reason ?? "—" })).ToArray()),
            "origem" or "autolab" or "especial" => new(["Amostra / Ponto", "Coleta", "Origem", "Parâmetro / Resultado", "Laudo"],
                SampleRecords.Current(state).Where(r => codes.Contains(r.Sample.PointCode) && r.Sample.CollectedOn.Year == year &&
                    (origin is null || r.Origin == origin) && (kind == "origem" || r.Origin == SampleRecords.AutoLab) &&
                    (kind != "especial" || BulletinPreparation.InGroup(pointLookup[r.Sample.PointCode], groups, r.Sample.CollectedOn, "Especial") is not null))
                    .OrderBy(r => order[r.Sample.PointCode]).ThenByDescending(r => r.CollectedAt)
                    .Select(r => new[] { r.SampleCode + " (" + r.Sample.PointCode + ")", LocalTime(r.CollectedAt), r.Origin,
                        r.Sample.Indicator + " · " + Values([r.Sample]), r.ReportCode }).ToArray()),
            "cinco" => new(["Ponto", "Periodicidade", "Referência", "S1", "S2", "S3", "S4", "S5 (Última)", "Classificação"], points
                .Where(p => results[p.Code].Any()).Select<Point, string[]>(p =>
                {
                    var latest = results[p.Code].Last();
                    return [p.Code, Frequency(latest.Row.Point), latest.Date.ToString("dd/MM/yyyy"), .. Five(latest.Row, latest.Date), latest.Row.Classification.Status];
                }).ToArray()),
            "consolidado" => new(["Ano", "Versão", "Data / Solicitante", "Pontos / Coletas", "Situação"], snapshots.Select(a =>
                new[] { a.Year.ToString(), a.Version.ToString(), LocalTime(a.At) + " · " + a.Actor, $"{a.Points} / {a.Samples}",
                    state.AnnualSnapshots.Any(s => s.Year == a.Year && s.Version > a.Version) ? "Histórico" : "Atual" }).ToArray()),
            "plurianual" => new(["Ano", "Origem", "% próprias", "Abrangência"], snapshots.DistinctBy(a => a.Year)
                .Where(a => snapshotYears.Count == 0 || snapshotYears.Contains(a.Year.ToString()))
                .Select(a => new[] { a.Year.ToString(), "Consolidado local", Percentage(a.Suitable, a.Unsuitable), "Total do ano consolidado" }).ToArray()),
            _ => throw new WorkflowException("Consulta não encontrada.", 404)
        };
    }

    public static string[] Five(BulletinPoint point, DateOnly reference)
    {
        if (Frequency(point.Point) == "MENSAL")
        {
            var results = (point.FiveSamples ?? point.Classification.Evidence).GroupBy(s => s.CollectedOn)
                .OrderByDescending(g => g.Key).Take(5).Reverse().Select(Values).ToArray();
            return [..Enumerable.Repeat("—", 5 - results.Length), ..results];
        }
        var end = point.CalculatedPeriod?.End ?? reference;
        return Enumerable.Range(0, 5).Select(i =>
        {
            var through = end.AddDays(-7 * (4 - i));
            return Values(point.Classification.Evidence.Where(s => s.CollectedOn >= through.AddDays(-6) && s.CollectedOn <= through));
        }).ToArray();
    }

    private static Bulletin[] Publications(OfficeState state, int year) => state.Bulletins.Where(b => b.Status == "PUBLICADO" && b.End.Year == year)
        .OrderBy(b => b.End).ThenBy(b => b.PublishedAt).ThenBy(b => b.Id).ToArray();
    private static void ValidateYear(int year)
    {
        if (year < 1900 || year > Workflow.Today.Year) throw new WorkflowException("Informe um ano válido.");
    }
    private static HashSet<string> Split(string? value) => (value ?? "").Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries).ToHashSet();
    public static string Frequency(Point point) => point.Registration?.Frequency == "MENSAL" ? "Mensal" : "Semanal";
    private static string PointLabel(Point p) => $"{p.Code} · {p.Beach} ({Frequency(p)})";
    private static string Values(IEnumerable<Sample> samples) => string.Join(" / ", samples.Select(s =>
        $"{(s.Qualifier == "=" ? "" : s.Qualifier)}{s.Value.ToString(Culture)} {s.Unit}").DefaultIfEmpty("—"));
    private static string Percentage(int good, int bad) => good + bad == 0 ? "—" : ((decimal)good / (good + bad)).ToString("P1", Culture);
    private static string LocalTime(DateTimeOffset at) => at.ToOffset(TimeSpan.FromHours(-3)).ToString("dd/MM/yyyy HH:mm");
}
