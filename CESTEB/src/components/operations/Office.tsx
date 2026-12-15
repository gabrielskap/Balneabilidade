import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  dateLabel, priorSunday, request, timeLabel, today, type Annual, type Audit, type Batch, type BatchDetail, type Bulletin, type BulletinPeriod, type BulletinSummary,
  type Checklist, type Flag, type Page, type Permission, type Session,
} from '../../api/balneabilidade'
import StatusTag from '../common/StatusTag'
import { Contacts, Criteria, MonitoringPoints, Registries } from './Registry'
import { ImportReferences, LaboratoryResults } from './ResultViews'

const VIEWS: { name: string; icon: string; permission: Permission }[] = [
  { name: 'Pontos de monitoramento', icon: 'map-marker-alt', permission: 'BAL_OPERAR' },
  { name: 'Importação de resultados', icon: 'vial', permission: 'BAL_IMPORTAR' },
  { name: 'Boletins e publicação', icon: 'newspaper', permission: 'BAL_OPERAR' },
  { name: 'Bandeiras', icon: 'flag', permission: 'BAL_SINALIZAR' },
  { name: 'Consolidado anual', icon: 'chart-bar', permission: 'BAL_OPERAR' },
  { name: 'Auditoria', icon: 'shield-alt', permission: 'BAL_OPERAR' },
  { name: 'Cadastros', icon: 'address-book', permission: 'BAL_OPERAR' },
  { name: 'Padrões, critérios e conversões', icon: 'sliders-h', permission: 'BAL_OPERAR' },
  { name: 'Destinatários de boletins', icon: 'envelope', permission: 'BAL_OPERAR' },
  { name: 'Resultados laboratoriais', icon: 'flask', permission: 'BAL_IMPORTAR' },
  { name: 'Consultas de importação', icon: 'clipboard-list', permission: 'BAL_OPERAR' },
  { name: 'Avisos operacionais', icon: 'bell', permission: 'BAL_OPERAR' },
]

type Run = (action: () => Promise<unknown>, success: string) => Promise<void>
type PanelProps = { session: Session; revision: number; run: Run }

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="operation-panel"><h2>{title}</h2>{children}</section>
}

function usePage<T>(path: string, revision: number) {
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Page<T>>()
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    const separator = path.includes('?') ? '&' : '?'
    request<Page<T>>(path + separator + 'page=' + page, { signal: controller.signal }).then((value) => {
      setData(value)
      setError('')
    }).catch((err: Error) => {
      if (!controller.signal.aborted) { setData(undefined); setError(err.message) }
    })
    return () => controller.abort()
  }, [path, page, revision])
  return { data, page, setPage, error }
}

function Listing<T>({ list, columns, render, empty }: {
  list: ReturnType<typeof usePage<T>>; columns: string[]; render: (item: T) => ReactNode; empty: string
}) {
  if (list.error) return <p role="alert" className="operation-error">{list.error}</p>
  if (!list.data) return <p role="status">Carregando…</p>
  return <>
    {list.data.items.length > 0 ? <div className="operation-table"><table>
      <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{list.data.items.map(render)}</tbody>
    </table></div> : <p>{empty}</p>}
    {(list.page > 1 || list.data.hasNext) && <nav className="operation-actions" aria-label="Paginação">
      <button type="button" disabled={list.page === 1} onClick={() => list.setPage(list.page - 1)}>Anterior</button>
      <span>Página {list.page}</span>
      <button type="button" disabled={!list.data.hasNext} onClick={() => list.setPage(list.page + 1)}>Próxima</button>
    </nav>}
  </>
}

const CSV_HEADER = 'amostra;ponto;data;indicador;resultado;unidade;laboratorio'
const csvExample = CSV_HEADER + '\nLAB-001;ST-001;2026-12-09;ENTEROCOCOS;35;UFC/100ML;Laboratório de teste'
const autoLabExample = JSON.stringify([{
  externalId: 'EXEMPLO-001', infoAguasNumber: 12345, sampleCode: 'AM-001', reportCode: 'LAUDO-001',
  collectedAt: '2026-12-09T09:15:00-03:00', enteredAt: '2026-12-10T10:00:00-03:00', laboratory: 'Laboratório de teste',
  indicator: 'ENTEROCOCOS', unit: 'UFC/100ML', sign: '=', value: 35, collectionType: 0, referenceSunday: null,
}], null, 2)

function Imports({ session, revision, run }: PanelProps) {
  const list = usePage<Batch>('/lotes', revision)
  const [csv, setCsv] = useState('')
  const [fileError, setFileError] = useState('')
  const [batchDetail, setBatchDetail] = useState<BatchDetail>()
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
    <Panel title="Enviar resultados para validação">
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
    </Panel>
    {canReview && <Panel title="Carga local de arquivo AutoLab">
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
    <Panel title="Lotes recebidos">
      <Listing list={list} columns={['Recebido em', 'Origem', 'Resultados', 'Situação', 'Revisão']} empty="Nenhum lote recebido."
        render={(batch) => <tr key={batch.id}>
          <td>{timeLabel(batch.createdAt)}</td><td>{batch.createdBy}</td><td>{batch.count}</td>
          <td>{batch.status}{batch.issues.length > 0 && <details><summary>{batch.issues.length} inconsistência(s)</summary>
            <ul>{batch.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul></details>}</td>
          <td><div className="operation-actions">
            <button type="button" onClick={() => void run(async () => {
              setBatchDetail(await request<BatchDetail>('/lotes/' + batch.id))
            }, '')}>Conferir</button>
          </div></td></tr>} />
    </Panel>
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

const bulletinStatus: Record<string, string> = {
  EM_REVISAO: 'Em revisão', APROVADO: 'Aprovado', PUBLICADO: 'Publicado', DESCARTADO: 'Descartado', SUBSTITUIDO: 'Substituído',
  REEMITIDO: 'Reemitido', EM_CORRECAO: 'Correção solicitada',
}
const bulletinTypes: Record<string, string> = { SEMANAL: 'Semanal', EMERGENCIAL: 'Emergencial', CONVENIADO: 'Município Conveniado' }
const checklistFields: Record<keyof Checklist, string> = {
  samplesChecked: 'Amostras e ocorrências conferidas',
  classificationsChecked: 'Classificações e memória de cálculo revisadas',
  readyForPortal: 'Pontos e período conferidos para publicação',
}
const emptyChecklist: Checklist = { samplesChecked: false, classificationsChecked: false, readyForPortal: false }

function Bulletins({ session, revision, run }: PanelProps) {
  const [end, setEnd] = useState(priorSunday)
  const [kind, setKind] = useState('SEMANAL')
  const [town, setTown] = useState('')
  const [towns, setTowns] = useState<{ id: number; name: string; active: boolean; partner: boolean }[]>([])
  const [selected, setSelected] = useState<Bulletin>()
  const [checklist, setChecklist] = useState<Checklist>(emptyChecklist)
  const [revises, setRevises] = useState<BulletinSummary>()
  const [reason, setReason] = useState('')
  const [occurPoint, setOccurPoint] = useState('')
  const [occurReason, setOccurReason] = useState('')
  const [prep, setPrep] = useState<{ date: string; rows: { code: string; beach: string; municipality: string; frequency: string; sampleCount: number;
    previouslyPublished: boolean; newPoint: boolean; unconditionallyUnsuitable?: { reason?: string; start: string; end?: string } }[] }>()
  const [periods, setPeriods] = useState<Record<string, BulletinPeriod>>({})
  const list = usePage<BulletinSummary>('/boletins', revision)
  const csrf = session.csrfToken
  const canPublish = session.permissions.includes('BAL_PUBLICAR')
  useEffect(() => {
    const controller = new AbortController()
    request<typeof towns>('/cadastros/municipios', { signal: controller.signal }).then(setTowns).catch(() => {})
    return () => controller.abort()
  }, [])
  function generate(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const intervals = Object.fromEntries(Object.entries(periods).filter(([, period]) => period.start && period.end))
      setSelected(await request<Bulletin>('/boletins', { method: 'POST', data: {
        end, type: kind, municipalityId: town ? Number(town) : null,
        revises: revises?.status === 'PUBLICADO' ? revises.id : undefined, draftId: revises && revises.status !== 'PUBLICADO' ? revises.id : undefined,
        reason, ...intervals,
      }, csrf }))
      setChecklist(emptyChecklist)
      setRevises(undefined)
      setReason('')
      list.setPage(1)
    }, 'Boletim gerado. Revise a classificação e a memória de cálculo.')
  }
  function transition(action: 'aprovar' | 'descartar' | 'publicar') {
    if (!selected) return
    const id = selected.id
    const publishing = action === 'publicar'
    void run(async () => {
      setSelected(await request<Bulletin>('/boletins/' + id + (publishing ? '/publicacao' : '/revisao'),
        { method: 'POST', csrf, data: publishing ? undefined : { approve: action === 'aprovar', checklist } }))
    }, publishing ? 'Boletim publicado no portal.' : action === 'aprovar' ? 'Revisão aprovada.' : 'Rascunho descartado.')
  }
  return <>
    <Panel title={revises ? 'Reemitir ' + revises.code : 'Gerar boletim'}>
      <form className="operation-grid" onSubmit={generate}>
        <label>Tipo de boletim<select disabled={!!revises} value={kind} onChange={(e) => {
          setKind(e.target.value); setEnd(e.target.value === 'EMERGENCIAL' ? today() : priorSunday()); setPeriods({})
        }}>{Object.entries(bulletinTypes).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>
        {kind === 'CONVENIADO' && <label>Município conveniado<select disabled={!!revises} required value={town} onChange={(e) => setTown(e.target.value)}>
          <option value="">Selecione</option>{towns.filter((m) => m.active && m.partner).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select></label>}
        <label>Data final da janela de coleta<input type="date" required max={today()} value={end}
          readOnly={!!revises} onChange={(e) => { setEnd(e.target.value); setPrep(undefined) }} /></label>
        <label>{revises ? 'Justificativa da reemissão' : 'Motivo da geração'}<input required={revises?.status === 'PUBLICADO'} maxLength={240} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        <details className="operation-wide">
          <summary>Períodos por origem de coleta</summary>
          <div className="operation-grid">{Object.entries({ ownPeriod: 'Próprio', partnerPeriod: 'Conveniado', intensivePeriod: 'Intensificado' }).map(([key, label]) =>
            <fieldset key={key}><legend>{label}</legend>{(['start', 'end'] as const).map((field) =>
              <label key={field}>{field === 'start' ? 'Início' : 'Fim'}<input type="date" max={end} value={periods[key]?.[field] ?? ''}
                required={!!periods[key]?.[field === 'start' ? 'end' : 'start']} onChange={(e) => {
                  const value = e.target.value
                  setPeriods((p) => ({ ...p, [key]: { ...(p[key] ?? { start: '', end: '' }), [field]: value } }))
                }} /></label>)}</fieldset>)}</div>
        </details>
        <div className="operation-actions"><button className="primary">{revises ? 'Gerar nova versão' : 'Calcular e gerar'}</button>
          {revises && <button type="button" onClick={() => { setRevises(undefined); setReason('') }}>Cancelar reemissão</button>}</div>
      </form>
      <details className="operation-details">
        <summary>Registrar ocorrência sanitária na data selecionada</summary>
        <form className="operation-grid" onSubmit={(event) => {
          event.preventDefault()
          void run(async () => {
            await request('/ocorrencias', { method: 'PUT', data: { pointCode: occurPoint.trim().toUpperCase(), end, reason: occurReason }, csrf })
            setOccurPoint(''); setOccurReason('')
          }, 'Ocorrência registrada para os próximos cálculos deste período.')
        }}>
          <label>Código do ponto<input required value={occurPoint} maxLength={40} onChange={(e) => setOccurPoint(e.target.value)} /></label>
          <label>Motivo para classificação imprópria<input required value={occurReason} maxLength={240} onChange={(e) => setOccurReason(e.target.value)} /></label>
          <button>Registrar ocorrência</button>
        </form>
      </details>
    </Panel>
    <Panel title="Preparação do boletim">
      <button onClick={() => void run(async () => setPrep({ date: end, rows: await request('/boletins/preparacao?referencia=' + end) }), '')}
        disabled={!end}>Conferir pontos novos e incondicionalmente impróprios</button>
      {prep && (prep.rows.length === 0 ? <p>Nenhum ponto encontrado para a referência de {dateLabel(prep.date)}.</p> :
        <div className="operation-table"><table><thead><tr>
          {['Ponto', 'Periodicidade', 'Coletas', 'Publicação anterior', 'Condição e vigência'].map((label) => <th key={label} scope="col">{label}</th>)}
        </tr></thead><tbody>{prep.rows.map((row) => <tr key={row.code}><td>{row.code} · {row.beach} · {row.municipality}</td>
          <td>{row.frequency}</td><td>{row.sampleCount}</td><td>{row.previouslyPublished ? 'Sim' : 'Não'}</td>
          <td>{row.newPoint && 'Ponto novo'}{row.unconditionallyUnsuitable && <div>Incondicionalmente Impróprio · {dateLabel(row.unconditionallyUnsuitable.start)}
            {row.unconditionallyUnsuitable.end && ' a ' + dateLabel(row.unconditionallyUnsuitable.end)} · {row.unconditionallyUnsuitable.reason}
          </div>}</td></tr>)}</tbody></table></div>)}
    </Panel>
    <Panel title="Boletins">
      <Listing list={list} columns={['Boletim', 'Data de referência', 'Versão', 'Situação', 'Ações']} empty="Nenhum boletim gerado."
        render={(b) => <tr key={b.id}><td>{b.code}</td><td>{dateLabel(b.end)}</td><td>{b.revision}</td><td>{bulletinStatus[b.status] ?? b.status}</td>
          <td><div className="operation-actions">
            <button onClick={() => void run(async () => {
              const bulletin = await request<Bulletin>('/boletins/' + b.id)
              setSelected(bulletin)
              setChecklist(bulletin.checklist ?? emptyChecklist)
            }, '')}>Conferir</button>
            {['PUBLICADO', 'EM_REVISAO', 'APROVADO', 'EM_CORRECAO'].includes(b.status) && <button onClick={() => {
              setRevises(b); setEnd(b.end); setKind(b.type ?? 'SEMANAL'); setTown(String(b.municipalityId ?? '')); setPeriods({})
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}>Reemitir</button>}
          </div></td></tr>} />
    </Panel>
    {selected && <Panel title={selected.code + ' · Versão ' + selected.revision}>
      <p>{bulletinTypes[selected.type ?? 'SEMANAL']}{selected.generatedBy && ' · Solicitante ' + selected.generatedBy}</p>
      <ul>{[
        ['Próprio', selected.ownPeriod], ['Conveniado', selected.partnerPeriod], ['Intensificado', selected.intensivePeriod],
      ].map(([label, period]) => typeof period === 'object' && <li key={String(label)}>{String(label)} · {dateLabel(period.start)} a {dateLabel(period.end)}</li>)}</ul>
      <div className="operation-actions">
        <span>{bulletinStatus[selected.status]}</span>
        {selected.status === 'EM_REVISAO' && <button className="primary" disabled={!Object.values(checklist).every(Boolean)}
          onClick={() => transition('aprovar')}>Aprovar revisão</button>}
        {selected.status === 'APROVADO' && canPublish && <button className="primary" onClick={() => transition('publicar')}>Publicar no portal</button>}
        {['EM_REVISAO', 'APROVADO', 'EM_CORRECAO'].includes(selected.status) && <button onClick={() => transition('descartar')}>Descartar</button>}
      </div>
      {selected.reviewNote && <p>Orientação de correção · {selected.reviewNote}</p>}
      {selected.status === 'EM_REVISAO' && <fieldset className="operation-details operation-checks">
        <legend>Checklist de publicação</legend>
        {(Object.keys(checklistFields) as (keyof Checklist)[]).map((key) => <label key={key}>
          <input type="checkbox" checked={checklist[key]} onChange={(e) => setChecklist({ ...checklist, [key]: e.target.checked })} />
          {checklistFields[key]}
        </label>)}
      </fieldset>}
      {selected.status === 'EM_REVISAO' && <details className="operation-details"><summary>Encaminhar para correção na origem</summary>
        <form key={selected.id} className="operation-actions" onSubmit={(e) => {
          e.preventDefault()
          const note = new FormData(e.currentTarget).get('note')
          void run(async () => setSelected(await request('/boletins/' + selected.id + '/encaminhamento',
            { method: 'POST', csrf, data: { note } })), 'Versão encaminhada para correção e bloqueada para publicação.')
        }}>
          <label>Orientação de correção<input name="note" required maxLength={500} /></label>
          <button>Registrar encaminhamento</button>
        </form>
      </details>}
      <div className="operation-table"><table>
        <thead><tr><th>Ponto</th><th>Classificação</th><th>Memória de cálculo</th><th>Série mensal</th></tr></thead>
        <tbody>{selected.points.map(({ point, classification, inheritedFrom, sourceMark, calculatedPeriod, fiveSamples }) => <tr key={point.code}>
          <td>{point.code} · {point.beach} {sourceMark}<small className="block">{point.registration?.frequency ?? 'SEMANAL'}</small></td><td>{classification.status === 'INDETERMINADA' ? 'Sem classificação' :
            <StatusTag status={classification.status === 'PROPRIA' ? 'propria' : 'impropria'} />}
            {classification.category && <div>{classification.category}</div>}</td>
          <td><details><summary>{classification.reason}</summary>
            {inheritedFrom && <p>Classificação preservada do boletim publicado anterior.</p>}
            {!!classification.criteria?.length && <p>Critérios aplicados · {classification.criteria.join(' · ')}</p>}
            {point.registration?.frequency !== 'MENSAL' && !inheritedFrom && <ul>{[4, 3, 2, 1, 0].map((week) => {
              const intervalEnd = new Date((calculatedPeriod?.end ?? selected.ownPeriod?.end ?? selected.end) + 'T12:00:00Z')
              intervalEnd.setUTCDate(intervalEnd.getUTCDate() - week * 7)
              const intervalStart = new Date(intervalEnd)
              intervalStart.setUTCDate(intervalStart.getUTCDate() - 6)
              const start = intervalStart.toISOString().slice(0, 10)
              const end = intervalEnd.toISOString().slice(0, 10)
              const count = classification.evidence.filter((r) => r.collectedOn >= start && r.collectedOn <= end).length
              return <li key={week}>{dateLabel(start)} a {dateLabel(end)} · {count ? count + ' resultado(s)' : 'Sem coleta'}</li>
            })}</ul>}
            {classification.evidence.length === 0 ? <p>Sem resultados aprovados para a janela.</p> :
              <ul>{classification.evidence.map((r) => <li key={r.id}>
                {dateLabel(r.collectedOn)} · {r.indicator} · {r.qualifier}{r.value} {r.unit} · {r.id}
                {r.referenceSunday && ' · Domingo informado ' + dateLabel(r.referenceSunday)}
              </li>)}</ul>}</details></td>
          <td>{point.registration?.frequency === 'MENSAL' &&
            <details><summary>Últimas cinco datas de coleta</summary>
              {fiveSamples?.length ? <ul>{fiveSamples.map((sample) => <li key={sample.id}>
                {dateLabel(sample.collectedOn)} · {sample.indicator} · {sample.qualifier}{sample.value} {sample.unit}
              </li>)}</ul> : <p>Sem coletas registradas.</p>}
            </details>}
          </td>
        </tr>)}</tbody>
      </table></div>
    </Panel>}
  </>
}

function FlagRow({ flag, run, session }: { flag: Flag; run: Run; session: Session }) {
  const [value, setValue] = useState(flag.installed || '')
  return <tr>
    <td>{flag.pointCode}</td><td>{flag.expected}</td>
    <td>{flag.installed ?? 'Sem confirmação'}{flag.installed && flag.installed !== flag.expected && <strong> · Divergência</strong>}</td>
    <td><form className="operation-actions" onSubmit={(e) => {
      e.preventDefault()
      void run(() => request('/bandeiras/' + encodeURIComponent(flag.pointCode),
        { method: 'PUT', data: { installed: value }, csrf: session.csrfToken }), 'Bandeira em campo registrada.')
    }}>
      <select required aria-label={'Bandeira instalada em ' + flag.pointCode} value={value} onChange={(e) => setValue(e.target.value)}>
        <option value="">Selecione</option><option value="VERDE">Verde</option><option value="VERMELHA">Vermelha</option><option value="SEM_BANDEIRA">Sem bandeira</option>
      </select><button>Registrar</button>
    </form></td>
  </tr>
}

function Flags({ session, revision, run }: PanelProps) {
  const list = usePage<Flag>('/bandeiras', revision)
  return <Panel title="Sinalização do boletim vigente">
    <Listing list={list} columns={['Ponto', 'Bandeira prevista', 'Bandeira em campo', 'Atualização']} empty="Nenhuma bandeira prevista no boletim vigente."
      render={(flag) => <FlagRow key={flag.pointCode + (flag.updatedAt ?? '')} flag={flag} run={run} session={session} />} />
  </Panel>
}

function AnnualReport({ run }: PanelProps) {
  const currentYear = Number(today().slice(0, 4))
  const [year, setYear] = useState(currentYear)
  const [results, setResults] = useState<Annual[]>()
  const [simulation, setSimulation] = useState<AnnualSimulation[]>()
  return <Panel title="Percentil 95 de enterococos">
    <form className="operation-actions" onSubmit={(e) => {
      e.preventDefault()
      void run(async () => {
        const [annual, preview] = await Promise.all([
          request<Annual[]>('/consolidado/' + year),
          request<AnnualSimulation[]>('/consolidado/' + year + '/simulacao'),
        ])
        setResults(annual)
        setSimulation(preview)
      }, '')
    }}>
      <label>Ano<input type="number" required min={1900} max={currentYear} value={year || ''} onChange={(e) => setYear(e.target.valueAsNumber)} /></label>
      <button className="primary">Consultar ano</button>
    </form>
    <p>Categoria microbiológica de referência da OMS. Séries com qualificadores aguardam revisão.</p>
    {results && (results.length > 0 ? <div className="operation-table"><table>
      <thead><tr><th>Ponto</th><th>Amostras</th><th>P95 por 100 mL</th><th>Categoria</th></tr></thead>
      <tbody>{results.map((row) => <tr key={row.pointCode}><td>{row.pointCode}</td><td>{row.sampleCount}</td>
        <td>{row.percentile95?.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) ?? '—'}</td><td>{row.grade ?? '—'}</td></tr>)}</tbody>
    </table></div> : <p>Nenhum ponto cadastrado.</p>)}
    {simulation && <section className="operation-details">
      <h3>Simulação técnica de critérios cadastrados</h3>
      <p>Os resultados indicam quais regras vigentes correspondem aos dados. A simulação aguarda homologação e fica disponível para conferência interna.</p>
      {simulation.some((point) => point.who.length || point.annual.length) ? <div className="operation-table"><table>
        <thead><tr><th>Ponto</th><th>Tipo</th><th>Critério</th><th>Indicador calculado</th><th>Faixa</th></tr></thead>
        <tbody>{simulation.flatMap((point) => [
          ...point.who.map((rule) => ({ ...rule, kind: 'OMS' })),
          ...point.annual.map((rule) => ({ ...rule, kind: point.frequency === 'MENSAL' ? 'Anual mensal' : 'Anual semanal' })),
        ].map((rule) => <tr key={point.pointCode + rule.ruleId}><td>{point.pointCode}</td><td>{rule.kind}</td>
          <td>{rule.description} · {rule.grade}</td>
          <td>{rule.metric === null ? '—' : rule.metric.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) +
            (rule.kind === 'OMS' ? ' ' + (rule.unit ?? '') : '%')}
            {rule.numerator !== null && ' (' + rule.numerator + '/' + rule.denominator + ')'}</td>
          <td>{rule.matches === null ? rule.note : rule.matches ? 'Corresponde' : 'Fora da faixa'}</td></tr>))}</tbody>
      </table></div> : <p>Nenhum critério aplicável à data de referência.</p>}
    </section>}
  </Panel>
}

type SimulatedRule = { ruleId: string; description: string; grade: string; unit: string | null; metric: number | null
  numerator: number | null; denominator: number | null; matches: boolean | null; note: string | null }
type AnnualSimulation = { pointCode: string; frequency: string; who: SimulatedRule[]; annual: SimulatedRule[] }

function Audits({ revision }: PanelProps) {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const list = usePage<Audit>('/auditoria?' + new URLSearchParams(filters), revision)
  return <Panel title="Histórico de operações">
    <HistoryFilters fields={{ usuario: 'Usuário', funcionalidade: 'Funcionalidade', acao: 'Ação' }} onApply={(value) => { setFilters(value); list.setPage(1) }} />
    <Listing list={list} columns={['Data', 'Usuário', 'Funcionalidade', 'Ação', 'Entidade', 'Integração', 'Alterações']} empty="Nenhuma operação registrada."
      render={(a) => <tr key={a.id}><td>{timeLabel(a.at)}</td><td>{a.user}</td><td>{a.function ?? '—'}</td><td>{a.action}</td><td>{a.entity}</td>
        <td>{a.integrationResult ?? '—'}</td>
        <td>{(a.before || a.after) && <details><summary>Ver detalhes</summary>
          {a.before && <><strong>Antes</strong><pre>{a.before}</pre></>}
          {a.after && <><strong>Depois</strong><pre>{a.after}</pre></>}</details>}</td></tr>} />
  </Panel>
}

function HistoryFilters({ fields, onApply }: { fields: Record<string, string>; onApply: (value: Record<string, string>) => void }) {
  return <form className="operation-grid" onSubmit={(e) => {
    e.preventDefault()
    const data = Object.fromEntries([...new FormData(e.currentTarget)].filter(([, value]) => value).map(([key, value]) =>
      [key, key === 'de' || key === 'ate' ? new Date(String(value)).toISOString() : String(value)]))
    onApply(data)
  }}>
    {Object.entries(fields).map(([key, label]) => <label key={key}>{label}<input name={key} /></label>)}
    <label>Data e hora inicial<input name="de" type="datetime-local" /></label>
    <label>Data e hora final<input name="ate" type="datetime-local" /></label>
    <div className="operation-actions"><button>Pesquisar</button><button type="reset" onClick={() => onApply({})}>Limpar</button></div>
  </form>
}

function Notices({ revision }: PanelProps) {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const list = usePage<{ id: string; at: string; subject: string; message: string; entity: string }>('/avisos?' + new URLSearchParams(filters), revision)
  return <Panel title="Avisos do ciclo">
    <HistoryFilters fields={{ assunto: 'Assunto ou tipo' }} onApply={(value) => { setFilters(value); list.setPage(1) }} />
    <Listing list={list} columns={['Data e hora', 'Assunto', 'Mensagem', 'Referência']} empty="Nenhum aviso encontrado."
      render={(notice) => <tr key={notice.id}><td>{timeLabel(notice.at)}</td><td>{notice.subject}</td><td>{notice.message}</td><td>{notice.entity}</td></tr>} />
  </Panel>
}

const panels = [MonitoringPoints, Imports, Bulletins, Flags, AnnualReport, Audits, Registries, Criteria, Contacts, LaboratoryResults, ImportReferences, Notices]

export default function Office({ session }: { session: Session }) {
  const [active, setActive] = useState(() => VIEWS.findIndex((view) => session.permissions.includes(view.permission)))
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<{ busy: boolean; error?: string; success?: string }>({ busy: false })
  const PanelContent = panels[active]
  const run: Run = async (action, success) => {
    setState({ busy: true })
    try {
      await action()
      if (success) setRevision((version) => version + 1)
      setState({ busy: false, success })
    } catch (error) {
      setState({ busy: false, error: error instanceof Error ? error.message : 'Não foi possível concluir a operação.' })
    }
  }
  if (!PanelContent) return <p role="alert">Seu perfil não possui acesso às funções operacionais.</p>
  return <div className="operation-office">
    <aside aria-label="Funcionalidades da área restrita">
      <h2>Balneabilidade</h2>
      <nav>{VIEWS.map((view, index) => session.permissions.includes(view.permission) && (
        <button key={view.name} aria-current={active === index ? 'page' : undefined} onClick={() => {
          setActive(index); setState({ busy: false })
        }}><i className={'fas fa-' + view.icon} aria-hidden="true" /> {view.name}</button>
      ))}</nav>
    </aside>
    <div className="operation-stack">
      <h1>{VIEWS[active].name}</h1>
      {state.error && <p className="operation-error" role="alert">{state.error}</p>}
      {state.success && <p className="operation-success" role="status">{state.success}</p>}
      <fieldset disabled={state.busy} className="operation-stack operation-fieldset" aria-busy={state.busy}>
        <legend className="sr-only">{VIEWS[active].name}</legend>
        <PanelContent session={session} revision={revision} run={run} />
      </fieldset>
    </div>
  </div>
}
