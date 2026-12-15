using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using Balneabilidade.Application;
using Balneabilidade.Domain;
using Balneabilidade.Infrastructure;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;

var builder = WebApplication.CreateBuilder(args);
var development = builder.Environment.IsDevelopment();
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 1_500_000);
builder.Services.AddProblemDetails();
if (development) builder.Services.AddDataProtection().UseEphemeralDataProtectionProvider();
builder.Services.AddSingleton<IOfficeStore>(_ => new FileOfficeStore(
    builder.Configuration["Balneabilidade:DataFile"] ?? Path.Combine(builder.Environment.ContentRootPath, "App_Data", "balneabilidade.json")));
builder.Services.AddSingleton<Conama274>();
builder.Services.AddSingleton<WhoPercentile95>();
builder.Services.AddScoped<Workflow>();
builder.Services.AddScoped<BulletinPreparation>();
builder.Services.AddSingleton(RegistryRoutes.LoadTowns(builder.Configuration, development));
builder.Services.AddScoped<Registry>();
builder.Services.AddScoped<Parameters>();
builder.Services.AddScoped<Communications>();
builder.Services.AddScoped<SampleRecords>();
builder.Services.AddScoped<AnnualSimulation>();
builder.Services.AddScoped<AutoLabFile>();
builder.Services.AddAntiforgery(o =>
{
    o.HeaderName = "X-CSRF-Token";
    o.Cookie.Name = "Balneabilidade.Csrf";
    o.Cookie.SecurePolicy = development ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
});
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(o =>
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
            Workflow.Record(s, Actor(c.HttpContext.User), "Acesso negado", c.Request.Path.Value ?? "/api", null, null);
            return true;
        }, c.HttpContext.RequestAborted);
        c.Response.StatusCode = 403;
    };
});
builder.Services.AddAuthorization(o =>
{
    o.AddPolicy("BAL_OPERAR", p => p.RequireClaim("func", "BAL_OPERAR"));
    o.AddPolicy("BAL_IMPORTAR", p => p.RequireClaim("func", "BAL_IMPORTAR"));
    o.AddPolicy("BAL_PUBLICAR", p => p.RequireClaim("func", "BAL_PUBLICAR"));
    o.AddPolicy("BAL_SINALIZAR", p => p.RequireClaim("func", "BAL_SINALIZAR"));
});
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("external", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new() { PermitLimit = 12, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();
// Acquire the local single-writer lock at startup.
_ = app.Services.GetRequiredService<IOfficeStore>();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.Use(async (ctx, next) =>
{
    if (!ctx.Request.Path.StartsWithSegments("/api")) { await next(ctx); return; }
    ctx.Response.Headers.CacheControl = "no-store";
    try
    {
        if (HttpMethods.IsPost(ctx.Request.Method) || HttpMethods.IsPut(ctx.Request.Method))
            await ctx.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(ctx);
        await next(ctx);
    }
    catch (AntiforgeryValidationException)
    {
        await Results.Problem(statusCode: 400, detail: "Sessão de formulário inválida. Recarregue a página.").ExecuteAsync(ctx);
    }
    catch (WorkflowException ex)
    {
        await Results.Problem(statusCode: ex.Status, detail: ex.Message).ExecuteAsync(ctx);
    }
});

var api = app.MapGroup("/api/v1/balneabilidade");
api.MapGet("/saude", () => Results.Ok(new { status = "ok", ambiente = development ? "desenvolvimento" : "corporativo" }));
api.MapGet("/sessao", (HttpContext ctx, IAntiforgery csrf) => Results.Ok(new
{
    user = ctx.User.Identity?.Name, permissions = ctx.User.FindAll("func").Select(c => c.Value).ToArray(),
    csrfToken = csrf.GetAndStoreTokens(ctx).RequestToken, localLogin = development
}));
api.MapPost("/sessao", async (Login input, HttpContext ctx, IOfficeStore store, CancellationToken ct) =>
{
    if (!development) return Results.Problem(statusCode: 503, detail: "O Autenticador CETESB precisa ser configurado.");
    var config = builder.Configuration.GetSection("Balneabilidade:Local");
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
        Workflow.Record(s, account.User ?? "anônimo", authorized ? "Login" : "Falha de login", "Sessão", null, null);
        return true;
    }, ct);
    if (!authorized) return Results.Problem(statusCode: 401, detail: "Credenciais inválidas ou conta local desabilitada.");
    var identity = new ClaimsIdentity(new[] { new Claim(ClaimTypes.Name, account.User!) }
        .Concat(account.Permissions!.Select(p => new Claim("func", p))), CookieAuthenticationDefaults.AuthenticationScheme);
    await ctx.SignInAsync(new ClaimsPrincipal(identity));
    return Results.NoContent();
}).RequireRateLimiting("external");
api.MapPost("/sessao/sair", async (HttpContext ctx, IOfficeStore store, CancellationToken ct) =>
{
    await store.Write(s => { Workflow.Record(s, Actor(ctx.User), "Logout", "Sessão", null, null); return true; }, ct);
    await ctx.SignOutAsync();
    return Results.NoContent();
}).RequireAuthorization();

api.MapGet("/publico/boletim", (IOfficeStore store, CancellationToken ct) => store.Read(s => new
{
    bulletin = Workflow.Current(s) is { } current ? PublicBulletin(current) : null,
    history = s.Bulletins.Where(b => b.Status == "PUBLICADO").OrderByDescending(b => b.End)
        .Take(30).Select(b => new { b.Id, b.Code, b.Revision, b.End, b.Type }).ToArray()
}, ct));
api.MapGet("/publico/boletins/{id:guid}/{format}", (Guid id, string format, IOfficeStore store, CancellationToken ct) =>
    store.Read(s => s.Bulletins.SingleOrDefault(b => b.Id == id && b.Status == "PUBLICADO") is { } b
        ? BulletinFiles.Export(b, format) : Results.NotFound(), ct));
api.MapGet("/publico/boletins/{id:guid}", async (Guid id, IOfficeStore store, CancellationToken ct) =>
    await store.Read<IResult>(s => s.Bulletins.SingleOrDefault(b => b.Id == id && b.Status == "PUBLICADO") is { } b
        ? Results.Ok(PublicBulletin(b)) : Results.NotFound(), ct));

api.MapGet("/pontos", (string? busca, int? page, IOfficeStore store, CancellationToken ct) =>
    store.Read(s => Page(s.Points.Where(p => string.IsNullOrWhiteSpace(busca) ||
        (p.Code + " " + p.Beach + " " + p.Municipality).Contains(busca, StringComparison.OrdinalIgnoreCase))
        .OrderBy(p => p.Code), page), ct)).RequireAuthorization("BAL_IMPORTAR");
api.MapRegistry();
api.MapSampleRecords(builder.Configuration);
api.MapGet("/lotes", (int? page, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
    store.Read(s => Page(s.Batches.Where(b => user.HasClaim("func", "BAL_OPERAR") || b.CreatedBy == Actor(user))
        .OrderByDescending(b => b.CreatedAt).Select(b =>
            new { b.Id, b.CreatedAt, b.CreatedBy, b.Status, Count = b.AutoLabRows?.Length ?? b.Samples.Length, b.Issues }), page), ct))
    .RequireAuthorization("BAL_IMPORTAR");
api.MapGet("/lotes/{id:guid}", (Guid id, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
    store.Read<IResult>(s =>
    {
        var b = s.Batches.SingleOrDefault(b => b.Id == id && (user.HasClaim("func", "BAL_OPERAR") || b.CreatedBy == Actor(user)));
        return b is null ? Results.NotFound() : Results.Ok(BatchDetails(b));
    }, ct)).RequireAuthorization("BAL_IMPORTAR");
api.MapPost("/lotes", async (CsvUpload upload, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
    BatchDetails(await flow.Import(upload.Csv, Actor(user), ct))).RequireAuthorization("BAL_IMPORTAR");
api.MapPost("/lotes/autolab-arquivo", async (AutoLabInput[] input, AutoLabFile importer, ClaimsPrincipal user, CancellationToken ct) =>
    BatchDetails(await importer.Stage(input, Actor(user), ct))).RequireAuthorization("BAL_OPERAR");
api.MapPost("/lotes/{id:guid}/revisao", async (Guid id, Review input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
    BatchDetails(await flow.ReviewBatch(id, input.Approve, Actor(user), ct))).RequireAuthorization("BAL_OPERAR");
api.MapPut("/ocorrencias", (Restriction input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
    flow.SaveRestriction(input, Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
api.MapGet("/boletins", (int? page, IOfficeStore store, CancellationToken ct) =>
    store.Read(s => Page(s.Bulletins.OrderByDescending(b => b.CreatedAt)
        .Select(b => new { b.Id, b.Code, b.End, b.Status, b.Revision, b.PublishedAt, b.Type, b.MunicipalityId }), page), ct)).RequireAuthorization("BAL_OPERAR");
api.MapGet("/boletins/{id:guid}", async (Guid id, IOfficeStore store, CancellationToken ct) =>
    await store.Read<IResult>(s => s.Bulletins.SingleOrDefault(b => b.Id == id) is { } b
        ? Results.Ok(b) : Results.NotFound(), ct)).RequireAuthorization("BAL_OPERAR");
api.MapPost("/boletins", (BulletinRequest input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
    flow.Generate(input, Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
api.MapGet("/boletins/preparacao", (DateOnly? referencia, IOfficeStore store, CancellationToken ct) =>
{
    var date = referencia ?? BulletinPreparation.LastSunday(Workflow.Today);
    if (date < new DateOnly(1900, 2, 5) || date > Workflow.Today) throw new WorkflowException("Data de referência inválida.");
    return store.Read(s => BulletinPreparation.Inspect(s, date), ct);
}).RequireAuthorization("BAL_OPERAR");
api.MapPost("/boletins/{id:guid}/revisao", (Guid id, BulletinReview input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
    flow.Transition(id, input.Approve ? "aprovar" : "descartar", Actor(user), ct, input.Checklist)).RequireAuthorization("BAL_OPERAR");
api.MapPost("/boletins/{id:guid}/encaminhamento", (Guid id, ReviewNote input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
    flow.Transition(id, "corrigir", Actor(user), ct, reviewNote: input.Note)).RequireAuthorization("BAL_OPERAR");
api.MapPost("/boletins/{id:guid}/publicacao", (Guid id, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
    flow.Transition(id, "publicar", Actor(user), ct)).RequireAuthorization("BAL_PUBLICAR");
api.MapGet("/bandeiras", (int? page, IOfficeStore store, CancellationToken ct) =>
    store.Read(s =>
    {
        var current = Workflow.Current(s);
        return Page(s.Flags.Where(f => f.BulletinId == current?.Id).OrderBy(f => f.PointCode), page);
    }, ct))
    .RequireAuthorization("BAL_SINALIZAR");
api.MapPut("/bandeiras/{code}", (string code, FlagReport input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
    flow.UpdateFlag(code, input.Installed, Actor(user), ct)).RequireAuthorization("BAL_SINALIZAR");
api.MapGet("/consolidado/{year:int}", (int year, Workflow flow, CancellationToken ct) => flow.Annual(year, ct))
    .RequireAuthorization("BAL_OPERAR");
api.MapGet("/consolidado/{year:int}/simulacao", (int year, AnnualSimulation simulation, CancellationToken ct) => simulation.Run(year, ct))
    .RequireAuthorization("BAL_OPERAR");
api.MapGet("/auditoria", (int? page, string? usuario, string? funcionalidade, string? acao, DateTimeOffset? de, DateTimeOffset? ate,
    IOfficeStore store, CancellationToken ct) =>
    store.Read(s => Page(s.Audits.Where(a => Contains(a.User, usuario) && Contains(a.Function ?? a.Action, funcionalidade) &&
        Contains(a.Action, acao) && (de is null || a.At >= de) && (ate is null || a.At <= ate)).OrderByDescending(a => a.At), page), ct))
    .RequireAuthorization("BAL_OPERAR");
api.MapGet("/avisos", (int? page, string? assunto, DateTimeOffset? de, DateTimeOffset? ate, IOfficeStore store, CancellationToken ct) =>
    store.Read(s => Page(s.Notices.Where(n => Contains(n.Subject, assunto) && (de is null || n.At >= de) &&
        (ate is null || n.At <= ate)).OrderByDescending(n => n.At), page), ct)).RequireAuthorization("BAL_OPERAR");
app.Run();

static object PublicBulletin(Bulletin b) => new
{
    b.Id, b.Code, b.End, b.Revision, b.PublishedAt, b.Type, b.OwnPeriod, b.PartnerPeriod, b.IntensivePeriod,
    points = b.Points.Select(r => new { r.Point.Code, r.Point.Beach, r.Point.Municipality, r.Point.Latitude, r.Point.Longitude,
        r.Classification.Status, r.Classification.Category, r.Classification.Reason }).ToArray()
};
static string Actor(ClaimsPrincipal user) => user.Identity?.Name ?? throw new InvalidOperationException();
static bool Contains(string value, string? term) => string.IsNullOrWhiteSpace(term) || value.Contains(term.Trim(), StringComparison.OrdinalIgnoreCase);
static object BatchDetails(Batch b) => new { b.Id, b.CreatedAt, b.CreatedBy, b.Status,
    Samples = b.AutoLabRows?.Select(row => row.Result.Sample).ToArray() ?? b.Samples, b.Issues, b.AutoLabRows, b.IssueDetails };
static object Page<T>(IEnumerable<T> source, int? number)
{
    const int size = 25;
    var page = Math.Clamp(number ?? 1, 1, 100_000);
    var items = source.Skip((page - 1) * size).Take(size + 1).ToArray();
    return new { page, hasNext = items.Length > size, items = items.Take(size).ToArray() };
}

record Login(string User, string Password);
record CsvUpload(string Csv);
record Review(bool Approve);
record BulletinReview(bool Approve, ReviewChecklist? Checklist);
record ReviewNote(string Note);
record FlagReport(string Installed);
