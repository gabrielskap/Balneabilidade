using System.Threading.RateLimiting;
using Balneabilidade.Application;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;

internal static class SessionConfiguration
{
    public static void AddBalneabilidadeSession(this IServiceCollection services, bool development)
    {
        if (development) services.AddDataProtection().UseEphemeralDataProtectionProvider();
        services.AddAntiforgery(o =>
        {
            o.HeaderName = "X-CSRF-Token";
            o.Cookie.Name = "Balneabilidade.Csrf";
            o.Cookie.SecurePolicy = development ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        });
        services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(o =>
        {
            o.Cookie.Name = "Balneabilidade.Session";
            o.Cookie.HttpOnly = true;
            o.Cookie.SameSite = SameSiteMode.Strict;
            o.Cookie.SecurePolicy = development ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
            o.ExpireTimeSpan = TimeSpan.FromHours(2);
            o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = 401; return Task.CompletedTask; };
            o.Events.OnRedirectToAccessDenied = async c =>
            {
                var store = c.HttpContext.RequestServices.GetRequiredService<IOfficeStore>();
                await store.Write(s =>
                {
                    OfficeAudit.Record(s, EndpointSupport.Actor(c.HttpContext.User), "Acesso negado", c.Request.Path.Value ?? "/api", null, null);
                    return true;
                }, c.HttpContext.RequestAborted);
                c.Response.StatusCode = 403;
            };
        });
        services.AddAuthorization(o =>
        {
            o.AddPolicy("BAL_OPERAR", p => p.RequireClaim("func", "BAL_OPERAR"));
            o.AddPolicy("BAL_IMPORTAR", p => p.RequireClaim("func", "BAL_IMPORTAR"));
            o.AddPolicy("BAL_PUBLICAR", p => p.RequireClaim("func", "BAL_PUBLICAR"));
            o.AddPolicy("BAL_SINALIZAR", p => p.RequireClaim("func", "BAL_SINALIZAR"));
        });
        services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = 429;
            o.AddPolicy("external", ctx => RateLimitPartition.GetFixedWindowLimiter(
                ctx.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new() { PermitLimit = 12, Window = TimeSpan.FromMinutes(1) }));
        });
    }
}
