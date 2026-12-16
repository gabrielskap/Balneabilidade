namespace Balneabilidade.Application;

public static class FlagOperations
{
    public static string? Color(string status) => status switch { "PROPRIA" => "VERDE", "IMPROPRIA" => "VERMELHA", _ => null };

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
