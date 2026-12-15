using System.Security.Claims;

internal static class EndpointSupport
{
    public static string Actor(ClaimsPrincipal user) => user.Identity?.Name ?? throw new InvalidOperationException();
    public static bool Contains(string value, string? term) => string.IsNullOrWhiteSpace(term) || value.Contains(term.Trim(), StringComparison.OrdinalIgnoreCase);

    public static object Page<T>(IEnumerable<T> source, int? number)
    {
        const int size = 25;
        var page = Math.Clamp(number ?? 1, 1, 100_000);
        var items = source.Skip((page - 1) * size).Take(size + 1).ToArray();
        return new { page, hasNext = items.Length > size, items = items.Take(size).ToArray() };
    }
}
