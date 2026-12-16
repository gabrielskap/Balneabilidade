import { useState, type FormEvent } from 'react'
import { API, request, timeLabel, type Session } from '../../api/balneabilidade'
import { Listing } from './Panels'
import { CatalogPanel } from './Registry'
import { catalogBase, registryCatalogs, type Town } from './registryCatalogs'
import QueryFilters from './QueryFilters'
import { monitoringFilters } from './queryFields'
import { useFilteredPage, useOptions } from './useRows'
import { WorkspaceBadge, WorkspaceHeading, WorkspaceNotice, WorkspaceTabs } from './Workspace'

type Result = {
  id: string; origin: string; sample: { pointCode: string; indicator: string; qualifier: string; value: number; unit: string; laboratory: string }
  collectedAt: string; enteredAt: string; sampleCode: string; reportCode: string; files: string[]; reason?: string; divergent?: boolean
}
type Duplicate = { key: { sampleCode: string; pointCode: string; indicator: string; collectedAt: string; reportCode: string }; selected?: string; results: Result[] }
type TypeOption = { code: number; name: string }
type Laboratory = { id: string; name: string }
const tabs = [['resultados', 'Resultados'], ['laboratorios', 'Laboratórios Conveniados'], ['duplicidades', 'Duplicidades']] as const
const originLabel = (value: string) => ({ AUTOLAB: 'AutoLab (CETESB)', CONVENIADO: 'Laboratório conveniado', MANUAL_CETESB: 'Inclusão manual CETESB' }[value] ?? value)

async function pdfs(files: File[]) {
  if (files.length > 4 || files.reduce((sum, file) => sum + file.size, 0) > 900_000)
    throw new Error('Envie até quatro PDFs, com até 900 KB no total.')
  return Promise.all(files.map((file) => new Promise<{ name: string; base64: string }>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({ name: file.name, base64: String(reader.result).split(',', 2)[1] })
    reader.onerror = () => reject(new Error('Falha ao ler ' + file.name + '.'))
    reader.readAsDataURL(file)
  })))
}

export function LaboratoryResults({ session }: { session: Session }) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('resultados')
  const [adding, setAdding] = useState(false)
  const [origin, setOrigin] = useState<'manual' | 'conveniado'>(() => session.permissions.includes('BAL_OPERAR') ? 'manual' : 'conveniado')
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState({ success: '', error: '' })
  const [correction, setCorrection] = useState<Result>()
  const results = useFilteredPage<Result>('/resultados', version)
  const technician = session.permissions.includes('BAL_OPERAR')
  const partner = origin === 'conveniado'
  const laboratories = useOptions<Laboratory>(adding && partner ? '/resultados/laboratorios' : null, version)
  const types = useOptions<TypeOption>(adding && !partner ? '/resultados/tipos-coleta' : null)
  const towns = useOptions<Town>(technician && tab === 'laboratorios' ? catalogBase + 'municipios' : null)
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setFeedback({ success: '', error: '' }); setBusy(true)
    try {
      const text = (name: string) => String(data.get(name) ?? '').trim()
      const files = await pdfs(data.getAll('files').filter((item): item is File => item instanceof File && item.size > 0))
      await request('/resultados/' + origin, { method: 'POST', csrf: session.csrfToken, data: {
        pointCode: text('pointCode'), collectedAt: new Date(text('collectedAt')).toISOString(), sampleCode: text('sampleCode'),
        reportCode: text('reportCode'), laboratoryId: text('laboratoryId') || null, laboratoryName: text('laboratoryName') || null,
        indicator: text('indicator'), unit: text('unit'), sign: text('sign'), value: Number(text('value')),
        collectionType: text('type') ? Number(text('type')) : null, serviceOrder: text('serviceOrder') || null, files,
      } })
      form.reset()
      setAdding(false)
      setFeedback({ success: 'Resultado registrado com a data real da coleta.', error: '' })
      setVersion((value) => value + 1)
    } catch (error) { setFeedback({ success: '', error: (error as Error).message }) }
    finally { setBusy(false) }
  }
  async function correct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!correction) return
    const data = new FormData(event.currentTarget)
    setFeedback({ success: '', error: '' }); setBusy(true)
    try {
      await request('/resultados/' + correction.id + '/correcoes', { method: 'POST', csrf: session.csrfToken,
        data: { sign: data.get('sign'), value: Number(data.get('value')), reason: data.get('reason') } })
      setCorrection(undefined)
      setVersion((value) => value + 1)
      setFeedback({ success: 'Nova versão registrada. O resultado anterior permanece no histórico.', error: '' })
    } catch (error) { setFeedback({ success: '', error: (error as Error).message }) }
    finally { setBusy(false) }
  }
  const sign = (value = '=') => <label>Sinal<select name="sign" defaultValue={value}>
    <option value="=">=</option><option value="<">&lt;</option><option value=">">&gt;</option></select></label>
  return <>
    <WorkspaceHeading label="Recebimento e preparação de resultados" title="Laboratórios e Resultados"
      description="Inclusão de resultados, correções com histórico, cadastro de laboratórios e análise de duplicidades.">
      <button type="button" className="workspace-action primary" aria-expanded={adding} onClick={() => { setTab('resultados'); setAdding(!adding) }}>
        <i className="fas fa-plus" aria-hidden="true" /> Incluir resultado
      </button>
    </WorkspaceHeading>
    {technician && <WorkspaceTabs label="Laboratórios e Resultados" items={tabs} selected={tab}
      onChange={(value) => { setTab(value); setAdding(false); setCorrection(undefined) }} />}
    {feedback.error && <p role="alert" className="operation-error">{feedback.error}</p>}
    {feedback.success && <p role="status" className="operation-success">{feedback.success}</p>}
    {adding && <section className="operation-panel"><h2>Registrar resultado {partner ? 'conveniado' : 'manual CETESB'}</h2>
      {technician && <nav className="operation-actions" aria-label="Origem da coleta">
        <button aria-current={!partner ? 'page' : undefined} onClick={() => setOrigin('manual')}>Manual CETESB</button>
        <button aria-current={partner ? 'page' : undefined} onClick={() => setOrigin('conveniado')}>Conveniado</button>
      </nav>}
      {laboratories.error && <p role="alert" className="operation-error">{laboratories.error}</p>}
      {partner && laboratories.rows?.length === 0 && <p>É necessário um laboratório ativo e autorizado para registrar resultados conveniados.</p>}
      <form key={origin} onSubmit={save}><fieldset className="operation-fieldset operation-grid" disabled={busy || partner && !laboratories.rows?.length}>
        <label>Código do ponto<input name="pointCode" required maxLength={64} /></label>
        <label>Data e hora da coleta<input name="collectedAt" type="datetime-local" required /></label>
        <label>Código da amostra<input name="sampleCode" required maxLength={80} /></label>
        <label>Código do laudo<input name="reportCode" required maxLength={80} /></label>
        {partner ? <label>Laboratório conveniado<select name="laboratoryId" required><option value="">Selecione</option>
          {laboratories.rows?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label> :
          <><label>Laboratório<input name="laboratoryName" required maxLength={120} /></label>
            <label>Tipo de coleta<select name="type" required><option value="">Selecione</option>
              {types.rows?.map((type) => <option key={type.code} value={type.code}>{type.name}</option>)}</select></label>
            <label>Ordem de serviço<input name="serviceOrder" required maxLength={100} /></label></>}
        <label>Parâmetro<select name="indicator" required><option value="">Selecione</option><option>ENTEROCOCOS</option><option>ECOLI</option><option>COLIFORMES</option></select></label>
        <label>Unidade padrão<select name="unit" required><option value="">Selecione</option><option>UFC/100ML</option><option>NMP/100ML</option></select></label>
        {sign()}<label>Valor do resultado<input name="value" type="number" min="0" step="any" required /></label>
        {partner && <label>Laudos PDF<input name="files" type="file" accept="application/pdf,.pdf" multiple required /></label>}
        <div className="operation-actions"><button className="primary">Registrar resultado</button></div>
      </fieldset></form>
    </section>}
    {correction && <section className="operation-panel"><h2>Corrigir {correction.sampleCode} · {correction.reportCode}</h2>
      <form key={correction.id} onSubmit={correct}><fieldset className="operation-grid operation-fieldset" disabled={busy}>
        {sign(correction.sample.qualifier)}<label>Valor corrigido<input name="value" type="number" min="0" step="any" required defaultValue={correction.sample.value} /></label>
        <label>Motivo da correção<input name="reason" required maxLength={500} /></label>
        <div className="operation-actions"><button className="primary">Registrar correção</button>
          <button type="button" onClick={() => setCorrection(undefined)}>Cancelar</button></div>
      </fieldset></form>
    </section>}
    {tab === 'resultados' && <section className="operation-panel" aria-label="Resultados registrados">
      <WorkspaceNotice title="Regras de origem e alteração">
        Resultados do AutoLab são somente para consulta. A CETESB pode corrigir registros conveniados conforme as regras do ciclo publicado.
      </WorkspaceNotice>
      <details className="workspace-filters"><summary>Filtros de resultados</summary><QueryFilters fields={monitoringFilters} onApply={results.applyFilters} /></details>
      <Listing list={results.list} empty="Nenhum resultado encontrado."
        columns={['Amostra / Ponto', 'Coleta real / Inclusão', 'Origem / Lab', 'Resultado', 'Laudo / PDFs', 'Situação', 'Ação']} render={(r) =>
        <tr key={r.id}><td><strong>{r.sampleCode}</strong><small>{r.sample.pointCode}</small></td>
          <td>{timeLabel(r.collectedAt)}<small>Incl. {timeLabel(r.enteredAt)}</small></td>
          <td><strong>{originLabel(r.origin)}</strong><small>{r.sample.laboratory}</small></td>
          <td><strong>{r.sample.qualifier}{r.sample.value} {r.sample.unit}</strong><small>{r.sample.indicator}</small></td>
          <td>{r.reportCode}<div className="operation-actions">{r.files.map((name, index) =>
            <a key={name + index} href={API + '/resultados/' + r.id + '/laudos/' + index}>{name}</a>)}
          </div></td><td><WorkspaceBadge tone={r.divergent ? 'red' : 'green'}>{r.divergent ? 'Duplicado' : r.reason ? 'Corrigido' : 'Registrado'}</WorkspaceBadge></td>
          <td>{technician && r.origin === 'CONVENIADO'
            ? <button className="workspace-link" onClick={() => setCorrection(r)}>Corrigir (CETESB)</button> : <small>Somente leitura</small>}</td>
        </tr>} />
    </section>}
    {technician && tab === 'laboratorios' && (towns.error ? <p className="operation-error" role="alert">{towns.error}</p> :
      <CatalogPanel catalog={registryCatalogs(towns.rows ?? []).find((item) => item.route === 'laboratorios')!} session={session} createLabel="Novo laboratório" />)}
    {technician && tab === 'duplicidades' && <DuplicateResults version={version} />}
  </>
}

function DuplicateResults({ version }: { version: number }) {
  const { list, applyFilters } = useFilteredPage<Duplicate>('/resultados/duplicidades', version)
  return <section className="operation-panel workspace-duplicate" aria-label="Comparação de duplicidades">
    <WorkspaceNotice title="Como a duplicidade é identificada" warning>
      São comparados ponto, amostra, coleta, laudo e parâmetro. A API indica o resultado considerado quando a regra permite resolvê-lo.
    </WorkspaceNotice>
    <details className="workspace-filters"><summary>Filtros de duplicidades</summary><QueryFilters fields={monitoringFilters} onApply={applyFilters} /></details>
    <Listing list={list} empty="Nenhuma duplicidade encontrada." columns={[]} render={() => null}
      cards={(item) => <li key={item.results[0].id} className="workspace-card">
        <h3>Ponto {item.key.pointCode} · amostra {item.key.sampleCode} · coleta {timeLabel(item.key.collectedAt)} · laudo {item.key.reportCode} · {item.key.indicator}</h3>
        {!item.selected && <p><WorkspaceBadge tone="amber">Resolução pendente de decisão técnica</WorkspaceBadge></p>}
        <div className="workspace-cards">{item.results.map((r) => <article key={r.id} className="workspace-card" data-selected={item.selected === r.id}>
          <div className="workspace-heading-row"><strong>{originLabel(r.origin)}</strong><WorkspaceBadge>Inclusão · {timeLabel(r.enteredAt)}</WorkspaceBadge></div>
          <p><strong>Laboratório</strong> {r.sample.laboratory}</p>
          <p><strong>Resultado</strong> {r.sample.qualifier}{r.sample.value} {r.sample.unit}</p>
          {item.selected === r.id ? <WorkspaceBadge tone="green">Resultado considerado</WorkspaceBadge> :
            <span className="workspace-muted">{item.selected ? 'Resultado não considerado pelo cálculo' : 'Mantido para análise'}</span>}
        </article>)}</div>
      </li>} />
  </section>
}
