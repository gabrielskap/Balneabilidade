/**
 * Script to fetch precise GeoJSON boundaries from the IBGE Malhas API
 * for all São Paulo coastal municipalities and save as a TypeScript data file.
 */

const COASTAL_MUNICIPALITIES = [
  { code: "3555406", name: "Ubatuba" },
  { code: "3510500", name: "Caraguatatuba" },
  { code: "3550704", name: "São Sebastião" },
  { code: "3520400", name: "Ilhabela" },
  { code: "3506359", name: "Bertioga" },
  { code: "3548500", name: "Santos" },
  { code: "3518701", name: "Guarujá" },
  { code: "3513504", name: "Cubatão" },
  { code: "3551009", name: "São Vicente" },
  { code: "3541000", name: "Praia Grande" },
  { code: "3531100", name: "Mongaguá" },
  { code: "3522109", name: "Itanhaém" },
  { code: "3537602", name: "Peruíbe" },
];

async function fetchAll() {
  const features = [];

  for (const mun of COASTAL_MUNICIPALITIES) {
    const url = `https://servicodados.ibge.gov.br/api/v3/malhas/municipios/${mun.code}?formato=application/vnd.geo+json&qualidade=intermediaria`;
    console.log(`Fetching ${mun.name} (${mun.code})...`);
    
    const res = await fetch(url);
    if (!res.ok) {
      console.error(`  ERROR: ${res.status} ${res.statusText}`);
      continue;
    }
    
    const geojson = await res.json();
    
    if (geojson.features && geojson.features.length > 0) {
      const feature = geojson.features[0];
      feature.properties = {
        ...feature.properties,
        name: mun.name,
        ibgeCode: mun.code,
      };
      features.push(feature);
      const coordCount = JSON.stringify(feature.geometry.coordinates).split(",").length;
      console.log(`  OK: ${feature.geometry.type}, ~${coordCount} coords`);
    }
  }

  // Generate TypeScript file
  const tsContent = `/**
 * Precise municipal boundaries for the São Paulo coastal region.
 * Source: IBGE Malhas API v3 (intermediaria quality).
 * Generated: ${new Date().toISOString()}
 *
 * GeoJSON FeatureCollection with ${features.length} municipalities.
 * Coordinates are [longitude, latitude] (GeoJSON standard).
 */

export const spCoastalGeoJSON: GeoJSON.FeatureCollection = ${JSON.stringify(
    { type: "FeatureCollection", features },
    null,
    0
  )};
`;

  const fs = await import("fs");
  const outPath = "./src/data/coastalBoundaries.ts";
  fs.writeFileSync(outPath, tsContent, "utf-8");
  console.log(`\nSaved ${features.length} municipality boundaries to ${outPath}`);
  console.log(`File size: ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB`);
}

fetchAll().catch(console.error);
