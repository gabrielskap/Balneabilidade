import React, { useState } from 'react';
import { BrButton, BrTag } from '../../../common/dsgov';
import ProcessingPipeline, { type PipelineStep } from '../../../common/ProcessingPipeline';
import type { BrStepItem } from '../../../common/dsgov/BrStep';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import { ModalNovaImportacao } from './modals/ModalNovaImportacao';
import { ModalWizardBoletim } from './modals/ModalWizardBoletim';

export const VisaoGeralView: React.FC = () => {
  const {
    setActiveSubRoute,
    divergenciasCount,
    canaisExternos,
  } = useBalneabilidade();

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isBulletinModalOpen, setIsBulletinModalOpen] = useState(false);

  // 8 Etapas do Fluxo Operacional Oficial (conforme especificação da imagem de referência)
  const balneabilidadeSteps: PipelineStep[] = [
    { number: 1, name: 'Recebimento', statusText: 'Concluído', status: 'completed' },
    { number: 2, name: 'Consistência', statusText: 'Concluído', status: 'completed' },
    { number: 3, name: 'Cálculos', statusText: 'Concluído', status: 'completed' },
    { number: 4, name: 'Revisão', statusText: 'Em andamento', status: 'in_progress' },
    { number: 5, name: 'Boletim', statusText: 'Pendente', status: 'waiting' },
    { number: 6, name: 'Checklist', statusText: 'Pendente', status: 'waiting' },
    { number: 7, name: 'Publicação', statusText: 'Pendente', status: 'waiting' },
    { number: 8, name: 'Bandeiras', statusText: 'Pendente', status: 'waiting' },
  ];

  const handleStepClick = (item: BrStepItem) => {
    switch (item.number) {
      case 1:
        setActiveSubRoute('autolab-migracao');
        break;
      case 2:
        setActiveSubRoute('autolab-migracao');
        break;
      case 3:
        setActiveSubRoute('padroes-calculos');
        break;
      case 4:
        setActiveSubRoute('boletins');
        break;
      case 5:
        setActiveSubRoute('boletins');
        break;
      case 6:
        setActiveSubRoute('checklist-publicacao');
        break;
      case 7:
        setActiveSubRoute('canais-externos');
        break;
      case 8:
        setActiveSubRoute('bandeiras-mastros');
        break;
      default:
        break;
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* ─── Header Oficial ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            PROGRAMA DE PRAIAS · QUALIDADE DAS ÁGUAS LITORÂNEAS
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Balneabilidade
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Painel consolidado de amostragem microbiológica, consistência, classificação semanal e despacho para canais públicos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <BrButton
            variant="secondary"
            icon="fas fa-upload"
            onClick={() => setIsImportModalOpen(true)}
          >
            Importar resultados
          </BrButton>
          <BrButton
            variant="primary"
            icon="fas fa-file-invoice"
            onClick={() => setIsBulletinModalOpen(true)}
          >
            Gerar boletim
          </BrButton>
        </div>
      </div>

      {/* ─── 4 Cards de KPIs no Topo (Padrão DSGov) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Pontos Monitorados */}
        <div className="bg-white p-5 border border-gov-border shadow-gov-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gov-text-muted uppercase tracking-wider">Pontos Monitorados</span>
            <div className="w-9 h-9 bg-cetesb-pastel text-cetesb flex items-center justify-center text-sm border border-cetesb-border">
              <i className="fas fa-map-pin" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-3xl font-heading font-bold text-gov-background-dark leading-none">214</p>
            <p className="text-xs text-gov-text-muted mt-1.5">43 municípios e praias vinculadas</p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-gov-border/60">
            <BrTag variant="success" density="small">100% georreferenciados</BrTag>
          </div>
        </div>

        {/* Card 2: Resultados no Ciclo */}
        <div className="bg-white p-5 border border-gov-border shadow-gov-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gov-text-muted uppercase tracking-wider">Resultados no Ciclo</span>
            <div className="w-9 h-9 bg-[#e6f6f2] text-[#00A27F] flex items-center justify-center text-sm border border-[#00A27F]/30">
              <i className="fas fa-flask" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-3xl font-heading font-bold text-gov-background-dark leading-none">1.846</p>
            <p className="text-xs text-gov-text-muted mt-1.5">Recebidos do AutoLab e parceiros</p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-gov-border/60">
            <BrTag variant="info" density="small">97% sem ressalvas</BrTag>
          </div>
        </div>

        {/* Card 3: Inconsistências Abertas */}
        <div className="bg-white p-5 border border-gov-border shadow-gov-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gov-text-muted uppercase tracking-wider">Inconsistências Abertas</span>
            <div className="w-9 h-9 bg-gov-status-atencao-bg text-gov-status-atencao-text flex items-center justify-center text-sm border border-gov-status-atencao/40">
              <i className="fas fa-exclamation-triangle" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-3xl font-heading font-bold text-gov-background-dark leading-none">9</p>
            <p className="text-xs text-gov-text-muted mt-1.5">Unidade, duplicidade ou ponto</p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-gov-border/60">
            <BrTag variant="warning" density="small">Bloquear boletim se críticas</BrTag>
          </div>
        </div>

        {/* Card 4: Boletim em Preparação */}
        <div className="bg-white p-5 border border-gov-border shadow-gov-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gov-text-muted uppercase tracking-wider">Boletim em Preparação</span>
            <div className="w-9 h-9 bg-cetesb-pastel text-cetesb-dark flex items-center justify-center text-sm border border-cetesb-border">
              <i className="fas fa-newspaper" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-heading font-bold text-cetesb-dark leading-none">Semanal 42</p>
            <p className="text-xs text-gov-text-muted mt-1.5">31/08/2026 a 06/09/2026</p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-gov-border/60">
            <BrTag variant="warning" density="small">Aguardando revisão</BrTag>
          </div>
        </div>
      </div>

      {/* ─── Stepper Oficial de Fluxo Operacional (8 Etapas) ─── */}
      <ProcessingPipeline
        title="Fluxo operacional"
        subtitle="da entrada do resultado à publicação"
        steps={balneabilidadeSteps}
        onStepClick={handleStepClick}
      />

      {/* ─── Grid Principal: 2 Colunas (Pendências e Canais) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Coluna Esquerda: Pendências que bloqueiam o fluxo */}
        <div className="bg-white border border-gov-border shadow-gov-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-gov-border pb-3">
            <div>
              <h2 className="font-heading font-bold text-lg text-gov-background-dark">
                Pendências que bloqueiam o fluxo
              </h2>
              <p className="text-xs text-gov-text-muted mt-0.5">
                Clique nos itens abaixo para navegar diretamente ao fluxo de tratamento
              </p>
            </div>
            <span className="text-xs font-bold px-2 py-0.5 bg-gov-status-atencao-bg text-gov-status-atencao-text border border-gov-status-atencao/40">
              3 pendências
            </span>
          </div>

          <div className="space-y-3">
            {/* Item 1 -> AutoLab e Migração */}
            <button
              type="button"
              onClick={() => setActiveSubRoute('autolab-migracao')}
              className="w-full text-left p-3.5 border border-gov-border hover:border-cetesb hover:bg-cetesb-bg/40 transition-all flex items-start justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#E52207] text-white shadow-xs flex items-center justify-center text-xs mt-0.5 flex-shrink-0">
                  <i className="fas fa-file-import text-white text-xs" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gov-background-dark group-hover:text-cetesb transition-colors">
                    3 inconsistências de migração
                  </h4>
                  <p className="text-xs text-gov-text-muted mt-0.5">
                    Lote L-2026-041 contém unidade não parametrizada (mg/L em ILH-002) que impede cálculo automático.
                  </p>
                </div>
              </div>
              <BrTag variant="danger" density="small">Revisão obrigatória</BrTag>
            </button>

            {/* Item 2 -> Pontos de Balneabilidade */}
            <button
              type="button"
              onClick={() => setActiveSubRoute('pontos')}
              className="w-full text-left p-3.5 border border-gov-border hover:border-cetesb hover:bg-cetesb-bg/40 transition-all flex items-start justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#D97706] text-white shadow-xs flex items-center justify-center text-xs mt-0.5 flex-shrink-0">
                  <i className="fas fa-map-marker-alt text-white text-xs" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gov-background-dark group-hover:text-cetesb transition-colors">
                    2 pontos novos sem histórico mínimo
                  </h4>
                  <p className="text-xs text-gov-text-muted mt-0.5">
                    Estações recém-cadastradas no litoral norte ainda requerem 5 coletas consecutivas para enquadramento.
                  </p>
                </div>
              </div>
              <BrTag variant="warning" density="small">Atenção</BrTag>
            </button>

            {/* Item 3 -> Bandeiras e Mastros */}
            <button
              type="button"
              onClick={() => setActiveSubRoute('bandeiras-mastros')}
              className="w-full text-left p-3.5 border border-gov-border hover:border-cetesb hover:bg-cetesb-bg/40 transition-all flex items-start justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs mt-0.5 flex-shrink-0 shadow-xs ${
                  divergenciasCount > 0 ? 'bg-[#E52207] text-white' : 'bg-[#168821] text-white'
                }`}>
                  <i className={`fas ${divergenciasCount > 0 ? 'fa-flag' : 'fa-check'} text-white text-xs`} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gov-background-dark group-hover:text-cetesb transition-colors">
                    {divergenciasCount > 0 ? `${divergenciasCount} divergência de bandeira` : 'Bandeiras alinhadas com campo'}
                  </h4>
                  <p className="text-xs text-gov-text-muted mt-0.5">
                    {divergenciasCount > 0
                      ? 'PG-007 (Praia Grande / Aviação) está com bandeira verde em campo mas o cálculo CONAMA determinou vermelha.'
                      : 'Todas as sinalizações físicas de praia conferem com a classificação calculada.'}
                  </p>
                </div>
              </div>
              <BrTag variant={divergenciasCount > 0 ? 'danger' : 'success'} density="small">
                {divergenciasCount > 0 ? 'Campo' : 'Concluído'}
              </BrTag>
            </button>
          </div>
        </div>

        {/* Coluna Direita: Publicação e canais */}
        <div className="bg-white border border-gov-border shadow-gov-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-gov-border pb-3">
            <div>
              <h2 className="font-heading font-bold text-lg text-gov-background-dark">
                Publicação e canais
              </h2>
              <p className="text-xs text-gov-text-muted mt-0.5">
                Status de sincronização das saídas públicas do programa
              </p>
            </div>
            <BrButton
              variant="secondary"
              density="small"
              icon="fas fa-external-link-alt"
              onClick={() => setActiveSubRoute('canais-externos')}
            >
              Ver canais
            </BrButton>
          </div>

          <div className="space-y-3">
            {canaisExternos.slice(0, 4).map((canal) => {
              const isAtualizado = canal.status === 'ATUALIZADO';
              const isPronto = canal.status === 'AGUARDANDO_PUBLICACAO' || canal.status === 'PROCESSANDO';
              return (
                <div
                  key={canal.id}
                  className="p-3.5 border border-gov-border flex items-center justify-between gap-3 bg-gov-gray-2"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#0066CC] text-white flex items-center justify-center text-xs flex-shrink-0 shadow-xs">
                      <i className={`${
                        canal.nome.includes('Mapa') ? 'fas fa-map' :
                        canal.nome.includes('PDF') ? 'fas fa-file-pdf' :
                        canal.nome.includes('APP') ? 'fas fa-mobile-alt' : 'fas fa-tv'
                      } text-white text-xs`} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gov-background-dark">{canal.nome}</p>
                      <p className="text-xs text-gov-text-muted">Último envio: {canal.ultimaSincronizacao}</p>
                    </div>
                  </div>
                  <BrTag
                    variant={isAtualizado ? 'success' : isPronto ? 'info' : 'warning'}
                    density="small"
                  >
                    {isAtualizado ? 'Atualizado' : isPronto ? 'Pronto para envio' : 'Pendente'}
                  </BrTag>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modais da Visão Geral */}
      <ModalNovaImportacao
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
      <ModalWizardBoletim
        isOpen={isBulletinModalOpen}
        onClose={() => setIsBulletinModalOpen(false)}
      />
    </div>
  );
};

export default VisaoGeralView;
