import React, { useState } from 'react';
import { BrButton, BrTag, BrModal, BrInput, BrSelect } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import type { PadraoLegalItem, CriterioOmsItem, CriterioAnualItem } from '../../../../types/balneabilidade';

const CLASSIF_LABEL: Record<string, string> = {
  PROPRIA: 'Própria',
  IMPROPRIA: 'Imprópria',
  INDETERMINADA: 'Sem classificação',
  EXCELENTE: 'Excelente',
  MUITO_BOA: 'Muito boa',
  SATISFATORIA: 'Satisfatória',
  BOA: 'Boa',
  REGULAR: 'Regular',
};

export const PadroesCalculosView: React.FC = () => {
  const {
    padroesLegais,
    adicionarPadraoLegal,
    atualizarPadraoLegal,
    criteriosOms,
    adicionarCriterioOms,
    atualizarCriterioOms,
    criteriosAnuais,
    adicionarCriterioAnual,
    atualizarCriterioAnual,
    memoriaCalculo,
    pontos,
    isRecalculating,
    reprocessarCalculos,
    encaminharRevisaoTecnica,
    aprovarRevisaoTecnica,
    setActiveSubRoute,
  } = useBalneabilidade();

  const [activeTab, setActiveTab] = useState<'padroes' | 'oms' | 'anuais' | 'memoria' | 'cinco-amostras'>('padroes');
  const [selectedPonto, setSelectedPonto] = useState<string>('PG-007');
  const [destinoCorrecao, setDestinoCorrecao] = useState<'DADO_AMOSTRA' | 'GRUPO_VINCULO' | 'CRITERIO_PADRAO'>('DADO_AMOSTRA');
  const [obsRevisao, setObsRevisao] = useState('');

  // Modal Padrão Legal (US_015..020)
  const [padModalOpen, setPadModalOpen] = useState(false);
  const [padEdicao, setPadEdicao] = useState<PadraoLegalItem | null>(null);
  const [padTipo, setPadTipo] = useState<'SEMANAL' | 'MENSAL'>('SEMANAL');
  const [padParam, setPadParam] = useState('Enterococos');
  const [padSinal, setPadSinal] = useState<'<' | '<=' | '>' | '>=' | '='>('<=');
  const [padValor, setPadValor] = useState('100');
  const [padPerc, setPadPerc] = useState('80');
  const [padUltima, setPadUltima] = useState(false);
  const [padCat, setPadCat] = useState('Própria');
  const [padSub, setPadSub] = useState('Satisfatória');
  const [padLeg, setPadLeg] = useState('');
  const [padVigIni, setPadVigIni] = useState('01/01/2026');
  const [padVigFim, setPadVigFim] = useState('');
  const [padErro, setPadErro] = useState<string | null>(null);

  // Modal OMS (US_021..023)
  const [omsModalOpen, setOmsModalOpen] = useState(false);
  const [omsEdicao, setOmsEdicao] = useState<CriterioOmsItem | null>(null);
  const [omsDesc, setOmsDesc] = useState('');
  const [omsSinalIni, setOmsSinalIni] = useState<'>' | '>=' | '<' | '<='>('<=');
  const [omsValIni, setOmsValIni] = useState('');
  const [omsSinalFim, setOmsSinalFim] = useState<'' | '<' | '<=' | '>' | '>='>('');
  const [omsValFim, setOmsValFim] = useState('');
  const [omsClass, setOmsClass] = useState('Categoria A');
  const [omsVigIni, setOmsVigIni] = useState('01/01/2026');

  // Modal Anual (US_024..029)
  const [anuModalOpen, setAnuModalOpen] = useState(false);
  const [anuEdicao, setAnuEdicao] = useState<CriterioAnualItem | null>(null);
  const [anuPeriod, setAnuPeriod] = useState<'SEMANAL' | 'MENSAL'>('SEMANAL');
  const [anuDesc, setAnuDesc] = useState('');
  const [anuClass, setAnuClass] = useState<CriterioAnualItem['classificacaoAnual']>('EXCELENTE');
  const [anuMin, setAnuMin] = useState('100');
  const [anuMax, setAnuMax] = useState('100');
  const [anuVigIni, setAnuVigIni] = useState('01/01/2026');

  const memoriaAtual = memoriaCalculo[selectedPonto] || Object.values(memoriaCalculo)[0];

  const openNovoPadrao = () => {
    setPadEdicao(null);
    setPadTipo('SEMANAL');
    setPadParam('Enterococos');
    setPadSinal('<=');
    setPadValor('100');
    setPadPerc('80');
    setPadUltima(false);
    setPadCat('Própria');
    setPadSub('Satisfatória');
    setPadLeg('');
    setPadVigIni('01/01/2026');
    setPadVigFim('');
    setPadErro(null);
    setPadModalOpen(true);
  };

  const openEditarPadrao = (p: PadraoLegalItem) => {
    setPadEdicao(p);
    setPadTipo(p.tipo);
    setPadParam(p.parametro);
    setPadSinal(p.sinal);
    setPadValor(String(p.valorReferencia));
    setPadPerc(String(p.percentualCincoColetas || 80));
    setPadUltima(Boolean(p.correspondeUltimaColeta));
    setPadCat(p.categoria);
    setPadSub(p.subcategoria);
    setPadLeg(p.descritivoLegislacao);
    setPadVigIni(p.vigenciaInicial);
    setPadVigFim(p.vigenciaFinal || '');
    setPadErro(null);
    setPadModalOpen(true);
  };

  const handleSalvarPadrao = () => {
    setPadErro(null);
    if (!padLeg.trim() || !padVigIni.trim()) {
      setPadErro('Descritivo da legislação e vigência inicial são obrigatórios.');
      return;
    }
    const item: PadraoLegalItem = {
      id: padEdicao?.id || `PAD-${Date.now().toString().slice(-4)}`,
      tipo: padTipo,
      parametro: padParam,
      unidadePadrao: 'NMP/100mL',
      sinal: padSinal,
      valorReferencia: Number(padValor) || 0,
      percentualCincoColetas: padTipo === 'SEMANAL' ? Number(padPerc) || 0 : undefined,
      correspondeUltimaColeta: padTipo === 'SEMANAL' ? padUltima : undefined,
      categoria: padCat,
      categoriaSigla: padCat === 'Própria' ? 'PR' : 'IM',
      subcategoria: padTipo === 'SEMANAL' ? padSub : 'N/A (Mensal)',
      subcategoriaSigla: padTipo === 'SEMANAL' ? padSub.slice(0, 2).toUpperCase() : '-',
      descritivoLegislacao: padLeg.trim(),
      vigenciaInicial: padVigIni.trim(),
      vigenciaFinal: padVigFim.trim() || undefined,
      ativo: true,
    };
    if (padEdicao) {
      atualizarPadraoLegal(item);
      setPadModalOpen(false);
    } else {
      const res = adicionarPadraoLegal(item);
      if (!res.ok) {
        setPadErro(res.error || 'Conflito de vigência.');
        return;
      }
      setPadModalOpen(false);
    }
  };

  const openNovoOms = () => {
    setOmsEdicao(null);
    setOmsDesc('');
    setOmsSinalIni('<=');
    setOmsValIni('');
    setOmsSinalFim('');
    setOmsValFim('');
    setOmsClass('Categoria A');
    setOmsVigIni('01/01/2026');
    setOmsModalOpen(true);
  };

  const openEditarOms = (c: CriterioOmsItem) => {
    setOmsEdicao(c);
    setOmsDesc(c.descricao);
    setOmsSinalIni(c.sinalInicial);
    setOmsValIni(String(c.valorInicial));
    setOmsSinalFim(c.sinalFinal || '');
    setOmsValFim(c.valorFinal !== undefined ? String(c.valorFinal) : '');
    setOmsClass(c.classificacaoOms);
    setOmsVigIni(c.vigenciaInicial);
    setOmsModalOpen(true);
  };

  const handleSalvarOms = () => {
    const item: CriterioOmsItem = {
      id: omsEdicao?.id || `OMS-${Date.now().toString().slice(-4)}`,
      descricao: omsDesc.trim() || omsClass,
      parametro: 'Enterococos',
      unidade: 'NMP/100mL',
      sinalInicial: omsSinalIni,
      valorInicial: Number(omsValIni) || 0,
      sinalFinal: omsSinalFim || undefined,
      valorFinal: omsValFim ? Number(omsValFim) : undefined,
      classificacaoOms: omsClass,
      vigenciaInicial: omsVigIni,
      conflitoFaixaPendente: omsEdicao?.conflitoFaixaPendente,
    };
    if (omsEdicao) atualizarCriterioOms(item);
    else adicionarCriterioOms(item);
    setOmsModalOpen(false);
  };

  const openNovoAnual = () => {
    setAnuEdicao(null);
    setAnuPeriod('SEMANAL');
    setAnuDesc('');
    setAnuClass('EXCELENTE');
    setAnuMin('100');
    setAnuMax('100');
    setAnuVigIni('01/01/2026');
    setAnuModalOpen(true);
  };

  const openEditarAnual = (a: CriterioAnualItem) => {
    setAnuEdicao(a);
    setAnuPeriod(a.periodicidade);
    setAnuDesc(a.descricao);
    setAnuClass(a.classificacaoAnual);
    setAnuMin(String(a.faixaPercentualMin));
    setAnuMax(String(a.faixaPercentualMax));
    setAnuVigIni(a.vigenciaInicial);
    setAnuModalOpen(true);
  };

  const handleSalvarAnual = () => {
    const item: CriterioAnualItem = {
      id: anuEdicao?.id || `ANU-${Date.now().toString().slice(-4)}`,
      periodicidade: anuPeriod,
      descricao: anuDesc.trim() || anuClass,
      classificacaoAnual: anuClass,
      parametro: anuPeriod === 'MENSAL' ? 'Enterococos' : undefined,
      unidade: anuPeriod === 'MENSAL' ? 'NMP/100mL' : undefined,
      sinalValor: anuPeriod === 'MENSAL' ? '<= 100' : undefined,
      categoriaLegal: anuPeriod === 'SEMANAL' ? 'Própria' : undefined,
      subcategoriaLegal: anuPeriod === 'SEMANAL' ? 'Satisfatória' : undefined,
      faixaPercentualMin: Number(anuMin) || 0,
      faixaPercentualMax: Number(anuMax) || 100,
      vigenciaInicial: anuVigIni,
    };
    if (anuEdicao) atualizarCriterioAnual(item);
    else adicionarCriterioAnual(item);
    setAnuModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            01 CADASTROS DE CRITÉRIOS E 06 CÁLCULO E CLASSIFICAÇÃO
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Padrões Legais, Critérios e Memória de Cálculo
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Padrões legais mensais e semanais, critérios OMS e anuais, memória de cálculo e análise técnica antes do boletim.
          </p>
        </div>

        <BrButton
          variant="primary"
          icon={isRecalculating ? 'fas fa-spinner fa-spin' : 'fas fa-sync-alt'}
          disabled={isRecalculating}
          onClick={reprocessarCalculos}
        >
          {isRecalculating ? 'Recalculando...' : 'Executar cálculo automático'}
        </BrButton>
      </div>

      <div className="border-b border-gov-border flex gap-2 overflow-x-auto">
        {[
          { id: 'padroes', label: `Padrões Legais (${padroesLegais.length})` },
          { id: 'oms', label: `Critérios OMS (${criteriosOms.length})` },
          { id: 'anuais', label: `Critérios Anuais (${criteriosAnuais.length})` },
          { id: 'memoria', label: 'Memória de cálculo e análise técnica' },
          { id: 'cinco-amostras', label: 'Consulta Interna 5 Amostras' },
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

      {activeTab === 'padroes' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-gov-border pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Padrões legais semanais e mensais
              </h3>
              <p className="text-xs text-gov-text-muted">
                Apenas uma vigência ativa por parâmetro e subcategoria. Alterar um padrão cria uma nova versão; a versão anterior é encerrada e preservada para os cálculos já feitos.
              </p>
            </div>
            <BrButton variant="secondary" density="small" icon="fas fa-plus" onClick={openNovoPadrao}>
              Novo padrão legal
            </BrButton>
          </div>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Tipo</th>
                  <th className="py-3 px-3">Parâmetro / Critério</th>
                  <th className="py-3 px-3">Categoria / Subcategoria</th>
                  <th className="py-3 px-3">Regra Semanal</th>
                  <th className="py-3 px-3">Legislação / Vigência</th>
                  <th className="py-3 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {padroesLegais.map((p) => (
                  <tr key={p.id} className="hover:bg-gov-gray-2">
                    <td className="py-3 px-3"><BrTag variant="info" density="small">{p.tipo === 'SEMANAL' ? 'Semanal' : 'Mensal'}</BrTag></td>
                    <td className="py-3 px-3 font-mono font-bold">{p.parametro} {p.sinal} {p.valorReferencia} {p.unidadePadrao}</td>
                    <td className="py-3 px-3">{p.categoria} ({p.categoriaSigla}) / {p.subcategoria}</td>
                    <td className="py-3 px-3">
                      {p.tipo === 'SEMANAL'
                        ? `${p.percentualCincoColetas}% · Última coleta: ${p.correspondeUltimaColeta ? 'Sim' : 'Não'}`
                        : 'N/A (Mensal)'}
                    </td>
                    <td className="py-3 px-3 max-w-xs">
                      <div className="truncate font-medium">{p.descritivoLegislacao}</div>
                      <div className="text-[11px] text-gov-text-muted">Início: {p.vigenciaInicial} {p.vigenciaFinal ? `· Fim: ${p.vigenciaFinal}` : ''}</div>
                      <span className="text-[11px] text-gov-text-muted">
                        Versão {p.versao || 1} · {p.ativo && !p.vigenciaFinal ? 'vigente' : 'encerrada (preservada)'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button type="button" onClick={() => openEditarPadrao(p)} className="text-cetesb font-bold hover:underline">
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'oms' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-gov-border pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Critérios OMS — percentil 95
              </h3>
              <p className="text-xs text-gov-text-muted">
                Os limites 40, 200 e 500 aparecem em duas faixas na especificação e estão em validação.
              </p>
            </div>
            <BrButton variant="secondary" density="small" icon="fas fa-plus" onClick={openNovoOms}>
              Novo critério OMS
            </BrButton>
          </div>

          <GovMessage severity="warning" title="Faixas OMS em validação">
            As faixas Categoria B (&gt;= 40 e &lt;= 200) e Categoria C (&gt;= 200 e &lt;= 500) se sobrepõem nos valores exatos 40 e 200 na especificação. A condição é mostrada como está, sem decisão automática, até a validação da CETESB.
          </GovMessage>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Descrição</th>
                  <th className="py-3 px-3">Parâmetro</th>
                  <th className="py-3 px-3">Faixa Inicial / Final</th>
                  <th className="py-3 px-3">Classificação OMS</th>
                  <th className="py-3 px-3">Vigência</th>
                  <th className="py-3 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {criteriosOms.map((c) => (
                  <tr key={c.id} className="hover:bg-gov-gray-2">
                    <td className="py-3 px-3 font-bold">
                      {c.descricao}
                      {c.conflitoFaixaPendente && (
                        <span className="text-[10px] text-gov-status-atencao-text bg-gov-status-atencao-bg px-1.5 py-0.5 rounded">
                          Faixa em validação
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">{c.parametro} ({c.unidade})</td>
                    <td className="py-3 px-3 font-mono">
                      {c.sinalInicial} {c.valorInicial} {c.sinalFinal ? `e ${c.sinalFinal} ${c.valorFinal}` : ''}
                    </td>
                    <td className="py-3 px-3 font-semibold text-cetesb-dark">{c.classificacaoOms}</td>
                    <td className="py-3 px-3">
                      <div>{c.vigenciaInicial}{c.vigenciaFinal ? ` a ${c.vigenciaFinal}` : ''}</div>
                      <span className="text-[11px] text-gov-text-muted">Versão {c.versao || 1}{c.vigenciaFinal ? ' · encerrada' : ''}</span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button type="button" onClick={() => openEditarOms(c)} className="text-cetesb font-bold hover:underline">
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'anuais' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-gov-border pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Critérios anuais por periodicidade
              </h3>
              <p className="text-xs text-gov-text-muted">
                Separação explícita entre periodicidade Semanal (categorias/subcategorias legais) e Mensal (parâmetro/unidade/valor). Excelente e Boa não são fundidas.
              </p>
            </div>
            <BrButton variant="secondary" density="small" icon="fas fa-plus" onClick={openNovoAnual}>
              Novo critério anual
            </BrButton>
          </div>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Periodicidade</th>
                  <th className="py-3 px-3">Classificação Anual</th>
                  <th className="py-3 px-3">Base / Critério</th>
                  <th className="py-3 px-3">Faixa Percentual</th>
                  <th className="py-3 px-3">Vigência</th>
                  <th className="py-3 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {criteriosAnuais.map((a) => (
                  <tr key={a.id} className="hover:bg-gov-gray-2">
                    <td className="py-3 px-3"><BrTag variant="info" density="small">{a.periodicidade === 'SEMANAL' ? 'Semanal' : 'Mensal'}</BrTag></td>
                    <td className="py-3 px-3 font-bold text-gov-background-dark">{CLASSIF_LABEL[a.classificacaoAnual] || a.classificacaoAnual}</td>
                    <td className="py-3 px-3">
                      {a.periodicidade === 'MENSAL'
                        ? `${a.parametro} (${a.unidade}) ${a.sinalValor}`
                        : `${a.categoriaLegal} / ${a.subcategoriaLegal}`}
                    </td>
                    <td className="py-3 px-3 font-mono">{a.faixaPercentualMin}% a {a.faixaPercentualMax}%</td>
                    <td className="py-3 px-3">
                      <div>{a.vigenciaInicial}{a.vigenciaFinal ? ` a ${a.vigenciaFinal}` : ''}</div>
                      <span className="text-[11px] text-gov-text-muted">Versão {a.versao || 1}{a.vigenciaFinal ? ' · encerrada' : ''}</span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button type="button" onClick={() => openEditarAnual(a)} className="text-cetesb font-bold hover:underline">
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'memoria' && memoriaAtual && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-gov-border pb-4">
            <div className="w-full sm:w-80">
              <BrSelect
                label="Selecionar ponto para memória de cálculo"
                value={selectedPonto}
                onChange={(e) => setSelectedPonto(e.target.value)}
                options={pontos
                  .filter((p) => memoriaCalculo[p.codigo])
                  .map((p) => ({ value: p.codigo, label: `${p.codigo} — ${p.nomeReferencia} (${p.periodicidade})` }))}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <BrTag variant="info" density="small">Periodicidade: {memoriaAtual.periodicidade}</BrTag>
              <BrTag variant={memoriaAtual.resultadoFinal === 'PROPRIA' ? 'success' : memoriaAtual.resultadoFinal === 'IMPROPRIA' ? 'danger' : 'neutral'} density="small">
                Categoria: {CLASSIF_LABEL[memoriaAtual.resultadoFinal] || memoriaAtual.resultadoFinal}
              </BrTag>
              {memoriaAtual.subcategoriaSemanal && (
                <BrTag variant="neutral" density="small">
                  Subcategoria semanal: {CLASSIF_LABEL[memoriaAtual.subcategoriaSemanal] || memoriaAtual.subcategoriaSemanal}
                </BrTag>
              )}
            </div>
          </div>

          <div className="text-xs text-gov-text-muted flex flex-row flex-nowrap items-center gap-2 overflow-x-auto">
            <span className="whitespace-nowrap"><strong>Critério aplicado:</strong> {memoriaAtual.criterioVigente}</span>
            {memoriaAtual.numCritAplic && (
              <span className="whitespace-nowrap">· <strong>Versão do critério:</strong> registrada no cálculo (não muda se o critério for alterado depois)</span>
            )}
            {memoriaAtual.versaoMotor && (
              <span className="whitespace-nowrap">· <strong>Versão do cálculo:</strong> {memoriaAtual.versaoMotor.replace(/^Motor Balneabilidade\s*/i, '')}</span>
            )}
            {memoriaAtual.qtdAmostrasElegiveis !== undefined && (
              <span className="whitespace-nowrap">· <strong>Amostras elegíveis distintas:</strong> {memoriaAtual.qtdAmostrasElegiveis}</span>
            )}
            <span className="whitespace-nowrap">· <strong>Boletim/Execução:</strong> {memoriaAtual.boletimCodigoRef || 'Atual'}</span>
          </div>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Ordem</th>
                  <th className="py-2.5 px-3">Data real</th>
                  <th className="py-2.5 px-3">Domingo calculado</th>
                  <th className="py-2.5 px-3"><span>Origem do valor</span></th>
                  <th className="py-2.5 px-3">Resultado</th>
                  <th className="py-2.5 px-3 text-center">Considerada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {memoriaAtual.leituras.map((l) => (
                  <tr key={l.semanaOrdem}>
                    <td className="py-2.5 px-3 font-bold">#{l.semanaOrdem}</td>
                    <td className="py-2.5 px-3 font-mono">{l.dataColetaReal}</td>
                    <td className="py-2.5 px-3 font-mono">{l.dataDomingoCalculado || 'Data real preservada'}</td>
                    <td className="py-2.5 px-3">
                      {l.valorSintetico || l.origemRegistro === 'SINTETICO_AUSENCIA' ? (
                        <div className="flex flex-col items-start gap-1">
                          <BrTag variant="warning" density="small">Valor 1 por ausência de coleta</BrTag>
                          <span className="text-[11px] text-gov-text-muted">
                            {l.motivoSintetico || 'Regra do grupo: considerar resultado 1 na ausência. Não representa uma coleta real.'}
                          </span>
                        </div>
                      ) : (
                        <span>
                          {l.origemRegistro === 'CONVENIADO' || l.origem === 'Conveniado'
                            ? 'Resultado de laboratório conveniado'
                            : l.origem === 'Manual_CETESB'
                              ? 'Resultado próprio (inclusão manual CETESB)'
                              : 'Resultado próprio (AutoLab)'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold">{l.resultado} {l.unidade}</td>
                    <td className="py-2.5 px-3 text-center">
                      <BrTag variant={l.consideraNoCalculo ? 'success' : 'neutral'} density="small">
                        {l.consideraNoCalculo ? 'Sim' : 'Excluída'}
                      </BrTag>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-gov-gray-2 border border-gov-border rounded-gov-sm text-xs space-y-1">
            <p className="font-bold text-gov-background-dark">Justificativa automática do cálculo:</p>
            <p>{memoriaAtual.justificativaRegra}</p>
          </div>

          {/* Análise Técnica Humana separada (US_055) — NÃO edita o veredito diretamente */}
          <div className="p-4 border border-cetesb-border bg-cetesb-bg/50 rounded-gov-sm space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-heading font-bold text-sm text-gov-background-dark">
                Análise técnica (a classificação não é editada manualmente)
              </h4>
              <BrTag
                variant={memoriaAtual.encaminhamentoRevisao?.status === 'APROVADO' ? 'success' : 'warning'}
                density="small"
              >
                {memoriaAtual.encaminhamentoRevisao?.status === 'APROVADO'
                  ? 'Aprovada'
                  : memoriaAtual.encaminhamentoRevisao?.status === 'CORRECAO_SOLICITADA'
                    ? 'Correção solicitada'
                    : 'Pendente de revisão'}
              </BrTag>
            </div>
            <p className="text-xs text-gov-text-muted">
              Se discordar do cálculo, encaminhe a correção para a origem responsável e execute o cálculo automático novamente.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <BrSelect
                label="Encaminhar correção para:"
                value={destinoCorrecao}
                onChange={(e) => setDestinoCorrecao(e.target.value as typeof destinoCorrecao)}
                options={[
                  { value: 'DADO_AMOSTRA', label: 'Dado / Amostra (Laboratórios e Resultados)' },
                  { value: 'GRUPO_VINCULO', label: 'Grupo / Vínculo (Praias e Grupos)' },
                  { value: 'CRITERIO_PADRAO', label: 'Critério / Padrão Legal' },
                ]}
              />
              <BrInput
                label="Observação técnica para correção"
                placeholder="Descreva a divergência encontrada..."
                value={obsRevisao}
                onChange={(e) => setObsRevisao(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <BrButton
                variant="secondary"
                density="small"
                icon="fas fa-share"
                onClick={() => {
                  encaminharRevisaoTecnica(
                    memoriaAtual.pontoCodigo,
                    destinoCorrecao,
                    obsRevisao || 'Revisar origem antes de gerar boletim'
                  );
                  if (destinoCorrecao === 'DADO_AMOSTRA') setActiveSubRoute('laboratorios-resultados');
                  if (destinoCorrecao === 'GRUPO_VINCULO') setActiveSubRoute('praias-grupos');
                }}
              >
                Encaminhar correção e abrir origem
              </BrButton>
              <BrButton
                variant="primary"
                density="small"
                icon="fas fa-check"
                onClick={() => aprovarRevisaoTecnica(memoriaAtual.pontoCodigo)}
              >
                Aprovar memória técnica
              </BrButton>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'cinco-amostras' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <GovMessage severity="info" title="Consulta interna: resultados das 5 amostras">
            Esta visão é estritamente interna (não é publicada diretamente ao cidadão) e apresenta pontos semanais e mensais com as marcações * e **.
          </GovMessage>
          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Ponto</th>
                  <th className="py-2.5 px-3">Periodicidade</th>
                  <th className="py-2.5 px-3">S1</th>
                  <th className="py-2.5 px-3">S2</th>
                  <th className="py-2.5 px-3">S3</th>
                  <th className="py-2.5 px-3">S4</th>
                  <th className="py-2.5 px-3">S5 (Última)</th>
                  <th className="py-2.5 px-3">Classificação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                <tr>
                  <td className="py-2.5 px-3 font-mono font-bold">ST-001</td>
                  <td className="py-2.5 px-3">Semanal</td>
                  <td className="py-2.5 px-3 font-mono">18</td>
                  <td className="py-2.5 px-3 font-mono">24</td>
                  <td className="py-2.5 px-3 font-mono">30</td>
                  <td className="py-2.5 px-3 font-mono">16</td>
                  <td className="py-2.5 px-3 font-mono font-bold">22</td>
                  <td className="py-2.5 px-3"><BrTag variant="success" density="small">PRÓPRIA (EX)</BrTag></td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-mono font-bold">PG-007 *</td>
                  <td className="py-2.5 px-3">Semanal</td>
                  <td className="py-2.5 px-3 font-mono">120</td>
                  <td className="py-2.5 px-3 font-mono">210</td>
                  <td className="py-2.5 px-3 font-mono">180</td>
                  <td className="py-2.5 px-3 font-mono">260</td>
                  <td className="py-2.5 px-3 font-mono font-bold text-gov-status-impropria">420</td>
                  <td className="py-2.5 px-3"><BrTag variant="danger" density="small">IMPRÓPRIA</BrTag></td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-mono font-bold">PRB-004 **</td>
                  <td className="py-2.5 px-3">Mensal</td>
                  <td className="py-2.5 px-3 font-mono">—</td>
                  <td className="py-2.5 px-3 font-mono">—</td>
                  <td className="py-2.5 px-3 font-mono">—</td>
                  <td className="py-2.5 px-3 font-mono">—</td>
                  <td className="py-2.5 px-3 font-mono font-bold">&lt;10</td>
                  <td className="py-2.5 px-3"><BrTag variant="success" density="small">PRÓPRIA</BrTag></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-gov-text-muted">
            Legenda do rodapé: * Ponto pertencente ao grupo Incondicionalmente Impróprio. ** Ponto de periodicidade Mensal (não utiliza regra das 5 semanas).
          </p>
        </div>
      )}

      {/* Modais de Padrão, OMS e Anual */}
      <BrModal
        isOpen={padModalOpen}
        onClose={() => setPadModalOpen(false)}
        title={padEdicao ? `Alterar padrão legal — ${padEdicao.parametro} (${padEdicao.subcategoria})` : 'Cadastrar padrão legal'}
        subtitle={padEdicao ? 'Salvar cria uma nova versão do padrão; a versão anterior é encerrada e preservada.' : undefined}
        maxWidth="620px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setPadModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarPadrao}>Salvar padrão</BrButton>
          </>
        }
      >
        <div className="space-y-4">
          {padErro && <GovMessage severity="danger" title="Validação">{padErro}</GovMessage>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BrSelect
              label="Recorte *"
              value={padTipo}
              disabled={Boolean(padEdicao)}
              onChange={(e) => setPadTipo(e.target.value as 'SEMANAL' | 'MENSAL')}
              options={[
                { value: 'SEMANAL', label: 'Semanal' },
                { value: 'MENSAL', label: 'Mensal' },
              ]}
            />
            <BrSelect
              label="Parâmetro *"
              value={padParam}
              onChange={(e) => setPadParam(e.target.value)}
              options={[
                { value: 'Enterococos', label: 'Enterococos' },
                { value: 'Escherichia coli', label: 'Escherichia coli' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <BrSelect
              label="Sinal"
              value={padSinal}
              onChange={(e) => setPadSinal(e.target.value as PadraoLegalItem['sinal'])}
              options={[
                { value: '<=', label: '<=' },
                { value: '<', label: '<' },
                { value: '>=', label: '>=' },
                { value: '>', label: '>' },
              ]}
            />
            <BrInput label="Valor de referência *" type="number" value={padValor} onChange={(e) => setPadValor(e.target.value)} />
            <BrInput label="Unidade padrão" value="NMP/100mL" disabled />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BrInput label="Categoria *" value={padCat} onChange={(e) => setPadCat(e.target.value)} />
            <BrInput label="Subcategoria" value={padSub} onChange={(e) => setPadSub(e.target.value)} />
          </div>
          {padTipo === 'SEMANAL' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <BrInput label="% nas cinco coletas" type="number" value={padPerc} onChange={(e) => setPadPerc(e.target.value)} />
              <label className="flex items-center gap-2 text-xs font-bold mt-4 cursor-pointer">
                <input type="checkbox" checked={padUltima} onChange={(e) => setPadUltima(e.target.checked)} />
                <span>Corresponde à última coleta</span>
              </label>
            </div>
          )}
          <BrInput label="Descritivo da legislação *" value={padLeg} onChange={(e) => setPadLeg(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BrInput label="Vigência inicial *" placeholder="DD/MM/AAAA" value={padVigIni} onChange={(e) => setPadVigIni(e.target.value)} />
            <BrInput label="Vigência final" placeholder="DD/MM/AAAA" value={padVigFim} onChange={(e) => setPadVigFim(e.target.value)} />
          </div>
        </div>
      </BrModal>

      <BrModal
        isOpen={omsModalOpen}
        onClose={() => setOmsModalOpen(false)}
        title={omsEdicao ? `Alterar critério OMS — ${omsEdicao.descricao}` : 'Cadastrar critério OMS'}
        subtitle={omsEdicao ? 'Salvar cria uma nova versão do critério; a versão anterior é encerrada e preservada.' : undefined}
        maxWidth="560px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setOmsModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarOms}>Salvar OMS</BrButton>
          </>
        }
      >
        <div className="space-y-4">
          <BrInput label="Descrição *" value={omsDesc} onChange={(e) => setOmsDesc(e.target.value)} />
          <BrInput label="Classificação OMS *" value={omsClass} onChange={(e) => setOmsClass(e.target.value)} />
          <div className="grid grid-cols-2 gap-4">
            <BrSelect
              label="Sinal inicial"
              value={omsSinalIni}
              onChange={(e) => setOmsSinalIni(e.target.value as CriterioOmsItem['sinalInicial'])}
              options={[{ value: '<=', label: '<=' }, { value: '<', label: '<' }, { value: '>=', label: '>=' }, { value: '>', label: '>' }]}
            />
            <BrInput label="Valor inicial" type="number" value={omsValIni} onChange={(e) => setOmsValIni(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <BrSelect
              label="Sinal final (opcional)"
              value={omsSinalFim}
              onChange={(e) => setOmsSinalFim(e.target.value as '' | '<' | '<=' | '>' | '>=')}
              options={[{ value: '', label: 'Nenhum' }, { value: '<=', label: '<=' }, { value: '<', label: '<' }]}
            />
            <BrInput label="Valor final (opcional)" type="number" value={omsValFim} onChange={(e) => setOmsValFim(e.target.value)} />
          </div>
          <BrInput label="Vigência inicial" value={omsVigIni} onChange={(e) => setOmsVigIni(e.target.value)} />
        </div>
      </BrModal>

      <BrModal
        isOpen={anuModalOpen}
        onClose={() => setAnuModalOpen(false)}
        title={anuEdicao ? `Alterar critério anual — ${anuEdicao.descricao}` : 'Cadastrar critério anual'}
        subtitle={anuEdicao ? 'Salvar cria uma nova versão do critério; a versão anterior é encerrada e preservada.' : undefined}
        maxWidth="560px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setAnuModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarAnual}>Salvar critério</BrButton>
          </>
        }
      >
        <div className="space-y-4">
          <BrSelect
            label="Periodicidade *"
            value={anuPeriod}
            onChange={(e) => setAnuPeriod(e.target.value as 'SEMANAL' | 'MENSAL')}
            options={[{ value: 'SEMANAL', label: 'Semanal' }, { value: 'MENSAL', label: 'Mensal' }]}
          />
          <BrSelect
            label="Classificação anual *"
            value={anuClass}
            onChange={(e) => setAnuClass(e.target.value as CriterioAnualItem['classificacaoAnual'])}
            options={[
              { value: 'EXCELENTE', label: 'Excelente' },
              { value: 'BOA', label: 'Boa' },
              { value: 'REGULAR', label: 'Regular' },
              { value: 'IMPROPRIA', label: 'Imprópria' },
            ]}
          />
          <BrInput label="Descrição *" value={anuDesc} onChange={(e) => setAnuDesc(e.target.value)} />
          <div className="grid grid-cols-2 gap-4">
            <BrInput label="Percentual mínimo (%)" type="number" value={anuMin} onChange={(e) => setAnuMin(e.target.value)} />
            <BrInput label="Percentual máximo (%)" type="number" value={anuMax} onChange={(e) => setAnuMax(e.target.value)} />
          </div>
          <BrInput label="Vigência inicial" value={anuVigIni} onChange={(e) => setAnuVigIni(e.target.value)} />
        </div>
      </BrModal>
    </div>
  );
};
