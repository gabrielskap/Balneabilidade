using Balneabilidade.Domain;

namespace Balneabilidade.Application;

public record RuleEvaluation(Guid RuleId, string Description, string Grade, string? Unit, decimal? Metric,
    int? Numerator, int? Denominator, bool? Matches, string? Note);
public record AnnualSimulationRow(string PointCode, string Frequency, RuleEvaluation[] Who, RuleEvaluation[] Annual);

public sealed class AnnualSimulation(IOfficeStore store, WhoPercentile95 who)
{
    public Task<AnnualSimulationRow[]> Run(int year, CancellationToken token, Func<Point, bool>? filter = null)
    {
        if (year < 1900 || year > Workflow.Today.Year) throw new WorkflowException("Informe um ano válido.");
        return store.Read(state =>
        {
            var reference = year == Workflow.Today.Year ? Workflow.Today : new DateOnly(year, 12, 31);
            var rules = state.Rules.Where(r => r.Start <= reference && (r.End is null || r.End >= reference)).ToLookup(r => r.Kind);
            var samples = Workflow.Approved(state).Where(s => s.CollectedOn.Year == year && s.CollectedOn <= reference)
                .ToLookup(s => s.PointCode);
            var published = state.Bulletins.Where(b => b.Type == "SEMANAL" && b.Status == "PUBLICADO" && b.End.Year == year && b.End <= reference)
                .SelectMany(b => b.Points.Where(p => p.InheritedFrom is null))
                .Where(p => p.Classification.Status is "PROPRIA" or "IMPROPRIA").ToLookup(p => p.Point.Code);
            return state.Points.Where(p => filter is null || filter(p)).OrderBy(p => p.Code).Select(point =>
            {
                var frequency = point.Registration?.Frequency ?? "SEMANAL";
                var whoEvaluations = rules["oms"].Select(rule => EvaluateWho(point, year, samples[point.Code], rule)).ToArray();
                var annual = frequency == "MENSAL"
                    ? rules["anual-mensal"].Select(rule => EvaluateMonthly(samples[point.Code], rule)).ToArray()
                    : rules["anual-semanal"].Select(rule => EvaluateWeekly(published[point.Code], rule)).ToArray();
                return new AnnualSimulationRow(point.Code, frequency, whoEvaluations, annual);
            }).ToArray();
        }, token);
    }

    private RuleEvaluation EvaluateWho(Point point, int year, IEnumerable<Sample> readings, ClassificationRule rule)
    {
        if (!point.Marine || rule.Indicator != Conama274.Enterococci)
            return Evaluation(rule, null, null, null, "A simulação de P95 é aplicável a enterococos em água marinha.");
        var selected = readings.Where(s => s.Indicator == rule.Indicator && UnitMatches(s, rule)).ToArray();
        var percentile = who.Calculate(point, year, selected).Percentile95;
        return Evaluation(rule, percentile, null, selected.Length, percentile is null ? "Série ausente ou com resultados censurados." : null);
    }

    private static RuleEvaluation EvaluateMonthly(IEnumerable<Sample> readings, ClassificationRule rule)
    {
        var samples = readings.Where(s => s.Indicator == rule.Indicator && UnitMatches(s, rule)).ToArray();
        if (samples.Length == 0 || samples.Any(Conama274.IsQualified))
            return Evaluation(rule, null, null, samples.Length, "Série ausente ou com resultados censurados.");
        var count = samples.Count(s => Compare(s.Value, rule.Sign, rule.Limit));
        return Evaluation(rule, Percentage(count, samples.Length), count, samples.Length);
    }

    private static RuleEvaluation EvaluateWeekly(IEnumerable<BulletinPoint> rows, ClassificationRule rule)
    {
        var observed = rows.Where(p => p.Point.Registration?.Frequency != "MENSAL").ToArray();
        if (observed.Length == 0) return Evaluation(rule, null, null, 0, "Sem classificação válida em boletim semanal vigente.");
        var count = observed.Count(p => LabelEquals(rule.Category, p.Classification.Status == "PROPRIA" ? "Própria" : "Imprópria") &&
            (rule.Subcategory is null || LabelEquals(rule.Subcategory, p.Classification.Category)));
        return Evaluation(rule, Percentage(count, observed.Length), count, observed.Length);
    }

    private static bool UnitMatches(Sample sample, ClassificationRule rule) =>
        string.Equals(sample.Unit.Replace(" ", ""), rule.Unit?.Replace(" ", ""), StringComparison.OrdinalIgnoreCase);
    private static bool LabelEquals(string? left, string? right) => string.Compare(left, right,
        System.Globalization.CultureInfo.GetCultureInfo("pt-BR"), System.Globalization.CompareOptions.IgnoreCase |
        System.Globalization.CompareOptions.IgnoreNonSpace) == 0;
    private static decimal Percentage(int count, int total) => 100m * count / total;
    private static RuleEvaluation Evaluation(ClassificationRule rule, decimal? metric, int? count, int? total, string? note = null)
        => new(rule.Id, rule.Description, rule.Grade!, rule.Unit, metric, count, total,
            metric is { } value ? Compare(value, rule.LowerSign, rule.LowerBound) && Compare(value, rule.UpperSign, rule.UpperBound) : null, note);

    private static bool Compare(decimal value, string? sign, decimal? limit) => sign switch
    {
        "<" => value < limit, "<=" => value <= limit, "=" => value == limit,
        ">" => value > limit, ">=" => value >= limit, _ => limit is null
    };
}
