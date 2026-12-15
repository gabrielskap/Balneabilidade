using System.Text.Json;
using System.Text.Json.Serialization;
using Balneabilidade.Application;

namespace Balneabilidade.PersistenceDraft;

internal sealed class OfficeRow
{
    public string Kind { get; set; } = "";
    public string Key { get; set; } = "";
    public int Position { get; set; }
    public string Payload { get; set; } = "";
    public long? ModelId { get; set; }
}

internal sealed class StoreRevision
{
    public int Id { get; set; }
    public long Revision { get; set; }
    public string? ImportHash { get; set; }
}

internal static class OfficeRows
{
    internal static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow
    };

    private interface ICollectionMap
    {
        IEnumerable<OfficeRow> Pack(OfficeState state);
        void Restore(OfficeState state, ILookup<string, OfficeRow> rows);
    }

    private sealed class CollectionMap<T>(string name, Func<OfficeState, List<T>> list, Func<T, string> key) : ICollectionMap
    {
        public IEnumerable<OfficeRow> Pack(OfficeState state)
            => list(state).Select((row, index) => new OfficeRow
            {
                Kind = name, Key = key(row), Position = index, Payload = JsonSerializer.Serialize(row, Json)
            });

        public void Restore(OfficeState state, ILookup<string, OfficeRow> rows)
            => list(state).AddRange(rows[name].OrderBy(row => row.Position).Select(Unpack<T>));
    }

    private static CollectionMap<T> Map<T>(string name, Func<OfficeState, List<T>> list, Func<T, Guid> key)
        => new(name, list, row => key(row).ToString("D"));

    private static readonly ICollectionMap[] Collections =
    [
        new CollectionMap<Domain.Point>("ponto", s => s.Points, p => p.Code),
        Map("praia", s => s.Beaches, p => p.Id),
        Map("laboratorio", s => s.Laboratories, l => l.Id),
        Map("grupo", s => s.Groups, g => g.Id),
        Map("operadora", s => s.FlagOperators, o => o.Id),
        Map("criterio", s => s.Rules, r => r.Id),
        Map("conversao", s => s.Conversions, c => c.Id),
        Map("destinatario", s => s.Recipients, r => r.Id),
        Map("aviso", s => s.Notices, n => n.Id),
        Map("resultado", s => s.LaboratoryResults, r => r.Id),
        Map("lote", s => s.Batches, b => b.Id),
        Map("boletim", s => s.Bulletins, b => b.Id),
        new CollectionMap<Restriction>("ocorrencia", s => s.Restrictions, r => $"{r.PointCode}/{r.End:yyyy-MM-dd}"),
        new CollectionMap<Flag>("bandeira", s => s.Flags, f => $"{f.BulletinId:D}/{f.PointCode}"),
        Map("auditoria", s => s.Audits, a => a.Id)
    ];

    public static Dictionary<(string Kind, string Key), OfficeRow> Pack(OfficeState state)
    {
        var rows = new Dictionary<(string, string), OfficeRow>();
        foreach (var row in Collections.SelectMany(map => map.Pack(state)))
        {
            if (string.IsNullOrWhiteSpace(row.Key) || row.Key.Length > 220 || !rows.TryAdd((row.Kind, row.Key), row))
                throw new InvalidDataException($"Identificador vazio, inválido ou repetido em {row.Kind}: {row.Key}");
        }
        return rows;
    }

    public static OfficeState Restore(IEnumerable<OfficeRow> rows)
    {
        var lookup = rows.ToLookup(r => r.Kind);
        var result = new OfficeState();
        foreach (var collection in Collections) collection.Restore(result, lookup);
        if (Collections.Sum(c => c.Pack(result).Count()) != lookup.Sum(g => g.Count()))
            throw new InvalidDataException("A base contém um tipo de registro não suportado por esta versão.");
        return result;
    }

    public static T Unpack<T>(OfficeRow row)
        => JsonSerializer.Deserialize<T>(row.Payload, Json) ?? throw new InvalidDataException($"Registro inválido: {row.Kind}/{row.Key}");
}
