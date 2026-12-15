import React from "react";
import BrTag from "../common/dsgov/BrTag";
import { useBalneabilidade } from "../../context/BalneabilidadeContext";

const PERFIL_LABEL_CURTO: Record<string, string> = {
  CETESB: "CETESB",
  LABORATORIO: "Laboratório",
  OPERADORA: "Operadora",
  PUBLICO: "Público",
};

export type BalneabilidadeSubRouteId =
  | "/balneabilidade/visao-geral"
  | "/balneabilidade/autolab-migracao"
  | "/balneabilidade/pontos"
  | "/balneabilidade/praias-grupos"
  | "/balneabilidade/laboratorios-resultados"
  | "/balneabilidade/bandeiras-mastros"
  | "/balneabilidade/padroes-calculos"
  | "/balneabilidade/boletins"
  | "/balneabilidade/relatorios-consultas"
  | "/balneabilidade/relatorios-balneabilidade"
  | "/balneabilidade/checklist-publicacao"
  | "/balneabilidade/comunicacoes-avisos"
  | "/balneabilidade/canais-externos"
  | "/balneabilidade/seguranca-auditoria";

export type ActiveTab = "portal-publico" | BalneabilidadeSubRouteId | string;

export const balneabilidadeSubRoutes = [
  { id: "/balneabilidade/visao-geral", label: "Visão Geral", icon: "fas fa-tachometer-alt" },
  { id: "/balneabilidade/autolab-migracao", label: "AutoLab e Migração", icon: "fas fa-database" },
  { id: "/balneabilidade/pontos", label: "Pontos de Balneabilidade", icon: "fas fa-map-pin" },
  { id: "/balneabilidade/praias-grupos", label: "Praias e Grupos", icon: "fas fa-layer-group" },
  { id: "/balneabilidade/laboratorios-resultados", label: "Laboratórios e Resultados", icon: "fas fa-vial" },
  { id: "/balneabilidade/bandeiras-mastros", label: "Bandeiras e Mastros", icon: "fas fa-flag" },
  { id: "/balneabilidade/padroes-calculos", label: "Padrões e Cálculos", icon: "fas fa-calculator" },
  { id: "/balneabilidade/boletins", label: "Boletins", icon: "fas fa-newspaper" },
  { id: "/balneabilidade/relatorios-consultas", label: "Relatórios e Consultas", icon: "fas fa-file-alt" },
  { id: "/balneabilidade/relatorios-balneabilidade", label: "Relatórios de Balneabilidade", icon: "fas fa-file-invoice" },
  { id: "/balneabilidade/checklist-publicacao", label: "Checklist e Publicação", icon: "fas fa-clipboard-check" },
  { id: "/balneabilidade/comunicacoes-avisos", label: "Comunicações e Avisos", icon: "fas fa-bell" },
  { id: "/balneabilidade/canais-externos", label: "Canais Externos", icon: "fas fa-share-alt" },
  { id: "/balneabilidade/seguranca-auditoria", label: "Segurança e Auditoria", icon: "fas fa-shield-alt" },
] as const;

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  isOpen = false,
  onClose,
}) => {
  const { session } = useBalneabilidade();

  const handleSelectTab = (tab: ActiveTab) => {
    onTabChange(tab);
    onClose?.();
  };

  const visibleBalRoutes = balneabilidadeSubRoutes.filter((sub) => {
    if (sub.id === "/balneabilidade/relatorios-balneabilidade") return false;
    if (session.perfil === "CETESB") return true;
    if (session.perfil === "LABORATORIO") return sub.id === "/balneabilidade/laboratorios-resultados";
    if (session.perfil === "OPERADORA") return sub.id === "/balneabilidade/bandeiras-mastros";
    return false;
  });

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs transition-opacity duration-300"
          onClick={onClose}
          aria-label="Fechar menu"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Escape" || e.key === "Enter" || e.key === " ") onClose?.();
          }}
        />
      )}

      <aside
        aria-label="Menu de Balneabilidade"
        className={`br-menu fixed inset-y-0 left-0 z-50 w-[280px] sm:w-[300px] max-w-[85vw] bg-gov-pure-0 shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-in-out border-r border-gov-border ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } lg:fixed lg:top-[72px] lg:left-0 lg:bottom-0 lg:w-[260px] lg:z-30 lg:translate-x-0 lg:shadow-none lg:overflow-y-auto`}
      >
        <div className="menu-header px-3.5 sm:px-4 py-3 border-b border-gov-border flex lg:hidden items-center justify-between bg-gov-pure-0 flex-shrink-0">
          <div className="menu-title flex items-center gap-2.5 min-w-0">
            <img src="/cetesb-logo.png" alt="CETESB" className="h-9 w-auto object-contain flex-shrink-0" />
            <div className="border-l border-gov-border pl-2.5 min-w-0">
              <span className="font-heading font-bold text-base tracking-tight text-gov-background-dark block leading-tight truncate">
                CETESB
              </span>
              <p className="text-xs text-gov-text-muted font-medium truncate">Balneabilidade</p>
            </div>
          </div>
          <button
            type="button"
            className="br-button circle small text-gov-text hover:bg-gov-gray-10 transition-colors"
            onClick={onClose}
            aria-label="Fechar menu de navegação"
          >
            <i className="fas fa-times text-sm" aria-hidden="true" />
          </button>
        </div>

        <div className="menu-body p-3 lg:p-4 space-y-3 flex-1 overflow-y-auto">
          <div>
            <span className="text-xs font-bold tracking-wider text-gov-text-muted uppercase block px-3 py-1 mb-1">
              Módulo
            </span>

            <div className="space-y-1">
              <div className="w-full flex items-center gap-3 px-3 py-2.5 rounded-gov-sm text-sm bg-cetesb-pastel text-cetesb-dark font-bold shadow-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-[#009FE3] flex-shrink-0" />
                <span>Balneabilidade</span>
              </div>

                            <nav aria-label="Funcionalidades de Balneabilidade" className="pl-4 pr-1 py-1 space-y-0.5 border-l-2 border-cetesb/30 ml-4 my-1">
                {visibleBalRoutes.map((sub) => {
                  const isSubActive = activeTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectTab(sub.id as ActiveTab)}
                      aria-current={isSubActive ? "page" : undefined}
                      className={`w-full flex flex-row flex-nowrap items-center gap-2.5 px-2.5 py-1.5 rounded-gov-sm text-xs transition-all text-left ${
                        isSubActive
                          ? "bg-cetesb-pastel text-cetesb-dark font-bold shadow-xs border-l-2 border-cetesb"
                          : "text-gov-text font-medium hover:bg-gov-gray-10 hover:text-cetesb"
                      }`}
                    >
                      <i
                        className={`${sub.icon} text-[11px] w-4 text-center flex-shrink-0 ${
                          isSubActive ? "text-cetesb-dark font-bold" : "text-gov-text-muted"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate flex-1">{sub.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>

        <div className="menu-footer bg-gov-gray-5 border-t border-gov-border p-3.5 sm:p-4 flex-shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-cetesb-pastel text-cetesb-dark border border-cetesb-border flex items-center justify-center text-xs sm:text-sm font-bold flex-shrink-0 shadow-xs">
              <i className="fas fa-user" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold text-gov-text-muted uppercase tracking-wider leading-none">
                Perfil de acesso
              </p>
              <p className="text-xs font-bold text-gov-background-dark truncate mt-0.5">
                {session.usuarioNome}
              </p>
            </div>
            <BrTag variant={session.perfil === "CETESB" ? "success" : "info"} density="small" className="flex-shrink-0">
              {PERFIL_LABEL_CURTO[session.perfil] || session.perfil}
            </BrTag>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
