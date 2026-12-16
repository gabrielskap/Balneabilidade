using System.Security.Claims;

internal static class EndpointSupport
{
    public static string Actor(ClaimsPrincipal user) => user.Identity?.Name ?? throw new InvalidOperationException();
    public static bool Contains(string? value, string? term) =>
        string.IsNullOrWhiteSpace(term) || value?.Contains(term.Trim(), StringComparison.OrdinalIgnoreCase) == true;
}
