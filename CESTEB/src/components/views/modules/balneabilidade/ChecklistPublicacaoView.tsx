import React, { useState } from 'react';
import { BrButton, BrTag, BrSelect, BrInput, BrModal } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/useBalneabilidade';

const TIPO_LABEL: Record<string, string> = {
  SEMANAL: 'Semanal',
  EMERGENCIAL: 'Emergencial',
  MUNICIPIO_CONVENIADO: 'Município conveniado',
  INTENSIFICADO: 'Intensificado',
};
const STATUS_LABEL: Record<string, string> = {
  RASCUNHO: 'Rascunho',
  EM_REVISAO: 'Em revisão',
  PROGRAMADO: 'Programado',
  PUBLICADO: 'Publicado',
  SUBSTITUIDO: 'Substituído',
};
const ITEM_STATUS_LABEL: Record<string, string> = {
  OK: 'Concluída',
  PENDENTE: 'Pendente',
  BLOQUEADO: 'Bloqueada',
};

const parseDataHora = (v: string): Date | null => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/.exec(v.trim());
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]);
  return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 ? d : null;
};

export const ChecklistPublicacaoView: React.FC = () => {
  const {
    boletins,
    selectedBoletimCodigo,
    setSelectedBoletimCodigo,
    checklistItems,
    atualizarChecklistItem,
    adicionarChecklistItem,
    canPublish,
    solicitarPublicacao,
    programarPublicacao,
    setActiveSubRoute,
    session,
  } = useBalneabilidade();

  const [agendarModalOpen, setAgendarModalOpen] = useState(false);
  const [dataProgramada, setDataProgramada] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return `${d.toLocaleDateString('pt-BR')} 07:00`;
  });
  const [novaAtivModalOpen, setNovaAtivModalOpen] = useState(false);
  const [novaAtivTitulo, setNovaAtivTitulo] = useState('');
  const [novaAtivAnterior, setNovaAtivAnterior] = useState(true);
  const [novaAtivBloqueante, setNovaAtivBloqueante] = useState(false);
  const [agendarErro, setAgendarErro] = useState<string | null>(null);
  const [novaAtivErro, setNovaAtivErro] = useState<string | null>(null);

  const pendenciasBloqueantes = checklistItems.filter(
    (i) => i.anteriorAPublicacao && i.bloqueante && i.ordem !== 6 && i.status !== 'OK'
  );

  const handleConfirmarAgendamento = (agora: number) => {
    setAgendarErro(null);
    const d = parseDataHora(dataProgramada);
    if (!d) {
      setAgendarErro('Informe uma data e hora válidas no formato DD/MM/AAAA HH:MM.');
      return;
    }
    if (d.getTime() <= agora) {
      setAgendarErro('A publicação programada deve ser em data e hora futuras.');
      return;
    }
    if (boletimAtual) programarPublicacao(boletimAtual.codigo, dataProgramada.trim());
    setAgendarModalOpen(false);
  };

  const boletimAtual =
    boletins.find((b) => b.codigo === selectedBoletimCodigo) || boletins[0];

  const isElegivelPublicacao =
    boletimAtual &&
    boletimAtual.status !== 'PUBLICADO' &&
    boletimAtual.status !== 'SUBSTITUIDO';

  const handleToggleRealizada = (ordem: number) => {
    const item = checklistItems.find((i) => i.ordem === ordem);
    if (!item || !boletimAtual) return;
    const novoStatus = item.status === 'OK' ? 'PENDENTE' : 'OK';
    atualizarChecklistItem(boletimAtual.codigo, {
      ...item,
      status: novoStatus,
      horarioVerificacao: novoStatus === 'OK' ? new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : undefined,
      responsavel: novoStatus === 'OK' ? session.usuarioNome : item.responsavel,
    });
  };

  const handleAdicionarAtividade = () => {
    setNovaAtivErro(null);
    if (!boletimAtual) return;
    if (!novaAtivTitulo.trim()) {
      setNovaAtivErro('Informe a descrição da atividade.');
      return;
    }
    if (checklistItems.some((i) => i.titulo.trim().toLowerCase() === novaAtivTitulo.trim().toLowerCase())) {
      setNovaAtivErro('Já existe uma atividade com esta descrição no checklist deste boletim.');
      return;
    }
    adicionarChecklistItem(
      boletimAtual.codigo,
      novaAtivTitulo.trim(),
      novaAtivAnterior,
      novaAtivBloqueante
    );
    setNovaAtivTitulo('');
    setNovaAtivModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            CHECKLIST CONFIGURÁVEL E PUBLICAÇÃO OFICIAL
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Checklist e Publicação
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Checklist por boletim, publicação imediata ou programada e arquivamento do PDF oficial.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <BrButton
            variant="secondary"
            icon="fas fa-plus"
            disabled={!isElegivelPublicacao}
            onClick={() => { setNovaAtivErro(null); setNovaAtivModalOpen(true); }}
          >
            Adicionar atividade
          </BrButton>
          {isElegivelPublicacao && (
            <>
              <BrButton
                variant="secondary"
                icon="fas fa-calendar-alt"
                disabled={!canPublish}
                onClick={() => { setAgendarErro(null); setAgendarModalOpen(true); }}
              >
                Programar publicação
              </BrButton>
              <BrButton
                variant="primary"
                icon="fas fa-paper-plane"
                disabled={!canPublish}
                onClick={() => solicitarPublicacao(boletimAtual.codigo)}
              >
                Publicar agora
              </BrButton>
            </>
          )}
        </div>
      </div>

      {/* Seletor de Boletim */}
      <div className="bg-white border border-gov-border p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <BrSelect
          label="Boletim selecionado"
          value={boletimAtual?.codigo || ''}
          onChange={(e) => setSelectedBoletimCodigo(e.target.value)}
          options={boletins.map((b) => ({
            value: b.codigo,
            label: `${b.codigo} (versão ${b.revisaoNumero}) · ${TIPO_LABEL[b.tipo] || b.tipo} — ${STATUS_LABEL[b.status] || b.status}`,
          }))}
        />
        <div className="text-xs space-y-1">
          <span className="text-gov-text-muted block">Período / Solicitante:</span>
          <strong className="text-gov-background-dark">
            {boletimAtual?.periodo} · {boletimAtual?.solicitante}
          </strong>
        </div>
        <div className="flex items-center justify-end gap-2">
          <BrTag
            variant={
              boletimAtual?.status === 'PUBLICADO'
                ? 'success'
                : boletimAtual?.status === 'PROGRAMADO'
                  ? 'info'
                  : 'warning'
            }
            density="small"
          >
            {boletimAtual ? STATUS_LABEL[boletimAtual.status] : ''}
          </BrTag>
          {boletimAtual?.status === 'PUBLICADO' && (
            <BrButton
              variant="secondary"
              density="small"
              onClick={() => setActiveSubRoute('canais-externos')}
            >
              Ver distribuição nos canais
            </BrButton>
          )}
        </div>
      </div>

      {boletimAtual?.status === 'PROGRAMADO' && (
        <GovMessage severity="info" title="Publicação programada">
          Agendado para <strong>{boletimAtual.dataProgramada}</strong>. O agendamento não equivale a publicação concluída: o checklist e os dados do boletim são verificados de novo no momento da execução.
        </GovMessage>
      )}

      {!canPublish && isElegivelPublicacao && (
        <GovMessage severity="warning" title="Pendências anteriores à publicação">
          Conclua as atividades marcadas como <strong>Anterior à publicação</strong> e <strong>Bloqueante</strong> antes de publicar
          {pendenciasBloqueantes.length > 0 && <> (pendentes: {pendenciasBloqueantes.map((i) => i.titulo).join('; ')})</>}. O retorno físico de campo é apenas um alerta e não bloqueia a publicação.
        </GovMessage>
      )}

      {/* Lista configurável de atividades */}
      {!isElegivelPublicacao && boletimAtual && (
        <GovMessage severity="info" title="Checklist somente para consulta">
          Este boletim está {STATUS_LABEL[boletimAtual.status]?.toLowerCase()}. O checklist fica disponível apenas para consulta.
        </GovMessage>
      )}

      {boletins.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 p-8 bg-white border border-gov-border text-sm text-gov-text-muted">
          <i className="fas fa-clipboard-list text-2xl" aria-hidden="true" />
          Nenhum boletim gerado. Gere um boletim em Boletins para iniciar o checklist de publicação.
        </div>
      )}

      <div className="bg-white border border-gov-border shadow-gov-sm divide-y divide-gov-border">
        {checklistItems.map((item) => (
          <div key={item.ordem} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-cetesb-dark">#{item.ordem}</span>
                <span className="font-bold text-sm text-gov-background-dark">{item.titulo}</span>
                {item.anteriorAPublicacao && (
                  <BrTag variant="info" density="small">Anterior à publicação</BrTag>
                )}
                <BrTag variant={item.bloqueante ? 'danger' : 'neutral'} density="small">
                  {item.bloqueante ? 'Bloqueante' : 'Alerta'}
                </BrTag>
              </div>
              <p className="text-xs text-gov-text-muted">
                Responsável: {item.responsavel || 'Equipe CETESB'} {item.horarioVerificacao ? `· Verificado em ${item.horarioVerificacao}` : ''}
              </p>
              {item.descricaoPendencia && (
                <p className="text-xs text-gov-status-atencao-text">{item.descricaoPendencia}</p>
              )}
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
              <BrTag
                variant={
                  item.status === 'OK'
                    ? 'success'
                    : item.status === 'BLOQUEADO'
                      ? 'danger'
                      : 'warning'
                }
                density="small"
              >
                {ITEM_STATUS_LABEL[item.status] || item.status}
              </BrTag>
              {item.ordem !== 6 && isElegivelPublicacao && (
                <BrButton
                  variant="secondary"
                  density="small"
                  onClick={() => handleToggleRealizada(item.ordem)}
                >
                  {item.status === 'OK' ? 'Reabrir' : 'Marcar como concluída'}
                </BrButton>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal Agendar Publicação (US_071) */}
      <BrModal
        isOpen={agendarModalOpen}
        onClose={() => setAgendarModalOpen(false)}
        title={`Programar publicação — ${boletimAtual?.codigo || ''}`}
        subtitle="O boletim e o checklist serão verificados novamente no horário programado."
        maxWidth="480px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setAgendarModalOpen(false)}>Cancelar</BrButton>
            <BrButton
              variant="primary"
              density="small"
              onClick={() => handleConfirmarAgendamento(Date.now())}
            >
              Confirmar agendamento
            </BrButton>
          </>
        }
      >
        {agendarErro && (
          <div className="mb-3">
            <GovMessage severity="danger" title="Data inválida" onClose={() => setAgendarErro(null)}>
              {agendarErro}
            </GovMessage>
          </div>
        )}
        <span className="text-[11px] text-gov-text-muted">Aceita somente data e hora futuras.</span>
        <BrInput
          label="Data e hora programada *"
          placeholder="DD/MM/AAAA HH:MM"
          value={dataProgramada}
          onChange={(e) => setDataProgramada(e.target.value)}
        />
      </BrModal>

      {/* Modal Adicionar Atividade ao Checklist (US_070) */}
      <BrModal
        isOpen={novaAtivModalOpen}
        onClose={() => setNovaAtivModalOpen(false)}
        title={`Adicionar atividade ao checklist — ${boletimAtual?.codigo || ''}`}
        maxWidth="520px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setNovaAtivModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleAdicionarAtividade}>Adicionar</BrButton>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {novaAtivErro && (
            <GovMessage severity="danger" title="Validação" onClose={() => setNovaAtivErro(null)}>
              {novaAtivErro}
            </GovMessage>
          )}
          <BrInput label="Descrição da atividade *" value={novaAtivTitulo} onChange={(e) => setNovaAtivTitulo(e.target.value)} />
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={novaAtivAnterior} onChange={(e) => setNovaAtivAnterior(e.target.checked)} />
            <span>Obrigatória antes da publicação</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={novaAtivBloqueante} onChange={(e) => setNovaAtivBloqueante(e.target.checked)} />
            <span>Impeditiva (bloqueia publicação se pendente)</span>
          </label>
          <p className="text-gov-text-muted">A atividade vale apenas para o boletim selecionado.</p>
        </div>
      </BrModal>
    </div>
  );
};
