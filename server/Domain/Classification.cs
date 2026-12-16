namespace Balneabilidade.Domain;

public record Point(string Code, string Beach, string Municipality, double Latitude,
    double Longitude, bool Active = true, bool Public = true, bool Marine = true, PointRegistration? Registration = null);
public record PointRegistration(int InfoAguasNumber, string Description, int MunicipalityId, Guid BeachId,
    string Reference, decimal NorthDistance, string Frequency, DateOnly RegisteredOn, int Sequence,
    CoordinateInput Coordinates, PointMembership[] Memberships);
public record CoordinateInput(string Kind, double? Latitude, double? Longitude, decimal? Easting, decimal? Northing, int? Zone);
public record PointMembership(Guid GroupId, DateOnly Start, string? Reason, DateOnly? End = null,
    Guid Id = default, int[]? CollectionDays = null);
public record Sample(string Id, string PointCode, DateOnly CollectedOn, string Indicator, decimal Value,
    string Qualifier, string Unit, string Laboratory, DateOnly? ReferenceSunday = null, string? CollectionKey = null)
{
    public static int CountCollections(IEnumerable<Sample> samples) => samples
        .Select(s => (s.PointCode, s.CollectedOn, s.CollectionKey)).Distinct().Count();
}
public record Classification(string Status, string? Category, string Reason, Sample[] Evidence, string[]? Criteria = null);
public record AnnualResult(string PointCode, int SampleCount, decimal? Percentile95, string? Grade);

public sealed class Conama274
{
    public const string Enterococci = "ENTEROCOCOS";
    public const string EColi = "ECOLI";
    public const string Coliforms = "COLIFORMES";
    private static readonly Dictionary<string, (decimal Excellent, decimal VeryGood, decimal Satisfactory, decimal Last)> Limits =
        new() { [Enterococci] = (25, 50, 100, 400), [EColi] = (200, 400, 800, 2000), [Coliforms] = (250, 500, 1000, 2500) };

    public static bool Recognizes(string indicator) => Limits.ContainsKey(indicator);

    public Classification Calculate(Point point, DateOnly end, IEnumerable<Sample> samples, string? sanitaryReason, bool established = false)
    {
        var start = end.AddDays(-34);
        var evidence = samples.Where(s => s.PointCode == point.Code && s.CollectedOn >= start && s.CollectedOn <= end)
            .Where(s => (point.Marine || s.Indicator != Enterococci) && Recognizes(s.Indicator))
            .OrderByDescending(s => s.CollectedOn).ThenBy(s => s.Id, StringComparer.Ordinal).ToArray();
        Classification Result(string status, string? category, string reason) => new(status, category, reason, evidence, ["CONAMA 274/2000"]);
        if (!string.IsNullOrWhiteSpace(sanitaryReason)) return Result("IMPROPRIA", null, sanitaryReason);
        if (evidence.Length == 0) return Result("INDETERMINADA", null, "Nenhuma amostra aprovada na janela.");
        var grades = new List<int>();
        foreach (var group in evidence.GroupBy(s => s.Indicator))
        {
            var readings = group.ToArray();
            var limits = Limits[group.Key];
            var lastDay = readings[0].CollectedOn;
            if (readings.TakeWhile(s => s.CollectedOn == lastDay).Any(s =>
                ((!IsQualified(s) || s.Qualifier == ">") && s.Value > limits.Last) ||
                (s.Qualifier == ">" && s.Value == limits.Last)))
                return Result("IMPROPRIA", null, "Última amostragem acima do limite para " + group.Key + ".");

            // O valor censurado permanece no histórico. A política institucional para
            // substituição numérica em séries ainda precisa de homologação.
            if (readings.Any(IsQualified) || !established && !HasFiveWeeks(readings, end))
            {
                grades.Add(-1);
                continue;
            }
            bool AtLeastEightyPercent(decimal threshold) => readings.Count(s => s.Value <= threshold) * 5 >= readings.Length * 4;
            grades.Add(AtLeastEightyPercent(limits.Excellent) ? 3 : AtLeastEightyPercent(limits.VeryGood) ? 2 :
                AtLeastEightyPercent(limits.Satisfactory) ? 1 : 0);
        }

        if (grades.Contains(0)) return Result("IMPROPRIA", null, "Menos de 80% das medições atendem ao limite satisfatório.");
        if (grades.Contains(-1)) return Result("INDETERMINADA", null, "Série inicial insuficiente ou resultado censurado.");
        var category = grades.Min() switch { 3 => "Excelente", 2 => "Muito boa", _ => "Satisfatória" };
        return Result("PROPRIA", category, "Critério mais restritivo entre os indicadores aplicáveis.");
    }

    public static bool IsQualified(Sample sample) => sample.Qualifier is "<" or ">";
    public static bool HasFiveWeeks(IEnumerable<Sample> samples, DateOnly end) =>
        samples.Select(s => (end.DayNumber - s.CollectedOn.DayNumber) / 7).Distinct().Count() >= 5;
}

public sealed class WhoPercentile95
{
    public AnnualResult Calculate(Point point, int year, IEnumerable<Sample> samples)
    {
        var selected = samples.Where(s => point.Marine && s.PointCode == point.Code &&
            s.CollectedOn.Year == year && s.Indicator == Conama274.Enterococci).ToArray();
        if (selected.Length == 0 || selected.Any(Conama274.IsQualified))
            return new(point.Code, selected.Length, null, null);
        var values = selected.Select(s => s.Value).Order().ToArray();
        var index = 0.95m * (values.Length - 1);
        var lower = (int)index;
        var p95 = values[lower] + (values[(int)Math.Ceiling(index)] - values[lower]) * (index - lower);
        return new(point.Code, values.Length, p95, p95 <= 40 ? "A" : p95 <= 200 ? "B" : p95 <= 500 ? "C" : "D");
    }
}
