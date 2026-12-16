using Balneabilidade.Application;
using Balneabilidade.Domain;
using Balneabilidade.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
var development = builder.Environment.IsDevelopment();
var apiDocumentation = development || builder.Environment.IsStaging() || builder.Environment.IsEnvironment("Homologacao");
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 1_500_000);
builder.Services.AddProblemDetails();
builder.Services.AddSingleton<IOfficeStore>(_ => new FileOfficeStore(
    builder.Configuration["Balneabilidade:DataFile"] ?? Path.Combine(builder.Environment.ContentRootPath, "App_Data", "balneabilidade.json")));
builder.Services.AddSingleton<Conama274>();
builder.Services.AddSingleton<WhoPercentile95>();
builder.Services.AddScoped<Workflow>();
builder.Services.AddSingleton<IPublicationDocumentRenderer, PublicationPdfRenderer>();
builder.Services.AddScoped<PublicationControl>();
builder.Services.AddScoped<TechnicalReports>();
builder.Services.AddHostedService<PublicationWorker>();
builder.Services.AddScoped<BulletinPreparation>();
builder.Services.AddSingleton(MunicipalReference.Load(builder.Configuration, development));
builder.Services.AddScoped<Registry>();
builder.Services.AddScoped<Parameters>();
builder.Services.AddScoped<Communications>();
builder.Services.AddScoped<SampleRecords>();
builder.Services.AddScoped<AnnualSimulation>();
builder.Services.AddScoped<AutoLabFile>();
builder.Services.AddBalneabilidadeSession(development);
if (apiDocumentation) builder.Services.AddBalneabilidadeOpenApi();

var app = builder.Build();
// Reserva o arquivo de dados para uma única instância da API.
_ = app.Services.GetRequiredService<IOfficeStore>();
app.UseConfiguredProxy();
app.UseBalneabilidadePipeline();
if (apiDocumentation) app.UseBalneabilidadeOpenApi();

var api = app.MapGroup("/api/v1/balneabilidade");
api.MapGet("/saude", () => new HealthResponse("ok", development ? "desenvolvimento" : "corporativo")).WithTags("Operação");
api.MapSession(builder.Configuration, development);
api.MapPublic();
api.MapRegistry();
api.MapSampleRecords(builder.Configuration);
api.MapImport();
api.MapBulletin();
api.MapOperation();
api.MapReports();

app.Run();

internal sealed record HealthResponse(string Status, string Ambiente);
