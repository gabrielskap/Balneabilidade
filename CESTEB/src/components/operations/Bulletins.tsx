import { useState, type FormEvent } from 'react'
import { dateLabel, priorSunday, request, today, type Bulletin, type BulletinPeriod, type BulletinSummary, type Checklist } from '../../api/balneabilidade'
import StatusTag from '../common/StatusTag'
import { Listing, Panel, type PanelProps } from './Panels'
import QueryFilters from './QueryFilters'
import { monitoringFilters } from './queryFields'
import { useFilteredPage, useOptions, usePage } from './useRows'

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
type PreparationPoint = {
  code: string; beach: string; municipality: string; frequency: string; sampleCount: number
  previouslyPublished: boolean; newPoint: boolean; unconditionallyUnsuitable?: { reason?: string; start: string; end?: string }
}

export function Bulletins({ session, revision, run }: PanelProps) {
  const [end, setEnd] = useState(priorSunday)
  const [kind, setKind] = useState('SEMANAL')
  const [town, setTown] = useState('')
  const { rows: towns = [], error: townsError } = useOptions<{ id: number; name: string; active: boolean; partner: boolean }>('/cadastros/municipios')
  const [selected, setSelected] = useState<Bulletin>()
  const [checklist, setChecklist] = useState<Checklist>(emptyChecklist)
  const [revises, setRevises] = useState<BulletinSummary>()
  const [reason, setReason] = useState('')
  const [occurPoint, setOccurPoint] = useState('')
  const [occurReason, setOccurReason] = useState('')
  const [preparationDate, setPreparationDate] = useState<string>()
  const [periods, setPeriods] = useState<Record<string, BulletinPeriod>>({})
  const { list, applyFilters } = useFilteredPage<BulletinSummary>('/boletins', revision)
  const preparation = usePage<PreparationPoint>(preparationDate ? '/boletins/preparacao?referencia=' + preparationDate : null, revision)
  const csrf = session.csrfToken
  const canPublish = session.permissions.includes('BAL_PUBLICAR')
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
          setKind(e.target.value); setEnd(e.target.value === 'EMERGENCIAL' ? today() : priorSunday()); setPeriods({}); setPreparationDate(undefined)
        }}>{Object.entries(bulletinTypes).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>
        {kind === 'CONVENIADO' && <label>Município conveniado<select disabled={!!revises} required value={town} onChange={(e) => setTown(e.target.value)}>
          <option value="">Selecione</option>{towns.filter((m) => m.active && m.partner).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select></label>}
        {kind === 'CONVENIADO' && townsError && <p role="alert" className="operation-error">{townsError}</p>}
        <label>Data final da janela de coleta<input type="date" required max={today()} value={end}
          readOnly={!!revises} onChange={(e) => { setEnd(e.target.value); setPreparationDate(undefined) }} /></label>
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
      <button type="button" onClick={() => { preparation.setPage(1); setPreparationDate(end) }}
        disabled={!end}>Conferir pontos novos e incondicionalmente impróprios</button>
      {preparationDate && <Listing list={preparation} empty={'Nenhum ponto encontrado para a referência de ' + dateLabel(preparationDate) + '.'}
        columns={['Ponto', 'Periodicidade', 'Coletas', 'Publicação anterior', 'Condição e vigência']}
        render={(row) => <tr key={row.code}><td>{row.code} · {row.beach} · {row.municipality}</td>
          <td>{row.frequency}</td><td>{row.sampleCount}</td><td>{row.previouslyPublished ? 'Sim' : 'Não'}</td>
          <td>{row.newPoint && 'Ponto novo'}{row.unconditionallyUnsuitable && <div>Incondicionalmente Impróprio · {dateLabel(row.unconditionallyUnsuitable.start)}
            {row.unconditionallyUnsuitable.end && ' a ' + dateLabel(row.unconditionallyUnsuitable.end)} · {row.unconditionallyUnsuitable.reason}
          </div>}</td></tr>} />}
    </Panel>
    <Panel title="Boletins">
      <QueryFilters fields={monitoringFilters} onApply={applyFilters} />
      <Listing list={list} columns={['Boletim', 'Data de referência', 'Versão', 'Situação', 'Ações']} empty="Nenhum boletim gerado."
        render={(b) => <tr key={b.id}><td>{b.code}</td><td>{dateLabel(b.end)}</td><td>{b.revision}</td><td>{bulletinStatus[b.status] ?? b.status}</td>
          <td><div className="operation-actions">
            <button onClick={() => void run(async () => {
              const bulletin = await request<Bulletin>('/boletins/' + b.id)
              setSelected(bulletin)
              setChecklist(bulletin.checklist ?? emptyChecklist)
            }, '')}>Conferir</button>
            {['PUBLICADO', 'EM_REVISAO', 'APROVADO', 'EM_CORRECAO'].includes(b.status) && <button onClick={() => {
              setRevises(b); setEnd(b.end); setKind(b.type ?? 'SEMANAL'); setTown(String(b.municipalityId ?? '')); setPeriods({}); setPreparationDate(undefined)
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
