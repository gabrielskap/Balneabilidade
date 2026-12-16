import React, { useState } from "react";
import { SkipLink } from "./components/common/SkipLink";
import Header from "./components/layout/Header";
import Sidebar, { type ActiveTab } from "./components/layout/Sidebar";
import PortalPublicoView from "./components/views/PortalPublicoView";
import BalneabilidadeView from "./components/views/modules/BalneabilidadeView";
import { BalneabilidadeProvider } from "./context/BalneabilidadeContext";
import { useBalneabilidade } from "./context/useBalneabilidade";
import { BrButton, BrTag } from "./components/common/dsgov";
import GovMessage from "./components/common/GovMessage";
import BarraAcessibilidade from "./components/layout/BarraAcessibilidade";
import VLibrasWidget from "./components/common/VLibrasWidget";

const AppShell: React.FC<{
  activeTab: ActiveTab;
  setActiveTab: React.Dispatch<React.SetStateAction<ActiveTab>>;
}> = ({ activeTab, setActiveTab }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const { session, switchPerfil, renewSicacsSession } = useBalneabilidade();
  const isPerfilPublico = session.perfil === "PUBLICO";

  const PERFIL_LABEL: Record<string, string> = {
    CETESB: "Técnico CETESB",
    LABORATORIO: "Laboratório conveniado",
    OPERADORA: "Empresa operadora de bandeiras",
    PUBLICO: "Acesso público",
  };

  // Portal público = perfil Cidadão (sem login), com layout próprio e sem navegação interna
  const irParaPortalPublico = () => {
    if (session.perfil !== "PUBLICO" || session.sessionExpired) switchPerfil("PUBLICO");
    handleTabChange("portal-publico");
  };

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  // Controle de acesso por perfil SICACS (EST-002)
  const isRouteAllowed = (): boolean => {
    if (activeTab === "portal-publico") return true;
    if (session.sessionExpired) return false;
    if (session.perfil === "CETESB") return true;
    if (session.perfil === "LABORATORIO") {
      return activeTab === "/balneabilidade/laboratorios-resultados";
    }
    if (session.perfil === "OPERADORA") {
      return activeTab === "/balneabilidade/bandeiras-mastros";
    }
    return false;
  };

  const renderMainContent = () => {
    if (session.sessionExpired && activeTab !== "portal-publico") {
      return (
        <div className="max-w-xl mx-auto mt-10 bg-gov-pure-0 border border-gov-border rounded-gov-md p-6 shadow-gov-sm space-y-4">
          <BrTag variant="warning" density="small">Sessão expirada</BrTag>
          <h1 className="text-xl font-heading font-bold text-gov-background-dark">
            Sua sessão corporativa expirou
          </h1>
          <p className="text-sm text-gov-text-muted">
            Por segurança, entre novamente com seu login corporativo para continuar na área restrita, ou acesse o Portal Público.
          </p>
          <div className="flex flex-wrap gap-3">
            <BrButton variant="primary" icon="fas fa-key" onClick={renewSicacsSession}>
              Entrar novamente (simulação)
            </BrButton>
            <BrButton variant="secondary" icon="fas fa-globe" onClick={irParaPortalPublico}>
              Ir para Portal Público
            </BrButton>
          </div>
        </div>
      );
    }

    if (!isRouteAllowed()) {
      return (
        <div className="max-w-xl mx-auto mt-10 bg-gov-pure-0 border border-gov-status-impropria/40 rounded-gov-md p-6 shadow-gov-sm space-y-4">
          <BrTag variant="danger" density="small">Acesso negado</BrTag>
          <h1 className="text-xl font-heading font-bold text-gov-background-dark">
            Perfil sem permissão para esta funcionalidade
          </h1>
          <p className="text-sm text-gov-text-muted">
            O perfil ativo (<strong>{session.usuarioNome}</strong>) não tem autorização para acessar esta página. Use um dos atalhos abaixo.
          </p>
          <div className="flex flex-wrap gap-3">
            {session.perfil === "PUBLICO" && (
              <BrButton variant="primary" icon="fas fa-globe" onClick={() => handleTabChange("portal-publico")}>
                Voltar ao Portal Público
              </BrButton>
            )}
            {session.perfil === "LABORATORIO" && (
              <BrButton variant="primary" icon="fas fa-vial" onClick={() => handleTabChange("/balneabilidade/laboratorios-resultados")}>
                Ir para Resultados Conveniados
              </BrButton>
            )}
            {session.perfil === "OPERADORA" && (
              <BrButton variant="primary" icon="fas fa-flag" onClick={() => handleTabChange("/balneabilidade/bandeiras-mastros")}>
                Ir para Bandeiras e Mastros
              </BrButton>
            )}
            <BrButton variant="secondary" icon="fas fa-user-shield" onClick={() => switchPerfil("CETESB")}>
              Alternar para Técnico CETESB (Demo)
            </BrButton>
          </div>
        </div>
      );
    }

    if (activeTab === "portal-publico") {
      return <PortalPublicoView />;
    }

    return (
      <BalneabilidadeView
        currentSubRoute={activeTab}
        onNavigateSubRoute={(route) => handleTabChange(route)}
      />
    );
  };

  const header = (
    <Header
      variant={isPerfilPublico ? "publico" : "interno"}
      onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
      isMobileMenuOpen={isMobileMenuOpen}
      onNavigateToPublicPortal={irParaPortalPublico}
      onNavigate={handleTabChange}
      onAcessarAreaRestrita={() => {
        switchPerfil("CETESB");
        handleTabChange("/balneabilidade/visao-geral");
      }}
    />
  );

  // Cidadão sem login: layout de portal público, sem navegação interna (sidebar)
  if (isPerfilPublico) {
    return (
      <div className="min-h-screen bg-gov-background-alternative flex flex-col font-sans text-gov-text w-full overflow-x-clip">
        <SkipLink targetId="conteudo-principal" />
        <BarraAcessibilidade />
        {header}
        <main id="conteudo-principal" tabIndex={-1} className="flex-1 w-full focus:outline-none">
          <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-6 lg:py-8">
            {renderMainContent()}
          </div>
        </main>
        <footer id="rodape" tabIndex={-1} className="bg-gov-background-dark text-gov-pure-0 focus:outline-none">
          <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-row items-center gap-3">
              <span className="bg-gov-pure-0 rounded-gov-sm p-1.5 flex-shrink-0">
                <img src="/cetesb-logo.png" alt="" className="h-8 w-auto object-contain" />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="font-heading font-bold text-sm text-gov-pure-0">CETESB — Companhia Ambiental do Estado de São Paulo</p>
                <p className="text-xs text-gov-gray-20">Governo do Estado de São Paulo</p>
              </div>
            </div>
            <p className="text-xs text-gov-gray-20 md:text-right max-w-xl leading-relaxed">
              As classificações exibidas neste portal correspondem exclusivamente aos boletins oficiais publicados pela CETESB.
              Protótipo com dados fictícios.
            </p>
          </div>
        </footer>
        <VLibrasWidget />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gov-background-alternative flex flex-col font-sans text-gov-text w-full overflow-x-clip">
      <SkipLink targetId="conteudo-principal" />

      {header}

      <div className="flex-1 flex min-w-0 relative w-full lg:pl-[260px]">
        <Sidebar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        />

        <main
          id="conteudo-principal"
          tabIndex={-1}
          className="flex-1 min-w-0 w-full py-6 px-4 sm:px-6 lg:py-8 lg:px-10 xl:px-12 focus:outline-none"
        >
          {session.perfil !== "CETESB" && activeTab !== "portal-publico" && isRouteAllowed() && (
            <div className="mb-4">
              <GovMessage severity="info" title={`Conectado como ${session.usuarioNome}`}>
                Você está operando com permissões restritas ao perfil <strong>{PERFIL_LABEL[session.perfil] || session.perfil}</strong>.
              </GovMessage>
            </div>
          )}
          {renderMainContent()}
        </main>
      </div>
    </div>
  );
};

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("/balneabilidade/visao-geral");
  return (
    <BalneabilidadeProvider onNavigateSubRoute={(route) => setActiveTab(`/balneabilidade/${route}`)}>
      <AppShell activeTab={activeTab} setActiveTab={setActiveTab} />
    </BalneabilidadeProvider>
  );
}

export default App;
