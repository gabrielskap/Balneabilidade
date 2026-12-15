import React, { useEffect, useState } from "react";
import BrModal from "../common/dsgov/BrModal";
import BrButton from "../common/dsgov/BrButton";
import { abrirVLibras } from "../common/VLibrasWidget";

/**
 * Barra de acessibilidade no padrão dos portais gov.br:
 * atalhos de teclado (Alt+1/2/3), página de acessibilidade, alto contraste,
 * modo escuro, ajuste de fonte e acesso ao VLibras.
 * As preferências ficam salvas no navegador e valem apenas no portal público.
 */

type Tema = "padrao" | "alto-contraste" | "escuro";
interface Preferencias {
  tema: Tema;
  fonte: 0 | 1 | 2;
}

const STORAGE_KEY = "cetesb-portal-acessibilidade";
const FONTE_PX = ["16px", "18px", "20px"] as const;
const PADRAO: Preferencias = { tema: "padrao", fonte: 0 };

const lerPreferencias = (): Preferencias => {
  try {
    const salvo = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (salvo && ["padrao", "alto-contraste", "escuro"].includes(salvo.tema) && [0, 1, 2].includes(salvo.fonte)) return salvo;
  } catch {
    /* preferências inválidas: usa o padrão */
  }
  return PADRAO;
};

export const ATALHOS = [
  { tecla: "1", label: "Ir para o conteúdo", alvo: "conteudo-principal" },
  { tecla: "2", label: "Ir para a consulta", alvo: "consulta" },
  { tecla: "3", label: "Ir para o rodapé", alvo: "rodape" },
] as const;

const irPara = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.focus({ preventScroll: true });
};

export const BarraAcessibilidade: React.FC = () => {
  const [prefs, setPrefs] = useState<Preferencias>(lerPreferencias);
  const [mostrarInfo, setMostrarInfo] = useState(false);

  // Aplica tema e tamanho de fonte no <html>; remove tudo ao sair do portal público
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("alto-contraste", prefs.tema === "alto-contraste");
    html.classList.toggle("modo-escuro", prefs.tema === "escuro");
    html.style.fontSize = FONTE_PX[prefs.fonte];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    return () => {
      html.classList.remove("alto-contraste", "modo-escuro");
      html.style.fontSize = "";
    };
  }, [prefs]);

  // Atalhos Alt+1, Alt+2 e Alt+3 (padrão eMAG)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const atalho = ATALHOS.find((a) => a.tecla === e.key);
      if (atalho) {
        e.preventDefault();
        irPara(atalho.alvo);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const alternarTema = (tema: Tema) => setPrefs((p) => ({ ...p, tema: p.tema === tema ? "padrao" : tema }));
  const mudarFonte = (delta: 1 | -1) =>
    setPrefs((p) => ({ ...p, fonte: Math.min(2, Math.max(0, p.fonte + delta)) as Preferencias["fonte"] }));

  const botao =
    "flex flex-row items-center gap-1.5 px-2 py-1 rounded-gov-sm text-gov-background-dark hover:bg-gov-gray-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-gov-focus disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <>
      <div className="bg-gov-pure-0 border-b border-gov-border text-gov-xs">
        <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-1 flex flex-row items-center justify-between gap-3">
          <nav aria-label="Atalhos de teclado" className="hidden md:block">
            <ul className="flex flex-row items-center gap-1">
              {ATALHOS.map((a) => (
                <li key={a.tecla}>
                  <a
                    href={`#${a.alvo}`}
                    onClick={(e) => {
                      e.preventDefault();
                      irPara(a.alvo);
                    }}
                    className="flex flex-row items-center gap-1.5 px-2 py-1 rounded-gov-sm font-semibold text-gov-interactive hover:bg-gov-gray-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-gov-focus"
                  >
                    {a.label}
                    <kbd className="px-1.5 rounded-gov-sm bg-gov-gray-5 border border-gov-border font-sans font-bold text-gov-background-dark">
                      {a.tecla}
                    </kbd>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <ul aria-label="Recursos de acessibilidade" className="flex flex-row flex-wrap items-center gap-1 ml-auto">
            <li>
              <button type="button" className={botao} onClick={() => setMostrarInfo(true)}>
                <i className="fas fa-universal-access text-sm" aria-hidden="true" />
                <span className="hidden lg:inline font-semibold">Acessibilidade</span>
                <span className="sr-only lg:hidden">Acessibilidade</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={botao}
                aria-pressed={prefs.tema === "alto-contraste"}
                onClick={() => alternarTema("alto-contraste")}
                title="Alto contraste"
              >
                <i className="fas fa-adjust text-sm" aria-hidden="true" />
                <span className="hidden lg:inline font-semibold">Alto contraste</span>
                <span className="sr-only lg:hidden">Alto contraste</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={botao}
                aria-pressed={prefs.tema === "escuro"}
                onClick={() => alternarTema("escuro")}
                title={prefs.tema === "escuro" ? "Desativar modo escuro" : "Modo escuro"}
              >
                <i className={`fas ${prefs.tema === "escuro" ? "fa-sun" : "fa-moon"} text-sm`} aria-hidden="true" />
                <span className="hidden lg:inline font-semibold">Modo escuro</span>
                <span className="sr-only lg:hidden">Modo escuro</span>
              </button>
            </li>
            <li className="flex flex-row items-center border-l border-gov-border pl-1 ml-1" role="group" aria-label="Tamanho do texto">
              <button
                type="button"
                className={`${botao} font-bold`}
                onClick={() => mudarFonte(-1)}
                disabled={prefs.fonte === 0}
                aria-label="Diminuir tamanho do texto"
                title="Diminuir texto"
              >
                A−
              </button>
              <button
                type="button"
                className={`${botao} font-bold text-gov-sm`}
                onClick={() => mudarFonte(1)}
                disabled={prefs.fonte === 2}
                aria-label="Aumentar tamanho do texto"
                title="Aumentar texto"
              >
                A+
              </button>
            </li>
            <li className="border-l border-gov-border pl-1 ml-1">
              <button type="button" className={botao} onClick={abrirVLibras} title="Traduzir para Libras (VLibras)">
                <i className="fas fa-sign-language text-sm" aria-hidden="true" />
                <span className="hidden lg:inline font-semibold">VLibras</span>
                <span className="sr-only lg:hidden">Traduzir para Libras com o VLibras</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      <BrModal
        isOpen={mostrarInfo}
        onClose={() => setMostrarInfo(false)}
        title="Acessibilidade"
        subtitle="Recursos disponíveis neste portal para facilitar a navegação."
        size="medium"
        footer={
          <BrButton variant="primary" density="small" onClick={() => setMostrarInfo(false)}>
            Fechar
          </BrButton>
        }
      >
        <div className="flex flex-col gap-4 text-sm text-gov-text">
          <div className="flex flex-col gap-2">
            <h3 className="font-heading font-bold text-base">Atalhos de teclado</h3>
            <ul className="flex flex-col gap-1">
              {ATALHOS.map((a) => (
                <li key={a.tecla}>
                  <kbd className="px-1.5 rounded-gov-sm bg-gov-gray-5 border border-gov-border font-bold">Alt + {a.tecla}</kbd> {a.label}
                </li>
              ))}
            </ul>
            <p className="text-gov-text-muted">No Firefox, use Alt + Shift + número.</p>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-heading font-bold text-base">Recursos visuais</h3>
            <ul className="flex flex-col gap-1 list-disc pl-5">
              <li><strong>Alto contraste:</strong> fundo preto, textos brancos e links em amarelo.</li>
              <li><strong>Modo escuro:</strong> reduz o brilho da tela, mantendo as cores das classificações no mapa.</li>
              <li><strong>A+ / A−:</strong> aumenta ou reduz o tamanho do texto.</li>
            </ul>
            <p className="text-gov-text-muted">As preferências ficam salvas neste navegador.</p>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-heading font-bold text-base">VLibras</h3>
            <p>
              Ferramenta do Governo Federal que traduz o conteúdo para a Língua Brasileira de Sinais. Use o botão VLibras na barra
              ou o ícone flutuante no canto da tela e selecione o texto a ser traduzido.
            </p>
          </div>
        </div>
      </BrModal>
    </>
  );
};

export default BarraAcessibilidade;
