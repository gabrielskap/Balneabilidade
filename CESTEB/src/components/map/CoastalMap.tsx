import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  spCoastalGeoJSON,
  coastalMunicipalitiesMeta,
  coastalNetworkStations,
  type CoastalNetworkStation,
} from "../../data/coastalBoundaries";

export interface MapBeachPoint {
  id: string;
  code: string;
  name: string;
  municipality: string;
  latitude: number;
  longitude: number;
  flagColor: "verde" | "amarela" | "vermelha" | "cinza";
  status: string;
  result: string;
  resultLabel?: string;
}

interface CoastalMapProps {
  points: MapBeachPoint[];
  selectedPointId: string | null;
  onSelectPoint: (id: string) => void;
  mapLayer: "balneabilidade" | "rede";
  isExpanded: boolean;
  onScaleChange?: (scaleText: string) => void;
  showReferenceBeachCounts?: boolean;
}

/* ─── CETESB flag-colour palette ─── */
const FLAG_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  verde: { bg: "#168821", border: "#ffffff", text: "#ffffff" },
  amarela: { bg: "#ffcd07", border: "#422d19", text: "#422d19" },
  vermelha: { bg: "#e52207", border: "#ffffff", text: "#ffffff" },
  // Sem classificação publicada (gov-gray-60): não sugere Própria nem Imprópria
  cinza: { bg: "#636363", border: "#ffffff", text: "#ffffff" },
};

/* ─── Ícone de Bandeira Oficial CETESB (idêntico ao sistema da imagem) ─── */
function createFlagIcon(
  flagColor: MapBeachPoint["flagColor"],
  isSelected: boolean
): L.DivIcon {
  const c = FLAG_COLORS[flagColor];
  const flagWidth = isSelected ? 24 : 18;
  const flagHeight = isSelected ? 16 : 12;
  const mastHeight = isSelected ? 30 : 22;

  // Bandeira com mastro idêntica à do print CETESB
  return L.divIcon({
    className: "cesteb-flag-marker",
    iconSize: [flagWidth + 4, mastHeight + 4],
    iconAnchor: [3, mastHeight],
    popupAnchor: [12, -mastHeight / 2],
    html: `
      <div style="position:relative;width:${flagWidth + 6}px;height:${mastHeight + 2}px;cursor:pointer;filter:drop-shadow(0 1px 3px rgba(0,0,0,0.6));">
        <!-- Mastro -->
        <div style="position:absolute;left:2px;bottom:0;width:2px;height:${mastHeight}px;background:#ffffff;border-radius:1px;box-shadow:0 0 2px rgba(0,0,0,0.8);"></div>
        <div style="position:absolute;left:1px;top:0;width:4px;height:4px;border-radius:50%;background:#e0e0e0;box-shadow:0 0 2px rgba(0,0,0,0.8);"></div>
        <!-- Tecido da Bandeira -->
        <div style="
          position:absolute;
          left:4px;
          top:2px;
          width:${flagWidth}px;
          height:${flagHeight}px;
          background:${c.bg};
          border:1px solid rgba(255,255,255,0.9);
          border-left:none;
          border-radius:0 3px 3px 0;
          box-shadow:0 1px 3px rgba(0,0,0,0.4);
          transition:transform 0.15s ease;
          ${isSelected ? "transform:scale(1.2) translateY(-2px);" : ""}
        "></div>
      </div>
    `,
  });
}

/* ─── Ícone de Estação da Rede Oceanográfica ─── */
function createNetworkStationIcon(
  station: CoastalNetworkStation,
  isSelected: boolean
): L.DivIcon {
  const isBoia = station.type === "boia";
  const size = isSelected ? 30 : 22;
  const color = station.status === "atencao" ? "#ffcd07" : "#0099FF";

  return L.divIcon({
    className: "cesteb-network-marker",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:50%;
        background:${isBoia ? "#014550" : "#1A5F89"};
        border:2px solid ${color};
        display:flex;
        align-items:center;
        justify-content:center;
        box-shadow:0 0 8px ${color}, 0 2px 6px rgba(0,0,0,0.6);
        color:#ffffff;
        font-size:${size > 24 ? 12 : 10}px;
        cursor:pointer;
        transition:transform 0.2s;
        ${isSelected ? "transform:scale(1.25);" : ""}
      ">
        <i class="fas ${isBoia ? "fa-broadcast-tower" : "fa-tint"}"></i>
      </div>
    `,
  });
}

/* ─── Template do Popup de Praia (Balneabilidade) ─── */
function escapePopupText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function beachPopupHtml(pt: MapBeachPoint): string {
  const statusLabel =
    pt.status === "propria"
      ? "PRÓPRIA"
      : pt.status === "atencao"
      ? "ATENÇÃO"
      : pt.status === "impropria"
      ? "IMPRÓPRIA"
      : "SEM CLASSIFICAÇÃO";
  const resultLabel = pt.resultLabel ?? (pt.status === "indeterminada" ? "Situação" : "Enterococos");
  const c = FLAG_COLORS[pt.flagColor];

  return `
    <div style="font-family:'Montserrat',sans-serif;min-width:210px;padding:4px 2px;">
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e0e0e0;padding-bottom:5px;margin-bottom:6px;">
        <span style="font-family:'Montserrat',sans-serif;font-size:11px;font-weight:700;color:#0099FF;background:#e0f2fe;padding:2px 6px;border-radius:3px;">
          ${escapePopupText(pt.code)}
        </span>
        <span style="font-size:11px;color:#636363;font-weight:500;">CETESB · Balneabilidade</span>
      </div>
      <div style="font-family:'Montserrat',sans-serif;font-size:16px;font-weight:700;color:#071d41;line-height:1.2;">${escapePopupText(pt.name)}</div>
      <div style="font-size:12px;color:#636363;margin-top:2px;font-weight:500;">${escapePopupText(pt.municipality)} · Litoral Paulista</div>
      
      <div style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;background:#f0f0f0;padding:6px 8px;border-radius:4px;border:1px solid #cccccc;">
        <span style="font-family:'Montserrat',sans-serif;display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;color:${c.text};background:${c.bg};">
          ${statusLabel}
        </span>
        <div style="text-align:right;">
          <span style="font-size:10px;color:#636363;display:block;">${escapePopupText(resultLabel)}</span>
          <span style="font-size:12px;font-weight:700;color:#1b1b1b;font-family:monospace;">${escapePopupText(pt.result)}</span>
        </div>
      </div>
    </div>
  `;
}

/* ─── Template do Popup da Rede Oceanográfica ─── */
function networkPopupHtml(st: CoastalNetworkStation): string {
  const typeName =
    st.type === "boia"
      ? "Bóia Meteoceanográfica"
      : st.type === "estuaria"
      ? "Estação Estuarina / Bacia"
      : "Estação Oceanográfica Offshore";

  return `
    <div style="font-family:'Montserrat',sans-serif;min-width:230px;padding:4px 2px;">
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e0e0e0;padding-bottom:5px;margin-bottom:6px;">
        <span style="font-family:'Montserrat',sans-serif;font-size:11px;font-weight:700;color:#0066cc;background:#e0f2fe;padding:2px 6px;border-radius:3px;">
          ${st.code}
        </span>
        <span style="font-size:11px;color:#168821;font-weight:600;">● ${st.status.toUpperCase()}</span>
      </div>
      <div style="font-family:'Montserrat',sans-serif;font-size:15px;font-weight:700;color:#071d41;line-height:1.2;">${st.name}</div>
      <div style="font-size:11px;color:#0099FF;font-weight:600;margin-top:2px;">${typeName}</div>

      <div style="margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11px;">
        <div style="background:#f0f8ff;padding:5px 7px;border-radius:4px;border:1px solid #99d6ff;">
          <span style="color:#636363;font-size:10px;display:block;">Salinidade</span>
          <strong style="color:#1A5F89;font-size:12px;">${st.salinity}</strong>
        </div>
        <div style="background:#f0f8ff;padding:5px 7px;border-radius:4px;border:1px solid #99d6ff;">
          <span style="color:#636363;font-size:10px;display:block;">Oxigênio (OD)</span>
          <strong style="color:#154c21;font-size:12px;">${st.doLevel}</strong>
        </div>
        <div style="background:#f0f8ff;padding:5px 7px;border-radius:4px;border:1px solid #99d6ff;">
          <span style="color:#636363;font-size:10px;display:block;">Turbidez</span>
          <strong style="color:#1b1b1b;font-size:12px;">${st.turbidity}</strong>
        </div>
        <div style="background:#f0f8ff;padding:5px 7px;border-radius:4px;border:1px solid #99d6ff;">
          <span style="color:#636363;font-size:10px;display:block;">Temperatura</span>
          <strong style="color:#0099FF;font-size:12px;">${st.waterTemp}</strong>
        </div>
      </div>
    </div>
  `;
}

export const CoastalMap: React.FC<CoastalMapProps> = ({
  points,
  selectedPointId,
  onSelectPoint,
  mapLayer,
  isExpanded,
  onScaleChange,
  showReferenceBeachCounts = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const geojsonLayerRef = useRef<L.GeoJSON | null>(null);
  const labelsLayerRef = useRef<L.LayerGroup | null>(null);
  const beachMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const networkLayerRef = useRef<L.LayerGroup | null>(null);

  /* ── Inicializa o Mapa com Base Satélite Esri ── */
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [-23.95, -46.25],
      zoom: 10,
      minZoom: 8,
      maxZoom: 18,
      zoomControl: false,
      attributionControl: true,
    });

    /* Camada Satélite Esri World Imagery Oficial */
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Powered by Esri · Earthstar Geographics",
        maxZoom: 18,
      }
    ).addTo(map);

    /* Camada de Nomes Geográficos Esri (Labels discretos) */
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 18, opacity: 0.65 }
    ).addTo(map);

    /* Controles de Zoom no canto inferior direito */
    L.control.zoom({ position: "bottomright" }).addTo(map);

    /* Barra de Escala Métrica do Leaflet */
    L.control
      .scale({
        position: "bottomleft",
        maxWidth: 130,
        metric: true,
        imperial: false,
      })
      .addTo(map);

    /* ─── Renderização Precisa dos Polígonos Oficiais IBGE ─── */
    const geojsonLayer = L.geoJSON(spCoastalGeoJSON, {
      style: () => ({
        color: "#ffffff",
        weight: 1.2,
        opacity: 0.85,
        fillColor: "#e0f2fe",
        fillOpacity: 0.18,
        dashArray: "",
      }),
      onEachFeature: (feature, layer) => {
        const name = feature.properties?.name || "Município";
        layer.bindTooltip(
          `<div style="font-family:'Montserrat',sans-serif;font-size:12px;font-weight:700;color:#071d41;">
            ${name} · Litoral Paulista
          </div>`,
          { sticky: true, className: "cesteb-municipio-tooltip" }
        );

        layer.on({
          mouseover: (e) => {
            const target = e.target;
            target.setStyle({
              weight: 2.2,
              color: "#0099FF",
              fillOpacity: 0.28,
            });
          },
          mouseout: (e) => {
            geojsonLayer.resetStyle(e.target);
          },
        });
      },
    }).addTo(map);
    geojsonLayerRef.current = geojsonLayer;

    /* ─── Rótulos com Nome do Município e Quantidade de Praias (Estilo Imagem CETESB) ─── */
    const labelsGroup = L.layerGroup().addTo(map);
    coastalMunicipalitiesMeta.forEach((mun) => {
      const labelIcon = L.divIcon({
        className: "cesteb-municipio-label",
        html: `
          <div style="
            text-align:center;
            pointer-events:none;
            transform:translate(-50%, -50%);
            white-space:nowrap;
          ">
            <span style="
              display:block;
              font-family:'Montserrat',sans-serif;
              font-size:11.5px;
              font-weight:700;
              color:#ffffff;
              text-shadow:0 1px 3px rgba(0,0,0,0.9), 0 0 6px rgba(0,0,0,0.8);
              letter-spacing:0.5px;
            ">${mun.name}</span>
            <span style="
              display:block;
              font-family:'Montserrat',sans-serif;
              font-size:10px;
              font-weight:500;
              color:#e0e0e0;
              text-shadow:0 1px 2px rgba(0,0,0,0.9), 0 0 4px rgba(0,0,0,0.8);
            ">${showReferenceBeachCounts ? mun.beachCount + " Praias" : ""}</span>
          </div>
        `,
        iconSize: [0, 0],
      });

      L.marker([mun.lat, mun.lng], { icon: labelIcon, interactive: false }).addTo(
        labelsGroup
      );
    });
    labelsLayerRef.current = labelsGroup;

    /* Grupo para camada de rede */
    networkLayerRef.current = L.layerGroup();

    /* ─── Listener Dinâmico de Escala Cartográfica ─── */
    const calculateScale = () => {
      const currentZoom = map.getZoom();
      const centerLat = map.getCenter().lat;
      const metersPerPixel =
        (156543.03392 * Math.cos((centerLat * Math.PI) / 180)) /
        Math.pow(2, currentZoom);
      const ratio = Math.round(metersPerPixel / 0.000264583);
      const formatted = "1:" + ratio.toLocaleString("pt-BR");
      if (onScaleChange) onScaleChange(formatted);
    };

    map.on("zoomend", calculateScale);
    map.on("moveend", calculateScale);
    calculateScale(); // primeira leitura

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [onScaleChange, showReferenceBeachCounts]);

  /* ── Invalida tamanho do Leaflet quando expandir/retrair o mapa ── */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 300);
    return () => clearTimeout(timer);
  }, [isExpanded]);

  /* ── Sincroniza Marcadores de Acordo com a Camada (Balneabilidade vs Rede) ── */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Limpa marcadores anteriores de praias
    beachMarkersRef.current.forEach((m) => m.remove());
    beachMarkersRef.current.clear();

    // Limpa camada de rede
    if (networkLayerRef.current) {
      networkLayerRef.current.clearLayers();
      networkLayerRef.current.remove();
    }

    if (mapLayer === "balneabilidade") {
      // Camada Balneabilidade: Renderiza as bandeirinhas CETESB nas praias
      points.forEach((pt) => {
        const isSelected = pt.id === selectedPointId;
        const icon = createFlagIcon(pt.flagColor, isSelected);
        const marker = L.marker([pt.latitude, pt.longitude], {
          icon,
          title: pt.name,
          alt: pt.name,
          zIndexOffset: isSelected ? 1000 : 100,
        })
          .addTo(map)
          .bindPopup(beachPopupHtml(pt), { className: "cesteb-popup" });

        marker.on("click", () => onSelectPoint(pt.id));
        beachMarkersRef.current.set(pt.id, marker);
      });
    } else if (mapLayer === "rede") {
      // Camada Rede Costeira: Renderiza bóias, estações oceanográficas e linhas de campanha
      const netGroup = L.layerGroup().addTo(map);
      networkLayerRef.current = netGroup;

      // Desenha a Rota de Campanha Oceanográfica da CETESB (traçado azul pontilhado em alto mar)
      const sortedRoute = [...coastalNetworkStations].sort((a, b) => a.lng - b.lng);
      const polylineCoords: [number, number][] = sortedRoute.map((st) => [
        st.lat,
        st.lng,
      ]);

      L.polyline(polylineCoords, {
        color: "#0099FF",
        weight: 2.5,
        opacity: 0.75,
        dashArray: "6, 8",
      }).addTo(netGroup);

      coastalNetworkStations.forEach((st) => {
        const isSelected = st.id === selectedPointId;
        const icon = createNetworkStationIcon(st, isSelected);
        L.marker([st.lat, st.lng], {
          icon,
          zIndexOffset: isSelected ? 1000 : 200,
        })
          .addTo(netGroup)
          .bindPopup(networkPopupHtml(st), { className: "cesteb-popup" });
      });
    }
  }, [points, selectedPointId, onSelectPoint, mapLayer]);

  /* ── Fly-to Suave na Estação Selecionada ── */
  const lastFlownId = useRef<string | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPointId) return;
    if (lastFlownId.current === selectedPointId) return;
    lastFlownId.current = selectedPointId;

    const pt = points.find((p) => p.id === selectedPointId);
    if (pt) {
      map.flyTo([pt.latitude, pt.longitude], 13, { duration: 0.7 });
      const marker = beachMarkersRef.current.get(pt.id);
      if (marker) {
        setTimeout(() => marker.openPopup(), 450);
      }
    }
  }, [selectedPointId, points]);

  // Reset de voo se mudar externamente
  useEffect(() => {
    lastFlownId.current = null;
  }, [selectedPointId]);

  return (
    <div
      ref={mapContainerRef}
      className="w-full h-full"
      style={{ minHeight: "100%", width: "100%" }}
    />
  );
};

export default CoastalMap;
