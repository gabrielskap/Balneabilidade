import React, { useMemo } from 'react';
import GovMessage from '../../common/GovMessage';
import { useBalneabilidade } from '../../../context/BalneabilidadeContext';
import type { SubRotaBalneabilidade } from '../../../types/balneabilidade';

import { VisaoGeralView } from './balneabilidade/VisaoGeralView';
import { AutoLabMigracaoView } from './balneabilidade/AutoLabMigracaoView';
import { PontosView } from './balneabilidade/PontosView';
import { PraiasGruposView } from './balneabilidade/PraiasGruposView';
import { LaboratoriosResultadosView } from './balneabilidade/LaboratoriosResultadosView';
import { BandeirasMastrosView } from './balneabilidade/BandeirasMastrosView';
import { PadroesCalculosView } from './balneabilidade/PadroesCalculosView';
import { BoletinsView } from './balneabilidade/BoletinsView';
import { RelatoriosConsultasView } from './balneabilidade/RelatoriosConsultasView';
import { RelatoriosBalneabilidadeView } from './balneabilidade/RelatoriosBalneabilidadeView';
import { ChecklistPublicacaoView } from './balneabilidade/ChecklistPublicacaoView';
import { ComunicacoesAvisosView } from './balneabilidade/ComunicacoesAvisosView';
import { CanaisExternosView } from './balneabilidade/CanaisExternosView';
import { SegurancaAuditoriaView } from './balneabilidade/SegurancaAuditoriaView';

export interface BalneabilidadeViewProps {
  currentSubRoute?: string;
  onNavigateSubRoute?: (route: string) => void;
}

export const BalneabilidadeView: React.FC<BalneabilidadeViewProps> = ({
  currentSubRoute = 'visao-geral',
  onNavigateSubRoute,
}) => {
  const { noticeMessage, setNoticeMessage } = useBalneabilidade();

  const normalizedRoute = useMemo<SubRotaBalneabilidade>(() => {
    const clean = currentSubRoute.replace(/^\/?balneabilidade\/?/, '');
    if (!clean || clean === 'modulo-balneabilidade') {
      return 'visao-geral';
    }
    const validRoutes: SubRotaBalneabilidade[] = [
      'visao-geral',
      'autolab-migracao',
      'pontos',
      'praias-grupos',
      'laboratorios-resultados',
      'bandeiras-mastros',
      'padroes-calculos',
      'boletins',
      'relatorios-consultas',
      'relatorios-balneabilidade',
      'checklist-publicacao',
      'comunicacoes-avisos',
      'canais-externos',
      'seguranca-auditoria',
    ];
    return validRoutes.includes(clean as SubRotaBalneabilidade)
      ? (clean as SubRotaBalneabilidade)
      : 'visao-geral';
  }, [currentSubRoute]);

  const handleSubRouteRender = () => {
    switch (normalizedRoute) {
      case 'visao-geral':
        return <VisaoGeralView />;
      case 'autolab-migracao':
        return <AutoLabMigracaoView />;
      case 'pontos':
        return <PontosView />;
      case 'praias-grupos':
        return <PraiasGruposView />;
      case 'laboratorios-resultados':
        return <LaboratoriosResultadosView />;
      case 'bandeiras-mastros':
        return <BandeirasMastrosView />;
      case 'padroes-calculos':
        return <PadroesCalculosView />;
      case 'boletins':
        return <BoletinsView />;
      case 'relatorios-consultas':
        return <RelatoriosConsultasView />;
      case 'relatorios-balneabilidade':
        return <RelatoriosBalneabilidadeView />;
      case 'checklist-publicacao':
        return <ChecklistPublicacaoView />;
      case 'comunicacoes-avisos':
        return <ComunicacoesAvisosView />;
      case 'canais-externos':
        return <CanaisExternosView />;
      case 'seguranca-auditoria':
        return <SegurancaAuditoriaView />;
      default:
        return <VisaoGeralView />;
    }
  };

  // Mantém callback acessível para não gerar warning de prop não usada
  void onNavigateSubRoute;

  return (
    <div className="space-y-6 pb-12">
      {noticeMessage && (
        <GovMessage
          severity="success"
          title="Notificação"
          onClose={() => setNoticeMessage(null)}
        >
          {noticeMessage}
        </GovMessage>
      )}

      {handleSubRouteRender()}
    </div>
  );
};

export default BalneabilidadeView;
