import { useState, type FormEvent } from 'react'
import { dateLabel, request, timeLabel, type Batch, type BatchDetail } from '../../api/balneabilidade'
import { Listing, Panel, type PanelProps } from './Panels'
import QueryFilters from './QueryFilters'
import { monitoringFilters } from './queryFields'
import { useFilteredPage, usePage } from './useRows'
import { CatalogPanel } from './Registry'
import { criterionCatalogs } from './registryCatalogs'
import { WorkspaceBadge, WorkspaceHeading, WorkspaceNotice, WorkspacePanelTitle, WorkspaceTabs } from './Workspace'

const CSV_HEADER = 'amostra;ponto;data;indicador;resultado;unidade;laboratorio'
const csvExample = CSV_HEADER + '\nLAB-001;ST-001;2026-12-09;ENTEROCOCOS;35;UFC/100ML;Laboratório de teste'
const autoLabExample = JSON.stringify([{
  externalId: 'EXEMPLO-001', infoAguasNumber: 12345, sampleCode: 'AM-001', reportCode: 'LAUDO-001',
  collectedAt: '2026-12-09T09:15:00-03:00', enteredAt: '2026-12-10T10:00:00-03:00', laboratory: 'Laboratório de teste',
  indicator: 'ENTEROCOCOS', unit: 'UFC/100ML', sign: '=', value: 35, collectionType: 0, referenceSunday: null,
}], null, 2)

const tabs = [['lotes', 'Lotes e execuções'], ['pendencias', 'Registros com pendência'], ['conversoes', 'Conversão de unidades'],
  ['catalogos', 'Catálogos técnicos (consulta)']] as const
type Tab = (typeof tabs)[number][0]
const conversionCatalog = criterionCatalogs().find((item) => item.route === 'conversoes')!
const batchState: Record<string, [string, string, 'green' | 'amber' | 'red' | 'neutral']> = {
  APROVADO: ['Promoção', 'Concluído', 'green'], PENDENTE: ['Consistência', 'Aguardando revisão', 'amber'],
  INCONSISTENTE: ['Consistência', 'Com inconsistências', 'red'], REJEITADO: ['Revisão', 'Rejeitado', 'neutral'],
  REPROCESSADO: ['Consistência', 'Reprocessado', 'neutral'],
}
const batchCode = (id: string) => id.slice(0, 8).toUpperCase()

export function ImportWorkspace({ initial = 'lotes', ...props }: PanelProps & { initial?: Tab }) {
  const [tab, setTab] = useState<Tab>(initial)
  const [showUpload, setShowUpload] = useState(false)
  const [detail, setDetail] = useState<BatchDetail>()
  const canReview = props.session.permissions.includes('BAL_OPERAR')
  const canImport = props.session.permissions.includes('BAL_IMPORTAR')
  const available = tabs.filter(([id]) => id === 'lotes' ? canImport : canReview)
  function change(value: Tab) { setTab(value); setShowUpload(false); setDetail(undefined) }
  function retry(id: string) {
    void props.run(async () => {
      const next = await request<BatchDetail>('/lotes/' + id + '/reprocessamento', { method: 'POST', csrf: props.session.csrfToken })
      setDetail(next)
      if (canImport) setTab('lotes')
    }, 'Tentativa registrada. Confira a situação do novo lote.')
  }
  return <>
    <WorkspaceHeading label="Recebimento, consistência e conversão" title="AutoLab e Migração"
      description="Lotes de importação, pendências de consistência, conversões de unidade e catálogos técnicos.">
      {canImport && <button className="workspace-action primary" type="button" aria-expanded={showUpload} onClick={() => {
        setTab('lotes'); setShowUpload(!showUpload)
      }}><i className="fas fa-sync-alt" aria-hidden="true" /> Carregar resultados</button>}
    </WorkspaceHeading>
    {available.length > 1 && <WorkspaceTabs label="AutoLab e Migração" selected={tab} items={available} onChange={change} />}
    {tab === 'lotes' && canImport && <Imports {...props} showUpload={showUpload} batchDetail={detail} setBatchDetail={setDetail} retry={retry} />}
    {tab === 'pendencias' && canReview && <ImportIssues revision={props.revision} retry={retry} openConversion={() => change('conversoes')} openPoints={props.openPoints} />}
    {tab === 'conversoes' && canReview && <CatalogPanel catalog={conversionCatalog} session={props.session} createLabel="Nova conversão" />}
    {tab === 'catalogos' && canReview && <ImportCatalogs />}
  </>
}

function Imports({ session, revision, run, showUpload, batchDetail, setBatchDetail, retry }: PanelProps & {
  showUpload: boolean; batchDetail?: BatchDetail; setBatchDetail: (value: BatchDetail) => void; retry: (id: string) => void
}) {
  const { list, applyFilters } = useFilteredPage<Batch>('/lotes', revision)
  const [csv, setCsv] = useState('')
  const [fileError, setFileError] = useState('')
  const canReview = session.permissions.includes('BAL_OPERAR')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      await request('/lotes', { method: 'POST', data: { csv }, csrf: session.csrfToken })
      setCsv('')
      list.setPage(1)
    }, 'Lote recebido. Verifique a situação e as inconsistências na lista.')
  }
  return <>
    {showUpload && <Panel title="Enviar resultados para validação">
      <p>Use CSV separado por ponto e vírgula, com datas no formato AAAA-MM-DD. O lote precisa de aprovação técnica para entrar no cálculo.</p>
      <form onSubmit={submit} className="operation-stack">
        <label>Arquivo CSV<input type="file" accept=".csv,text/csv" onChange={async (event) => {
          const file = event.target.files?.[0]
          if (!file) return
          setFileError('')
          try {
            if (file.size > 1_000_000) throw new Error('O arquivo excede o limite de 1 MB.')
            setCsv(await file.text())
          } catch (error) {
            setFileError(error instanceof Error ? error.message : 'Falha ao ler o arquivo.')
          }
          event.target.value = ''
        }} /></label>
        {fileError && <p role="alert" className="operation-error">{fileError}</p>}
        <label>Conteúdo do CSV<textarea rows={5} maxLength={250000} required value={csv}
          onChange={(e) => setCsv(e.target.value)} placeholder={csvExample} /></label>
        <div className="operation-actions">
          <button className="primary">Enviar lote</button>
          <a href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csvExample)} download="modelo-resultados.csv">Baixar modelo</a>
        </div>
      </form>
    </Panel>}
    {showUpload && canReview && <Panel title="Carga local de arquivo AutoLab">
      <p>Use o formato JSON do modelo local. Carga, consistência e conversão são verificadas antes da aprovação do lote.</p>
      <form className="operation-actions" onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const file = new FormData(form).get('autolab')
        void run(async () => {
          if (!(file instanceof File) || file.size === 0 || file.size > 1_000_000) throw new Error('Envie um arquivo JSON de até 1 MB.')
          let rows: unknown
          try { rows = JSON.parse((await file.text()).replace(/^\uFEFF/, '')) }
          catch { throw new Error('O arquivo não contém JSON válido.') }
          if (!Array.isArray(rows)) throw new Error('Use uma lista de registros, como no modelo.')
          setBatchDetail(await request<BatchDetail>('/lotes/autolab-arquivo', { method: 'POST', data: rows, csrf: session.csrfToken }))
          form.reset()
          list.setPage(1)
        }, 'Arquivo processado. Confira as inconsistências e a situação antes de aprovar.')
      }}>
        <label>Arquivo JSON<input type="file" name="autolab" accept="application/json,.json" required /></label>
        <button className="primary">Processar arquivo</button>
        <a href={'data:application/json;charset=utf-8,' + encodeURIComponent(autoLabExample)} download="modelo-autolab-local.json">Baixar modelo JSON</a>
      </form>
    </Panel>}
    <section className="operation-panel" aria-label="Lotes e execuções">
      <WorkspaceNotice title="Rotina noturna e carga sob demanda">
        As cargas dependem da integração com o AutoLab. Neste ambiente, envie arquivos locais e revise os registros antes da promoção.
      </WorkspaceNotice>
      <details className="workspace-filters"><summary>Filtros de lotes</summary>
      <QueryFilters fields={monitoringFilters} onApply={applyFilters} />
      </details>
      <Listing list={list} columns={['Lote / Tipo', 'Data/hora', 'Etapa', 'Recebidos / Promovidos / Incons.', 'Situação', 'Ações']} empty="Nenhum lote recebido."
        render={(batch) => {
          const [stage, label, tone] = batchState[batch.status] ?? ['—', batch.status, 'neutral']
          return <tr key={batch.id}>
          <td><strong>{batchCode(batch.id)}</strong><small>{batch.origin === 'AUTOLAB' ? 'AutoLab · arquivo local' : 'Importação CSV'} · {batch.createdBy}</small></td>
          <td>{timeLabel(batch.createdAt)}</td><td><strong>{stage}</strong></td>
          <td>{batch.received} rec. / {batch.promoted} prom. / {batch.issues.length} inc.</td>
          <td><WorkspaceBadge tone={tone}>{label}</WorkspaceBadge></td>
          <td><div className="operation-actions">
            <button type="button" className="workspace-link" onClick={() => void run(async () => {
              setBatchDetail(await request<BatchDetail>('/lotes/' + batch.id))
            }, '')}>Detalhar</button>
            {canReview && batch.canRetry && <button type="button" className="workspace-link" onClick={() => retry(batch.id)}>Reprocessar</button>}
          </div></td></tr>
        }} />
    </section>
    {batchDetail && <Panel title={'Resultados do lote de ' + timeLabel(batchDetail.createdAt)}>
      <div className="operation-actions">
        <strong>{batchDetail.status}</strong>
        {canReview && batchDetail.status === 'PENDENTE' && <button type="button" className="primary" onClick={() => review(batchDetail.id, true)}>Aprovar lote</button>}
        {canReview && ['PENDENTE', 'INCONSISTENTE'].includes(batchDetail.status) && <button type="button" onClick={() => review(batchDetail.id, false)}>Rejeitar lote</button>}
      </div>
      {!!batchDetail.issueDetails?.length && <ul>{batchDetail.issueDetails.map((issue) => <li key={issue.row}>
        Registro {issue.row}{issue.externalId && ' · ' + issue.externalId} · {issue.stage} · {issue.message}
      </li>)}</ul>}
      {!!batchDetail.autoLabRows?.length && <details className="operation-details"><summary>Valores originais e padronizados</summary>
        <ul>{batchDetail.autoLabRows.map(({ original, result: { sample } }) => <li key={original.externalId}>
          {original.externalId} · {original.sign}{original.value} {original.unit} → {sample.qualifier}{sample.value} {sample.unit}
          {sample.referenceSunday && ' · Domingo informado ' + dateLabel(sample.referenceSunday)}
        </li>)}</ul>
      </details>}
      {batchDetail.samples.length === 0 ? <p>Nenhum resultado válido neste lote.</p> : <div className="operation-table"><table>
        <thead><tr><th>Identificador</th><th>Ponto</th><th>Coleta</th><th>Indicador</th><th>Resultado</th><th>Laboratório</th></tr></thead>
        <tbody>{batchDetail.samples.map((sample) => <tr key={sample.id}><td>{sample.id}</td><td>{sample.pointCode}</td>
          <td>{dateLabel(sample.collectedOn)}</td><td>{sample.indicator}</td>
          <td>{sample.qualifier}{sample.value} {sample.unit}</td><td>{sample.laboratory}</td></tr>)}</tbody>
      </table></div>}
    </Panel>}
  </>
  function review(id: string, approve: boolean) {
    void run(async () => {
      const result = await request<BatchDetail>('/lotes/' + id + '/revisao', { method: 'POST', data: { approve }, csrf: session.csrfToken })
      setBatchDetail(result)
    }, approve ? 'Lote aprovado.' : 'Lote rejeitado.')
  }
}

type Issue = { id: string; number: number; stage: string; reprocess: string; message: string; externalId?: string
  infoAguasNumber?: number; value?: number; unit?: string; sign?: string; canRetry: boolean }
type IssueType = { code: string; stage: string; reprocess: string; description: string; note: string }
type CollectionType = { code: number; name: string }

function ImportIssues({ revision, retry, openConversion, openPoints }: {
  revision: number; retry: (id: string) => void; openConversion: () => void; openPoints?: () => void
}) {
  const { list, applyFilters } = useFilteredPage<Issue>('/importacao/inconsistencias?abertas=true', revision)
  return <section className="operation-panel" aria-label="Registros com pendência">
    <WorkspaceNotice title="Pendências vinculadas ao lote" warning>
      Corrija a causa antes de reprocessar. O arquivo original e o histórico da tentativa são preservados.
    </WorkspaceNotice>
    <details className="workspace-filters"><summary>Filtros de pendências</summary>
      <QueryFilters fields={[...monitoringFilters, { name: 'etapa', label: 'Etapa' }, { name: 'busca', label: 'Buscar causa' }]} onApply={applyFilters} />
    </details>
    <Listing list={list} empty="Nenhum registro com pendência." columns={['Lote / Registro', 'Etapa / Tipo de pendência', 'Ponto / Valor original', 'Causa', 'Destino de correção']}
      render={(item) => <tr key={item.id + '-' + item.number}>
        <td><strong>{batchCode(item.id)}</strong><small>{item.externalId ?? 'Registro ' + item.number}</small></td>
        <td><WorkspaceBadge tone="red">{item.stage} · {item.reprocess}</WorkspaceBadge></td>
        <td>{item.infoAguasNumber ? 'InfoÁguas ' + item.infoAguasNumber : '—'}{item.value != null && <small>{item.sign}{item.value} {item.unit}</small>}</td>
        <td>{item.message}</td><td><div className="operation-actions">
          {item.stage === 'Conversão' && <button className="workspace-action" type="button" onClick={openConversion}>Abrir conversões</button>}
          {item.reprocess === 'AUTOLAB-PONTO' && openPoints && <button className="workspace-action" type="button" onClick={openPoints}>Abrir pontos</button>}
          {item.canRetry && <button className="workspace-action primary" type="button" onClick={() => retry(item.id)}>Reprocessar {batchCode(item.id)}</button>}
          {!item.canRetry && <span className="workspace-muted">Corrija o arquivo e envie novo lote.</span>}
        </div></td>
      </tr>} />
  </section>
}

function ImportCatalogs() {
  const catalog = usePage<IssueType>('/importacao/catalogo')
  const types = usePage<CollectionType>('/importacao/tipos-coleta')
  return <div className="workspace-split">
    <section className="operation-panel">
      <WorkspacePanelTitle title="Catálogo de inconsistências" subtitle="Consulta dos códigos e orientações de reprocessamento." />
      <Listing list={catalog} columns={[]} render={() => null} empty="Nenhuma inconsistência catalogada."
        cards={(item) => <li key={item.code} className="workspace-card">
          <WorkspaceBadge tone="blue">Etapa · {item.stage}</WorkspaceBadge>
          <h3>{item.description}</h3><p>{item.note}</p><p><strong>Como resolver</strong> {item.reprocess}</p>
        </li>} />
    </section>
    <section className="operation-panel">
      <WorkspacePanelTitle title="Tipos de coleta do AutoLab" subtitle="Consulta dos códigos usados na importação." />
      <Listing list={types} columns={['Código', 'Descrição', 'Origem']} empty="Nenhum tipo de coleta."
        render={(item) => <tr key={item.code}><td>{item.code}</td><td>{item.name}</td><td>AutoLab</td></tr>} />
    </section>
  </div>
}
