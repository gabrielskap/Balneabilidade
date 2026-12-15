using System.Text.Json;
using Balneabilidade.Application;

internal static class MunicipalReference
{
    public static IReadOnlyList<CoastalTown> Load(IConfiguration configuration, bool development)
    {
        var file = configuration["Balneabilidade:MunicipalReferenceFile"];
        if (!string.IsNullOrWhiteSpace(file))
        {
            var towns = JsonSerializer.Deserialize<CoastalTown[]>(File.ReadAllText(file), new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? [];
            if (towns.Any(t => t is null || t.Id <= 0 || string.IsNullOrWhiteSpace(t.Name) ||
                string.IsNullOrWhiteSpace(t.Abbreviation) || t.Abbreviation.Length > 10 ||
                t.Abbreviation.Any(c => !char.IsAsciiLetterOrDigit(c))) ||
                towns.Select(t => t.Id).Distinct().Count() != towns.Length ||
                towns.Select(t => t.Abbreviation).Distinct(StringComparer.OrdinalIgnoreCase).Count() != towns.Length)
                throw new InvalidDataException("A referência municipal possui identificação ou sigla inválida ou repetida.");
            return towns.Select(t => t with { Abbreviation = t.Abbreviation.ToUpperInvariant() }).ToArray();
        }
        return development ? DevelopmentTowns : [];
    }

    // Local reference values from the demonstrative prototype supplied with Balneabilidade.
    private static readonly CoastalTown[] DevelopmentTowns =
    [
        new(485, "Santos", "ST", true, true, "UGRHI-07", "Baixada Santista"),
        new(410, "Praia Grande", "PG", false, true, "UGRHI-07", "Baixada Santista"),
        new(510, "São Vicente", "SV", false, true, "UGRHI-07", "Baixada Santista"),
        new(187, "Guarujá", "GRJ", false, true, "UGRHI-07", "Baixada Santista"),
        new(63, "Bertioga", "BTG", false, true, "UGRHI-07", "Baixada Santista"),
        new(554, "Ubatuba", "UBT", false, true, "UGRHI-03", "Litoral Norte"),
        new(507, "São Sebastião", "SS", false, true, "UGRHI-03", "Litoral Norte"),
        new(204, "Ilhabela", "ILH", true, true, "UGRHI-03", "Litoral Norte"),
        new(105, "Caraguatatuba", "CRG", false, true, "UGRHI-03", "Litoral Norte"),
        new(221, "Itanhaém", "ITN", false, true, "UGRHI-07", "Baixada Santista"),
        new(311, "Mongaguá", "MNG", false, true, "UGRHI-07", "Baixada Santista"),
        new(376, "Peruíbe", "PRB", false, true, "UGRHI-11", "Ribeira de Iguape e Litoral Sul"),
        new(203, "Iguape", "IGP", false, true, "UGRHI-11", "Ribeira de Iguape e Litoral Sul"),
        new(2044, "Ilha Comprida", "IC", false, true, "UGRHI-11", "Ribeira de Iguape e Litoral Sul"),
        new(99, "Cananéia", "CNN", false, false, "UGRHI-11", "Ribeira de Iguape e Litoral Sul")
    ];
}
