using Balneabilidade.Application;
using Balneabilidade.Domain;
using Balneabilidade.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
var development = builder.Environment.IsDevelopment();
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 1_500_000);
builder.Services.AddProblemDetails();
builder.Services.AddSingleton<IOfficeStore>(_ => new FileOfficeStore(
    builder.Configuration["Balneabilidade:DataFile"] ?? Path.Combine(builder.Environment.ContentRootPath, "App_Data", "balneabilidade.json")));
builder.Services.AddSingleton<Conama274>();
builder.Services.AddSingleton<WhoPercentile95>();
builder.Services.AddScoped<Workflow>();
builder.Services.AddScoped<BulletinPreparation>();
builder.Services.AddSingleton(MunicipalReference.Load(builder.Configuration, development));
builder.Services.AddScoped<Registry>();
builder.Services.AddScoped<Parameters>();
builder.Services.AddScoped<Communications>();
builder.Services.AddScoped<SampleRecords>();
builder.Services.AddScoped<AnnualSimulation>();
builder.Services.AddScoped<AutoLabFile>();
builder.Services.AddBalneabilidadeSession(development);

var app = builder.Build();
// Reserva o arquivo de dados para uma única instância da API.
_ = app.Services.GetRequiredService<IOfficeStore>();
app.UseBalneabilidadePipeline();

var api = app.MapGroup("/api/v1/balneabilidade");
api.MapGet("/saude", () => Results.Ok(new { status = "ok", ambiente = development ? "desenvolvimento" : "corporativo" }));
api.MapSession(builder.Configuration, development);
api.MapPublic();
api.MapRegistry();
api.MapSampleRecords(builder.Configuration);
api.MapImport();
api.MapBulletin();
api.MapOperation();

app.Run();
