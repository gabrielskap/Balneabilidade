import React, { useState, useMemo } from 'react';
import { BrButton, BrTag, BrModal, BrInput, BrSelect } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import { ModalWizardBoletim } from './modals/ModalWizardBoletim';
import { ModalVincularGrupo } from './modals/ModalVincularGrupo';
import type { Boletim, VinculoPontoGrupo } from '../../../../types/balneabilidade';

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

export const BoletinsView: React.FC = () => {
  const {
    boletins,
    pontos,
    vinculosPontoGrupo,
    reemitirBoletim,
    selectedBoletimCodigo,
    setSelectedBoletimCodigo,
    setActiveSubRoute,
    resultadosAmostras,
  } = useBalneabilidade();

  // Quantidade de coletas = amostras elegíveis DISTINTAS (vários parâmetros da mesma amostra contam uma vez)
  const qtdColetasPonto = (codigo: string) =>
    new Set(resultadosAmostras.filter((r) => r.pontoCodigo === codigo && r.situacao !== 'CORRIGIDO').map((r) => r.codigoAmostra)).size;
  const substitutoPendente = (bol: Boletim) =>
    boletins.find((b) => b.boletimOriginalCodigo === bol.codigo && b.status !== 'PUBLICADO' && b.status !== 'SUBSTITUIDO');

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState('TODOS');
  const [filtroStatus, setFiltroStatus] = useState('TODOS');
  const [filtroPeriodo, setFiltroPeriodo] = useState('');

  // Detalhe / PDF da versão (UX-032)
  const [detalheBoletim, setDetalheBoletim] = useState<Boletim | null>(null);

  // Reemissão (UX-023: US_056 não publicado / US_061 publicado)
  const [reemissaoAlvo, setReemissaoAlvo] = useState<Boletim | null>(null);
  const [reemissaoJustificativa, setReemissaoJustificativa] = useState('');
  const [reemissaoPontos, setReemissaoPontos] = useState<string[]>([]);
  const [reemissaoErro, setReemissaoErro] = useState<string | null>(null);

  // Encerramento de vínculo diretamente da lista acionável (UX-021: US_052/053)
  const [encerrarVinculoAlvo, setEncerrarVinculoAlvo] = useState<VinculoPontoGrupo | null>(null);

  const boletinsFiltrados = useMemo(() => {
    return boletins.filter((b) => {
      const matchTipo = filtroTipo === 'TODOS' || b.tipo === filtroTipo;
      const matchStatus = filtroStatus === 'TODOS' || b.status === filtroStatus;
      const matchPeriodo = !filtroPeriodo.trim() || b.periodo.toLowerCase().includes(filtroPeriodo.toLowerCase()) || b.codigo.toLowerCase().includes(filtroPeriodo.toLowerCase());
      return matchTipo && matchStatus && matchPeriodo;
    });
  }, [boletins, filtroTipo, filtroStatus, filtroPeriodo]);

  // Listas acionáveis de preparação (UX-021: US_052 e US_053)
  const pontosImpropriosVigentes = useMemo(() => {
    return vinculosPontoGrupo.filter(
      (v) => v.situacao === 'VIGENTE' && v.grupoNome.toLowerCase().includes('impróprio')
    );
  }, [vinculosPontoGrupo]);

  const pontosNovosCincoColetas = useMemo(() => {
    return pontos.filter((p) => p.ativo && !p.usadoEmBoletimAnterior);
  }, [pontos]);

  const openReemissao = (bol: Boletim) => {
    setReemissaoAlvo(bol);
    setReemissaoJustificativa('');
    setReemissaoPontos([]);
    setReemissaoErro(null);
  };

  const handleConfirmarReemissao = () => {
    if (!reemissaoAlvo) return;
    setReemissaoErro(null);
    if (reemissaoAlvo.status === 'PUBLICADO') {
      if (!reemissaoJustificativa.trim() || reemissaoPontos.length === 0) {
        setReemissaoErro('Para reemitir um boletim publicado, informe a justificativa e selecione ao menos um ponto para recálculo.');
        return;
      }
    }
    reemitirBoletim({
      boletimOriginalCodigo: reemissaoAlvo.codigo,
      justificativa: reemissaoJustificativa.trim(),
      pontosSelecionados: reemissaoPontos,
    });
    setReemissaoAlvo(null);
  };

  const togglePontoReemissao = (codigo: string) => {
    setReemissaoPontos((prev) =>
      prev.includes(codigo) ? prev.filter((c) => c !== codigo) : [...prev, codigo]
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            PREPARAÇÃO, BOLETIM E ACERVO
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Boletins de Balneabilidade
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Geração dos quatro tipos oficiais de boletim, reemissão antes e depois da publicação, acervo com PDF e pontos que exigem atenção antes do boletim.
          </p>
        </div>

        <BrButton variant="primary" icon="fas fa-plus" onClick={() => setIsWizardOpen(true)}>
          Gerar novo boletim
        </BrButton>
      </div>

      {/* Catálogo de Tipos de Boletim (US_030 — somente consulta) */}
      <div className="p-3 bg-gov-pure-0 border border-gov-border rounded-gov-sm flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-gov-background-dark">Tipos oficiais de boletim:</span>
        <BrTag variant="info" density="small">Semanal</BrTag>
        <BrTag variant="info" density="small">Emergencial</BrTag>
        <BrTag variant="info" density="small">Município Conveniado</BrTag>
        <BrTag variant="info" density="small">Intensificado</BrTag>
        <span className="text-gov-text-muted ml-auto">Mensal é periodicidade do ponto; Anual é consolidação.</span>
      </div>

      {/* UX-021: Listas acionáveis de preparação (US_052 e US_053) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-gov-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-sm text-gov-background-dark">
              Pontos incondicionalmente impróprios (vínculo vigente)
            </h3>
            <BrTag variant="danger" density="small">{pontosImpropriosVigentes.length}</BrTag>
          </div>
          {pontosImpropriosVigentes.map((v) => (
            <div key={v.id} className="p-3 bg-gov-gray-2 border border-gov-border text-xs flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-gov-background-dark">{v.pontoCodigo} · {v.grupoNome}</p>
                <p className="text-gov-text-muted">Motivo: {v.motivo || 'Condição sanitária'} · Início: {v.inicioVigencia}{v.fimVigencia ? ` · Fim: ${v.fimVigencia}` : ''}</p>
                <span className="text-gov-text-muted">
                  {(() => { const pt = pontos.find((p) => p.codigo === v.pontoCodigo); return `Periodicidade: ${pt?.periodicidade || '—'} · Coletas: ${qtdColetasPonto(v.pontoCodigo)} · Já publicado em boletim: ${pt?.usadoEmBoletimAnterior ? 'Sim' : 'Não'}`; })()}
                </span>
              </div>
              <BrButton variant="secondary" density="small" onClick={() => setEncerrarVinculoAlvo(v)}>
                Encerrar vínculo
              </BrButton>
            </div>
          ))}
        </div>

        <div className="bg-white border border-gov-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-sm text-gov-background-dark">
              Pontos novos (sem participação em boletim publicado)
            </h3>
            <BrTag variant="info" density="small">{pontosNovosCincoColetas.length}</BrTag>
          </div>
          {pontosNovosCincoColetas.map((p) => (
            <div key={p.codigo} className="p-3 bg-gov-gray-2 border border-gov-border text-xs flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-gov-background-dark">{p.codigo} — {p.nomeReferencia}</p>
                <p className="text-gov-text-muted">{p.periodicidade} · Grupos: {p.grupos.join(', ') || '—'}</p>
                <span className="text-gov-text-muted">
                  Coletas registradas: {qtdColetasPonto(p.codigo)} · {qtdColetasPonto(p.codigo) >= 5 ? 'pode entrar no boletim' : 'aguardando 5 coletas'}
                </span>
              </div>
              <BrButton variant="secondary" density="small" onClick={() => setActiveSubRoute('padroes-calculos')}>
                Ver memória
              </BrButton>
            </div>
          ))}
        </div>
      </div>

      {/* Filtros do Acervo (UX-032) */}
      <div className="bg-white border border-gov-border p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <BrInput
          label="Filtrar por código ou período"
          placeholder="Ex: SEM-2026-42, Agosto..."
          value={filtroPeriodo}
          onChange={(e) => setFiltroPeriodo(e.target.value)}
        />
        <BrSelect
          label="Tipo de Boletim"
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
          options={[
            { value: 'TODOS', label: 'Todos os tipos' },
            { value: 'SEMANAL', label: 'Semanal' },
            { value: 'EMERGENCIAL', label: 'Emergencial' },
            { value: 'MUNICIPIO_CONVENIADO', label: 'Município Conveniado' },
            { value: 'INTENSIFICADO', label: 'Intensificado' },
          ]}
        />
        <BrSelect
          label="Situação"
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
          options={[
            { value: 'TODOS', label: 'Todas' },
            { value: 'EM_REVISAO', label: 'Em revisão' },
            { value: 'PROGRAMADO', label: 'Programado' },
            { value: 'PUBLICADO', label: 'Publicado' },
            { value: 'SUBSTITUIDO', label: 'Substituído' },
          ]}
        />
      </div>

      {/* Tabela de Boletins */}
      <div className="bg-white border border-gov-border shadow-gov-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
              <th className="py-3 px-4">Código / Versão</th>
              <th className="py-3 px-4">Tipo</th>
              <th className="py-3 px-4">Período</th>
              <th className="py-3 px-4">Relação Versões</th>
              <th className="py-3 px-4 text-center">Situação</th>
              <th className="py-3 px-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gov-gray-10">
            {boletinsFiltrados.map((bol) => (
              <tr
                key={bol.codigo}
                className={selectedBoletimCodigo === bol.codigo ? 'bg-cetesb-bg/50' : 'hover:bg-gov-gray-2'}
              >
                <td className="py-3 px-4">
                  <div className="font-mono font-bold text-cetesb-dark">{bol.codigo}</div>
                  <div className="text-[11px] text-gov-text-muted">Versão {bol.revisaoNumero} · {bol.dataGeracao}</div>
                </td>
                <td className="py-3 px-4 font-semibold">{TIPO_LABEL[bol.tipo] || bol.tipo}</td>
                <td className="py-3 px-4">{bol.periodo}</td>
                <td className="py-3 px-4 text-[11px] text-gov-text-muted">
                  {bol.boletimOriginalCodigo && <div>Substitui: {bol.boletimOriginalCodigo}</div>}
                  {bol.boletimSubstitutoCodigo && <div>Substituído por: {bol.boletimSubstitutoCodigo}</div>}
                  {!bol.boletimOriginalCodigo && !bol.boletimSubstitutoCodigo && 'Versão primária'}
                </td>
                <td className="py-3 px-4 text-center">
                  <BrTag
                    variant={
                      bol.status === 'PUBLICADO'
                        ? 'success'
                        : bol.status === 'SUBSTITUIDO'
                          ? 'neutral'
                          : bol.status === 'PROGRAMADO'
                            ? 'info'
                            : 'warning'
                    }
                    density="small"
                  >
                    {STATUS_LABEL[bol.status] || bol.status}
                  </BrTag>
                </td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setDetalheBoletim(bol)}
                    className="text-cetesb font-bold hover:underline"
                  >
                    Ver Documento / PDF
                  </button>
                  {bol.status !== 'SUBSTITUIDO' && !substitutoPendente(bol) && (
                    <button
                      type="button"
                      onClick={() => openReemissao(bol)}
                      className="text-gov-background-dark font-bold hover:underline"
                    >
                      Reemitir
                    </button>
                  )}
                  {bol.status === 'PUBLICADO' && substitutoPendente(bol) && (
                    <span className="text-[11px] text-gov-text-muted">
                      Reemissão em andamento ({substitutoPendente(bol)?.codigo})
                    </span>
                  )}
                  {(bol.status === 'EM_REVISAO' || bol.status === 'RASCUNHO' || bol.status === 'PROGRAMADO') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBoletimCodigo(bol.codigo);
                        setActiveSubRoute('checklist-publicacao');
                      }}
                      className="text-gov-status-propria-text font-bold hover:underline"
                    >
                      Checklist
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Detalhe / PDF da Versão (UX-032: US_074) */}
      <BrModal
        isOpen={Boolean(detalheBoletim)}
        onClose={() => setDetalheBoletim(null)}
        title={`Documento do boletim ${detalheBoletim?.codigo || ''} (versão ${detalheBoletim?.revisaoNumero || 1})`}
        subtitle={`Tipo: ${detalheBoletim ? TIPO_LABEL[detalheBoletim.tipo] : ''} · Situação: ${detalheBoletim ? STATUS_LABEL[detalheBoletim.status] : ''}`}
        maxWidth="680px"
        footer={<BrButton variant="primary" density="small" onClick={() => setDetalheBoletim(null)}>Fechar</BrButton>}
      >
        {detalheBoletim && (
          <div className="space-y-3 text-xs">
            <div className="p-4 bg-gov-gray-5 border border-gov-border space-y-1.5">
              <p><strong>Solicitante:</strong> {detalheBoletim.solicitante}</p>
              <p><strong>Data de geração:</strong> {detalheBoletim.dataGeracao}</p>
              <p><strong>Data de publicação:</strong> {detalheBoletim.dataPublicacao || 'Não publicado'}</p>
              <p><strong>Período Próprio / Conveniado:</strong> {detalheBoletim.periodoProprio || detalheBoletim.periodo} {detalheBoletim.periodoConveniado ? `/ ${detalheBoletim.periodoConveniado}` : ''}</p>
              {detalheBoletim.periodoIntensificado && (
                <p><strong>Período intensificado:</strong> {detalheBoletim.periodoIntensificado}</p>
              )}
              <p><strong>Motivo:</strong> {detalheBoletim.motivo || '—'}</p>
              {detalheBoletim.resumoContagem && (
                <p>
                  <strong>Classificações por ponto:</strong> {detalheBoletim.resumoContagem.proprias} própria(s) ·{' '}
                  {detalheBoletim.resumoContagem.improprias} imprópria(s) · {detalheBoletim.resumoContagem.semClassificacao} sem classificação
                </p>
              )}
              {(detalheBoletim.boletimOriginalCodigo || detalheBoletim.boletimSubstitutoCodigo) && (
                <p>
                  {detalheBoletim.boletimOriginalCodigo && <><strong>Substitui:</strong> {detalheBoletim.boletimOriginalCodigo} </>}
                  {detalheBoletim.boletimSubstitutoCodigo && <><strong>Substituído por:</strong> {detalheBoletim.boletimSubstitutoCodigo}</>}
                </p>
              )}
              {detalheBoletim.justificativaReemissao && <p><strong>Justificativa reemissão:</strong> {detalheBoletim.justificativaReemissao}</p>}
              <p><strong>Arquivo PDF:</strong> {detalheBoletim.pdfOficialArquivo || 'Prévia (não oficial — somente versões publicadas possuem PDF oficial arquivado)'}</p>
              {detalheBoletim.pontosOrigemPreservada && detalheBoletim.pontosOrigemPreservada.length > 0 && (
                <p className="pt-1">
                  <strong>Pontos preservados:</strong> {detalheBoletim.pontosOrigemPreservada.length} ponto(s) mantidos conforme o último boletim válido ({detalheBoletim.pontosOrigemPreservada[0].boletimOrigemCodigo} · {TIPO_LABEL[detalheBoletim.pontosOrigemPreservada[0].tipoOrigem]})
                </p>
              )}
            </div>
          </div>
        )}
      </BrModal>

      {/* Modal Reemissão (UX-023: US_056 / US_061) */}
      <BrModal
        isOpen={Boolean(reemissaoAlvo)}
        onClose={() => setReemissaoAlvo(null)}
        title={
          reemissaoAlvo?.status === 'PUBLICADO'
            ? `Reemitir boletim publicado: ${reemissaoAlvo.codigo}`
            : `Reemitir boletim não publicado: ${reemissaoAlvo?.codigo || ''}`
        }
        maxWidth="620px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setReemissaoAlvo(null)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleConfirmarReemissao}>Confirmar reemissão</BrButton>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {reemissaoErro && <GovMessage severity="danger" title="Validação">{reemissaoErro}</GovMessage>}
          {reemissaoAlvo?.status === 'PUBLICADO' ? (
            <>
              <GovMessage severity="info" title="Preservação da versão publicada">
              Apenas os pontos selecionados serão recalculados. Os demais mantêm a classificação do último boletim válido, de qualquer tipo. A versão original continua acessível e passa a constar como Substituída quando a nova versão for publicada. Só é possível ter uma reemissão em andamento por boletim.
            </GovMessage>
              <div>
                <label className="font-bold block mb-2">Selecione os pontos para recálculo *</label>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 border border-gov-border rounded-gov-sm">
                  {pontos.filter((p) => p.ativo).map((p) => {
                    const sel = reemissaoPontos.includes(p.codigo);
                    return (
                      <button
                        key={p.codigo}
                        type="button"
                        onClick={() => togglePontoReemissao(p.codigo)}
                        className={`px-2.5 py-1 rounded-gov-sm font-bold border ${
                          sel ? 'bg-cetesb text-white border-cetesb' : 'bg-white text-gov-text border-gov-border'
                        }`}
                      >
                        {p.codigo}
                      </button>
                    );
                  })}
                </div>
              </div>
              <BrInput
                label="Justificativa obrigatória *"
                value={reemissaoJustificativa}
                onChange={(e) => setReemissaoJustificativa(e.target.value)}
              />
            </>
          ) : (
            <>
              <p className="text-gov-text-muted">
                Boletim ainda não publicado: a justificativa é opcional e a reemissão não envia nada aos canais externos.
              </p>
              <BrInput
                label="Justificativa (opcional)"
                value={reemissaoJustificativa}
                onChange={(e) => setReemissaoJustificativa(e.target.value)}
              />
            </>
          )}
        </div>
      </BrModal>

      <ModalWizardBoletim isOpen={isWizardOpen} onClose={() => setIsWizardOpen(false)} />
      <ModalVincularGrupo
        isOpen={Boolean(encerrarVinculoAlvo)}
        onClose={() => setEncerrarVinculoAlvo(null)}
        vinculoEdicao={encerrarVinculoAlvo}
        modo="ENCERRAR"
      />
    </div>
  );
};
