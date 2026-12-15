import React, { useState } from "react";
import BrButton from "../common/dsgov/BrButton";
import BrDivider from "../common/dsgov/BrDivider";
import BrModal from "../common/dsgov/BrModal";
import BrTag from "../common/dsgov/BrTag";
import { useBalneabilidade } from "../../context/BalneabilidadeContext";
import type { PerfilUsuario } from "../../types/balneabilidade";
import type { ActiveTab } from "./Sidebar";

const PERFIL_LABEL_CURTO: Record<PerfilUsuario, string> = {
  CETESB: "Técnico CETESB",
  LABORATORIO: "Laboratório",
  OPERADORA: "Operadora",
  PUBLICO: "Cidadão (sem login)",
};

interface HeaderProps {
  /** "publico": cabeçalho do portal do cidadão (sem itens da área autenticada). */
  variant?: "interno" | "publico";
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
  onNavigateToPublicPortal?: () => void;
  onNavigate?: (tab: ActiveTab) => void;
  onAcessarAreaRestrita?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  variant = "interno",
  onToggleMobileMenu,
  isMobileMenuOpen,
  onNavigateToPublicPortal,
  onNavigate,
  onAcessarAreaRestrita,
}) => {
  const { session, switchPerfil, simulateSessionExpired, avisosCiclo } = useBalneabilidade();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const isPublico = variant === "publico";

  const unreadAlerts = avisosCiclo.filter((a) => a.status === "Pendente").length;

  const handleSelectProfile = (perfil: PerfilUsuario) => {
    const vindoDoPortal = session.perfil === "PUBLICO";
    switchPerfil(perfil);
    setShowProfileModal(false);
    if (perfil === "PUBLICO") {
      onNavigate?.("portal-publico");
    } else if (perfil === "LABORATORIO") {
      onNavigate?.("/balneabilidade/laboratorios-resultados");
    } else if (perfil === "OPERADORA") {
      onNavigate?.("/balneabilidade/bandeiras-mastros");
    } else if (vindoDoPortal) {
      // Saindo do portal público para a área interna: abre a visão geral
      onNavigate?.("/balneabilidade/visao-geral");
    }
  };

  return (
    <>
      <header className="br-header bg-gov-pure-0 border-b border-gov-border sticky top-0 z-40 shadow-gov-sm h-[72px] flex items-center w-full">
        <div
          className={`w-full flex items-center justify-between gap-3 py-2 sm:py-3 ${
            isPublico ? "px-4 sm:px-6 lg:px-8 2xl:px-10" : "px-4 sm:px-6"
          }`}
        >
          <div className="header-top flex items-center gap-2 sm:gap-4 min-w-0">
            {!isPublico && (
              <button
                type="button"
                className="br-button circle small lg:hidden text-gov-background-dark hover:bg-gov-gray-10 transition-colors mr-0.5"
                aria-label={isMobileMenuOpen ? "Fechar menu" : "Abrir menu"}
                onClick={onToggleMobileMenu}
              >
                <i className={`fas ${isMobileMenuOpen ? "fa-times" : "fa-bars"} text-base`} aria-hidden="true" />
              </button>
            )}

            <div className="header-logo flex items-center gap-2.5 sm:gap-3 min-w-0">
              <img
                src="/cetesb-logo.png"
                alt="CETESB - Companhia Ambiental do Estado de São Paulo"
                className="h-10 sm:h-12 w-auto object-contain flex-shrink-0"
              />
              <BrDivider vertical className={`h-6 sm:h-8 hidden ${isPublico ? "md:inline-block" : "xl:inline-block"}`} />
              <div className="header-sign flex flex-col justify-center min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-heading font-bold text-lg sm:text-xl tracking-tight text-gov-background-dark leading-none">
                    CETESB
                  </span>
                  <span className="hidden 2xl:inline text-xs text-gov-text-muted">
                    | Governo do Estado de São Paulo
                  </span>
                </div>
                <p
                  className={`text-xs sm:text-sm text-gov-text-muted mt-1 font-medium truncate hidden ${
                    isPublico ? "md:block" : "xl:block"
                  }`}
                >
                  {isPublico ? "Qualidade das Praias · Consulta pública" : "Monitoramento da Qualidade de Águas Litorâneas"}
                </p>
              </div>
            </div>
          </div>

          <div className="header-actions flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <span className="hidden 2xl:inline-flex items-center gap-2 bg-gov-feedback-warning-bg text-gov-feedback-warning-text border border-gov-yellow-vivid-10 text-xs px-3 py-1.5 rounded-gov-sm font-semibold">
              <i className="fas fa-flask text-xs" aria-hidden="true" />
              Protótipo · Dados fictícios
            </span>

            {isPublico ? (
              <BrButton
                variant="primary"
                density="small"
                icon="fas fa-sign-in-alt"
                onClick={onAcessarAreaRestrita}
                aria-label="Acessar área restrita"
                title="Acessar a área restrita (login corporativo)"
              >
                <span className="hidden sm:inline">Acessar área restrita</span>
              </BrButton>
            ) : (
              <>
                <BrButton
                  variant="secondary"
                  density="small"
                  icon="fas fa-globe"
                  onClick={onNavigateToPublicPortal}
                  title="Acessar o Portal Público (somente dados publicados e inscrição cidadã)"
                  className="hidden lg:inline-flex"
                >
                  Portal público
                </BrButton>

                {session.perfil === "CETESB" && (
                <div className="relative">
                  <button
                    type="button"
                    className="br-button circle small"
                    aria-label={`Notificações e avisos (${unreadAlerts} pendentes)`}
                    onClick={() => onNavigate?.("/balneabilidade/comunicacoes-avisos")}
                    title="Abrir Comunicações e Avisos"
                  >
                    <i className="fas fa-bell text-sm" aria-hidden="true" />
                  </button>
                  {unreadAlerts > 0 && (
                    <span
                      className="absolute top-1 right-1 w-2 h-2 bg-gov-feedback-danger rounded-full ring-2 ring-white pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                </div>
                )}
              </>
            )}

            <BrDivider vertical className="h-6 mx-1" />

            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="header-login flex items-center gap-2 px-2 py-1 rounded-gov-sm hover:bg-gov-gray-10 transition-colors text-left"
              aria-label="Trocar perfil de acesso de demonstração"
              title="Trocar perfil de acesso (simulação)"
            >
              <div className="w-8 h-8 rounded-full bg-cetesb-pastel text-cetesb-dark flex items-center justify-center font-bold text-xs border border-cetesb-border flex-shrink-0">
                <i className={`fas ${isPublico ? "fa-user" : "fa-user-shield"}`} aria-hidden="true" />
              </div>
              <div className={`text-left hidden flex-col items-start gap-0.5 ${isPublico ? "lg:flex" : "xl:flex"}`}>
                <p className="text-xs font-bold text-gov-background-dark leading-tight">
                  {PERFIL_LABEL_CURTO[session.perfil]}
                </p>
                <p className="text-[11px] text-gov-text-muted">Trocar perfil de acesso</p>
              </div>
            </button>
          </div>
        </div>
      </header>

      <BrModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        title="Perfil de acesso (simulação)"
        subtitle="Alterne entre os perfis do sistema. O acesso usa o login corporativo do Estado; não há senha própria deste módulo."
        size="medium"
        footer={
          <div className="flex items-center justify-between w-full">
            <BrButton
              variant="secondary"
              density="small"
              onClick={() => {
                simulateSessionExpired();
                setShowProfileModal(false);
              }}
            >
              Simular Sessão Expirada
            </BrButton>
            <BrButton variant="primary" density="small" onClick={() => setShowProfileModal(false)}>
              Fechar
            </BrButton>
          </div>
        }
      >
        <div className="space-y-3">
          {(
            [
              {
                perfil: "CETESB" as PerfilUsuario,
                titulo: "Técnico / Analista CETESB",
                desc: "Acesso operacional completo: cadastros, correções, cálculo, boletins, checklist, publicação, canais e auditoria.",
              },
              {
                perfil: "LABORATORIO" as PerfilUsuario,
                titulo: "Laboratório Conveniado",
                desc: "Inclusão de resultados conveniados e laudos em PDF. Após a inclusão, somente a CETESB pode corrigir.",
              },
              {
                perfil: "OPERADORA" as PerfilUsuario,
                titulo: "Empresa Operadora de Bandeiras",
                desc: "Consulta de planilhas, registro de retorno de trocas/não execução e atualização de estoque.",
              },
              {
                perfil: "PUBLICO" as PerfilUsuario,
                titulo: "Cidadão / Portal Público (sem login)",
                desc: "Consulta somente a boletins publicados e inscrição para receber boletins.",
              },
            ] as const
          ).map((item) => {
            const active = session.perfil === item.perfil && !session.sessionExpired;
            return (
              <button
                key={item.perfil}
                type="button"
                onClick={() => handleSelectProfile(item.perfil)}
                className={`w-full text-left p-4 rounded-gov-sm border transition-all ${
                  active
                    ? "border-cetesb bg-cetesb-bg"
                    : "border-gov-border bg-gov-pure-0 hover:border-cetesb/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-sm text-gov-background-dark">
                    {item.titulo}
                  </span>
                  {active && <BrTag variant="success" density="small">Ativo</BrTag>}
                </div>
                <p className="text-xs text-gov-text-muted mt-1">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </BrModal>
    </>
  );
};

export default Header;
