namespace Balneabilidade.Application;

public record FlagPlanRow(string Code, string Municipality, string Beach, string? Previous, string Next, string? MastStatus,
    string Reason, string? Observation);
public record FlagPlan(Guid Id, Guid BulletinId, int Version, DateTimeOffset At, string Actor, FlagOperator? Operator,
    FlagPlanRow[] Rows, DateTimeOffset? ReceivedAt = null, string? ReceiptEvidence = null, string? ReceiptActor = null);

public static class FlagOperations
{
    public static string? Color(string status) => status switch { "PROPRIA" => "VERDE", "IMPROPRIA" => "VERMELHA", _ => null };

    public static FlagPlanRow[] PlanRows(OfficeState state, Bulletin bulletin)
    {
        var current = Workflow.Current(state);
        var flags = state.Flags.Where(f => f.BulletinId == current?.Id).ToDictionary(f => f.PointCode);
        var notes = state.FlagNotes.ToDictionary(n => n.PointCode);
        var rows = new List<FlagPlanRow>();
        foreach (var point in bulletin.Points)
        {
            var code = point.Point.Code;
            var flag = flags.GetValueOrDefault(code);
            var note = notes.GetValueOrDefault(code);
            var previous = flag?.Installed ?? flag?.Expected;
            if (Color(point.Classification.Status) is { } next && (previous != next || note?.MastStatus is "MANUTENCAO" or "SEM_MASTRO"))
                rows.Add(new(code, point.Point.Municipality, point.Point.Beach, previous, next, note?.MastStatus,
                    point.Classification.Reason, note?.Observation));
        }
        return rows.ToArray();
    }

    public static Task<FlagPlan> SavePlan(IOfficeStore store, Guid bulletinId, string actor, CancellationToken token)
        => store.Write(state =>
        {
            var bulletin = state.Bulletins.SingleOrDefault(b => b.Id == bulletinId && b.Status is ("APROVADO" or "EM_REVISAO"))
                ?? throw new WorkflowException("A planilha deve ser gerada para um boletim em preparação.", 409);
            var last = CurrentPlan(state, bulletinId);
            if (last?.ReceivedAt is not null) throw new WorkflowException("A última planilha já tem recebimento registrado.", 409);
            var plan = new FlagPlan(Guid.NewGuid(), bulletinId, (last?.Version ?? 0) + 1, DateTimeOffset.UtcNow, actor,
                state.FlagOperators.SingleOrDefault(o => o.Active == true), PlanRows(state, bulletin));
            state.FlagPlans.Add(plan);
            OfficeAudit.Record(state, actor, "Gerar planilha de trocas", bulletin.Code, last?.Id, new { plan.Id, plan.Version });
            return plan;
        }, token);

    public static Task<FlagPlan> RecordReceipt(IOfficeStore store, Guid id, DateTimeOffset at, string evidence, string actor, CancellationToken token)
        => store.Write(state =>
        {
            var plan = state.FlagPlans.SingleOrDefault(p => p.Id == id) ?? throw new WorkflowException("Planilha não encontrada.", 404);
            if (plan.ReceivedAt is not null || CurrentPlan(state, plan.BulletinId)?.Id != id)
                throw new WorkflowException("A planilha já tem recebimento ou foi substituída.", 409);
            if (plan.Operator is null || at > DateTimeOffset.UtcNow || at < plan.At)
                throw new WorkflowException("Informe o recebimento pela operadora entre a geração da planilha e a data atual.");
            var next = plan with { ReceivedAt = at, ReceiptEvidence = Registry.Text(evidence, 500, "evidência do recebimento"), ReceiptActor = actor };
            state.FlagPlans[state.FlagPlans.IndexOf(plan)] = next;
            OfficeAudit.Record(state, actor, "Registrar recebimento de planilha", id.ToString(), null, new { next.ReceivedAt, next.ReceiptEvidence });
            return next;
        }, token);

    public static FlagPlan? CurrentPlan(OfficeState state, Guid bulletinId) => state.FlagPlans.Where(p => p.BulletinId == bulletinId)
        .OrderByDescending(p => p.Version).FirstOrDefault();

    public static Task<FlagNote> SaveNote(IOfficeStore store, string code, string mastStatus, string observation,
        string actor, CancellationToken token)
    {
        if (mastStatus is not ("OK" or "MANUTENCAO" or "SEM_MASTRO"))
            throw new WorkflowException("Informe a situação do mastro.");
        var text = Registry.Text(observation, 500, "informação adicional");
        return store.Write(state =>
        {
            if (!state.Points.Any(p => p.Active && p.Code == code))
                throw new WorkflowException("Ponto ativo não encontrado.", 404);
            var previous = state.FlagNotes.SingleOrDefault(n => n.PointCode == code);
            var next = new FlagNote(code, mastStatus, text, DateTimeOffset.UtcNow, actor);
            if (previous is not null) state.FlagNotes.Remove(previous);
            state.FlagNotes.Add(next);
            OfficeAudit.Record(state, actor, "Atualizar informações do mastro", code, previous, next);
            return next;
        }, token);
    }

    public static Task<FlagStock> SaveInventory(IOfficeStore store, int green, int red, int masts, string actor, CancellationToken token)
    {
        if (green < 0 || red < 0 || masts < 0) throw new WorkflowException("Informe quantidades inteiras não negativas.");
        return store.Write(state =>
        {
            var previous = state.FlagInventory;
            var next = new FlagStock(green, red, masts, DateTimeOffset.UtcNow, actor);
            state.FlagInventory = next;
            OfficeAudit.Record(state, actor, "Atualizar estoque de sinalização", "Bandeiras e mastros", previous, next);
            if ((green < 50 && previous is not { Green: < 50 }) ||
                (red < 50 && previous is not { Red: < 50 }) || (masts < 10 && previous is not { Masts: < 10 }))
                Communications.Notice(state, "Estoque de sinalização", "O estoque de sinalização atingiu quantidade abaixo do mínimo.", "Bandeiras e mastros");
            return next;
        }, token);
    }
}
