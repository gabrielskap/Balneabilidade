using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Balneabilidade.Application;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

internal static class SessionRoutes
{
    public static void MapSession(this RouteGroupBuilder api, IConfiguration configuration, bool development)
    {
        var session = api.MapGroup("/sessao").WithTags("Sessão");
        session.MapGet("", (HttpContext ctx, IAntiforgery csrf) => new SessionResponse(ctx.User.Identity?.Name,
            ctx.User.FindAll("func").Select(c => c.Value).ToArray(), csrf.GetAndStoreTokens(ctx).RequestToken, development));
        session.MapPost("", async (Login input, HttpContext ctx, IOfficeStore store, CancellationToken ct) =>
        {
            if (!development) return Results.Problem(statusCode: 503, detail: "O Autenticador CETESB precisa ser configurado.");
            var config = configuration.GetSection("Balneabilidade:Local");
            var accounts = new (string User, string? Password, string[] Permissions)[]
            {
                ("tecnico", config["TecnicoPassword"], ["BAL_OPERAR", "BAL_IMPORTAR", "BAL_PUBLICAR", "BAL_SINALIZAR"]),
                ("laboratorio", config["LaboratorioPassword"], ["BAL_IMPORTAR"]),
                ("operadora", config["OperadoraPassword"], ["BAL_SINALIZAR"])
            };
            var account = accounts.SingleOrDefault(a => a.User == input.User?.Trim().ToLowerInvariant());
            var authorized = account.Password is { Length: >= 12 } && input.Password is { Length: <= 256 } &&
                CryptographicOperations.FixedTimeEquals(SHA256.HashData(Encoding.UTF8.GetBytes(account.Password)),
                    SHA256.HashData(Encoding.UTF8.GetBytes(input.Password)));
            await store.Write(s =>
            {
                OfficeAudit.Record(s, account.User ?? "anônimo", authorized ? "Login" : "Falha de login", "Sessão", null, null);
                return true;
            }, ct);
            if (!authorized) return Results.Problem(statusCode: 401, detail: "Credenciais inválidas ou conta local desabilitada.");
            var identity = new ClaimsIdentity(new[] { new Claim(ClaimTypes.Name, account.User!) }
                .Concat(account.Permissions!.Select(p => new Claim("func", p))), CookieAuthenticationDefaults.AuthenticationScheme);
            await ctx.SignInAsync(new ClaimsPrincipal(identity));
            return Results.NoContent();
        }).RequireRateLimiting("external").Produces(204).ProducesProblem(401).ProducesProblem(503);
        session.MapPost("/sair", async (HttpContext ctx, IOfficeStore store, CancellationToken ct) =>
        {
            await store.Write(s => { OfficeAudit.Record(s, EndpointSupport.Actor(ctx.User), "Logout", "Sessão", null, null); return true; }, ct);
            await ctx.SignOutAsync();
            return TypedResults.NoContent();
        }).RequireAuthorization();
    }

    private sealed record Login(string User, string Password);
    private sealed record SessionResponse(string? User, string[] Permissions, string? CsrfToken, bool LocalLogin);
}
