import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { API, request, timeLabel, type Session } from '../../api/balneabilidade'

type Result = {
  id: string; origin: string; sample: { pointCode: string; indicator: string; qualifier: string; value: number; unit: string; laboratory: string }
  collectedAt: string; enteredAt: string; sampleCode: string; reportCode: string; files: string[]; reason?: string
}
type Duplicate = { key: { sampleCode: string; pointCode: string; indicator: string }; selected?: string; results: Result[] }
type TypeOption = { code: number; name: string }
type Laboratory = { id: string; name: string }
type Issue = { id: string; createdAt: string; number: number; stage: string; reprocess: string; message: string }
type IssueType = { code: string; stage: string; reprocess: string; description: string; note: string }

function useData<T>(route: string, version = 0) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    request<T>(route, { signal: controller.signal }).then((value) => { setData(value); setError('') }).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [route, version])
  return { data, error }
}

function Table<T>({ source, labels, row }: { source: { data?: T[]; error: string }; labels: string[]; row: (record: T) => ReactNode }) {
  if (source.error) return <p className="operation-error" role="alert">{source.error}</p>
  if (!source.data) return <p role="status">Carregando…</p>
  if (!source.data.length) return <p>Nenhum registro encontrado.</p>
  return <div className="operation-table"><table>
    <thead><tr>{labels.map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
    <tbody>{source.data.map(row)}</tbody>
  </table></div>
}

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
  const [origin, setOrigin] = useState<'manual' | 'conveniado'>(() => session.permissions.includes('BAL_OPERAR') ? 'manual' : 'conveniado')
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState({ success: '', error: '' })
  const [correction, setCorrection] = useState<Result>()
  const results = useData<Result[]>('/resultados', version)
  const laboratories = useData<Laboratory[]>('/resultados/laboratorios')
  const types = useData<TypeOption[]>('/resultados/tipos-coleta')
  const technician = session.permissions.includes('BAL_OPERAR')
  const partner = origin === 'conveniado'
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
    {feedback.error && <p role="alert" className="operation-error">{feedback.error}</p>}
    {feedback.success && <p role="status" className="operation-success">{feedback.success}</p>}
    <section className="operation-panel"><h2>Registrar resultado {partner ? 'conveniado' : 'manual CETESB'}</h2>
      {technician && <nav className="operation-actions" aria-label="Origem da coleta">
        <button aria-current={!partner ? 'page' : undefined} onClick={() => setOrigin('manual')}>Manual CETESB</button>
        <button aria-current={partner ? 'page' : undefined} onClick={() => setOrigin('conveniado')}>Conveniado</button>
      </nav>}
      {laboratories.error && <p role="alert" className="operation-error">{laboratories.error}</p>}
      {partner && laboratories.data?.length === 0 && <p>É necessário um laboratório ativo e autorizado para registrar resultados conveniados.</p>}
      <form key={origin} onSubmit={save}><fieldset className="operation-fieldset operation-grid" disabled={busy || partner && !laboratories.data?.length}>
        <label>Código do ponto<input name="pointCode" required maxLength={64} /></label>
        <label>Data e hora da coleta<input name="collectedAt" type="datetime-local" required /></label>
        <label>Código da amostra<input name="sampleCode" required maxLength={80} /></label>
        <label>Código do laudo<input name="reportCode" required maxLength={80} /></label>
        {partner ? <label>Laboratório conveniado<select name="laboratoryId" required><option value="">Selecione</option>
          {laboratories.data?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label> :
          <><label>Laboratório<input name="laboratoryName" required maxLength={120} /></label>
            <label>Tipo de coleta<select name="type" required><option value="">Selecione</option>
              {types.data?.map((type) => <option key={type.code} value={type.code}>{type.name}</option>)}</select></label>
            <label>Ordem de serviço<input name="serviceOrder" required maxLength={100} /></label></>}
        <label>Parâmetro<select name="indicator" required><option value="">Selecione</option><option>ENTEROCOCOS</option><option>ECOLI</option><option>COLIFORMES</option></select></label>
        <label>Unidade padrão<select name="unit" required><option value="">Selecione</option><option>UFC/100ML</option><option>NMP/100ML</option></select></label>
        {sign()}<label>Valor do resultado<input name="value" type="number" min="0" step="any" required /></label>
        {partner && <label>Laudos PDF<input name="files" type="file" accept="application/pdf,.pdf" multiple required /></label>}
        <div className="operation-actions"><button className="primary">Registrar resultado</button></div>
      </fieldset></form>
    </section>
    {correction && <section className="operation-panel"><h2>Corrigir {correction.sampleCode} · {correction.reportCode}</h2>
      <form key={correction.id} onSubmit={correct}><fieldset className="operation-grid operation-fieldset" disabled={busy}>
        {sign(correction.sample.qualifier)}<label>Valor corrigido<input name="value" type="number" min="0" step="any" required defaultValue={correction.sample.value} /></label>
        <label>Motivo da correção<input name="reason" required maxLength={500} /></label>
        <div className="operation-actions"><button className="primary">Registrar correção</button>
          <button type="button" onClick={() => setCorrection(undefined)}>Cancelar</button></div>
      </fieldset></form>
    </section>}
    <section className="operation-panel"><h2>Resultados registrados</h2>
      <Table source={results} labels={['Amostra e laudo', 'Ponto', 'Coleta', 'Laboratório e origem', 'Resultado', 'Ações']} row={(r) =>
        <tr key={r.id}><td>{r.sampleCode} · {r.reportCode}</td><td>{r.sample.pointCode}</td><td>{timeLabel(r.collectedAt)}</td>
          <td>{r.sample.laboratory} · {r.origin}</td><td>{r.sample.indicator} {r.sample.qualifier}{r.sample.value} {r.sample.unit}</td>
          <td><div className="operation-actions">{r.files.map((name, index) =>
            <a key={name + index} href={API + '/resultados/' + r.id + '/laudos/' + index}>{name}</a>)}
            {technician && r.origin === 'CONVENIADO' && <button onClick={() => setCorrection(r)}>Corrigir</button>}</div></td></tr>} />
    </section>
    {technician && <DuplicateResults version={version} />}
  </>
}

function DuplicateResults({ version }: { version: number }) {
  const duplicates = useData<Duplicate[]>('/resultados/duplicidades', version)
  return <section className="operation-panel"><h2>Comparação de duplicidades</h2>
    <Table source={duplicates} labels={['Amostra', 'Ponto', 'Parâmetro', 'Comparação']} row={(item) =>
      <tr key={item.results[0].id}><td>{item.key.sampleCode}</td><td>{item.key.pointCode}</td><td>{item.key.indicator}</td>
        <td><ul>{item.results.map((r) => <li key={r.id}>{r.origin} · {r.sample.qualifier}{r.sample.value} {r.sample.unit} · {timeLabel(r.enteredAt)}
          {item.selected === r.id && ' · Resultado considerado'}</li>)}</ul>
          {!item.selected && <strong>Resolução pendente de decisão técnica</strong>}</td></tr>} />
  </section>
}

export function ImportReferences() {
  const [view, setView] = useState('catalogo')
  const catalog = useData<IssueType[]>('/importacao/catalogo')
  const errors = useData<Issue[]>('/importacao/inconsistencias')
  const types = useData<TypeOption[]>('/resultados/tipos-coleta')
  return <section className="operation-panel">
    <nav className="operation-actions" aria-label="Consultas de importação">
      {[['catalogo', 'Catálogo de inconsistências'], ['ocorrencias', 'Inconsistências dos lotes'], ['coleta', 'Tipos de coleta AutoLab']].map(([id, label]) =>
        <button key={id} aria-current={id === view ? 'page' : undefined} onClick={() => setView(id)}>{label}</button>)}</nav>
    {view === 'catalogo' && <Table source={catalog} labels={['Código', 'Etapa', 'Descrição', 'Reprocessamento', 'Observação']} row={(r) =>
      <tr key={r.code}><td>{r.code}</td><td>{r.stage}</td><td>{r.description}</td><td>{r.reprocess}</td><td>{r.note}</td></tr>} />}
    {view === 'ocorrencias' && <Table source={errors} labels={['Lote', 'Data', 'Etapa', 'Ocorrência', 'Reprocessamento']} row={(r) =>
      <tr key={r.id + r.number}><td>{r.id}</td><td>{timeLabel(r.createdAt)}</td><td>{r.stage}</td><td>{r.message}</td><td>{r.reprocess}</td></tr>} />}
    {view === 'coleta' && <Table source={types} labels={['Código', 'Descrição']} row={(r) => <tr key={r.code}><td>{r.code}</td><td>{r.name}</td></tr>} />}
  </section>
}
