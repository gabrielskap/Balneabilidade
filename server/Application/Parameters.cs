using Balneabilidade.Domain;

namespace Balneabilidade.Application;

public record ClassificationRule(Guid Id, string Kind, string Description, string? Indicator, string? Unit,
    string? Sign, decimal? Limit, decimal? Percent, bool? LastSample, string? Category, string? CategoryCode,
    string? Subcategory, string? SubcategoryCode, string? Grade, string? LowerSign, decimal? LowerBound,
    string? UpperSign, decimal? UpperBound, DateOnly Start, DateOnly? End, int Version = 1, Guid? Replaces = null);
public record UnitConversion(Guid Id, string Source, string Destination, decimal Factor, string? Description, bool? Active);

public sealed class Parameters(IOfficeStore store)
{
    public static readonly string[] RuleKinds = ["legal-mensal", "legal-semanal", "oms", "anual-mensal", "anual-semanal"];

    public Task<ClassificationRule> Save(string kind, Guid? id, ClassificationRule input, string actor, CancellationToken token)
    {
        if (!RuleKinds.Contains(kind)) throw new WorkflowException("Tipo de critério não encontrado.", 404);
        var normalized = Normalize(kind, id, input);
        return store.Write(state =>
        {
            var previous = Registry.Existing(state.Rules.Where(r => r.Kind == kind), r => r.Id, id);
            var rule = normalized with { Version = previous?.Version ?? 1, Replaces = previous?.Replaces };
            Registry.CheckDates(rule.Start, rule.End, previous?.Start);
            if (previous is not null && previous.Start <= Workflow.Today &&
                rule with { Description = previous.Description, End = previous.End } != previous)
                throw new WorkflowException("Parâmetros de classificação e início da vigência estão bloqueados a partir do dia inicial.", 409);
            if (state.Rules.Any(r => r.Id != id && Key(r) == Key(rule) && Registry.Overlaps(rule.Start, rule.End, r.Start, r.End)))
                throw new WorkflowException("Já existe um registro para a mesma chave em uma vigência sobreposta.", 409);
            Registry.Write(state, state.Rules, previous, rule, actor, "Padrões e critérios · " + kind, rule.Id);
            return rule;
        }, token);
    }

    public Task<ClassificationRule> Version(string kind, Guid id, ClassificationRule input, string actor, CancellationToken token)
    {
        if (!RuleKinds.Contains(kind)) throw new WorkflowException("Tipo de critério não encontrado.", 404);
        var next = Normalize(kind, null, input);
        Registry.CheckDates(next.Start, next.End, null);
        return store.Write(state =>
        {
            var previous = state.Rules.SingleOrDefault(r => r.Kind == kind && r.Id == id)
                ?? throw new WorkflowException("Critério de origem não encontrado.", 404);
            if (Key(previous) != Key(next) || next.Start <= previous.Start || next.Start <= Workflow.Today ||
                previous.End < next.Start.AddDays(-1) || state.Rules.Any(r => r.Replaces == id))
                throw new WorkflowException("Preserve o tipo, parâmetro e classe da regra e indique uma vigência futura contígua.", 409);
            if (state.Rules.Any(r => r.Id != id && Key(r) == Key(next) && Registry.Overlaps(next.Start, next.End, r.Start, r.End)))
                throw new WorkflowException("Já existe um critério para a mesma chave nessa vigência.", 409);
            var closed = previous with { End = next.Start.AddDays(-1) };
            var version = next with { Version = previous.Version + 1, Replaces = previous.Id };
            state.Rules[state.Rules.IndexOf(previous)] = closed;
            state.Rules.Add(version);
            OfficeAudit.Record(state, actor, "Versionar critério", previous.Id.ToString(), previous, new { closed, version });
            return version;
        }, token);
    }

    public Task<UnitConversion> SaveConversion(Guid? id, UnitConversion input, string actor, CancellationToken token)
        => store.Write(state =>
        {
            var previous = Registry.Existing(state.Conversions, r => r.Id, id);
            var source = Registry.Text(input.Source, 35, "unidade de origem").ToUpperInvariant();
            var destination = Registry.Text(input.Destination, 35, "unidade de destino").ToUpperInvariant();
            if (source == destination || input.Factor <= 0 || input.Active is null)
                throw new WorkflowException("Informe unidades diferentes, fator positivo e situação.");
            var rule = input with { Id = id ?? Guid.NewGuid(), Source = source, Destination = destination,
                Description = Registry.Optional(input.Description, 500, "descrição da conversão") };
            if (previous is not null && rule with { Active = previous.Active } != previous)
                throw new WorkflowException("Somente a situação é editável. Cadastre outra conversão para mudar a fórmula.", 409);
            if (rule.Active == true && state.Conversions.Any(r => r.Id != id && r.Active == true &&
                r.Source == source && r.Destination == destination))
                throw new WorkflowException("Já existe uma conversão ativa para esse par.", 409);
            Registry.Write(state, state.Conversions, previous, rule, actor, "Conversões de unidade", rule.Id);
            return rule;
        }, token);

    private static ClassificationRule Normalize(string kind, Guid? id, ClassificationRule input)
    {
        var legal = kind.StartsWith("legal-", StringComparison.Ordinal);
        var weeklyLegal = kind == "legal-semanal";
        var annualWeekly = kind == "anual-semanal";
        var annual = kind.StartsWith("anual-", StringComparison.Ordinal);
        var oms = kind == "oms";
        var indicator = annualWeekly ? null : input.Indicator?.Trim().ToUpperInvariant();
        if (!annualWeekly && (indicator is null || !Conama274.Recognizes(indicator)))
            throw new WorkflowException("Selecione um parâmetro microbiológico conhecido.");
        if (weeklyLegal && (input.Percent is null or < 0 or > 100 || input.LastSample is null))
            throw new WorkflowException("Informe o percentual de 0 a 100 e o indicador de última coleta.");
        if ((annual || oms) && (!Pair(input.LowerSign, input.LowerBound) || !Pair(input.UpperSign, input.UpperBound) ||
            input.LowerBound is null && input.UpperBound is null || input.LowerBound > input.UpperBound ||
            annual && (input.LowerBound is > 100 || input.UpperBound is > 100)))
            throw new WorkflowException("Informe os limites e sinais correspondentes em uma faixa válida.");
        var grades = oms ? new[] { "Muito Boa", "Boa", "Regular", "Ruim" } : ["Ótima", "Boa", "Regular", "Ruim", "Péssima"];
        if ((oms || annual) && !grades.Contains(input.Grade))
            throw new WorkflowException("Selecione uma classificação aplicável ao critério.");
        var limitRequired = legal || kind == "anual-mensal";
        if (limitRequired && (input.Limit is null || !Pair(input.Sign, input.Limit)))
            throw new WorkflowException("Informe sinal e valor de referência válidos.");
        return new(id ?? Guid.NewGuid(), kind, Registry.Text(input.Description, 500, "descritivo"),
            indicator, annualWeekly ? null : Registry.Text(input.Unit, 35, "unidade").ToUpperInvariant(),
            limitRequired ? input.Sign : null, limitRequired ? input.Limit : null,
            weeklyLegal ? input.Percent : null, weeklyLegal ? input.LastSample : null,
            legal || annualWeekly ? Registry.Text(input.Category, 60, "categoria") : null,
            legal ? Registry.Text(input.CategoryCode, 15, "sigla da categoria").ToUpperInvariant() : null,
            legal || annualWeekly ? Registry.Optional(input.Subcategory, 60, "subcategoria") : null,
            legal ? Registry.Optional(input.SubcategoryCode, 15, "sigla da subcategoria")?.ToUpperInvariant() : null,
            oms || annual ? input.Grade : null, oms || annual ? input.LowerSign : null, oms || annual ? input.LowerBound : null,
            oms || annual ? input.UpperSign : null, oms || annual ? input.UpperBound : null, input.Start, input.End);
    }

    private static bool Pair(string? sign, decimal? value) => value is null ? sign is null
        : value >= 0 && sign is "<" or "<=" or "=" or ">=" or ">";
    private static (string Kind, string? Indicator, string? Class, bool? Last) Key(ClassificationRule r)
        => (r.Kind, r.Indicator, r.Grade ?? r.SubcategoryCode ?? r.Subcategory?.ToUpperInvariant() ?? r.CategoryCode, r.LastSample);
}
