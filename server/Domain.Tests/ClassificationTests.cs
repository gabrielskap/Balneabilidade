using Balneabilidade.Domain;
using Xunit;

namespace Balneabilidade.Domain.Tests;

public sealed class ClassificationTests
{
    private static readonly DateOnly Reference = new(2026, 8, 16);
    private static readonly Point Site = new("ST-01", "Praia de teste", "Santos", -24, -46);

    [Fact]
    public void WeeklyUsesCollectedSamplesAsDenominatorAndKeepsTheMostRestrictiveIndicator()
    {
        Sample[] samples =
        [
            Reading(0, 25), Reading(7, 25), Reading(21, 25), Reading(28, 25),
            Reading(0, 500, indicator: Conama274.EColi)
        ];

        var result = new Conama274().Calculate(Site, Reference, samples, null, established: true);

        Assert.Equal("PROPRIA", result.Status);
        Assert.Equal("Satisfatória", result.Category);
        Assert.Equal(5, result.Evidence.Length);
    }

    [Fact]
    public void WeeklyKeepsARecentPointIndeterminateWithInsufficientCollectionDates()
    {
        var result = new Conama274().Calculate(Site, Reference, [Reading(0, 15), Reading(7, 25)], null);

        Assert.Equal("INDETERMINADA", result.Status);
        Assert.Null(result.Category);
    }

    [Theory]
    [InlineData(401, "=")]
    [InlineData(400, ">")]
    public void LatestSampleAboveTheThresholdOverridesTheInitialSeries(int value, string qualifier)
    {
        var result = new Conama274().Calculate(Site, Reference, [Reading(0, value, qualifier), Reading(7, 25)], null);

        Assert.Equal("IMPROPRIA", result.Status);
        Assert.Contains("Última amostragem", result.Reason);
    }

    [Fact]
    public void SanitaryRestrictionClassifiesEvenWithoutSamples()
    {
        var result = new Conama274().Calculate(Site, Reference, [], "Ocorrência sanitária");

        Assert.Equal("IMPROPRIA", result.Status);
        Assert.Equal("Ocorrência sanitária", result.Reason);
        Assert.Empty(result.Evidence);
    }

    [Fact]
    public void PercentileInterpolatesEligibleReadingsAndIgnoresOtherIndicators()
    {
        var result = new WhoPercentile95().Calculate(Site, Reference.Year,
            [Reading(0, 30), Reading(7, 130), Reading(7, 900, indicator: Conama274.EColi)]);

        Assert.Equal(2, result.SampleCount);
        Assert.Equal(125m, result.Percentile95);
        Assert.Equal("B", result.Grade);
    }

    [Fact]
    public void PercentilePreservesAnIndeterminateSeriesWithCensoredReading()
    {
        var result = new WhoPercentile95().Calculate(Site, Reference.Year, [Reading(0, 1, "<"), Reading(7, 25)]);

        Assert.Equal(2, result.SampleCount);
        Assert.Null(result.Percentile95);
        Assert.Null(result.Grade);
    }

    private static Sample Reading(int daysBefore, decimal value, string qualifier = "=", string indicator = Conama274.Enterococci) =>
        new($"{indicator}-{daysBefore}", Site.Code, Reference.AddDays(-daysBefore), indicator, value, qualifier, "UFC/100ML", "Laboratório de teste");
}
