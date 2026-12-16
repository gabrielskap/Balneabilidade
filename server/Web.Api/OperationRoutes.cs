using System.Security.Claims;
using Balneabilidade.Application;

internal static class OperationRoutes
{
    public static void MapOperation(this RouteGroupBuilder api)
    {
        api.MapGet("/visao-geral", (IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            store.Read(s => OperationalOverview.Read(s, Workflow.Today, user.HasClaim("func", "BAL_SINALIZAR")), ct))
            .RequireAuthorization("BAL_OPERAR").WithTags("Operação");
        api.MapGet("/bandeiras", ([AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            IOfficeStore store, CancellationToken ct) =>
            store.Read(s =>
            {
                var current = Workflow.Current(s);
                var codes = location.MatchingCodes(current?.Points.Select(row => row.Point) ?? []);
                var points = current?.Points.ToDictionary(row => row.Point.Code, row => row.Point);
                var notes = s.FlagNotes.ToDictionary(note => note.PointCode);
                return page.Read(s.Flags.Where(f => f.BulletinId == current?.Id && location.MatchesCode(f.PointCode) &&
                    (codes is null || codes.Contains(f.PointCode))).OrderBy(f => f.PointCode).Select(f =>
                {
                    var point = points?.GetValueOrDefault(f.PointCode);
                    return new FlagComparison(f.BulletinId, f.PointCode, f.Expected, f.Installed, f.UpdatedAt, f.MastStatus,
                        f.Observation, f.ExecutedAt, point?.Municipality, point?.Beach, notes.GetValueOrDefault(f.PointCode));
                }));
            }, ct))
            .RequireAuthorization("BAL_SINALIZAR");
        api.MapPut("/bandeiras/{code}", (string code, FlagReport input, Workflow flow, ClaimsPrincipal user, CancellationToken ct) =>
            flow.UpdateFlag(code, input.Installed, EndpointSupport.Actor(user), ct, input.BulletinId, input.MastStatus, input.Observation, input.ExecutedAt, input.Swapped))
            .RequireAuthorization("BAL_SINALIZAR");
        api.MapGet("/sinalizacao/boletim", (IOfficeStore store, CancellationToken ct) =>
            store.Read(s => new FlagBulletinView(FlagBulletin.From(Workflow.Current(s))), ct)).RequireAuthorization("BAL_SINALIZAR").WithTags("Sinalização");
        api.MapGet("/sinalizacao/mastros", ([AsParameters] PageQuery page, IOfficeStore store, CancellationToken ct) =>
            store.Read(s => page.Read(s.FlagNotes.OrderBy(n => n.PointCode)), ct)).RequireAuthorization("BAL_SINALIZAR").WithTags("Sinalização");
        api.MapPut("/sinalizacao/mastros/{code}", (string code, FlagNoteInput input, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            FlagOperations.SaveNote(store, code, input.MastStatus, input.Observation, EndpointSupport.Actor(user), ct))
            .RequireAuthorization("BAL_OPERAR").WithTags("Sinalização");
        api.MapGet("/sinalizacao/estoque", (IOfficeStore store, CancellationToken ct) =>
            store.Read(s => new FlagStockView(s.FlagInventory), ct)).RequireAuthorization("BAL_SINALIZAR").WithTags("Sinalização");
        api.MapPut("/sinalizacao/estoque", (FlagStockInput input, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            input is { Green: int green, Red: int red, Masts: int masts }
                ? FlagOperations.SaveInventory(store, green, red, masts, EndpointSupport.Actor(user), ct)
                : throw new WorkflowException("Informe as três quantidades de estoque."))
            .RequireAuthorization("BAL_SINALIZAR").WithTags("Sinalização");
        api.MapGet("/sinalizacao/planilha", (Guid? boletim, IOfficeStore store, CancellationToken ct) => store.Read(s =>
        {
            var bulletin = boletim is { } id ? s.Bulletins.SingleOrDefault(b => b.Id == id)
                : s.Bulletins.Where(b => b.Status is "APROVADO" or "EM_REVISAO")
                    .OrderByDescending(b => b.CreatedAt).ThenByDescending(b => b.Revision).FirstOrDefault();
            bulletin ??= boletim is null ? s.FlagPlans.OrderByDescending(p => p.At)
                .Select(p => s.Bulletins.SingleOrDefault(b => b.Id == p.BulletinId)).FirstOrDefault() : null;
            if (boletim is not null && bulletin is null) throw new WorkflowException("Boletim não encontrado.", 404);
            var plan = bulletin is null ? null : FlagOperations.CurrentPlan(s, bulletin.Id);
            var canGenerate = bulletin?.Status is ("APROVADO" or "EM_REVISAO") && plan?.ReceivedAt is null;
            return new FlagPlanView(FlagBulletin.From(bulletin), plan is null ? s.FlagOperators.FirstOrDefault(o => o.Active == true) : plan.Operator,
                plan?.Rows ?? (canGenerate && bulletin is not null ? FlagOperations.PlanRows(s, bulletin) : []), plan, canGenerate);
        }, ct)).RequireAuthorization("BAL_OPERAR").WithTags("Sinalização");
        api.MapPost("/sinalizacao/planilha", (FlagPlanRequest data, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            FlagOperations.SavePlan(store, data.BulletinId, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapPut("/sinalizacao/planilha/{id:guid}/recebimento", (Guid id, FlagPlanReceipt data, IOfficeStore store, ClaimsPrincipal user, CancellationToken ct) =>
            FlagOperations.RecordReceipt(store, id, data.At, data.Evidence, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
        api.MapGet("/sinalizacao/retornos", ([AsParameters] PageQuery page, IOfficeStore store, CancellationToken ct) =>
            store.Read(s =>
            {
                var bulletins = s.Bulletins.Where(b => b.PublishedAt is not null).ToDictionary(b => b.Id);
                var plans = s.FlagPlans.ToDictionary(p => p.Id);
                var now = DateTimeOffset.UtcNow;
                return page.Read(s.Flags.Where(f => bulletins.ContainsKey(f.BulletinId))
                    .OrderByDescending(f => bulletins[f.BulletinId].PublishedAt).ThenBy(f => f.PointCode)
                    .Select(f =>
                    {
                        var bulletin = FlagBulletin.From(bulletins[f.BulletinId])!;
                        var returnedAt = f.UpdatedAt is null ? now : f.ExecutedAt ?? f.UpdatedAt.Value;
                        var received = f.PlanId is { } planId ? plans.GetValueOrDefault(planId)?.ReceivedAt : null;
                        var deadline = received?.AddHours(24);
                        return new FlagReturn(f, bulletin, deadline is not null && returnedAt > deadline, received, deadline);
                    }));
            }, ct)).RequireAuthorization("BAL_SINALIZAR").WithTags("Sinalização");
        api.MapGet("/consolidado/{year:int}", async (int year, [AsParameters] PageQuery page, [AsParameters] LocationQuery location,
            Workflow flow, CancellationToken ct) => page.Read(await flow.Annual(year, ct, location.Matches)))
            .RequireAuthorization("BAL_OPERAR");
        api.MapGet("/consolidado/{year:int}/simulacao", async (int year, [AsParameters] PageQuery page,
            [AsParameters] LocationQuery location, AnnualSimulation simulation, CancellationToken ct) =>
            page.Read(await simulation.Run(year, ct, location.Matches)))
            .RequireAuthorization("BAL_OPERAR");
        api.MapGet("/auditoria", ([AsParameters] PageQuery page, string? usuario, string? funcionalidade, string? acao,
            string? busca, string? integracao, string? formato, DateTimeOffset? de, DateTimeOffset? ate, IOfficeStore store, CancellationToken ct) =>
        {
            ValidateInterval(de, ate);
            return store.Read<IResult>(s =>
            {
                var entries = s.Audits.Where(a => EndpointSupport.Contains(a.User, usuario) &&
                    EndpointSupport.Contains(a.Function ?? a.Action, funcionalidade) && EndpointSupport.Contains(a.Action, acao) &&
                    EndpointSupport.Contains($"{a.Entity} {a.User} {a.Action}", busca) &&
                    EndpointSupport.Contains(a.IntegrationResult ?? "Não se aplica", integracao) &&
                    (de is null || a.At >= de) && (ate is null || a.At <= ate)).OrderByDescending(a => a.At).ThenBy(a => a.Id);
                if (formato != "csv") return Results.Ok(page.Read(entries));
                string[][] header = [["Data/hora", "Usuário", "Funcionalidade", "Ação", "Entidade", "Antes", "Depois", "Integração"]];
                var rows = entries.Select(a => new[] { a.At.ToOffset(TimeSpan.FromHours(-3)).ToString("dd/MM/yyyy HH:mm:ss"), a.User,
                    a.Function ?? "", a.Action, a.Entity, a.Before ?? "", a.After ?? "", a.IntegrationResult ?? "" });
                return Results.File(ReportRoutes.Csv(header.Concat(rows)), "text/csv; charset=utf-8", "auditoria-balneabilidade.csv");
            }, ct);
        })
            .RequireAuthorization("BAL_OPERAR").Produces<PageResult<Audit>>();
        api.MapGet("/avisos", ([AsParameters] PageQuery page, string? assunto, DateTimeOffset? de, DateTimeOffset? ate,
            IOfficeStore store, CancellationToken ct) =>
        {
            ValidateInterval(de, ate);
            return store.Read(s => page.Read(s.Notices.Where(n => EndpointSupport.Contains($"{n.Subject} {n.Message} {n.Entity}", assunto) &&
                (de is null || n.At >= de) && (ate is null || n.At <= ate)).OrderByDescending(n => n.At).ThenBy(n => n.Id)), ct);
        }).RequireAuthorization("BAL_OPERAR");
        api.MapPut("/avisos/{id:guid}/tratamento", (Guid id, Communications communications, ClaimsPrincipal user, CancellationToken ct) =>
            communications.Resolve(id, EndpointSupport.Actor(user), ct)).RequireAuthorization("BAL_OPERAR");
    }

    private static void ValidateInterval(DateTimeOffset? start, DateTimeOffset? end)
    {
        if (start > end) throw new WorkflowException("A data inicial deve ser anterior ou igual à data final.");
    }

    private sealed record FlagReport(string Installed, Guid? BulletinId, string? MastStatus, string? Observation, DateTimeOffset? ExecutedAt, bool? Swapped);
    private sealed record FlagStockView(FlagStock? Inventory);
    private sealed record FlagStockInput(int? Green, int? Red, int? Masts);
    private sealed record FlagNoteInput(string MastStatus, string Observation);
    private sealed record FlagBulletin(Guid Id, string Code, int Revision, DateOnly End, DateTimeOffset? PublishedAt)
    {
        public static FlagBulletin? From(Bulletin? b) => b is null ? null : new(b.Id, b.Code, b.Revision, b.End, b.PublishedAt);
    }
    private sealed record FlagPlanView(FlagBulletin? Bulletin, FlagOperator? Operator, FlagPlanRow[] Rows, FlagPlan? Saved, bool CanGenerate);
    private sealed record FlagPlanRequest(Guid BulletinId);
    private sealed record FlagPlanReceipt(DateTimeOffset At, string Evidence);
    private sealed record FlagReturn(Flag Flag, FlagBulletin Bulletin, bool Late, DateTimeOffset? ReceivedAt, DateTimeOffset? Deadline);
    private sealed record FlagBulletinView(FlagBulletin? Bulletin);
    private sealed record FlagComparison(Guid BulletinId, string PointCode, string Expected, string? Installed, DateTimeOffset? UpdatedAt,
        string? MastStatus, string? Observation, DateTimeOffset? ExecutedAt, string? Municipality, string? Beach, FlagNote? Note);
}
