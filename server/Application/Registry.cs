using System.Globalization;
using System.Net.Mail;
using Balneabilidade.Domain;

namespace Balneabilidade.Application;

public record CoastalTown(int Id, string Name, string Abbreviation, bool Partner, bool Active, string? UgrhiCode, string? UgrhiName);
public record Beach(Guid Id, string Name, string Abbreviation, decimal LengthMeters, int[] MunicipalityIds, bool? Active);
public record Laboratory(Guid Id, string Name, int MunicipalityId, string? Email, string? Phone,
    int[] CollectionDays, string? Agreement, bool? Active);
public record PointGroup(Guid Id, string Description, bool? Publish, bool? SundayFromAutoLab, bool? Exclusive,
    string? Reason, DateOnly Start, DateOnly? End)
{
    public bool Includes(DateOnly date) => Start <= date && (End is null || End >= date);
}
public record FlagOperator(Guid Id, string Name, string[] Emails, string? Phone, string? AlternatePhone, bool? Active);
public record NewMonitoringPoint(int InfoAguasNumber, string Description, int MunicipalityId, Guid BeachId,
    string Reference, decimal NorthDistance, string Frequency, DateOnly RegisteredOn, CoordinateInput Coordinates, PointMembership[] Memberships);
public record EditMonitoringPoint(string Description, string Reference, string Frequency, CoordinateInput Coordinates, bool Active,
    int? InfoAguasNumber = null, int? MunicipalityId = null, Guid? BeachId = null, decimal? NorthDistance = null,
    int? Sequence = null, DateOnly? RegisteredOn = null, PointMembership[]? Memberships = null,
    string? Municipality = null, string? Beach = null, string? Code = null);

public sealed class Registry(IOfficeStore store, IReadOnlyList<CoastalTown> towns)
{
    public IReadOnlyList<CoastalTown> Towns => towns;

    public Task<Beach> SaveBeach(Guid? id, Beach input, string actor, CancellationToken token) => store.Write(state =>
    {
        var previous = Existing(state.Beaches, b => b.Id, id);
        var abbreviation = Text(input.Abbreviation, 10, "sigla").ToUpperInvariant();
        if (abbreviation.Any(c => !char.IsAsciiLetterOrDigit(c)))
            throw new WorkflowException("Informe uma sigla com letras sem acento ou números.");
        if (previous is not null && previous.Abbreviation != abbreviation)
            throw new WorkflowException("A sigla da praia permanece fixa após o cadastro.", 409);
        var municipalityIds = input.MunicipalityIds?.Distinct().ToArray() ?? [];
        if (municipalityIds.Length == 0 || municipalityIds.Any(value => !towns.Any(t => t.Id == value)))
            throw new WorkflowException("Selecione pelo menos um município do cadastro de referência.");
        if (state.Points.Any(p => previous is not null && p.Registration is { } r &&
            r.BeachId == previous.Id && !municipalityIds.Contains(r.MunicipalityId)))
            throw new WorkflowException("Há ponto cadastrado no município que seria removido da praia.", 409);
        if (state.Beaches.Any(b => b.Id != id && b.Abbreviation == abbreviation && b.MunicipalityIds.Intersect(municipalityIds).Any()))
            throw new WorkflowException("Já existe uma praia com essa sigla em um dos municípios selecionados.", 409);
        if (input.LengthMeters < 0 || input.LengthMeters >= 1_000_000_000 || decimal.Round(input.LengthMeters, 3) != input.LengthMeters)
            throw new WorkflowException("Informe a extensão em metros com até três casas decimais.");
        var beach = input with { Id = id ?? Guid.NewGuid(), Name = Text(input.Name, 50, "nome da praia"),
            Abbreviation = abbreviation, MunicipalityIds = municipalityIds, Active = Status(input.Active) };
        Write(state, state.Beaches, previous, beach, actor, "Praias", beach.Id);
        return beach;
    }, token);

    public Task<Laboratory> SaveLaboratory(Guid? id, Laboratory input, string actor, CancellationToken token) => store.Write(state =>
    {
        var previous = Existing(state.Laboratories, l => l.Id, id);
        _ = Town(input.MunicipalityId);
        var days = input.CollectionDays?.Distinct().Order().ToArray() ?? [];
        if (days.Any(day => day is < 0 or > 6))
            throw new WorkflowException("Selecione dias da semana válidos para a coleta.");
        var laboratory = input with { Id = id ?? Guid.NewGuid(), Name = Text(input.Name, 120, "nome do laboratório"),
            Email = Email(input.Email), Phone = Phone(input.Phone), CollectionDays = days,
            Agreement = Optional(input.Agreement, 1000, "detalhamento do convênio"), Active = Status(input.Active) };
        Write(state, state.Laboratories, previous, laboratory, actor, "Laboratórios conveniados", laboratory.Id);
        return laboratory;
    }, token);

    public Task<PointGroup> SaveGroup(Guid? id, PointGroup input, string actor, CancellationToken token) => store.Write(state =>
    {
        var previous = Existing(state.Groups, g => g.Id, id);
        CheckDates(input.Start, input.End, previous?.Start);
        if (input.Publish is null || input.SundayFromAutoLab is null || input.Exclusive is null)
            throw new WorkflowException("Escolha Sim ou Não para os três indicadores.");
        var group = input with { Id = id ?? Guid.NewGuid(), Description = Text(input.Description, 50, "descrição do grupo"),
            Reason = Optional(input.Reason, 500, "motivo da criação") };
        if (previous is not null && (group.Exclusive != previous.Exclusive || group.Start != previous.Start || group.End != previous.End))
        {
            var lookup = state.Groups.ToDictionary(g => g.Id);
            foreach (var point in state.Points.Where(p => p.Registration?.Memberships.Any(m => m.GroupId == group.Id) == true))
                CheckExclusive(point.Registration!.Memberships, id => id == group.Id ? group : lookup.GetValueOrDefault(id));
        }
        Write(state, state.Groups, previous, group, actor, "Grupos de pontos", group.Id);
        return group;
    }, token);

    public Task<FlagOperator> SaveOperator(Guid? id, FlagOperator input, string actor, CancellationToken token) => store.Write(state =>
    {
        var previous = Existing(state.FlagOperators, o => o.Id, id);
        var active = Status(input.Active);
        if (active && state.FlagOperators.Any(o => o.Id != id && o.Active == true))
            throw new WorkflowException("Já existe uma operadora ativa. Inative-a antes de ativar outra.", 409);
        var emails = (input.Emails ?? []).Select(Email).OfType<string>().Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        var next = input with { Id = id ?? Guid.NewGuid(), Name = Text(input.Name, 120, "empresa operadora"),
            Emails = emails, Phone = Phone(input.Phone), AlternatePhone = Phone(input.AlternatePhone), Active = active };
        Write(state, state.FlagOperators, previous, next, actor, "Operadores de bandeiras", next.Id);
        return next;
    }, token);

    public Task<Point> CreatePoint(NewMonitoringPoint input, string actor, CancellationToken token) => store.Write(state =>
    {
        if (input.InfoAguasNumber <= 0 || input.RegisteredOn == default || input.RegisteredOn > Workflow.Today ||
            input.NorthDistance < 0 || input.NorthDistance >= 1_000_000_000 || decimal.Round(input.NorthDistance, 3) != input.NorthDistance)
            throw new WorkflowException("Informe número InfoÁguas, data de cadastro e distância válidos.");
        if (state.Points.Any(p => p.Registration?.InfoAguasNumber == input.InfoAguasNumber))
            throw new WorkflowException("O número InfoÁguas já está vinculado a um ponto.", 409);
        var town = Town(input.MunicipalityId);
        var beach = state.Beaches.SingleOrDefault(b => b.Id == input.BeachId && b.Active == true && b.MunicipalityIds.Contains(town.Id));
        if (!town.Active || beach is null)
            throw new WorkflowException("Selecione município ativo e praia ativa que abranja esse município.");
        var groups = state.Groups.ToDictionary(g => g.Id);
        var memberships = input.Memberships ?? [];
        if (memberships.Length == 0 || memberships.Any(m => m is null || m.Start == default || m.End is not null ||
            !groups.TryGetValue(m.GroupId, out var group) || !group.Includes(m.Start)) ||
            memberships.Select(m => m.GroupId).Distinct().Count() != memberships.Length)
            throw new WorkflowException("Informe pelo menos um grupo, com início dentro da vigência do grupo e sem duplicidades.");
        memberships = memberships.Select(m => ValidateMembership(groups[m.GroupId], m, Guid.NewGuid())).ToArray();
        CheckExclusive(memberships, id => groups.GetValueOrDefault(id));
        var sequence = state.Points.Where(p => p.Registration is { } r && r.MunicipalityId == town.Id && r.BeachId == beach.Id)
            .Select(p => p.Registration!.Sequence).DefaultIfEmpty().Max() + 1;
        var distance = input.NorthDistance.ToString("0.###", CultureInfo.InvariantCulture).Replace('.', 'P');
        var code = $"{town.Abbreviation}-{beach.Abbreviation}-{sequence:D2}-{distance}";
        if (state.Points.Any(p => p.Code == code))
            throw new WorkflowException("O código de apresentação já está em uso. Confira as referências locais.", 409);
        var coordinates = PointCoordinates.Validate(input.Coordinates);
        var registration = new PointRegistration(input.InfoAguasNumber, Text(input.Description, 100, "descrição"),
            town.Id, beach.Id, Text(input.Reference, 100, "local de referência"), input.NorthDistance, Frequency(input.Frequency),
            input.RegisteredOn, sequence, coordinates.Input, memberships);
        var point = new Point(code, beach.Name, town.Name, coordinates.Latitude, coordinates.Longitude, Registration: registration);
        state.Points.Add(point);
        OfficeAudit.Record(state, actor, "Pontos de Balneabilidade · Cadastro", code, null, point);
        return point;
    }, token);

    public Task<PointMembership> SaveMembership(string code, Guid? id, MembershipChange input, string actor, CancellationToken token)
        => ChangeMembership(code, id, actor, (previous, groups) =>
        {
            if (previous is not null && input.GroupId != previous.GroupId)
                throw new WorkflowException("O grupo do vínculo permanece fixo.", 409);
            var group = groups.GetValueOrDefault(input.GroupId) ?? throw new WorkflowException("Grupo não encontrado.", 404);
            CheckDates(input.Start, previous?.End, previous?.Start);
            return ValidateMembership(group, new(input.GroupId, input.Start, input.Reason, previous?.End, CollectionDays: input.CollectionDays),
                id ?? Guid.NewGuid());
        }, token);

    public Task<PointMembership> CloseMembership(string code, Guid id, DateOnly end, string actor, CancellationToken token)
        => ChangeMembership(code, id, actor, (previous, _) =>
        {
            if (previous!.End is not null)
                throw new WorkflowException("O vínculo já tem uma data de encerramento.", 409);
            CheckDates(previous.Start, end, previous.Start);
            return previous with { End = end };
        }, token);

    private Task<PointMembership> ChangeMembership(string code, Guid? id, string actor,
        Func<PointMembership?, IReadOnlyDictionary<Guid, PointGroup>, PointMembership> change, CancellationToken token) => store.Write(state =>
    {
        var index = state.Points.FindIndex(p => p.Code == code);
        if (index < 0 || state.Points[index].Registration is not { } registration)
            throw new WorkflowException("Ponto com cadastro específico não encontrado.", 404);
        var previous = registration.Memberships.SingleOrDefault(m => m.Id == id);
        if (id is not null && previous is null) throw new WorkflowException("Vínculo não encontrado.", 404);
        var groups = state.Groups.ToDictionary(g => g.Id);
        var next = change(previous, groups);
        var others = registration.Memberships.Where(m => m.Id != id).ToArray();
        if (others.Any(m => m.GroupId == next.GroupId && Overlaps(m.Start, m.End, next.Start, next.End)))
            throw new WorkflowException("Já existe vínculo para o mesmo grupo no período.", 409);
        PointMembership[] memberships = [.. others, next];
        CheckExclusive(memberships, groupId => groups.GetValueOrDefault(groupId));
        state.Points[index] = state.Points[index] with { Registration = registration with { Memberships = memberships } };
        OfficeAudit.Record(state, actor, "Vínculos de pontos · " + (previous is null ? "Cadastro" : next.End != previous.End ? "Encerramento" : "Alteração"),
            code, previous, next);
        return next;
    }, token);

    private static PointMembership ValidateMembership(PointGroup group, PointMembership input, Guid id)
    {
        if (!group.Includes(input.Start)) throw new WorkflowException("A data do vínculo precisa pertencer à vigência do grupo.");
        var reason = Optional(input.Reason, 500, "motivo do vínculo");
        var days = input.CollectionDays?.Distinct().Order().ToArray() ?? [];
        if (IsGroup(group, "Incondicionalmente Impróprio") && reason is null)
            throw new WorkflowException("Informe o motivo para o grupo Incondicionalmente Impróprio.");
        if (days.Any(d => d is < 0 or > 6) || IsGroup(group, "Intensificado") && days.Length == 0)
            throw new WorkflowException("Informe dias da semana válidos para o monitoramento intensificado.");
        return input with { Id = id, Reason = reason, CollectionDays = days };
    }

    public static bool IsGroup(PointGroup group, string name) => string.Compare(group.Description, name,
        CultureInfo.GetCultureInfo("pt-BR"), CompareOptions.IgnoreCase | CompareOptions.IgnoreNonSpace) == 0;

    public Task<Point> EditPoint(string code, EditMonitoringPoint input, string actor, CancellationToken token) => store.Write(state =>
    {
        var index = state.Points.FindIndex(p => p.Code == code);
        if (index < 0) throw new WorkflowException("Ponto não encontrado.", 404);
        var previous = state.Points[index];
        var registration = previous.Registration;
        var coordinates = PointCoordinates.Validate(input.Coordinates);
        if (input.InfoAguasNumber is not null && input.InfoAguasNumber != registration?.InfoAguasNumber ||
            input.MunicipalityId is not null && input.MunicipalityId != registration?.MunicipalityId ||
            input.BeachId is not null && input.BeachId != registration?.BeachId ||
            input.NorthDistance is not null && input.NorthDistance != registration?.NorthDistance ||
            input.Sequence is not null && input.Sequence != registration?.Sequence ||
            input.RegisteredOn is not null && input.RegisteredOn != registration?.RegisteredOn || input.Memberships is not null ||
            input.Municipality is not null && input.Municipality != previous.Municipality ||
            input.Beach is not null && input.Beach != previous.Beach || input.Code is not null && input.Code != previous.Code)
            throw new WorkflowException("Identificação, município, praia, distância, data, sequencial e vínculos são protegidos nesta alteração.", 409);
        if (registration is null && coordinates.Input.Kind != "LAT_LONG")
            throw new WorkflowException("O ponto legado admite atualização de latitude e longitude. O cadastro original precisa ser conciliado para guardar UTM.", 409);
        var next = previous with { Active = input.Active, Latitude = coordinates.Latitude, Longitude = coordinates.Longitude,
            Registration = registration is null ? null : registration with { Description = Text(input.Description, 100, "descrição"),
                Reference = Text(input.Reference, 100, "local de referência"), Frequency = Frequency(input.Frequency), Coordinates = coordinates.Input } };
        state.Points[index] = next;
        OfficeAudit.Record(state, actor, "Pontos de Balneabilidade · Alteração", code, previous, next);
        if (previous.Active != next.Active)
            OfficeAudit.Record(state, actor, "Pontos de Balneabilidade · Mudança de situação", code, previous.Active, next.Active);
        return next;
    }, token);

    public static bool Publishable(Point point, IReadOnlyDictionary<Guid, PointGroup> groups, DateOnly date)
    {
        if (!point.Active || !point.Public) return false;
        if (point.Registration is not { } registration) return true;
        return registration.RegisteredOn <= date &&
            registration.Memberships.Any(m => m.Start <= date && (m.End is null || m.End >= date) &&
                groups.GetValueOrDefault(m.GroupId) is { Publish: true } group && group.Includes(date));
    }

    internal static bool Overlaps(DateOnly start, DateOnly? end, DateOnly otherStart, DateOnly? otherEnd)
        => (end is null || end >= otherStart) && (otherEnd is null || otherEnd >= start);

    internal static void CheckDates(DateOnly start, DateOnly? end, DateOnly? previousStart)
    {
        if (start == default || end < start)
            throw new WorkflowException("Informe uma vigência inicial válida e final igual ou posterior ao início.");
        if (previousStart is { } old && old != start && (old <= Workflow.Today || start < Workflow.Today))
            throw new WorkflowException("A data inicial só pode ser alterada antes do início da vigência, sem retroagir.", 409);
    }

    private static void CheckExclusive(PointMembership[] memberships, Func<Guid, PointGroup?> findGroup)
    {
        foreach (var membership in memberships.Where(m => findGroup(m.GroupId)?.Exclusive == true))
        {
            var exclusiveGroup = findGroup(membership.GroupId)!;
            var start = Later(membership.Start, exclusiveGroup.Start);
            var end = Earlier(membership.End, exclusiveGroup.End);
            if (end < start) continue;
            if (memberships.Any(other => other.GroupId != membership.GroupId && findGroup(other.GroupId) is { } group &&
                !(Earlier(other.End, group.End) < Later(other.Start, group.Start)) &&
                Overlaps(start, end, Later(other.Start, group.Start), Earlier(other.End, group.End))))
                throw new WorkflowException("Um grupo exclusivo não pode coexistir com outro grupo no mesmo período para o ponto.", 409);
        }
    }

    private static DateOnly Later(DateOnly a, DateOnly b) => a >= b ? a : b;
    private static DateOnly? Earlier(DateOnly? a, DateOnly? b) => a is null || (b is not null && b < a) ? b : a;
    private CoastalTown Town(int id) => towns.SingleOrDefault(t => t.Id == id)
        ?? throw new WorkflowException("Município não encontrado no cadastro de referência.");

    private static bool Status(bool? value) => value ?? throw new WorkflowException("Selecione uma situação.");
    private static string Frequency(string value) => value is "SEMANAL" or "MENSAL" ? value
        : throw new WorkflowException("Selecione a periodicidade Semanal ou Mensal.");
    internal static string Text(string? value, int length, string field) => Optional(value, length, field)
        ?? throw new WorkflowException("Informe " + field + ".");
    internal static string? Optional(string? value, int length, string field)
    {
        value = value?.Trim();
        if (value?.Length > length) throw new WorkflowException($"O campo {field} aceita até {length} caracteres.");
        return string.IsNullOrEmpty(value) ? null : value;
    }
    internal static string? Email(string? value)
    {
        value = Optional(value, 254, "e-mail");
        if (value is not null && (!MailAddress.TryCreate(value, out var email) ||
            !string.Equals(value, email.Address, StringComparison.OrdinalIgnoreCase) || !email.Host.Contains('.')))
            throw new WorkflowException("Informe um endereço de e-mail válido.");
        return value;
    }
    private static string? Phone(string? value)
    {
        value = Optional(value, 30, "telefone");
        if (value is not null && (value.Count(char.IsAsciiDigit) is < 10 or > 13 ||
            value.Any(c => !char.IsAsciiDigit(c) && c is not (' ' or '+' or '(' or ')' or '-'))))
            throw new WorkflowException("Informe um telefone válido com DDD.");
        return value;
    }
    internal static T? Existing<T>(IEnumerable<T> rows, Func<T, Guid> key, Guid? id) where T : class =>
        id is null ? null : rows.SingleOrDefault(row => key(row) == id) ?? throw new WorkflowException("Cadastro não encontrado.", 404);
    internal static void Write<T>(OfficeState state, List<T> rows, T? previous, T next, string actor, string name, Guid id) where T : class
    {
        if (previous is null) rows.Add(next);
        else rows[rows.IndexOf(previous)] = next;
        OfficeAudit.Record(state, actor, name + (previous is null ? " · Cadastro" : " · Alteração"), id.ToString(), previous, next);
    }
}

public record MembershipChange(Guid GroupId, DateOnly Start, string? Reason, int[]? CollectionDays);
