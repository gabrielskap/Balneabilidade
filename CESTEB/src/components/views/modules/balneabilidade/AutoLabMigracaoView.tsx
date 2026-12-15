import React, { useState } from 'react';
import { BrButton, BrTag, BrModal, BrInput, BrSelect } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import { ModalNovaImportacao } from './modals/ModalNovaImportacao';
import { ModalDetalhesLote } from './modals/ModalDetalhesLote';
import type { LoteImportacao, RegraConversaoUnidade } from '../../../../types/balneabilidade';

const ETAPA_LABEL: Record<string, string> = {
  RECEPCAO: 'Recepção',
  CONSISTENCIA: 'Consistência',
  CONVERSAO: 'Conversão',
  PROMOCAO: 'Promoção',
  CONCLUIDO: 'Concluído',
};

const STATUS_LOTE_LABEL: Record<string, string> = {
  COM_RESSALVAS: 'Concluído com ressalvas',
  CONCLUIDO: 'Concluído',
  ERRO: 'Erro',
  EM_PROCESSAMENTO: 'Em processamento',
};

const PENDENCIA_LABEL: Record<string, string> = {
  SEM_FATOR_CONVERSAO: 'Unidade sem regra de conversão',
  ERRO_PONTO: 'Ponto não encontrado',
  CODIGO_COLETA_DESCONHECIDO: 'Tipo de coleta desconhecido',
  AGUARDANDO_SERVICO: 'Aguardando serviço de validação',
};

export const AutoLabMigracaoView: React.FC = () => {
  const {
    lotesImportacao,
    reprocessarLote,
    regrasConversao,
    adicionarRegraConversao,
    alterarSituacaoRegraConversao,
    dicionarioInconsistencias,
    tiposColeta,
    setActiveSubRoute,
  } = useBalneabilidade();

  const [activeTab, setActiveTab] = useState<'lotes' | 'inconsistencias' | 'conversoes' | 'dicionarios'>('lotes');
  const [isNewImportOpen, setIsNewImportOpen] = useState(false);
  const [selectedLote, setSelectedLote] = useState<LoteImportacao | null>(null);

  // Modal Conversão (UX-017: US_043, US_044, US_045)
  const [convModalOpen, setConvModalOpen] = useState(false);
  const [convEdicao, setConvEdicao] = useState<RegraConversaoUnidade | null>(null);
  const [convParam, setConvParam] = useState('Enterococos');
  const [convOrigem, setConvOrigem] = useState('');
  const [convDestino, setConvDestino] = useState('NMP/100mL');
  const [convFormula, setConvFormula] = useState('');
  const [convDesc, setConvDesc] = useState('');
  const [convAtivo, setConvAtivo] = useState(true);
  const [convErro, setConvErro] = useState<string | null>(null);

  const openNovaConversao = () => {
    setConvEdicao(null);
    setConvParam('Enterococos');
    setConvOrigem('');
    setConvDestino('NMP/100mL');
    setConvFormula('');
    setConvDesc('');
    setConvAtivo(true);
    setConvErro(null);
    setConvModalOpen(true);
  };

  const openAlterarSituacaoConversao = (r: RegraConversaoUnidade) => {
    setConvEdicao(r);
    setConvParam(r.parametro);
    setConvOrigem(r.unidadeOrigem);
    setConvDestino(r.unidadePadrao);
    setConvFormula(r.fatorRegra);
    setConvDesc(r.descricao);
    setConvAtivo(r.ativo);
    setConvErro(null);
    setConvModalOpen(true);
  };

  const handleSalvarConversao = () => {
    setConvErro(null);
    if (convEdicao) {
      // BAL-REF006: na alteração, somente situação é alterável (fórmula bloqueada!)
      alterarSituacaoRegraConversao(convEdicao.id, convAtivo);
      setConvModalOpen(false);
      return;
    }
    if (!convOrigem.trim() || !convFormula.trim()) {
      setConvErro('Unidade origem e fórmula são obrigatórias.');
      return;
    }
    adicionarRegraConversao({
      id: `RC-${Date.now().toString().slice(-3)}`,
      parametro: convParam,
      unidadeOrigem: convOrigem.trim(),
      unidadePadrao: convDestino.trim(),
      fatorRegra: convFormula.trim(),
      descricao: convDesc.trim() || `${convOrigem} para ${convDestino}`,
      vigencia: '07/09/2026 a 31/12/2028',
      ativo: convAtivo,
    });
    setConvModalOpen(false);
  };

  // Ocorrências reais extraídas dos lotes (UX-018)
  const ocorrenciasLotes = lotesImportacao.flatMap((lote) =>
    (lote.itensCarga || [])
      .filter((it) => it.status !== 'PROMOVIDO')
      .map((it) => ({ loteId: lote.id, item: it }))
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            RECEBIMENTO, CONSISTÊNCIA E CONVERSÃO
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            AutoLab e Migração
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Cargas sob demanda e rotina noturna programada, pendências de consistência e conversão de unidades, e catálogos técnicos para consulta.
          </p>
        </div>

        <BrButton variant="primary" icon="fas fa-sync-alt" onClick={() => setIsNewImportOpen(true)}>
          Solicitar carga AutoLab
        </BrButton>
      </div>

      <div className="border-b border-gov-border flex gap-2 overflow-x-auto">
        {[
          { id: 'lotes', label: `Lotes e execuções (${lotesImportacao.length})` },
          { id: 'inconsistencias', label: `Registros com pendência (${ocorrenciasLotes.length})` },
          { id: 'conversoes', label: `Conversão de unidades (${regrasConversao.length})` },
          { id: 'dicionarios', label: 'Catálogos técnicos (consulta)' },
        ].map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setActiveTab(tb.id as typeof activeTab)}
            className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap ${
              activeTab === tb.id ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30' : 'border-transparent text-gov-text-muted'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {activeTab === 'lotes' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <GovMessage severity="info" title="Rotina noturna e carga sob demanda">
            A rotina noturna executa automaticamente (horário em definição). Todo registro é guardado como recebido antes da validação; uma carga com ressalvas promove apenas os registros válidos e mantém os demais pendentes. Reenviar o mesmo lote não duplica amostras.
          </GovMessage>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Lote / Tipo</th>
                  <th className="py-3 px-3">Data/Hora</th>
                  <th className="py-3 px-3">Etapa</th>
                  <th className="py-3 px-3">Recebidos / Promovidos / Incons.</th>
                  <th className="py-3 px-3 text-center">Situação</th>
                  <th className="py-3 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {lotesImportacao.map((lote) => (
                  <tr key={lote.id} className="hover:bg-gov-gray-2">
                    <td className="py-3 px-3">
                      <div className="font-mono font-bold text-cetesb-dark">{lote.id}</div>
                      <div className="text-[11px] text-gov-text-muted">{lote.origem}</div>
                    </td>
                    <td className="py-3 px-3 font-mono">{lote.dataHora}</td>
                    <td className="py-3 px-3 font-bold">{ETAPA_LABEL[lote.etapaAtual] || lote.etapaAtual}</td>
                    <td className="py-3 px-3 font-mono">
                      {lote.recebidos} rec. / <strong className="text-gov-status-propria">{lote.promovidos} prom.</strong> /{' '}
                      <strong className="text-gov-status-impropria">{lote.inconsistencias} inc.</strong>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <BrTag
                        variant={lote.status === 'CONCLUIDO' ? 'success' : lote.status === 'ERRO' ? 'danger' : 'warning'}
                        density="small"
                      >
                        {STATUS_LOTE_LABEL[lote.status] || lote.status}
                      </BrTag>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setSelectedLote(lote)}
                        className="text-cetesb font-bold hover:underline"
                      >
                        Detalhar
                      </button>
                      {lote.inconsistencias > 0 && (
                        <button
                          type="button"
                          onClick={() => reprocessarLote(lote.id)}
                          className="text-gov-status-atencao-text font-bold hover:underline"
                        >
                          Reprocessar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'inconsistencias' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <GovMessage severity="warning" title="Pendências vinculadas ao lote">
            Não é possível marcar uma pendência como resolvida sem corrigir a causa e reprocessar o lote. Quando um serviço de validação está indisponível, o registro fica aguardando — ele não é tratado como dado inexistente.
          </GovMessage>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Lote / Registro</th>
                  <th className="py-3 px-3">Etapa / Tipo de pendência</th>
                  <th className="py-3 px-3">Ponto / Valor Original</th>
                  <th className="py-3 px-3">Causa</th>
                  <th className="py-3 px-3 text-right">Destino de Correção</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {ocorrenciasLotes.map(({ loteId, item }) => (
                  <tr key={`${loteId}-${item.idRegistro}`}>
                    <td className="py-3 px-3 font-mono font-bold">{loteId} · {item.idRegistro}</td>
                    <td className="py-3 px-3">
                      <BrTag variant={item.status === 'AGUARDANDO_SERVICO' ? 'warning' : 'danger'} density="small">
                        {ETAPA_LABEL[item.etapaOcorrencia || 'CONSISTENCIA']} · {PENDENCIA_LABEL[item.status] || 'Inconsistência'}
                      </BrTag>
                    </td>
                    <td className="py-3 px-3 font-mono">
                      {item.pontoCodigo} ({item.valorRecebido} {item.unidadeOrigem})
                    </td>
                    <td className="py-3 px-3">{item.observacao}</td>
                    <td className="py-3 px-3 text-right space-x-2">
                      {item.status === 'SEM_FATOR_CONVERSAO' && (
                        <BrButton variant="secondary" density="small" onClick={() => setActiveTab('conversoes')}>
                          Abrir conversões
                        </BrButton>
                      )}
                      {item.status === 'ERRO_PONTO' && (
                        <BrButton variant="secondary" density="small" onClick={() => setActiveSubRoute('pontos')}>
                          Abrir pontos
                        </BrButton>
                      )}
                      <BrButton variant="primary" density="small" onClick={() => reprocessarLote(loteId)}>
                        {item.status === 'AGUARDANDO_SERVICO' ? 'Tentar validar novamente' : `Reprocessar ${loteId}`}
                      </BrButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'conversoes' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-gov-border pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Conversão de unidades
              </h3>
              <p className="text-xs text-gov-text-muted">
                Cada conversão vale para um parâmetro e um período de vigência. Depois de gravada, a fórmula fica bloqueada; somente a situação pode ser alterada.
              </p>
            </div>
            <BrButton variant="secondary" density="small" icon="fas fa-plus" onClick={openNovaConversao}>
              Nova conversão
            </BrButton>
          </div>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Parâmetro</th>
                  <th className="py-3 px-3">Origem → Destino</th>
                  <th className="py-3 px-3">Fórmula (imutável)</th>
                  <th className="py-3 px-3"><span>Vigência</span></th>
                  <th className="py-3 px-3">Descrição</th>
                  <th className="py-3 px-3 text-center">Situação</th>
                  <th className="py-3 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {regrasConversao.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-3 font-bold">{r.parametro}</td>
                    <td className="py-3 px-3 font-mono">{r.unidadeOrigem} → {r.unidadePadrao}</td>
                    <td className="py-3 px-3 font-mono">{r.fatorRegra}</td>
                    <td className="py-3 px-3 whitespace-nowrap">{r.vigencia}</td>
                    <td className="py-3 px-3">{r.descricao}</td>
                    <td className="py-3 px-3 text-center">
                      <BrTag variant={r.ativo ? 'success' : 'neutral'} density="small">
                        {r.ativo ? 'Ativo' : 'Inativo'}
                      </BrTag>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button type="button" onClick={() => openAlterarSituacaoConversao(r)} className="text-cetesb font-bold hover:underline">
                        Alterar situação
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'dicionarios' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Catálogo de inconsistências — somente consulta
              </h3>
              <p className="text-xs text-gov-text-muted">Mantido pela equipe técnica; não é editável nesta tela.</p>
            </div>
            <div className="space-y-2">
              {dicionarioInconsistencias.map((inc) => (
                <div key={inc.codigo} className="p-3 bg-gov-gray-2 border border-gov-border text-xs space-y-1">
                  <div className="flex flex-row flex-wrap items-center gap-1.5">
                    <span className="font-bold text-cetesb-dark">Etapa: {ETAPA_LABEL[inc.etapa] || inc.etapa}</span>
                    <BrTag variant="neutral" density="small">Como resolver: {inc.acaoEsperada}</BrTag>
                  </div>
                  <p className="font-bold text-gov-background-dark">{inc.descricao}</p>
                  <p className="text-gov-text-muted">{inc.observacaoTecnica}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Tipos de coleta do AutoLab — somente consulta
              </h3>
              <p className="text-xs text-gov-text-muted">Mesmos códigos usados pelo AutoLab; não é editável nesta tela.</p>
            </div>
            <div className="overflow-x-auto border border-gov-border">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3">Código</th>
                    <th className="py-2.5 px-3">Descrição</th>
                    <th className="py-2.5 px-3">Origem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gov-gray-10">
                  {tiposColeta.map((t) => (
                    <tr key={t.codigo}>
                      <td className="py-2.5 px-3 font-mono font-bold text-cetesb-dark">{t.codigo}</td>
                      <td className="py-2.5 px-3">{t.descricao}</td>
                      <td className="py-2.5 px-3 text-gov-text-muted">{t.origem}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Conversão (US_043 / US_044) */}
      <BrModal
        isOpen={convModalOpen}
        onClose={() => setConvModalOpen(false)}
        title={convEdicao ? `Alterar situação da conversão ${convEdicao.unidadeOrigem} → ${convEdicao.unidadePadrao}` : 'Incluir conversão de unidade'}
        subtitle={convEdicao ? 'A fórmula gravada não pode ser alterada; somente a situação é editável.' : 'Cadastre uma nova regra para unidades recebidas do AutoLab.'}
        maxWidth="540px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setConvModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarConversao}>Salvar</BrButton>
          </>
        }
      >
        <div className="space-y-4">
          {convErro && <GovMessage severity="danger" title="Validação">{convErro}</GovMessage>}
          <BrSelect
            label="Parâmetro"
            value={convParam}
            disabled={Boolean(convEdicao)}
            onChange={(e) => setConvParam(e.target.value)}
            options={[{ value: 'Enterococos', label: 'Enterococos' }, { value: 'Escherichia coli', label: 'Escherichia coli' }]}
          />
          <div className="grid grid-cols-2 gap-4">
            <BrInput label="Unidade origem *" value={convOrigem} disabled={Boolean(convEdicao)} onChange={(e) => setConvOrigem(e.target.value)} placeholder="Ex: mg/L" />
            <BrInput label="Unidade destino" value={convDestino} disabled />
          </div>
          <BrInput label="Fórmula / Fator *" value={convFormula} disabled={Boolean(convEdicao)} onChange={(e) => setConvFormula(e.target.value)} placeholder="Ex: * 1,0000" />
          <BrInput label="Descrição" value={convDesc} disabled={Boolean(convEdicao)} onChange={(e) => setConvDesc(e.target.value)} />
          <BrSelect
            label="Situação *"
            value={convAtivo ? 'Ativo' : 'Inativo'}
            onChange={(e) => setConvAtivo(e.target.value === 'Ativo')}
            options={[{ value: 'Ativo', label: 'Ativo' }, { value: 'Inativo', label: 'Inativo' }]}
          />
        </div>
      </BrModal>

      <ModalNovaImportacao isOpen={isNewImportOpen} onClose={() => setIsNewImportOpen(false)} />
      <ModalDetalhesLote
        isOpen={Boolean(selectedLote)}
        onClose={() => setSelectedLote(null)}
        lote={selectedLote}
        onReprocessar={(id) => {
          reprocessarLote(id);
          setSelectedLote(null);
        }}
        onGoToConversao={() => {
          setSelectedLote(null);
          setActiveTab('conversoes');
        }}
        onGoToPontos={() => {
          setSelectedLote(null);
          setActiveSubRoute('pontos');
        }}
      />
    </div>
  );
};
