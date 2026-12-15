import { useEffect } from "react";

/**
 * Widget oficial VLibras (Governo Federal) — tradução de conteúdo para Libras.
 * https://www.gov.br/governodigital/pt-br/vlibras
 *
 * A versão atual do plugin (v7) não usa mais a marcação <div vw>: ao carregar,
 * ela cria sozinha o botão flutuante (#vlibras-access-wrapper) e expõe
 * window.VLibrasWidget.open() para abrir o tradutor.
 */
declare global {
  interface Window {
    VLibras?: { Widget: new (rootPath: string) => unknown };
    VLibrasWidget?: { open?: () => void; path?: string };
  }
}

const SCRIPT_ID = "vlibras-plugin-script";
const VLIBRAS_APP = "https://vlibras.gov.br/app";
/** Elementos que o plugin injeta no <body>. */
const ELEMENTOS_VLIBRAS = ["vlibras-access-wrapper", "vlibras-app-root"];

let aberturaPendente = false;

const definirVisibilidade = (visivel: boolean) => {
  ELEMENTOS_VLIBRAS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = visivel ? "" : "none";
  });
};

/** Abre o tradutor VLibras (equivale a clicar no botão flutuante oficial). */
export const abrirVLibras = () => {
  if (window.VLibrasWidget?.open) {
    window.VLibrasWidget.open();
  } else {
    // Script ainda carregando: abre assim que o widget estiver pronto
    aberturaPendente = true;
  }
};

/** Carrega o VLibras enquanto montado; ao desmontar (saída do portal público) oculta o widget. */
export const VLibrasWidget = () => {
  useEffect(() => {
    const aoCarregar = () => {
      if (!window.VLibras) return;
      new window.VLibras.Widget(VLIBRAS_APP);
      definirVisibilidade(true);
      if (aberturaPendente) {
        aberturaPendente = false;
        window.VLibrasWidget?.open?.();
      }
    };

    if (document.getElementById(SCRIPT_ID)) {
      // Já carregado em uma visita anterior ao portal: apenas reexibe
      if (window.VLibras) aoCarregar();
    } else {
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = `${VLIBRAS_APP}/vlibras-plugin.js`;
      script.async = true;
      script.addEventListener("load", aoCarregar, { once: true });
      document.body.appendChild(script);
    }

    return () => definirVisibilidade(false);
  }, []);

  return null;
};

export default VLibrasWidget;
