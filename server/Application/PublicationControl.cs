namespace Balneabilidade.Application;

public sealed class PublicationControl(IOfficeStore store)
{
    public Task<Bulletin> Review(Guid id, ReviewChecklist checklist, string actor, CancellationToken token)
        => Update(id, actor, "Atualizar checklist", token, b =>
        {
            if (b.Status != "EM_REVISAO") throw new WorkflowException("Somente boletins em revisão aceitam alterações no checklist técnico.", 409);
            return b with { Checklist = checklist };
        });

    public Task<Bulletin> AddActivity(Guid id, string title, bool blocking, string responsible, string actor, CancellationToken token,
        Guid[]? dependsOn = null)
        => Update(id, actor, "Adicionar atividade de publicação", token, b =>
        {
            CheckActivity(b, blocking);
            var dependencies = dependsOn?.Distinct().ToArray() ?? [];
            if (dependencies.Any(id => b.Activities?.Any(a => a.Id == id) != true))
                throw new WorkflowException("Selecione predecessoras deste boletim.");
            var activity = new PublicationActivity(Guid.NewGuid(), Registry.Text(title, 180, "atividade"),
                blocking, Registry.Text(responsible, 120, "responsável"), DependsOn: dependencies);
            return b with { Activities = [..b.Activities ?? [], activity], Schedule = blocking ? null : b.Schedule };
        });

    public Task<Bulletin> CompleteActivity(Guid id, Guid activityId, bool completed, string actor, CancellationToken token)
        => Update(id, actor, completed ? "Concluir atividade de publicação" : "Reabrir atividade de publicação", token, b =>
        {
            var activities = b.Activities ?? [];
            var target = activities.SingleOrDefault(a => a.Id == activityId) ?? throw new WorkflowException("Atividade não encontrada.", 404);
            CheckActivity(b, target.Blocking);
            if (completed == (target.CompletedAt is not null)) return b;
            if (completed && (target.DependsOn ?? []).Any(id => !activities.Any(a => a.Id == id && a.CompletedAt is not null)))
                throw new WorkflowException("Conclua as atividades predecessoras.", 409);
            if (!completed && activities.Any(a => a.CompletedAt is not null && a.DependsOn?.Contains(activityId) == true))
                throw new WorkflowException("Reabra primeiro as atividades concluídas que dependem desta.", 409);
            return b with
            {
                Activities = activities.Select(a => a.Id != activityId ? a : a with
                {
                    CompletedAt = completed ? DateTimeOffset.UtcNow : null,
                    CompletedBy = completed ? actor : null
                }).ToArray(),
                Schedule = !completed && target.Blocking ? null : b.Schedule
            };
        });

    public Task<Bulletin> Schedule(Guid id, DateTimeOffset? at, string actor, CancellationToken token)
        => Update(id, actor, at is null ? "Cancelar programação de publicação" : "Programar publicação", token, b =>
        {
            if (at is null) return b with { Schedule = null };
            if (at <= DateTimeOffset.UtcNow) throw new WorkflowException("Informe uma data e hora futuras.");
            if (!Workflow.CanPublish(b)) throw new WorkflowException("Conclua a revisão e as atividades bloqueantes antes de programar.", 409);
            return b with { Schedule = new(at.Value, actor) };
        });

    public Task<bool> RejectSchedule(Guid id, PublicationSchedule schedule, string reason, CancellationToken token) => store.Write(state =>
    {
        var b = state.Bulletins.SingleOrDefault(x => x.Id == id);
        if (b is null || b.Schedule != schedule) return false;
        state.Bulletins[state.Bulletins.IndexOf(b)] = b with { Schedule = null };
        Communications.Notice(state, "Publicação programada", reason, b.Code);
        OfficeAudit.Record(state, schedule.Actor, "Publicação programada bloqueada", b.Code, schedule, reason);
        return true;
    }, token);

    private static void CheckActivity(Bulletin bulletin, bool blocking)
    {
        if (bulletin.Status is not ("EM_REVISAO" or "APROVADO" or "PUBLICADO") || blocking && bulletin.Status == "PUBLICADO")
            throw new WorkflowException("A atividade não pode ser alterada nesta versão.", 409);
    }

    private Task<Bulletin> Update(Guid id, string actor, string action, CancellationToken token, Func<Bulletin, Bulletin> change)
        => store.Write(state =>
        {
            var b = state.Bulletins.SingleOrDefault(x => x.Id == id) ?? throw new WorkflowException("Boletim não encontrado.", 404);
            var updated = change(b);
            if (updated == b) return b;
            state.Bulletins[state.Bulletins.IndexOf(b)] = updated;
            OfficeAudit.Record(state, actor, action, b.Code,
                new { b.Checklist, b.Activities, b.Schedule }, new { updated.Checklist, updated.Activities, updated.Schedule });
            return updated;
        }, token);
}
