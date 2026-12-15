using System.Text.Json;

namespace Balneabilidade.Application;

public static class OfficeAudit
{
    public static void Record(OfficeState state, string actor, string action, string entity, object? before, object? after,
        string? function = null, string? integrationResult = null)
    {
        var parts = action.Split(" · ", 2);
        state.Audits.Add(new(Guid.NewGuid(), DateTimeOffset.UtcNow, actor, parts.Length == 2 ? parts[1] : action, entity,
            before is null ? null : JsonSerializer.Serialize(before), after is null ? null : JsonSerializer.Serialize(after),
            function ?? (parts.Length == 2 ? parts[0] : null), integrationResult));
    }
}
