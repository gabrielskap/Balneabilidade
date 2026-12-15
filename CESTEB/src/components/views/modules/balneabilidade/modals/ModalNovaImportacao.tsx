import React, { useState } from 'react';
import { BrModal, BrButton, BrInput, BrSelect } from '../../../../common/dsgov';
import GovMessage from '../../../../common/GovMessage';
import { useBalneabilidade } from '../../../../../context/BalneabilidadeContext';

interface ModalNovaImportacaoProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ModalNovaImportacao: React.FC<ModalNovaImportacaoProps> = ({ isOpen, onClose }) => {
  const { adicionarLote, lotesImportacao } = useBalneabilidade();
  const [contextoSolicitado, setContextoSolicitado] = useState('Semana 42/2026 — Reprocessamento Pontos Litoral');
  const [cenarioSimulacao, setCenarioSimulacao] = useState<'SUCESSO' | 'PARCIAL_ERROS' | 'LAUDO_SUBSTITUTO' | 'REENVIO'>('PARCIAL_ERROS');

  const handleExecutar = () => {
    const id = `L-2026-${Math.floor(42 + Math.random() * 50)}`;
    const now = new Date();
    const dataHora = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    if (cenarioSimulacao === 'REENVIO') {
      // Repetição de transporte: os mesmos registros chegam de novo e NÃO criam novas amostras.
      const loteOriginal = lotesImportacao.find((l) => (l.itensCarga || []).length > 0);
      const itensRepetidos = (loteOriginal?.itensCarga || []).filter((i) => i.status === 'PROMOVIDO');
      adicionarLote({
        id,
        tipoExecucao: 'SOB_DEMANDA',
        origem: 'AutoLab (Solicitação Sob Demanda)',
        contextoSolicitado: `Reenvio do lote ${loteOriginal?.id || ''}`,
        dataHora,
        etapaAtual: 'CONCLUIDO',
        recebidos: itensRepetidos.length,
        validos: itensRepetidos.length,
        promovidos: 0,
        substituidos: 0,
        inconsistencias: 0,
        tempoProcessamento: '6s',
        status: 'CONCLUIDO',
        itensCarga: itensRepetidos.map((i) => ({
          ...i,
          idRegistro: `-REENVIO`,
          observacao: 'Registro já recebido anteriormente — reconhecido como repetição e não gerou nova amostra.',
        })),
      });
    } else if (cenarioSimulacao === 'SUCESSO') {
      adicionarLote({
        id,
        tipoExecucao: 'SOB_DEMANDA',
        origem: 'AutoLab (Solicitação Sob Demanda)',
        contextoSolicitado,
        dataHora,
        etapaAtual: 'CONCLUIDO',
        recebidos: 12,
        validos: 12,
        promovidos: 12,
        substituidos: 0,
        inconsistencias: 0,
        tempoProcessamento: '28s',
        status: 'CONCLUIDO',
        itensCarga: [
          {
            idRegistro: 'REG-S1',
            numeroCorporativo: 'INF-BAL-10001',
            pontoCodigo: 'ST-001',
            codigoAmostra: 'A-99401',
            laudoCodigo: 'LD-88301',
            laudoSituacao: 'NOVO',
            dataColetaReal: '07/09/2026 08:10',
            dataDomingoCalculado: '07/09/2026',
            parametro: 'Enterococos',
            valorRecebido: '18',
            unidadeOrigem: 'UFC/100mL',
            valorPadrao: '18',
            unidadePadrao: 'NMP/100mL',
            status: 'PROMOVIDO',
          },
        ],
      });
    } else if (cenarioSimulacao === 'LAUDO_SUBSTITUTO') {
      adicionarLote({
        id,
        tipoExecucao: 'SOB_DEMANDA',
        origem: 'AutoLab (Solicitação Sob Demanda)',
        contextoSolicitado,
        dataHora,
        etapaAtual: 'PROMOCAO',
        recebidos: 4,
        validos: 4,
        promovidos: 4,
        substituidos: 1,
        inconsistencias: 0,
        tempoProcessamento: '19s',
        status: 'CONCLUIDO',
        itensCarga: [
          {
            idRegistro: 'REG-SUB-1',
            numeroCorporativo: 'INF-BAL-10023',
            pontoCodigo: 'PG-007',
            codigoAmostra: 'A-99302',
            laudoCodigo: 'LD-88193-R2',
            laudoSituacao: 'SUBSTITUTO',
            dataColetaReal: '04/09/2026 09:50',
            dataDomingoCalculado: '06/09/2026',
            parametro: 'Enterococos',
            valorRecebido: '390',
            unidadeOrigem: 'NMP/100mL',
            valorPadrao: '390',
            unidadePadrao: 'NMP/100mL',
            status: 'PROMOVIDO',
            observacao: 'Substitui o laudo LD-88193-R1. Uma nova versão da amostra foi criada; a anterior foi preservada.',
          },
        ],
      });
    } else {
      adicionarLote({
        id,
        tipoExecucao: 'SOB_DEMANDA',
        origem: 'AutoLab (Solicitação Sob Demanda)',
        contextoSolicitado,
        dataHora,
        etapaAtual: 'PROMOCAO',
        recebidos: 10,
        validos: 8,
        promovidos: 8,
        substituidos: 0,
        inconsistencias: 2,
        tempoProcessamento: '32s',
        status: 'COM_RESSALVAS',
        itensCarga: [
          {
            idRegistro: 'REG-P1',
            numeroCorporativo: 'INF-BAL-10062',
            pontoCodigo: 'ILH-002',
            codigoAmostra: 'A-99410',
            laudoCodigo: 'LD-88310',
            laudoSituacao: 'REJEITADO',
            dataColetaReal: '07/09/2026 08:30',
            parametro: 'Enterococos',
            valorRecebido: '45',
            unidadeOrigem: 'mg/L',
            valorPadrao: '--',
            unidadePadrao: 'NMP/100mL',
            status: 'SEM_FATOR_CONVERSAO',
            codigoInconsistencia: 'INC-001',
            etapaOcorrencia: 'CONVERSAO',
            observacao: 'Unidade mg/L sem regra de conversão cadastrada.',
            reprocessavel: true,
          },
          {
            idRegistro: 'REG-P2',
            numeroCorporativo: 'INF-BAL-99999',
            pontoCodigo: 'LEG-999',
            codigoAmostra: 'A-99411',
            laudoCodigo: 'LD-88311',
            laudoSituacao: 'REJEITADO',
            dataColetaReal: '07/09/2026 09:00',
            parametro: 'Enterococos',
            valorRecebido: '60',
            unidadeOrigem: 'NMP/100mL',
            valorPadrao: '--',
            unidadePadrao: 'NMP/100mL',
            status: 'ERRO_PONTO',
            codigoInconsistencia: 'INC-002',
            etapaOcorrencia: 'CONSISTENCIA',
            observacao: 'Número corporativo não localizado em Balneabilidade.',
            reprocessavel: true,
          },
        ],
      });
    }

    onClose();
  };

  return (
    <BrModal
      isOpen={isOpen}
      onClose={onClose}
      title="Solicitar carga AutoLab sob demanda"
      subtitle="A carga passa sempre pelas etapas Recepção → Consistência → Conversão → Promoção."
      maxWidth="620px"
      footer={
        <>
          <BrButton variant="secondary" density="small" onClick={onClose}>
            Cancelar
          </BrButton>
          <BrButton variant="primary" density="small" onClick={handleExecutar}>
            Solicitar carga AutoLab
          </BrButton>
        </>
      }
    >
      <div className="space-y-4">
        <GovMessage severity="info" title="Consistência obrigatória">
          Todo registro recebido é guardado exatamente como chegou, antes de qualquer validação. Depois são aplicadas as consistências e conversões, e apenas os registros válidos são promovidos. Registros inconsistentes ficam pendentes e podem ser reprocessados.
        </GovMessage>

        <BrInput
          label="Contexto solicitado *"
          value={contextoSolicitado}
          onChange={(e) => setContextoSolicitado(e.target.value)}
        />

        <BrSelect
          label="Cenário de demonstração (protótipo)"
          value={cenarioSimulacao}
          onChange={(e) => setCenarioSimulacao(e.target.value as typeof cenarioSimulacao)}
          options={[
            { value: 'PARCIAL_ERROS', label: 'Falha parcial (unidade sem conversão + ponto não localizado)' },
            { value: 'LAUDO_SUBSTITUTO', label: 'Sucesso com laudo substituto' },
            { value: 'SUCESSO', label: 'Sucesso integral (100% promovido)' },
            { value: 'REENVIO', label: 'Reenvio do mesmo lote (não duplica amostras)' },
          ]}
        />
      </div>
    </BrModal>
  );
};
