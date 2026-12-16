namespace Balneabilidade.Application;

public record BulletinKind(string Code, string Name, bool Active);
public record Recipient(Guid Id, string Kind, string Name, string Email, int MunicipalityId, string Uf,
    bool? Active, bool? OptIn, string? Organisation);
public record PublicSubscription(string Name, string Email, int MunicipalityId, string Uf, bool OptIn);
public record OperationalNotice(Guid Id, DateTimeOffset At, string Subject, string Message, string Entity,
    DateTimeOffset? ResolvedAt = null, string? ResolvedBy = null);

public sealed class Communications(IOfficeStore store, IReadOnlyList<CoastalTown> towns)
{
    public static readonly BulletinKind[] Kinds =
    [
        new("SEMANAL", "Semanal", true), new("EMERGENCIAL", "Emergencial", true),
        new("CONVENIADO", "Município Conveniado", true), new("INTENSIFICADO", "Intensificado", true)
    ];

    public Task<bool> Subscribe(PublicSubscription input, CancellationToken token)
    {
        if (!input.OptIn) throw new WorkflowException("Confirme que deseja receber boletins.");
        var recipient = Normalize(new(Guid.NewGuid(), "cidadaos", input.Name, input.Email, input.MunicipalityId,
            input.Uf, false, true, null));
        return store.Write(state =>
        {
            if (state.Recipients.Any(r => r.Kind == recipient.Kind && SameEmail(r, recipient))) return false;
            state.Recipients.Add(recipient);
            OfficeAudit.Record(state, "Cidadão (público)", "Destinatários · Solicitação de inscrição", recipient.Id.ToString(), null, null);
            return true;
        }, token);
    }

    public Task<Recipient> Save(string kind, Guid? id, Recipient input, string actor, CancellationToken token) => store.Write(state =>
    {
        if (kind is not ("cidadaos" or "instituicoes") || (kind == "cidadaos" && id is null))
            throw new WorkflowException("Operação indisponível para este tipo de destinatário.", 404);
        var previous = Registry.Existing(state.Recipients.Where(r => r.Kind == kind), r => r.Id, id);
        var recipient = Normalize(input with { Id = id ?? Guid.NewGuid(), Kind = kind });
        if (state.Recipients.Any(r => r.Kind == kind && r.Id != id && SameEmail(r, recipient)))
            throw new WorkflowException("Já existe um destinatário deste tipo com o e-mail informado.", 409);
        if (previous is null) state.Recipients.Add(recipient);
        else state.Recipients[state.Recipients.IndexOf(previous)] = recipient;
        OfficeAudit.Record(state, actor, "Destinatários · " + (previous is null ? "Cadastro" : "Alteração"), recipient.Id.ToString(),
            previous?.Active, recipient.Active);
        return recipient;
    }, token);

    private Recipient Normalize(Recipient input)
    {
        if (input.Active is null || input.Kind == "cidadaos" && input.OptIn is null ||
            !string.Equals(input.Uf?.Trim(), "SP", StringComparison.OrdinalIgnoreCase) || !towns.Any(t => t.Id == input.MunicipalityId))
            throw new WorkflowException("Selecione município da base local, UF, situação e opção de recebimento aplicável.");
        return input with { Name = Registry.Text(input.Name, 120, "nome"),
            Email = Registry.Email(input.Email) ?? throw new WorkflowException("Informe o e-mail."),
            Uf = "SP", Organisation = input.Kind == "instituicoes" ? Registry.Text(input.Organisation, 160, "instituição") : null,
            OptIn = input.Kind == "cidadaos" ? input.OptIn : null };
    }

    private static bool SameEmail(Recipient a, Recipient b) => string.Equals(a.Email, b.Email, StringComparison.OrdinalIgnoreCase);

    public Task<OperationalNotice> Resolve(Guid id, string actor, CancellationToken token) => store.Write(state =>
    {
        var previous = state.Notices.SingleOrDefault(n => n.Id == id) ?? throw new WorkflowException("Aviso não encontrado.", 404);
        if (previous.ResolvedAt is not null) return previous;
        var next = previous with { ResolvedAt = DateTimeOffset.UtcNow, ResolvedBy = actor };
        state.Notices[state.Notices.IndexOf(previous)] = next;
        OfficeAudit.Record(state, actor, "Tratar aviso operacional", id.ToString(), null, next.ResolvedAt);
        return next;
    }, token);

    public static void Notice(OfficeState state, string subject, string message, string entity)
        => state.Notices.Add(new(Guid.NewGuid(), DateTimeOffset.UtcNow, subject, message, entity));
}
