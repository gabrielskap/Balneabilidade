import React from 'react';
import { BrButton, BrTag } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import { sanitizeUiText } from '../../../../utils/specRefs';

const STATUS_CANAL_LABEL: Record<string, string> = {
  AGUARDANDO_PUBLICACAO: 'Aguardando publicação',
  PROCESSANDO: 'Enviando…',
  ATUALIZADO: 'Atualizado',
  FALHA: 'Falha no envio',
};

const STATUS_ENTREGA_LABEL: Record<string, string> = {
  CONFIRMADO: 'Entrega confirmada',
  PENDENTE: 'Aguardando confirmação',
  FALHA: 'Falha na entrega',
};

export const CanaisExternosView: React.FC = () => {
  const { canaisExternos, boletins, reprocessarCanal } = useBalneabilidade();
  const ultimoPublicado = boletins.find((b) => b.status === 'PUBLICADO');

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            {canaisExternos.length} CANAIS DE DIVULGAÇÃO INDEPENDENTES
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Canais Externos
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Distribuição independente da versão publicada (
            {ultimoPublicado ? `${ultimoPublicado.codigo}, versão ${ultimoPublicado.revisaoNumero}` : 'nenhum boletim publicado'}). Tentar de novo um canal com falha não recalcula nem reemite o boletim.
          </p>
        </div>
      </div>

      <GovMessage severity="info" title="Independência por canal">
        Cada destino tem retorno, tentativas e evidência próprios. Uma falha no aplicativo não invalida o envio de e-mail nem os demais canais já atualizados.
        Uma nova tentativa reutiliza o mesmo identificador de envio e não gera duplicidade. O envio pelo sistema não significa que o canal externo confirmou o recebimento.
      </GovMessage>

      {!ultimoPublicado && (
        <div className="flex flex-col items-center justify-center gap-2 p-8 bg-white border border-gov-border text-sm text-gov-text-muted">
          <i className="fas fa-share-alt text-2xl" aria-hidden="true" />
          Nenhum boletim publicado até o momento. Os canais serão atualizados após a primeira publicação.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {canaisExternos.map((canal) => (
          <div
            key={canal.id}
            className={`bg-white border p-5 flex flex-col gap-3 shadow-gov-sm ${
              canal.status === 'FALHA' ? 'border-gov-status-impropria' : 'border-gov-border'
            }`}
          >
            <div className="flex flex-row items-start justify-between gap-2">
              <div>
                <h3 className="font-heading font-bold text-base text-gov-background-dark">
                  {canal.nome}
                </h3>
                <p className="text-xs text-gov-text-muted">
                  Versão: <strong>{canal.boletimCodigo ? `${canal.boletimCodigo}, versão ${canal.boletimVersao || 1}` : '—'}</strong> · Tentativas: {canal.tentativas}
                </p>
              </div>
              <span className="inline-flex flex-row flex-nowrap items-center gap-1.5">
                {canal.status === 'PROCESSANDO' && (
                  <i className="fas fa-spinner fa-spin text-gov-text-muted" aria-hidden="true" />
                )}
                <BrTag
                  variant={
                    canal.status === 'ATUALIZADO'
                      ? 'success'
                      : canal.status === 'FALHA'
                        ? 'danger'
                        : 'warning'
                  }
                  density="small"
                >
                  {STATUS_CANAL_LABEL[canal.status] || canal.status}
                </BrTag>
              </span>
            </div>

            <div className="text-xs text-gov-text-muted flex flex-col gap-1">
              <p><strong>Última tentativa:</strong> {canal.ultimaSincronizacao}</p>
              <span>
                <strong>Confirmação externa:</strong>{' '}
                {canal.confirmacaoExterna ? 'Confirmada pelo canal' : 'Pendente (sem confirmação do canal)'}
              </span>
              {canal.chaveIdempotente && (
                <span className="text-[10px]">Identificador de envio (reutilizado nas novas tentativas): {canal.chaveIdempotente}</span>
              )}
              {canal.evidenciaResumo && <p className="text-gov-status-propria-text">{sanitizeUiText(canal.evidenciaResumo)}</p>}
              {canal.detalheFalha && (
                <p className="text-gov-status-impropria-text font-medium">{sanitizeUiText(canal.detalheFalha)}</p>
              )}
            </div>

            {canal.entregasDestinatarios && canal.entregasDestinatarios.length > 0 && (
              <div className="flex flex-col gap-1.5 text-xs">
                <strong className="text-gov-background-dark">Entrega por destinatário</strong>
                {canal.entregasDestinatarios.map((e) => (
                  <div key={e.destinatario} className="flex flex-row items-center justify-between gap-2">
                    <span className="truncate text-gov-text-muted">{e.destinatario}</span>
                    <BrTag
                      variant={e.status === 'CONFIRMADO' ? 'success' : e.status === 'FALHA' ? 'danger' : 'warning'}
                      density="small"
                    >
                      {STATUS_ENTREGA_LABEL[e.status]}
                    </BrTag>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-gov-border flex flex-row flex-wrap gap-2">
              {canal.status === 'FALHA' ? (
                <BrButton
                  variant="primary"
                  density="small"
                  icon="fas fa-redo"
                  onClick={() => reprocessarCanal(canal.id, false)}
                >
                  Tentar novamente neste canal
                </BrButton>
              ) : (
                <BrButton
                  variant="secondary"
                  density="small"
                  disabled={canal.status === 'PROCESSANDO' || !ultimoPublicado}
                  onClick={() => reprocessarCanal(canal.id, true)}
                >
                  Simular falha neste canal
                </BrButton>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
