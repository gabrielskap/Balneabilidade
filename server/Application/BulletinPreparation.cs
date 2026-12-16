using System.Globalization;
using Balneabilidade.Domain;

namespace Balneabilidade.Application;

public record PreparationPoint(string Code, string Beach, string Municipality, string Frequency, int SampleCount,
    bool PreviouslyPublished, PointMembership? UnconditionallyUnsuitable, bool NewPoint);
public record BulletinRequest(DateOnly? End, Guid? Revises, string? Reason, string? Type = null, int? MunicipalityId = null,
    Guid? DraftId = null, BulletinPeriod? OwnPeriod = null, BulletinPeriod? PartnerPeriod = null, BulletinPeriod? IntensivePeriod = null);

public sealed class BulletinPreparation(Conama274 conama)
{
    public const string EngineVersion = "BAL-1";

    public static Dictionary<string, string?> Origins(OfficeState state, BulletinPoint[] points)
    {
        var origins = state.LaboratoryResults.ToLookup(r => r.Sample.Id, r => r.Origin);
        var csv = state.Batches.Where(b => b.SourceCsv is not null).SelectMany(b => b.Samples).Select(s => s.Id).ToHashSet();
        return points.SelectMany(p => p.Classification.Evidence).DistinctBy(s => s.Id)
            .ToDictionary(s => s.Id, s => origins[s.Id].FirstOrDefault() ?? (csv.Contains(s.Id) ? "CSV" : null));
    }

    public static DateOnly LastSunday(DateOnly date) => date.AddDays(date.DayOfWeek == DayOfWeek.Sunday ? -7 : -(int)date.DayOfWeek);

    public static PointMembership? InGroup(Point point, IReadOnlyDictionary<Guid, PointGroup> groups, DateOnly date, string name)
        => point.Registration?.Memberships.FirstOrDefault(m => m.Start <= date && (m.End is null || m.End >= date) &&
            groups.GetValueOrDefault(m.GroupId) is { } group && group.Includes(date) && Registry.IsGroup(group, name));

    public static PreparationPoint[] Inspect(OfficeState state, DateOnly reference, bool includeUnpublished = false)
    {
        var groups = state.Groups.ToDictionary(g => g.Id);
        var samples = Workflow.Approved(state).ToLookup(s => s.PointCode);
        var previous = PublishedPoints(state);
        return state.Points.Where(p => p.Active).Select(point =>
        {
            var frequency = point.Registration?.Frequency ?? "SEMANAL";
            var start = reference.AddDays(frequency == "MENSAL" ? -7 : -34);
            var count = Sample.CountCollections(samples[point.Code].Where(s => s.CollectedOn >= start && s.CollectedOn <= reference));
            var published = previous.Contains(point.Code);
            return new PreparationPoint(point.Code, point.Beach, point.Municipality, frequency, count, published,
                InGroup(point, groups, reference, "Incondicionalmente Impróprio"), !published && (includeUnpublished || count >= 5));
        }).Where(p => p.UnconditionallyUnsuitable is not null || p.NewPoint).OrderBy(p => p.Code).ToArray();
    }

    public BulletinPoint[] Calculate(OfficeState state, string type, int? municipality, DateOnly end,
        BulletinPeriod ownPeriod, BulletinPeriod? partnerPeriod, BulletinPeriod? intensivePeriod)
    {
        var groups = state.Groups.ToDictionary(g => g.Id);
        var beaches = state.Beaches.ToDictionary(b => b.Id);
        var results = Workflow.Approved(state).ToLookup(s => s.PointCode);
        var partnerIds = SampleRecords.Current(state).Where(r => r.Origin == SampleRecords.Partner).Select(r => r.Sample.Id).ToHashSet();
        var restrictions = state.Restrictions.Where(r => r.End == end).ToDictionary(r => r.PointCode);
        var last = Workflow.Current(state);
        var inherited = last?.Points.ToDictionary(p => p.Point.Code);
        var established = PublishedPoints(state);
        var rows = new List<BulletinPoint>();
        var recalculated = 0;
        foreach (var original in state.Points.Where(p => Registry.Publishable(p, groups, end)))
        {
            var registration = original.Registration;
            var point = registration is not null && beaches.TryGetValue(registration.BeachId, out var beach)
                ? original with { Beach = beach.Name } : original;
            var unsuitable = InGroup(point, groups, end, "Incondicionalmente Impróprio");
            var convenio = InGroup(point, groups, end, "Município Conveniado") is not null;
            var intensive = InGroup(point, groups, end, "Intensificado") is not null;
            var target = type switch { "EMERGENCIAL" => unsuitable is not null,
                "CONVENIADO" => convenio && registration?.MunicipalityId == municipality, "INTENSIFICADO" => intensive, _ => true };
            if (!target)
            {
                if (inherited?.GetValueOrDefault(point.Code) is { } entry)
                    rows.Add(entry with { InheritedFrom = last!.Id });
                continue;
            }
            recalculated++;
            var isMonthly = registration?.Frequency == "MENSAL";
            var period = convenio && partnerPeriod is not null ? partnerPeriod : intensive && intensivePeriod is not null ? intensivePeriod : ownPeriod;
            var selected = results[point.Code].Where(s => (type != "CONVENIADO" || partnerIds.Contains(s.Id)) &&
                s.CollectedOn <= period.End && (isMonthly || s.CollectedOn >= period.Start)).ToArray();
            var lastCollections = isMonthly ? selected.GroupBy(s => s.CollectedOn).OrderByDescending(g => g.Key)
                .Take(5).SelectMany(g => g).ToArray() : null;
            var sanitary = restrictions.GetValueOrDefault(point.Code)?.Reason;
            var applied = new List<ClassificationRule>();
            Classification classification;
            if (unsuitable is not null)
                classification = new("IMPROPRIA", "Incondicionalmente Imprópria", unsuitable.Reason ?? "Vínculo incondicional vigente.",
                    selected.Where(s => s.CollectedOn >= period.End.AddDays(isMonthly ? -7 : -34)).ToArray(), ["BAL-REF027"]);
            else if (isMonthly)
                classification = Monthly(state.Rules, selected, period.End, sanitary, established.Contains(point.Code), applied);
            else
                classification = Weekly(state.Rules, point, selected, period.End, sanitary, established.Contains(point.Code), applied);
            rows.Add(new(point, classification, null, convenio ? "*" : intensive ? "**" : null, lastCollections,
                new(period.End.AddDays(isMonthly ? -7 : -34), period.End), applied.DistinctBy(r => r.Id).ToArray(), EngineVersion));
        }
        if (recalculated == 0) throw new WorkflowException("Nenhum ponto elegível no grupo e período selecionados.", 409);
        return rows.OrderBy(r => r.Point.Municipality).ThenBy(r => r.Point.Registration?.NorthDistance).ThenBy(r => r.Point.Beach).ToArray();
    }

    internal static HashSet<string> PublishedPoints(OfficeState state) => state.Bulletins
        .Where(b => b.PublishedAt is not null).SelectMany(b => b.Points).Select(p => p.Point.Code).ToHashSet();

    private Classification Weekly(IEnumerable<ClassificationRule> rules, Point point, Sample[] samples,
        DateOnly end, string? restriction, bool established, List<ClassificationRule> captured)
    {
        var evidence = samples.Where(s => s.CollectedOn >= end.AddDays(-34) && s.CollectedOn <= end &&
            (point.Marine || s.Indicator != Conama274.Enterococci)).OrderByDescending(s => s.CollectedOn).ToArray();
        var active = rules.Where(r => r.Kind == "legal-semanal" && r.Start <= end && (r.End is null || r.End >= end)).ToArray();
        if (active.Length == 0 || restriction is not null || evidence.Length == 0)
            return conama.Calculate(point, end, evidence, restriction, established);
        var results = new List<(int Rank, string? Category)>();
        var applied = new HashSet<string>();
        foreach (var series in evidence.GroupBy(s => (s.Indicator, s.Unit)))
        {
            var available = active.Where(r => r.Indicator == series.Key.Indicator && r.Unit == series.Key.Unit).ToArray();
            if (available.Length == 0)
            {
                var standard = conama.Calculate(point, end, series, null, established);
                results.Add((Rank(standard.Status, standard.Category), standard.Category));
                applied.Add("CONAMA 274/2000");
                continue;
            }
            foreach (var rule in available) applied.Add(RuleLabel(rule));
            captured.AddRange(available);
            var lastDate = series.First().CollectedOn;
            if (series.Where(s => s.CollectedOn == lastDate && !Conama274.IsQualified(s))
                .Any(s => available.Any(r => r.LastSample == true && SameLabel(r.Category, "Imprópria") &&
                    Compare(s.Value, r.Sign, r.Limit!.Value))))
            {
                results.Add((0, null));
                continue;
            }
            if (series.Any(Conama274.IsQualified) || !established && !Conama274.HasFiveWeeks(series, end))
            {
                results.Add((-1, null));
                continue;
            }
            var window = available.Where(r => r.LastSample == false && SameLabel(r.Category, "Própria")).ToArray();
            if (window.Length == 0)
            {
                results.Add((-1, null));
                continue;
            }
            var matching = window.Where(r => series.Count(s => Compare(s.Value, r.Sign, r.Limit!.Value)) * 100m >= r.Percent * series.Count())
                .OrderByDescending(r => Rank("PROPRIA", r.Subcategory)).FirstOrDefault();
            results.Add(matching is null ? (0, null) : (Rank("PROPRIA", matching.Subcategory), matching.Subcategory));
        }
        if (results.Any(r => r.Rank == 0))
            return new("IMPROPRIA", null, "Houve critério semanal impeditivo.", evidence, [.. applied]);
        var lowest = results.MinBy(r => r.Rank);
        return lowest.Rank < 0
            ? new("INDETERMINADA", null, "Série inicial insuficiente, leitura censurada ou padrão incompleto.", evidence, [.. applied])
            : new("PROPRIA", lowest.Category, "Critério mais restritivo na janela de cinco semanas.", evidence, [.. applied]);
    }

    private static bool SameLabel(string? value, string label) => string.Compare(value, label,
        CultureInfo.GetCultureInfo("pt-BR"), CompareOptions.IgnoreCase | CompareOptions.IgnoreNonSpace) == 0;
    private static int Rank(string status, string? category) => status switch
    {
        "IMPROPRIA" => 0,
        "PROPRIA" when SameLabel(category, "Excelente") => 3,
        "PROPRIA" when SameLabel(category, "Muito boa") => 2,
        "PROPRIA" => 1,
        _ => -1
    };
    private static string RuleLabel(ClassificationRule r) => $"{r.Description} (v{r.Version}, {r.Indicator}, {r.Unit}, {r.Sign} {r.Limit})";

    private static Classification Monthly(IEnumerable<ClassificationRule> rules, Sample[] samples, DateOnly end, string? restriction,
        bool established, List<ClassificationRule> captured)
    {
        var evidence = samples.Where(s => s.CollectedOn >= end.AddDays(-7) && s.CollectedOn <= end).OrderByDescending(s => s.CollectedOn).ToArray();
        var active = rules.Where(r => r.Kind == "legal-mensal" && r.Start <= end && (r.End is null || r.End >= end) &&
            SameLabel(r.Category, "Imprópria")).ToArray();
        var criteria = active.Select(RuleLabel).ToArray();
        if (restriction is not null) return new("IMPROPRIA", null, restriction, evidence, criteria);
        if (evidence.Length == 0) return new("INDETERMINADA", null, "Nenhuma amostra aprovada na janela mensal.", evidence);
        var readings = evidence.Select(s => (Sample: s, Rules: active.Where(r => r.Indicator == s.Indicator && r.Unit == s.Unit).ToArray())).ToArray();
        captured.AddRange(readings.SelectMany(r => r.Rules));
        if (readings.Any(item => !Conama274.IsQualified(item.Sample) &&
            item.Rules.Any(r => Compare(item.Sample.Value, r.Sign, r.Limit!.Value))))
            return new("IMPROPRIA", null, "Resultado acima do limite aplicável na janela dos oito dias.", evidence, criteria);
        if (!established && Sample.CountCollections(samples) < 5)
            return new("INDETERMINADA", null, "Ponto novo com histórico inicial insuficiente.", evidence, criteria);
        if (active.Length == 0 || readings.Any(item => item.Rules.Length == 0 || Conama274.IsQualified(item.Sample)))
            return new("INDETERMINADA", null, "Falta padrão mensal aplicável ou há leitura censurada.", evidence, criteria);
        return new("PROPRIA", "Sistematicamente Boa", "Nenhum resultado excedeu o padrão aplicável nos oito dias.", evidence, criteria);
    }

    private static bool Compare(decimal value, string? sign, decimal limit) => sign switch
    {
        "<" => value < limit, "<=" => value <= limit, "=" => value == limit,
        ">" => value > limit, ">=" => value >= limit, _ => false
    };
}
