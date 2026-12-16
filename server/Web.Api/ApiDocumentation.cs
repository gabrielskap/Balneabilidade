using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

internal static class ApiDocumentation
{
    public static void AddBalneabilidadeOpenApi(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "Balneabilidade", Version = "v1",
                Description = "Use /api/v1/balneabilidade/sessao para obter o token CSRF. Após entrar, consulte a sessão novamente para obter o token vinculado ao usuário."
            });
            options.AddSecurityDefinition("Sessao", new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.ApiKey, In = ParameterLocation.Cookie, Name = "Balneabilidade.Session"
            });
            options.AddSecurityDefinition("Csrf", new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.ApiKey, In = ParameterLocation.Header, Name = "X-CSRF-Token"
            });
            options.OperationFilter<SecurityDocumentation>();
        });
    }

    public static void UseBalneabilidadeOpenApi(this WebApplication app)
    {
        app.UseSwagger(options => options.RouteTemplate = "api/openapi/{documentName}.json");
        app.UseSwaggerUI(options =>
        {
            options.RoutePrefix = "api/swagger";
            options.CacheLifetime = TimeSpan.Zero;
            options.SwaggerEndpoint("../openapi/v1.json", "Balneabilidade v1");
            options.UseRequestInterceptor("""
                function (request) {
                    const url = new URL(request.url, window.location.href);
                    if (url.origin === window.location.origin &&
                        url.pathname.startsWith('/api/v1/balneabilidade/') &&
                        /^(POST|PUT|PATCH|DELETE)$/i.test(request.method)) {
                        return fetch('/api/v1/balneabilidade/sessao', { credentials: 'same-origin' })
                            .then((session) => {
                                if (!session.ok) throw new Error('Não foi possível obter a sessão.');
                                return session.json();
                            })
                            .then((session) => {
                                request.headers['X-CSRF-Token'] = session.csrfToken;
                                return request;
                            });
                    }
                    return request;
                }
                """.ReplaceLineEndings(" "));
        });
    }
}

internal sealed class SecurityDocumentation : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var metadata = context.ApiDescription.ActionDescriptor.EndpointMetadata;
        var authorization = metadata.OfType<IAuthorizeData>().ToArray();
        var protectedRoute = authorization.Length > 0 && !metadata.OfType<IAllowAnonymous>().Any();
        var method = context.ApiDescription.HttpMethod ?? "";
        var writes = HttpMethods.IsPost(method) || HttpMethods.IsPut(method) || HttpMethods.IsPatch(method) || HttpMethods.IsDelete(method);
        var required = new OpenApiSecurityRequirement();

        if (protectedRoute)
        {
            AddScheme(required, "Sessao");
            var policies = authorization.Select(item => item.Policy).OfType<string>().Distinct().ToArray();
            if (policies.Length > 0) operation.Description += "Funcionalidades exigidas: " + string.Join(", ", policies) + ".";
            operation.Responses.TryAdd("401", Problem("Sessão necessária."));
            operation.Responses.TryAdd("403", Problem("Acesso negado."));
        }

        if (writes)
        {
            AddScheme(required, "Csrf");
            operation.Responses.TryAdd("400", Problem("Requisição ou token CSRF inválido."));
        }
        else if (operation.Parameters.Any(parameter => parameter.Name == "page"))
        {
            operation.Responses.TryAdd("400", Problem("Parâmetros de consulta inválidos."));
        }

        if (required.Count > 0) operation.Security.Add(required);
    }

    private static void AddScheme(OpenApiSecurityRequirement required, string id) =>
        required.Add(new OpenApiSecurityScheme
        {
            Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = id }
        }, Array.Empty<string>());

    private static OpenApiResponse Problem(string description) => new()
    {
        Description = description,
        Content = new Dictionary<string, OpenApiMediaType>
        {
            ["application/problem+json"] = new()
        }
    };
}
