using Balneabilidade.Application;

internal sealed class PublicationWorker(IServiceScopeFactory scopes, ILogger<PublicationWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(15));
        do
        {
            try
            {
                using var scope = scopes.CreateScope();
                var services = scope.ServiceProvider;
                var due = await services.GetRequiredService<IOfficeStore>().Read(s =>
                    s.Bulletins.Where(b => b.Schedule is { } schedule && schedule.At <= DateTimeOffset.UtcNow)
                        .OrderBy(b => b.Schedule!.At).Select(b => (b.Id, Schedule: b.Schedule!)).ToArray(), stoppingToken);
                foreach (var entry in due)
                {
                    try
                    {
                        await services.GetRequiredService<Workflow>().Transition(entry.Id, "publicar", entry.Schedule.Actor,
                            stoppingToken, scheduled: entry.Schedule);
                    }
                    catch (WorkflowException error)
                    {
                        await services.GetRequiredService<PublicationControl>().RejectSchedule(entry.Id, entry.Schedule, error.Message, stoppingToken);
                    }
                }
            }
            catch (Exception error) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogError(error, "Falha temporária ao processar publicações programadas.");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
