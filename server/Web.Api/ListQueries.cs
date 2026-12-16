using Balneabilidade.Application;
using Balneabilidade.Domain;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

internal sealed record PageResult<T>(int Page, int PageSize, bool HasNext, T[] Items);

internal readonly struct PageQuery
{
    [FromQuery(Name = "page")]
    [Range(1, 100_000)]
    public int? Page { get; init; }
    [FromQuery(Name = "pageSize")]
    [Range(1, 100)]
    public int? PageSize { get; init; }

    public PageResult<T> Read<T>(IEnumerable<T> rows)
    {
        var page = Page ?? 1;
        var size = PageSize ?? 25;
        if (page is < 1 or > 100_000 || size is < 1 or > 100)
            throw new WorkflowException("A página deve estar entre 1 e 100000 e o tamanho entre 1 e 100.");

        var items = rows.Skip((page - 1) * size).Take(size + 1).ToArray();
        return new(page, size, items.Length > size, items.Length > size ? items[..size] : items);
    }
}

internal readonly struct LocationQuery
{
    [FromQuery(Name = "municipio")]
    public string? Municipio { get; init; }
    [FromQuery(Name = "praia")]
    public string? Praia { get; init; }
    [FromQuery(Name = "ponto")]
    public string? Ponto { get; init; }

    private bool HasGeography() => !string.IsNullOrWhiteSpace(Municipio) || !string.IsNullOrWhiteSpace(Praia);
    public bool HasFilter() => HasGeography() || !string.IsNullOrWhiteSpace(Ponto);

    public bool Matches(Point point) =>
        MatchesCode(point.Code) &&
        (int.TryParse(Municipio, out var townId) ? point.Registration?.MunicipalityId == townId : EndpointSupport.Contains(point.Municipality, Municipio)) &&
        (Guid.TryParse(Praia, out var beachId) ? point.Registration?.BeachId == beachId : EndpointSupport.Contains(point.Beach, Praia));

    public bool MatchesCode(string code) =>
        string.IsNullOrWhiteSpace(Ponto) || string.Equals(code, Ponto.Trim(), StringComparison.OrdinalIgnoreCase);

    public HashSet<string>? MatchingCodes(IEnumerable<Point> points) =>
        HasGeography() ? points.Where(Matches).Select(p => p.Code).ToHashSet(StringComparer.OrdinalIgnoreCase) : null;
}

internal readonly struct PeriodQuery
{
    private static readonly TimeZoneInfo LocalZone = TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");

    [FromQuery(Name = "de")]
    public DateOnly? De { get; init; }
    [FromQuery(Name = "ate")]
    public DateOnly? Ate { get; init; }

    public void Validate()
    {
        if (De > Ate) throw new WorkflowException("A data inicial deve ser anterior ou igual à data final.");
    }

    public bool Includes(DateOnly date) => (De is null || date >= De) && (Ate is null || date <= Ate);

    public bool Includes(DateTimeOffset date) => De is null && Ate is null ||
        Includes(DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(date, LocalZone).DateTime));

    public bool Overlaps(DateOnly start, DateOnly? end) => (De is null || end is null || end >= De) && (Ate is null || start <= Ate);
}
