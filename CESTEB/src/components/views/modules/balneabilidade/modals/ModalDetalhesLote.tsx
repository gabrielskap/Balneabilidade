import React from 'react';
import { BrModal, BrButton, BrTag } from '../../../../common/dsgov';
import GovMessage from '../../../../common/GovMessage';
import type { LoteImportacao } from '../../../../../types/balneabilidade';

const ETAPA_LABEL: Record<string, string> = {
  RECEPCAO: 'Recepção',
  CONSISTENCIA: 'Consistência',
  CONVERSAO: 'Conversão',
  PROMOCAO: 'Promoção',
  CONCLUIDO: 'Concluído',
};

const LAUDO_LABEL: Record<string, string> = { NOVO: 'laudo novo', SUBSTITUTO: 'laudo substituto', REJEITADO: 'laudo não promovido' };

const ITEM_STATUS_LABEL: Record<string, string> = {
  PROMOVIDO: 'Promovido',
  CONVERTIDO: 'Convertido',
  SEM_FATOR_CONVERSAO: 'Sem regra de conversão',
  ERRO_PONTO: 'Ponto não encontrado',
  CODIGO_COLETA_DESCONHECIDO: 'Tipo de coleta desconhecido',
  AGUARDANDO_SERVICO: 'Aguardando serviço de validação',
};

interface ModalDetalhesLoteProps {
  isOpen: boolean;
  onClose: () => void;
  lote: LoteImportacao | null;
  onReprocessar?: (loteId: string) => void;
  onGoToConversao?: () => void;
  onGoToPontos?: () => void;
}

export const ModalDetalhesLote: React.FC<ModalDetalhesLoteProps> = ({
  isOpen,
  onClose,
  lote,
  onReprocessar,
  onGoToConversao,
  onGoToPontos,
}) => {
  if (!lote) return null;

  return (
    <BrModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Lote ${lote.id} — ${lote.tipoExecucao === 'NOTURNA_PROGRAMADA' ? 'Rotina noturna' : 'Sob demanda'}`}
      subtitle={`Contexto: ${lote.contextoSolicitado} · Etapa atual: ${ETAPA_LABEL[lote.etapaAtual] || lote.etapaAtual}`}
      maxWidth="840px"
      footer={
        <div className="flex items-center justify-between w-full">
          {lote.inconsistencias > 0 && onReprocessar ? (
            <BrButton
              variant="secondary"
              density="small"
              icon="fas fa-redo"
              onClick={() => onReprocessar(lote.id)}
            >
              Reprocessar inconsistências do lote
            </BrButton>
          ) : (
            <span />
          )}
          <BrButton variant="primary" density="small" onClick={onClose}>
            Fechar
          </BrButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-gov-gray-2 border border-gov-border">
            <span className="text-gov-text-muted block">Recebidos</span>
            <strong className="text-lg text-gov-background-dark">{lote.recebidos}</strong>
          </div>
          <div className="p-3 bg-gov-gray-2 border border-gov-border">
            <span className="text-gov-text-muted block">Promovidos</span>
            <strong className="text-lg text-gov-status-propria">{lote.promovidos}</strong>
          </div>
          <div className="p-3 bg-gov-gray-2 border border-gov-border">
            <span className="text-gov-text-muted block">Laudos substitutos</span>
            <strong className="text-lg text-cetesb-dark">{lote.substituidos}</strong>
          </div>
          <div className="p-3 bg-gov-gray-2 border border-gov-border">
            <span className="text-gov-text-muted block">Inconsistências</span>
            <strong className="text-lg text-gov-status-impropria">{lote.inconsistencias}</strong>
          </div>
        </div>

        {lote.inconsistencias > 0 && (
          <GovMessage severity="warning" title="Promoção parcial">
            Registros com pendência continuam guardados como foram recebidos e NÃO entram no cálculo. Corrija a causa (conversão ou ponto) e reprocesse o lote.
          </GovMessage>
        )}

        <div className="overflow-x-auto border border-gov-border">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                <th className="py-2.5 px-3">Ponto / Nº corporativo</th>
                <th className="py-2.5 px-3">Amostra / Laudo</th>
                <th className="py-2.5 px-3">Datas (real / domingo)</th>
                <th className="py-2.5 px-3">Original → Convertido</th>
                <th className="py-2.5 px-3">Situação / Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gov-gray-10">
              {(lote.itensCarga || []).map((it) => (
                <tr key={it.idRegistro}>
                  <td className="py-2.5 px-3">
                    <div className="font-mono font-bold">{it.pontoCodigo}</div>
                    <div className="text-[11px] text-gov-text-muted">{it.numeroCorporativo}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-mono">{it.codigoAmostra}</div>
                    <div className="text-[11px] text-gov-text-muted">
                      {it.laudoCodigo} ({LAUDO_LABEL[it.laudoSituacao] || it.laudoSituacao})
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div>Real: {it.dataColetaReal}</div>
                    {it.dataDomingoCalculado && (
                      <div className="text-[11px] text-gov-text-muted">Domingo: {it.dataDomingoCalculado}</div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono">
                    {it.valorRecebido} {it.unidadeOrigem} → <strong>{it.valorPadrao} {it.unidadePadrao}</strong>
                  </td>
                  <td className="py-2.5 px-3 space-y-1">
                    <BrTag
                      variant={it.status === 'PROMOVIDO' ? 'success' : it.status === 'AGUARDANDO_SERVICO' ? 'warning' : 'danger'}
                      density="small"
                    >
                      {ITEM_STATUS_LABEL[it.status] || it.status}
                    </BrTag>
                    {it.observacao && <p className="text-[11px] text-gov-text-muted">{it.observacao}</p>}
                    {it.status === 'SEM_FATOR_CONVERSAO' && onGoToConversao && (
                      <button type="button" onClick={onGoToConversao} className="text-cetesb font-bold underline block">
                        Ir para conversão de unidades
                      </button>
                    )}
                    {it.status === 'ERRO_PONTO' && onGoToPontos && (
                      <button type="button" onClick={onGoToPontos} className="text-cetesb font-bold underline block">
                        Ir para pontos de Balneabilidade
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </BrModal>
  );
};
