using Balneabilidade.Application;
using Microsoft.AspNetCore.Antiforgery;

internal static class ApiPipeline
{
    public static void UseBalneabilidadePipeline(this WebApplication app)
    {
        app.UseExceptionHandler();
        app.UseStatusCodePages();
        app.Use(async (context, next) =>
        {
            if (context.Request.Path.StartsWithSegments("/api"))
                context.Response.Headers.CacheControl = "no-store";
            await next(context);
        });
        app.UseAuthentication();
        app.UseAuthorization();
        app.UseRateLimiter();
        app.Use(ValidateApiRequest);
    }

    private static async Task ValidateApiRequest(HttpContext context, RequestDelegate next)
    {
        if (!context.Request.Path.StartsWithSegments("/api"))
        {
            await next(context);
            return;
        }

        try
        {
            var method = context.Request.Method;
            if (HttpMethods.IsPost(method) || HttpMethods.IsPut(method) || HttpMethods.IsPatch(method) || HttpMethods.IsDelete(method))
                await context.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context);
            await next(context);
        }
        catch (AntiforgeryValidationException)
        {
            await Results.Problem(statusCode: 400, detail: "Sessão de formulário inválida. Recarregue a página.").ExecuteAsync(context);
        }
        catch (WorkflowException error)
        {
            await Results.Problem(statusCode: error.Status, detail: error.Message).ExecuteAsync(context);
        }
    }
}
