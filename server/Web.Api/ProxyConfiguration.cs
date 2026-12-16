using System.Net;
using Microsoft.AspNetCore.HttpOverrides;

internal static class ProxyConfiguration
{
    public static void UseConfiguredProxy(this WebApplication app)
    {
        var addresses = app.Configuration.GetSection("Balneabilidade:Proxy:KnownProxies").Get<string[]>() ?? [];
        if (addresses.Length == 0) return;

        var options = new ForwardedHeadersOptions
        {
            ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto,
            ForwardLimit = 1,
            RequireHeaderSymmetry = true
        };
        options.KnownNetworks.Clear();
        options.KnownProxies.Clear();
        foreach (var address in addresses)
        {
            if (!IPAddress.TryParse(address, out var proxy))
                throw new InvalidOperationException("Balneabilidade:Proxy:KnownProxies deve conter endereços IP válidos.");
            options.KnownProxies.Add(proxy);
        }
        app.UseForwardedHeaders(options);
    }
}
