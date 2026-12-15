import React, { useState, useMemo } from 'react';
import { BrButton, BrTag, BrSelect, BrModal } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';

const ORIGEM_RESULTADO_LABEL: Record<string, string> = {
  AutoLab: 'AutoLab (CETESB)',
  Conveniado: 'Laboratório conveniado',
  Manual_CETESB: 'Inclusão manual CETESB',
};
const SITUACAO_RESULTADO_LABEL: Record<string, string> = {
  VALIDO: 'Válido',
  REVISAR: 'Revisar',
  DUPLICADO: 'Duplicado',
  CORRIGIDO: 'Corrigido (versão anterior)',
};
const ORIGEM_CONSOLIDADO_LABEL: Record<string, string> = {
  SISTEMA: 'Gerado pelo sistema',
  QUALIPRAIA_HISTORICO: 'Legado (histórico QualiPraia)',
};
const CLASSIF_LABEL: Record<string, string> = {
  PROPRIA: 'Própria',
  IMPROPRIA: 'Imprópria',
  INDETERMINADA: 'Sem classificação',
};
// Nome da UGRHI sem o código interno: 'UGRHI-07 (Baixada Santista)' -> 'Baixada Santista'
const ugrhiNome = (u: string) => (u.match(/\(([^)]+)\)/)?.[1] || u);
const slug = (t: string) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
// Sinal preservado e ausência distinta de zero
const formatResultado = (r: { sinalResultado: string; resultadoValor: number | null | undefined; unidade: string; resultadoTextual?: string }) => {
  if (r.resultadoTextual) return r.resultadoTextual;
  if (r.resultadoValor === null || r.resultadoValor === undefined || Number.isNaN(r.resultadoValor)) return 'Sem resultado';
  return `${r.sinalResultado && r.sinalResultado !== '=' ? r.sinalResultado + ' ' : ''}${r.resultadoValor} ${r.unidade}`;
};

const EmptyRow: React.FC<{ colSpan: number; texto: string }> = ({ colSpan, texto }) => (
  <tr>
    <td colSpan={colSpan} className="py-4 px-3 text-center text-gov-text-muted">
      {texto}
    </td>
  </tr>
);

type ConsultaId =
  | 'BAL-REL-01'
  | 'BAL-REL-02'
  | 'BAL-REL-03'
  | 'BAL-REL-04'
  | 'BAL-REL-05'
  | 'BAL-REL-06'
  | 'BAL-REL-07'
  | 'BAL-REL-08'
  | 'BAL-REL-09'
  | 'BAL-REL-10'
  | 'BAL-REL-11';

export const RelatoriosConsultasView: React.FC = () => {
  const {
    relatorios,
    pontos,
    municipiosLitoraneos,
    gruposFuncionais,
    vinculosPontoGrupo,
    resultadosAmostras,
    consolidadosAnuais,
    gerarConsolidadoAnual,
    showToast,
  } = useBalneabilidade();

  const [consultaAtiva, setConsultaAtiva] = useState<ConsultaId>('BAL-REL-01');
  const [visaoAnualTab, setVisaoAnualTab] = useState<'mensal' | 'media' | 'oms' | 'semanal'>('semanal');
  const [cadastralTab, setCadastralTab] = useState<'cadastro-ano' | 'vinculos-abertos' | 'grupo-especial'>('cadastro-ano');

  // UX-033: Filtros de abrangência reutilizáveis com seleção múltipla
  const [ugrhisSel, setUgrhisSel] = useState<string[]>([]);
  const [municipiosSel, setMunicipiosSel] = useState<string[]>([]);
  const [grupoSel, setGrupoSel] = useState<string>('TODOS');
  const [anoSel, setAnoSel] = useState<number>(2026);
  const [anosPlurianual, setAnosPlurianual] = useState<number[]>([2025, 2024, 2012]);
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);

  const ugrhisUnicas = useMemo(
    () => Array.from(new Set(municipiosLitoraneos.map((m) => `${m.ugrhiCodigo} (${m.ugrhiNome})`))),
    [municipiosLitoraneos]
  );
  const relAtivo = relatorios.find((r) => r.codigo === consultaAtiva);
  const tituloConsulta = relAtivo?.titulo || 'Consulta';

  const toggleItem = <T,>(arr: T[], val: T, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  // Ordenação canônica RULE-11-01 (BAL-REF081): UGRHI -> Município -> Distância ao extremo norte
  const pontosFiltradosOrdenados = useMemo(() => {
    return [...pontos]
      .filter((p) => {
        if (ugrhisSel.length > 0 && !ugrhisSel.includes(p.ugrhi)) return false;
        if (municipiosSel.length > 0 && !municipiosSel.includes(p.municipio)) return false;
        if (grupoSel !== 'TODOS' && !p.grupos.includes(grupoSel)) return false;
        return true;
      })
      .sort((a, b) => {
        const u = a.ugrhi.localeCompare(b.ugrhi);
        if (u !== 0) return u;
        const m = a.municipio.localeCompare(b.municipio);
        if (m !== 0) return m;
        return a.distanciaExtremoNorte - b.distanciaExtremoNorte;
      });
  }, [pontos, ugrhisSel, municipiosSel, grupoSel]);

  // Resultados analíticos respeitam o mesmo recorte de pontos dos filtros
  const resultadosFiltrados = useMemo(() => {
    const codigos = new Set(pontosFiltradosOrdenados.map((p) => p.codigo));
    return resultadosAmostras.filter((r) => codigos.has(r.pontoCodigo));
  }, [resultadosAmostras, pontosFiltradosOrdenados]);

  // UX-039: Exportação CSV/Planilha preservando filtros, ordem, sinais (<) e legenda
  const handleExportCsv = () => {
    if (pontosFiltradosOrdenados.length === 0) {
      showToast('Nenhum registro no recorte atual. Ajuste os filtros antes de exportar.');
      return;
    }
    const headers = ['UGRHI', 'Municipio', 'Ponto', 'Praia', 'Distancia ao extremo norte (m)', 'Periodicidade', 'Classificacao', 'Ultimo indicador'];
    const rows = pontosFiltradosOrdenados.map((p) => [
      ugrhiNome(p.ugrhi),
      p.municipio,
      p.codigo,
      p.praia,
      String(p.distanciaExtremoNorte),
      p.periodicidade,
      CLASSIF_LABEL[p.classificacaoAtual] || p.classificacaoAtual,
      p.ultimoIndicador || 'Sem coleta',
    ]);
    const csvContent =
      `# Consulta: ${tituloConsulta} | Dados ficticios de demonstracao (nao e boletim oficial)\n` +
      [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${slug(tituloConsulta)}-${anoSel}-cetesb-demo.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Planilha CSV gerada para "${tituloConsulta}" com ${pontosFiltradosOrdenados.length} registro(s) filtrado(s).`);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            CONSULTAS, RELATÓRIOS E HISTÓRICO ANUAL
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Relatórios e Consultas
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Filtros reutilizáveis, ordenação oficial (UGRHI → município → distância ao extremo norte), exportação e consolidados anuais.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <BrButton variant="secondary" icon="fas fa-file-excel" onClick={handleExportCsv}>
            Exportar planilha (CSV)
          </BrButton>
          <BrButton variant="primary" icon="fas fa-file-pdf" onClick={() => setPdfPreviewOpen(true)}>
            Prévia em PDF da consulta
          </BrButton>
        </div>
      </div>

      {/* Catálogo de seleção das 11 consultas */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {relatorios.map((rel) => {
          const active = consultaAtiva === rel.codigo;
          return (
            <button
              key={rel.codigo}
              type="button"
              onClick={() => setConsultaAtiva(rel.codigo as ConsultaId)}
              className={`p-2.5 text-left border rounded-gov-sm transition-all text-xs ${
                active
                  ? 'border-cetesb bg-cetesb-pastel/50 text-cetesb-dark font-bold shadow-xs'
                  : 'border-gov-border bg-white text-gov-text hover:border-cetesb/60'
              }`}
            >
              <div className="flex flex-row flex-nowrap items-center gap-1.5 text-[11px] text-gov-text-muted">
                <span>{rel.categoria}</span>
                {rel.acessoRestrito && <i className="fas fa-lock" aria-label="Acesso restrito" />}
              </div>
              <div className="truncate mt-0.5" title={rel.titulo}>{rel.titulo.split('—')[0]}</div>
            </button>
          );
        })}
      </div>

      {/* UX-033: Painel de Filtros Reutilizáveis */}
      <div className="bg-white border border-gov-border p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold text-sm text-gov-background-dark">
            Filtros de abrangência (seleção múltipla)
          </h3>
          <button
            type="button"
            onClick={() => {
              setUgrhisSel([]);
              setMunicipiosSel([]);
              setGrupoSel('TODOS');
            }}
            className="text-xs text-cetesb font-bold hover:underline"
          >
            Limpar filtros
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="font-bold block mb-1">UGRHIs (múltipla):</span>
            <div className="flex flex-wrap gap-1.5">
              {ugrhisUnicas.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => toggleItem(ugrhisSel, u, setUgrhisSel)}
                  className={`px-2 py-1 rounded border ${
                    ugrhisSel.includes(u) ? 'bg-cetesb text-white border-cetesb' : 'bg-gov-gray-2 border-gov-border'
                  }`}
                >
                  {ugrhiNome(u)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="font-bold block mb-1">Municípios (múltipla):</span>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
              {municipiosLitoraneos.filter((m) => ugrhisSel.length === 0 || ugrhisSel.some((u) => u.startsWith(m.ugrhiCodigo))).map((m) => (
                <button
                  key={m.codigoIbge}
                  type="button"
                  onClick={() => toggleItem(municipiosSel, m.nome, setMunicipiosSel)}
                  className={`px-2 py-1 rounded border ${
                    municipiosSel.includes(m.nome) ? 'bg-cetesb text-white border-cetesb' : 'bg-gov-gray-2 border-gov-border'
                  }`}
                >
                  {m.nome}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <BrSelect
              label="Grupo"
              value={grupoSel}
              onChange={(e) => setGrupoSel(e.target.value)}
              options={[
                { value: 'TODOS', label: 'Todos' },
                ...gruposFuncionais.map((g) => ({ value: g.nome, label: g.nome })),
              ]}
            />
            <BrSelect
              label="Ano"
              value={String(anoSel)}
              onChange={(e) => setAnoSel(Number(e.target.value))}
              options={[
                { value: '2026', label: '2026 (Corrente)' },
                { value: '2025', label: '2025 (Consolidado)' },
                { value: '2024', label: '2024 (Consolidado)' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Área de Conteúdo por Consulta */}
      <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
        <div className="border-b border-gov-border pb-3 flex items-center justify-between">
          <div>
            <h2 className="font-heading font-bold text-lg text-gov-background-dark">
              {tituloConsulta}
            </h2>
            <p className="text-xs text-gov-text-muted">
              {relAtivo?.descricao}
            </p>
          </div>
          <BrTag variant="info" density="small">{pontosFiltradosOrdenados.length} ponto(s) no recorte</BrTag>
        </div>

        {/* BAL-REL-01 e BAL-REL-02 (UX-034) */}
        {(consultaAtiva === 'BAL-REL-01' || consultaAtiva === 'BAL-REL-02') && (
          <div className="space-y-3">
            <div className="overflow-x-auto border border-gov-border">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                    <th className="py-2.5 px-3">Ponto / Periodicidade</th>
                    <th className="py-2.5 px-3">UGRHI / Município</th>
                    <th className="py-2.5 px-3 text-center">Jun/26</th>
                    <th className="py-2.5 px-3 text-center">Jul/26</th>
                    <th className="py-2.5 px-3 text-center">Ago/26</th>
                    <th className="py-2.5 px-3 text-center">Set/26</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gov-gray-10">
                  {pontosFiltradosOrdenados.filter((p) => !p.grupos.includes('Especial')).length === 0 && (
                    <EmptyRow colSpan={6} texto="Nenhum ponto encontrado para os filtros selecionados." />
                  )}
                  {pontosFiltradosOrdenados.filter((p) => !p.grupos.includes('Especial')).map((p) => (
                    <tr key={p.codigo}>
                      <td className="py-2.5 px-3 font-bold">{p.codigo} — {p.praia} ({p.periodicidade})</td>
                      <td className="py-2.5 px-3 text-gov-text-muted">{ugrhiNome(p.ugrhi)} · {p.municipio}</td>
                      {['Jun', 'Jul', 'Ago', 'Set'].map((mes, idx) => (
                        <td key={mes} className="py-2.5 px-3 text-center font-mono">
                          {consultaAtiva === 'BAL-REL-01' ? (
                            p.codigo === 'PRB-004' && idx < 3 ? (
                              <span className="text-gov-text-muted">— (Sem coleta)</span>
                            ) : (
                              <span>{p.ultimoIndicador || '18 NMP/100mL'}</span>
                            )
                          ) : p.classificacaoAtual === 'IMPROPRIA' ? (
                            <span title="Imprópria (boletim publicado)" className="inline-block w-3.5 h-3.5 bg-gov-status-impropria" />
                          ) : p.classificacaoAtual === 'PROPRIA' ? (
                            <span title="Própria (boletim publicado)" className="inline-block w-3.5 h-3.5 rounded-full bg-gov-status-propria" />
                          ) : (
                            <span className="text-gov-text-muted">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {consultaAtiva === 'BAL-REL-02' && (
              <p className="text-xs text-gov-text-muted">
                Legenda: <span className="inline-block w-2.5 h-2.5 rounded-full bg-gov-status-propria mr-1" /> Círculo verde = Própria (boletim publicado) ·{' '}
                <span className="inline-block w-2.5 h-2.5 bg-gov-status-impropria mr-1" /> Quadrado vermelho = Imprópria (boletim publicado). Reflete classificação publicada, distinta de troca física de bandeira.
              </p>
            )}
          </div>
        )}

        {/* BAL-REL-03: Controle Consolidado Anual (UX-035: US_078 / US_079) */}
        {consultaAtiva === 'BAL-REL-03' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <p className="text-xs text-gov-text-muted">
                Apenas o último ano consolidado pode ser gerado de novo; os anos anteriores ficam somente para consulta. Cada nova geração cria uma nova versão e preserva a anterior.
              </p>
              <BrButton variant="primary" density="small" onClick={() => gerarConsolidadoAnual(2026, false)}>
                Gerar consolidado de 2026
              </BrButton>
            </div>
            <div className="overflow-x-auto border border-gov-border">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                    <th className="py-2.5 px-3">Ano</th>
                    <th className="py-2.5 px-3">Origem</th>
                    <th className="py-2.5 px-3">Data / Solicitante</th>
                    <th className="py-2.5 px-3">Pontos / Coletas</th>
                    <th className="py-2.5 px-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gov-gray-10">
                  {consolidadosAnuais.length === 0 && <EmptyRow colSpan={5} texto="Nenhum ano consolidado." />}
                  {consolidadosAnuais.map((c) => (
                    <tr key={`${c.ano}-v${c.versao || 1}`}>
                      <td className="py-2.5 px-3 font-mono font-bold text-sm">
                        <div className="flex flex-row flex-nowrap items-center gap-1.5">
                          <span>{c.ano}</span>
                          <span className="text-[11px] font-normal text-gov-text-muted">versão {c.versao || 1}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          <BrTag variant={c.origem === 'SISTEMA' ? 'info' : 'neutral'} density="small">{ORIGEM_CONSOLIDADO_LABEL[c.origem] || c.origem}</BrTag>
                          {c.status !== 'CONSOLIDADO' && (
                            <BrTag variant={c.status === 'FALHA' ? 'danger' : 'warning'} density="small">
                              {c.status === 'FALHA' ? 'Falha na geração' : 'Em processamento'}
                            </BrTag>
                          )}
                          {c.flgAtual === false ? (
                            <BrTag variant="neutral" density="small">Substituída</BrTag>
                          ) : (
                            <BrTag variant="success" density="small">Atual</BrTag>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">{c.dataGeracao} · {c.solicitante}</td>
                      <td className="py-2.5 px-3">{c.totalPontos} pontos / {c.totalColetas > 0 ? `${c.totalColetas} coletas` : 'Histórico sem detalhe'}</td>
                      <td className="py-2.5 px-3 text-right">
                        {c.ultimoConsolidado && c.flgAtual !== false ? (
                          <BrButton variant="secondary" density="small" onClick={() => gerarConsolidadoAnual(c.ano, true)}>
                            Gerar nova versão
                          </BrButton>
                        ) : (
                          <span className="text-gov-text-muted">Somente consulta</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BAL-REL-04: 4 Visões Anuais (UX-036: US_080..083) */}
        {consultaAtiva === 'BAL-REL-04' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 border-b border-gov-border pb-2">
              {[
                { id: 'semanal', label: '1. Classificação semanal' },
                { id: 'mensal', label: '2. Classificação mensal' },
                { id: 'media', label: '3. Média geométrica' },
                { id: 'oms', label: '4. Classificação OMS (percentil 95)' },
              ].map((t) => (
                <BrButton
                  key={t.id}
                  variant={visaoAnualTab === t.id ? 'primary' : 'secondary'}
                  density="small"
                  onClick={() => setVisaoAnualTab(t.id as typeof visaoAnualTab)}
                >
                  {t.label}
                </BrButton>
              ))}
            </div>

            <div className="overflow-x-auto border border-gov-border">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                    <th className="py-2.5 px-3">Ponto</th>
                    <th className="py-2.5 px-3">Município</th>
                    {visaoAnualTab === 'semanal' && (
                      <>
                        <th className="py-2.5 px-3">EX / MB / ST / IM (Domingos)</th>
                        <th className="py-2.5 px-3">% Própria Anual</th>
                      </>
                    )}
                    {visaoAnualTab === 'mensal' && (
                      <>
                        <th className="py-2.5 px-3">Meses Avaliados</th>
                        <th className="py-2.5 px-3">Classificação Anual</th>
                      </>
                    )}
                    {visaoAnualTab === 'media' && (
                      <>
                        <th className="py-2.5 px-3">Qtd. Amostras</th>
                        <th className="py-2.5 px-3">Média Geométrica (NMP/100mL)</th>
                      </>
                    )}
                    {visaoAnualTab === 'oms' && (
                      <>
                        <th className="py-2.5 px-3">Percentil 95</th>
                        <th className="py-2.5 px-3">Categoria OMS</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gov-gray-10">
                  {pontosFiltradosOrdenados.length === 0 && <EmptyRow colSpan={4} texto="Nenhum ponto encontrado para os filtros selecionados." />}
                  {pontosFiltradosOrdenados.map((p) => (
                    <tr key={p.codigo}>
                      <td className="py-2.5 px-3 font-mono font-bold">{p.codigo} — {p.praia}</td>
                      <td className="py-2.5 px-3">{p.municipio}</td>
                      {visaoAnualTab === 'semanal' && (
                        <>
                          <td className="py-2.5 px-3 font-mono">{p.classificacaoAtual === 'IMPROPRIA' ? '0 / 2 / 8 / 42' : '38 / 10 / 4 / 0'}</td>
                          <td className="py-2.5 px-3 font-bold">{p.classificacaoAtual === 'IMPROPRIA' ? '19,2%' : '100,0% (Excelente)'}</td>
                        </>
                      )}
                      {visaoAnualTab === 'mensal' && (
                        <>
                          <td className="py-2.5 px-3">12 meses</td>
                          <td className="py-2.5 px-3 font-bold">{p.classificacaoAtual === 'IMPROPRIA' ? 'Imprópria' : 'Excelente'}</td>
                        </>
                      )}
                      {visaoAnualTab === 'media' && (
                        <>
                          <td className="py-2.5 px-3">52</td>
                          <td className="py-2.5 px-3 font-mono font-bold">{p.classificacaoAtual === 'IMPROPRIA' ? '248,4' : '21,4'}</td>
                        </>
                      )}
                      {visaoAnualTab === 'oms' && (
                        <>
                          <td className="py-2.5 px-3 font-mono">{p.classificacaoAtual === 'IMPROPRIA' ? '490,2' : '29,8'}</td>
                          <td className="py-2.5 px-3 font-bold">{p.classificacaoAtual === 'IMPROPRIA' ? 'Categoria C/D' : 'Categoria A'}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BAL-REL-05: Cadastrais e Grupo Especial (UX-037: US_084, US_089, US_090) */}
        {consultaAtiva === 'BAL-REL-05' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <BrButton variant={cadastralTab === 'cadastro-ano' ? 'primary' : 'secondary'} density="small" onClick={() => setCadastralTab('cadastro-ano')}>
                Cadastro de pontos do ano
              </BrButton>
              <BrButton variant={cadastralTab === 'vinculos-abertos' ? 'primary' : 'secondary'} density="small" onClick={() => setCadastralTab('vinculos-abertos')}>
                Vínculos em aberto
              </BrButton>
              <BrButton variant={cadastralTab === 'grupo-especial' ? 'primary' : 'secondary'} density="small" onClick={() => setCadastralTab('grupo-especial')}>
                Grupo Especial (uso interno)
              </BrButton>
            </div>

            {cadastralTab === 'cadastro-ano' && (
              <>
                <div className="overflow-x-auto border border-gov-border">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                        <th className="py-2 px-3">Código</th>
                        <th className="py-2 px-3">Município / Praia</th>
                        <th className="py-2 px-3">Coordenadas ({pontos[0]?.datum})</th>
                        <th className="py-2 px-3">Situação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gov-gray-10">
                      {pontosFiltradosOrdenados.length === 0 && <EmptyRow colSpan={4} texto="Nenhum ponto encontrado para os filtros selecionados." />}
                      {pontosFiltradosOrdenados.map((p) => (
                        <tr key={p.codigo}>
                          <td className="py-2 px-3 font-mono font-bold">
                            {p.codigo} {!p.ativo && p.usadoEmBoletimAnterior ? '**' : ''}
                          </td>
                          <td className="py-2 px-3">{p.municipio} / {p.praia}</td>
                          <td className="py-2 px-3 font-mono">{p.coordenadas.latitude.toFixed(4)}, {p.coordenadas.longitude.toFixed(4)}</td>
                          <td className="py-2 px-3">{p.ativo ? 'Ativo' : 'Inativo'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-gov-text-muted">
                  ** Ponto inativo no cadastro atual que já foi usado em boletim publicado no ano.
                </p>
              </>
            )}

            {cadastralTab === 'vinculos-abertos' && (
              <div className="overflow-x-auto border border-gov-border">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                      <th className="py-2 px-3">Ponto</th>
                      <th className="py-2 px-3">Grupo em aberto</th>
                      <th className="py-2 px-3">Início da vigência</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gov-gray-10">
                    {vinculosPontoGrupo.filter((v) => v.situacao === 'VIGENTE').length === 0 && <EmptyRow colSpan={3} texto="Nenhum vínculo em aberto." />}
                    {vinculosPontoGrupo.filter((v) => v.situacao === 'VIGENTE').map((v) => (
                      <tr key={v.id}>
                        <td className="py-2 px-3 font-mono font-bold">{v.pontoCodigo}</td>
                        <td className="py-2 px-3">{v.grupoNome}</td>
                        <td className="py-2 px-3">{v.inicioVigencia}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {cadastralTab === 'grupo-especial' && (
              <div className="space-y-3 text-xs">
                <GovMessage severity="warning" title="Consulta restrita de uso interno">
                  Pontos do Grupo Especial não entram nas publicações públicas e sempre exibem a data real da coleta.
                </GovMessage>
                <div className="p-3 border border-gov-border bg-gov-gray-2">
                  <strong>ST-009 — Santos / Ponta da Praia (Especial)</strong> · Data real: 05/09/2026 · Enterococos: 64 NMP/100mL (AutoLab).
                </div>
              </div>
            )}
          </div>
        )}

        {/* BAL-REL-06..10: Analíticas por Finalidade (UX-038: US_085..088) */}
        {(consultaAtiva === 'BAL-REL-06' || consultaAtiva === 'BAL-REL-07' || consultaAtiva === 'BAL-REL-08' || consultaAtiva === 'BAL-REL-09' || consultaAtiva === 'BAL-REL-10') && (
          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                  <th className="py-2.5 px-3">Amostra / Ponto</th>
                  <th className="py-2.5 px-3">Data real da coleta</th>
                  <th className="py-2.5 px-3">Origem</th>
                  <th className="py-2.5 px-3">Parâmetro / Resultado</th>
                  <th className="py-2.5 px-3">Laudo / Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {resultadosFiltrados.length === 0 && <EmptyRow colSpan={5} texto="Nenhum resultado encontrado para os filtros selecionados." />}
                {resultadosFiltrados.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-3 font-mono font-bold">
                      {r.codigoAmostra} ({r.pontoCodigo}){(r.versao || 1) > 1 ? ` · versão ${r.versao}` : ''}
                    </td>
                    <td className="py-2.5 px-3 font-mono">{r.dataHoraColeta}</td>
                    <td className="py-2.5 px-3">{ORIGEM_RESULTADO_LABEL[r.origem] || r.origem}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-mono font-bold">{r.parametro}: {formatResultado(r)}</span>
                      {r.valorOriginal && r.unidadeOriginal && (
                        <div className="text-[11px] text-gov-text-muted">Valor original: {r.valorOriginal} {r.unidadeOriginal}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3">{r.laudoCodigo || '—'} ({SITUACAO_RESULTADO_LABEL[r.situacao] || r.situacao})</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* BAL-REL-11: Comparação Plurianual (UX-040 + EST-009: US_092 / BAL-REF099) */}
        {consultaAtiva === 'BAL-REL-11' && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold block mb-2">Selecione os anos consolidados para comparar (inclui o histórico legado do QualiPraia):</span>
              <div className="flex flex-wrap gap-2">
                {consolidadosAnuais.map((c) => (
                  <button
                    key={c.ano}
                    type="button"
                    onClick={() => toggleItem(anosPlurianual, c.ano, setAnosPlurianual)}
                    className={`px-3 py-1.5 rounded border text-xs font-bold ${
                      anosPlurianual.includes(c.ano) ? 'bg-cetesb text-white border-cetesb' : 'bg-white border-gov-border'
                    }`}
                  >
                    {c.ano} ({c.origem === 'QUALIPRAIA_HISTORICO' ? 'Legado QualiPraia' : 'Sistema'})
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto border border-gov-border">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                    <th className="py-2.5 px-3">Ano</th>
                    <th className="py-2.5 px-3">Origem</th>
                    <th className="py-2.5 px-3">% de próprias no ano</th>
                    <th className="py-2.5 px-3">Observação / limitação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gov-gray-10">
                  {anosPlurianual.length === 0 && <EmptyRow colSpan={4} texto="Selecione ao menos um ano para comparar." />}
                  {consolidadosAnuais
                    .filter((c) => anosPlurianual.includes(c.ano))
                    .map((c) => (
                      <tr key={c.ano}>
                        <td className="py-2.5 px-3 font-mono font-bold">{c.ano}</td>
                        <td className="py-2.5 px-3">{ORIGEM_CONSOLIDADO_LABEL[c.origem] || c.origem}</td>
                        <td className="py-2.5 px-3 font-bold">{c.ano >= 2024 ? '86,4%' : '81,0%'}</td>
                        <td className="py-2.5 px-3 text-gov-text-muted">{c.observacaoHistorica || 'Série completa disponível'}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <GovMessage severity="info" title="Gráficos do relatório anual">
              Os gráficos comparativos anuais serão exibidos aqui quando os indicadores finais forem definidos pela CETESB.
            </GovMessage>
          </div>
        )}
      </div>

      {/* Modal Prévia PDF de Consulta (UX-039) */}
      <BrModal
        isOpen={pdfPreviewOpen}
        onClose={() => setPdfPreviewOpen(false)}
        title={`Prévia em PDF — ${tituloConsulta} (não é boletim oficial)`}
        subtitle="Preserva os filtros aplicados, a ordenação oficial e o sinal menor que (<)."
        maxWidth="680px"
        footer={<BrButton variant="primary" density="small" onClick={() => setPdfPreviewOpen(false)}>Fechar prévia</BrButton>}
      >
        <div className="space-y-3 text-xs">
          <GovMessage severity="warning" title="Documento de consulta (dados fictícios)">
            Esta exportação representa a consulta atual ({pontosFiltradosOrdenados.length} registros) e não substitui o PDF oficial do boletim publicado.
          </GovMessage>
          <div className="p-3 bg-gov-gray-5 border border-gov-border font-mono space-y-1 max-h-60 overflow-y-auto">
            {pontosFiltradosOrdenados.map((p) => (
              <div key={p.codigo}>
                {ugrhiNome(p.ugrhi)} | {p.municipio} | {p.codigo} ({p.praia}) | {CLASSIF_LABEL[p.classificacaoAtual] || p.classificacaoAtual} | {p.ultimoIndicador || 'Sem coleta'}
              </div>
            ))}
          </div>
        </div>
      </BrModal>
    </div>
  );
};
