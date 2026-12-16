import { Fragment, useState, type ComponentProps, type FormEvent } from 'react'
import { bulletinStatus, dateLabel, priorSunday, request, timeLabel, today, type Bulletin, type BulletinSummary, type Reading } from '../../api/balneabilidade'
import { CatalogPanel } from './Registry'
import { criterionCatalogs } from './registryCatalogs'
import type { PanelProps } from './Panels'
import { useOptions, useRows } from './useRows'
import { WorkspaceBadge, WorkspaceHeading, WorkspaceNotice, WorkspacePanelTitle, WorkspaceTabs } from './Workspace'

type Memory = { end: string; points: Bulletin['points']; series: Record<string, string[]>; origins: Record<string, string | null>
  calculationId?: string; calculatedAt?: string; actor?: string }
const tabs = [['legal', 'Padrões Legais'], ['oms', 'Critérios OMS'], ['anual', 'Critérios Anuais'],
  ['memoria', 'Memória de cálculo e análise técnica'], ['cinco', 'Consulta Interna 5 Amostras']] as const
const catalogs = criterionCatalogs()
const originLabels: Record<string, string> = { AUTOLAB: 'AutoLab', CONVENIADO: 'Laboratório conveniado', MANUAL_CETESB: 'Manual CETESB', CSV: 'Importação CSV' }
const criteriaNames = { legal: 'Padrões legais semanais e mensais', oms: 'Critérios OMS — percentil 95', anual: 'Critérios anuais por periodicidade' }
type CriteriaTab = keyof typeof criteriaNames

function CriteriaPanel({ kind, session }: { kind: CriteriaTab; session: PanelProps['session'] }) {
  const versions = catalogs.filter((item) => item.route.startsWith('criterios/' + kind)).reverse()
  const catalog = { ...versions[0], route: 'criterios/' + kind, name: criteriaNames[kind] }
  const columns = {
    legal: ['Tipo', 'Parâmetro / Critério', 'Categoria / Subcategoria', 'Regra semanal', 'Legislação / Vigência'],
    oms: ['Descrição', 'Parâmetro', 'Faixa inicial / final', 'Classificação OMS', 'Vigência'],
    anual: ['Periodicidade', 'Classificação anual', 'Base / Critério', 'Faixa percentual', 'Vigência'],
  }
  const layout: NonNullable<ComponentProps<typeof CatalogPanel>['layout']> = {
    columns: columns[kind],
    formCatalogs: kind === 'oms' ? undefined : versions,
    notice: kind === 'oms' && <WorkspaceNotice title="Faixas OMS em validação" warning>
      A homologação dos limites e das sobreposições permanece sob responsabilidade da CETESB.
    </WorkspaceNotice>,
    cells(row) {
      const weekly = String(row.kind).endsWith('-semanal')
      const periodType = <WorkspaceBadge tone="blue">{weekly ? 'Semanal' : 'Mensal'}</WorkspaceBadge>
      const category = [row.category, row.subcategory].filter(Boolean).join(' / ')
      const limit = [row.indicator, row.sign, row.limit, row.unit].filter((item) => item != null && item !== '').join(' ')
      const range = [[row.lowerSign, row.lowerBound], [row.upperSign, row.upperBound]]
        .filter(([, value]) => value != null).map(([sign, value]) => [sign, String(value) + (kind === 'anual' ? '%' : '')].join(' ')).join(' e ')
      const period = <><small>{dateLabel(String(row.start))}{row.end && ' a ' + dateLabel(String(row.end))}</small><small>Versão {row.version ?? 1}</small></>
      if (kind === 'legal') return [periodType, <strong key="criterion">{limit}</strong>, category,
        weekly ? [row.percent != null ? row.percent + '%' : null, row.lastSample == null ? null : 'Última coleta ' + (row.lastSample ? 'Sim' : 'Não')].filter(Boolean).join(' · ') : 'Mensal',
        <Fragment key="period">{row.description}{period}</Fragment>]
      if (kind === 'oms') return [<strong key="description">{row.description}</strong>, [row.indicator, row.unit].filter(Boolean).join(' · '), range, row.grade, period]
      return [periodType, <strong key="grade">{row.grade}</strong>, weekly ? category : limit, range, period]
    },
  }
  return <CatalogPanel catalog={catalog} session={session} layout={layout}
    createLabel={kind === 'legal' ? 'Novo padrão legal' : kind === 'oms' ? 'Novo critério OMS' : 'Novo critério anual'} />
}

export function Calculations(props: PanelProps) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>(props.bulletinId ? 'memoria' : 'legal')
  const [preview, setPreview] = useState<Memory>()
  const [execute, setExecute] = useState(false)
  const active = tab === 'legal' || tab === 'anual' || tab === 'oms'
  return <>
    <WorkspaceHeading label="Cadastros de critérios e classificação" title="Padrões Legais, Critérios e Memória de Cálculo"
      description="Padrões mensais e semanais, critérios OMS e anuais, memória de cálculo e análise técnica antes do boletim.">
      <button className="workspace-action primary" type="button" aria-expanded={execute} onClick={() => setExecute(!execute)}>
        <i className="fas fa-sync-alt" aria-hidden="true" /> Executar cálculo automático
      </button>
    </WorkspaceHeading>
    <WorkspaceTabs label="Padrões legais e cálculos" items={tabs} selected={tab} onChange={setTab} />
    {execute && <section className="operation-panel">
      <WorkspacePanelTitle title="Simulação do cálculo semanal" subtitle="Usa os resultados aptos e os critérios vigentes na data selecionada." />
      <form className="operation-actions" onSubmit={(event) => {
        event.preventDefault()
        const date = String(new FormData(event.currentTarget).get('date'))
        void props.run(async () => {
          setPreview(await request<Memory>('/boletins/calculo?referencia=' + date))
          setExecute(false); setTab('memoria')
        }, 'Cálculo de conferência concluído.')
      }}>
        <label>Domingo de referência<input type="date" name="date" required defaultValue={priorSunday()} max={today()} /></label>
        <button type="submit" className="workspace-action primary">Calcular prévia</button>
      </form>
    </section>}
    {active && <CriteriaPanel key={tab} kind={tab} session={props.session} />}
    {!active && <CalculationView key={tab} {...props} kind={tab === 'cinco' ? 'cinco' : 'memoria'} preview={preview} />}
  </>
}

function CalculationView({ kind, preview, session, run, revision, openView, bulletinId }: PanelProps & { kind: 'cinco' | 'memoria'; preview?: Memory }) {
  const versions = useOptions<BulletinSummary>('/boletins', revision)
  const [selection, setSelection] = useState<string | undefined>(bulletinId)
  const options = versions.rows ?? []
  const selected = selection ?? (preview ? 'preview' : options[0]?.id ?? '')
  const historical = useRows<Memory>(selected && selected !== 'preview' ? '/boletins/' + selected + '/memoria' : null, revision)
  const detail = useRows<Bulletin>(selected && selected !== 'preview' && kind === 'memoria' ? '/boletins/' + selected : null, revision)
  const memory = selected === 'preview' ? preview : historical.rows
  const [pointCode, setPointCode] = useState('')
  const row = memory?.points.find((point) => point.point.code === pointCode) ?? memory?.points[0]
  const bulletin = detail.rows
  function forward(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!bulletin || !row) return
    const data = new FormData(event.currentTarget)
    const target = String(data.get('target'))
    const label = target === 'pontos' ? 'Cadastro do ponto' : 'Resultado laboratorial'
    const note = row.point.code + ' · ' + label + ' · ' + String(data.get('note'))
    void run(() => request('/boletins/' + bulletin.id + '/encaminhamento', { method: 'POST', data: { note }, csrf: session.csrfToken }),
      'Boletim devolvido para correção na origem.')
  }
  return <section className="operation-panel">
    <div className="workspace-memory-controls">
      <label>Boletim ou cálculo de referência<select value={selected} onChange={(event) => { setSelection(event.target.value); setPointCode('') }}>
        {!selected && <option value="">Nenhum boletim disponível</option>}
        {preview && <option value="preview">Prévia de {dateLabel(preview.end)}</option>}
        {options.map((b) => <option key={b.id} value={b.id}>{b.code} · v{b.revision} · {bulletinStatus[b.status] ?? b.status}</option>)}
      </select></label>
      {kind === 'memoria' && row && <label>Selecionar ponto para memória de cálculo<select value={row.point.code} onChange={(e) => setPointCode(e.target.value)}>
        {memory?.points.map(({ point }) => <option key={point.code} value={point.code}>{point.code} · {point.municipality} / {point.beach}</option>)}
      </select></label>}
      {kind === 'memoria' && row && <div className="operation-actions workspace-memory-status">
        <WorkspaceBadge tone="blue">Periodicidade · {row.point.registration?.frequency === 'MENSAL' ? 'Mensal' : 'Semanal'}</WorkspaceBadge>
        <Classification value={row.classification.status} />
        {row.classification.category && <WorkspaceBadge>{row.classification.category}</WorkspaceBadge>}
        {row.inheritedFrom && <WorkspaceBadge>Classificação herdada</WorkspaceBadge>}
      </div>}
    </div>
    {(versions.error ?? historical.error ?? detail.error) && <p role="alert" className="operation-error">{versions.error ?? historical.error ?? detail.error}</p>}
    {kind === 'cinco' ? <>
      <WorkspaceNotice title="Consulta interna · resultados das cinco amostras">Séries conservadas na versão do boletim ou na prévia selecionada.</WorkspaceNotice>
      {memory?.points.length ? <div className="operation-table"><table>
        <thead><tr>{['Ponto', 'Periodicidade', 'S1', 'S2', 'S3', 'S4', 'S5 (Última)', 'Classificação'].map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
        <tbody>{memory.points.map((item) => <tr key={item.point.code}><td><strong>{item.point.code}</strong> {item.sourceMark}</td>
          <td>{item.point.registration?.frequency === 'MENSAL' ? 'Mensal' : 'Semanal'}</td>
          {memory.series[item.point.code]?.map((value, index) => <td key={index}>{value}</td>)}
          <td><Classification value={item.classification.status} /></td>
        </tr>)}</tbody>
      </table></div> : <p>Selecione um boletim com pontos calculados.</p>}
      <p className="workspace-muted">* Município conveniado. ** Monitoramento intensificado. Nos pontos mensais, a série representa as datas de coleta registradas.</p>
    </> : row && memory ? <>
      <p className="workspace-muted">{!!row.classification.criteria?.length && <><strong>Critérios registrados</strong> {row.classification.criteria.join(' · ')} · </>}
        <strong>Amostras consideradas</strong> {row.classification.evidence.length}</p>
      {row.engineVersion && <p className="workspace-muted"><strong>Versão do cálculo</strong> {row.engineVersion}
        {memory.calculatedAt && <> · {timeLabel(memory.calculatedAt)} · {memory.actor}</>}</p>}
      {!!row.criteriaSnapshot?.length && <details><summary>Versões dos critérios desta memória</summary>
        <ul>{row.criteriaSnapshot.map((criterion) => <li key={criterion.id}>{criterion.description} · versão {criterion.version}</li>)}</ul>
      </details>}
      <div className="operation-table"><table>
        <thead><tr>{['Ordem', 'Data real', 'Domingo informado', 'Origem do valor', 'Resultado', 'Considerada'].map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
        <tbody>{[...row.classification.evidence].sort((a, b) => a.collectedOn.localeCompare(b.collectedOn)).map((reading, index) =>
          <tr key={reading.id}><td>{index + 1}</td><td>{dateLabel(reading.collectedOn)}</td><td>{reading.referenceSunday ? dateLabel(reading.referenceSunday) : '—'}</td>
            <td>{originLabels[memory.origins[reading.id] ?? ''] ?? '—'}</td><td>{readingValue(reading)}</td><td><WorkspaceBadge tone="green">Sim</WorkspaceBadge></td></tr>)}</tbody>
      </table></div>
      <article className="workspace-card"><h3>Justificativa automática do cálculo</h3><p>{row.classification.reason}</p></article>
      {bulletin?.status === 'EM_REVISAO' && <article className="workspace-card workspace-filters workspace-technical-review">
        <div className="workspace-heading-row"><h3>Análise técnica</h3><WorkspaceBadge tone="amber">Pendente de revisão</WorkspaceBadge></div>
        <form onSubmit={forward} className="operation-grid">
          <label>Encaminhar correção para<select name="target"><option value="resultados">Laboratórios e Resultados</option><option value="pontos">Cadastro de pontos</option></select></label>
          <label>Observação técnica<input name="note" required maxLength={400} /></label>
          <button className="workspace-action">Registrar encaminhamento</button>
        </form>
        {openView && <button type="button" className="workspace-link" onClick={() => openView('checklist', bulletin.id)}>Abrir checklist para aprovar a revisão</button>}
      </article>}
    </> : <p>{selected && !historical.error ? 'Carregando memória…' : 'Selecione um boletim ou execute uma prévia.'}</p>}
  </section>
}

function readingValue(reading: Reading) { return reading.indicator + ' · ' + (reading.qualifier === '=' ? '' : reading.qualifier) + reading.value + ' ' + reading.unit }
function Classification({ value }: { value: string }) {
  return <WorkspaceBadge tone={value === 'PROPRIA' ? 'green' : value === 'IMPROPRIA' ? 'red' : 'neutral'}>
    {value === 'PROPRIA' ? 'Própria' : value === 'IMPROPRIA' ? 'Imprópria' : 'Sem classificação'}
  </WorkspaceBadge>
}
