import { useState, type FormEvent } from 'react'
import { API, bulletinStatus, dateLabel, priorSunday, request, timeLabel, today, type Bulletin, type BulletinPeriod, type BulletinSummary, type Checklist } from '../../api/balneabilidade'
import StatusTag from '../common/StatusTag'
import { Listing, Panel, type PanelProps } from './Panels'
import QueryFilters from './QueryFilters'
import { monitoringFilters } from './queryFields'
import { useFilteredPage, useOptions, usePage } from './useRows'
import { WorkspaceBadge, WorkspaceHeading, WorkspacePanelTitle } from './Workspace'
import { bulletinTypes } from './bulletinTypes'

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

export function Bulletins({ session, revision, run, openView, startBulletin }: PanelProps) {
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
  const [showForm, setShowForm] = useState(!!startBulletin)
  const [periods, setPeriods] = useState<Record<string, BulletinPeriod>>({})
  const { list, applyFilters } = useFilteredPage<BulletinSummary>('/boletins', revision)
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
      setShowForm(false)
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
    <WorkspaceHeading label="Preparação, boletim e acervo" title="Boletins de Balneabilidade"
      description="Geração, reemissão, acervo de documentos e conferência dos pontos antes do boletim.">
      <button className="workspace-action primary" type="button" aria-expanded={showForm} onClick={() => {
        setRevises(undefined); setReason(''); setShowForm(!showForm)
      }}><i className="fas fa-plus" aria-hidden="true" /> Gerar novo boletim</button>
    </WorkspaceHeading>
    <div className="workspace-card operation-actions workspace-bulletin-types"><strong>Tipos oficiais de boletim</strong>
      {Object.entries(bulletinTypes).map(([key, label]) => <WorkspaceBadge key={key} tone="blue">{label}</WorkspaceBadge>)}
      <small className="workspace-muted">Mensal é periodicidade do ponto. Anual é consolidação.</small>
    </div>
    {showForm && <Panel title={revises ? 'Reemitir ' + revises.code : 'Gerar boletim'}>
      <form className="operation-grid" onSubmit={generate}>
        <label>Tipo de boletim<select disabled={!!revises} value={kind} onChange={(e) => {
          setKind(e.target.value); setEnd(['EMERGENCIAL', 'INTENSIFICADO'].includes(e.target.value) ? today() : priorSunday()); setPeriods({})
        }}>{Object.entries(bulletinTypes).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>
        {kind === 'CONVENIADO' && <label>Município conveniado<select disabled={!!revises} required value={town} onChange={(e) => setTown(e.target.value)}>
          <option value="">Selecione</option>{towns.filter((m) => m.active && m.partner).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select></label>}
        {kind === 'CONVENIADO' && townsError && <p role="alert" className="operation-error">{townsError}</p>}
        <label>Data final da janela de coleta<input type="date" required max={today()} value={end}
          readOnly={!!revises} onChange={(e) => setEnd(e.target.value)} /></label>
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
          <button type="button" onClick={() => { setRevises(undefined); setReason(''); setShowForm(false) }}>Cancelar</button></div>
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
    </Panel>}
    <div className="workspace-split">
      <PreparationCards category="improprios" date={end} revision={revision} openView={openView} />
      <PreparationCards category="novos" date={end} revision={revision} openView={openView} />
    </div>
    <section className="operation-panel workspace-filter-panel" aria-label="Filtros de boletins"><form className="operation-grid" onSubmit={(event) => {
      event.preventDefault()
      applyFilters(Object.fromEntries([...new FormData(event.currentTarget)].filter(([, value]) => value).map(([name, value]) => [name, String(value)])))
    }}>
      <label>Filtrar por código ou período<input name="busca" placeholder="Ex.: SEM-20261213 ou 13/12/2026" /></label>
      <label>Tipo de boletim<select name="tipo"><option value="">Todos os tipos</option>
        {Object.entries(bulletinTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Situação<select name="situacao"><option value="">Todas</option>
        {Object.entries(bulletinStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <div className="operation-actions"><button>Pesquisar</button><button type="reset" onClick={() => applyFilters({})}>Limpar filtros</button></div>
    </form><details className="workspace-filters"><summary>Filtros de localização e datas</summary>
      <QueryFilters fields={monitoringFilters} onApply={applyFilters} />
    </details></section>
    <section className="operation-panel workspace-bulletin-list" aria-label="Acervo de boletins">
      <Listing list={list} columns={['Código / Versão', 'Tipo', 'Período', 'Relação de versões', 'Situação', 'Ações']} empty="Nenhum boletim gerado."
        render={(b) => <tr key={b.id} data-review={b.status === 'EM_REVISAO'}><td><strong>{b.code}</strong><small>Versão {b.revision} · {timeLabel(b.createdAt)}</small></td>
          <td>{bulletinTypes[b.type ?? 'SEMANAL']}</td>
          <td>{b.ownPeriod ? dateLabel(b.ownPeriod.start) + ' a ' + dateLabel(b.ownPeriod.end) : dateLabel(b.end)}</td>
          <td>{b.revises ? 'Revisão de publicado' : b.reissuesDraft ? 'Reemissão de rascunho' : 'Versão primária'}</td>
          <td><WorkspaceBadge tone={b.status === 'PUBLICADO' ? 'green' : b.status === 'EM_REVISAO' ? 'amber' : 'neutral'}>{bulletinStatus[b.status] ?? b.status}</WorkspaceBadge></td>
          <td><div className="operation-actions">
            <a href={API + '/boletins/' + b.id + '/documento/pdf'}>Ver documento / PDF</a>
            {openView && <button type="button" className="workspace-link" onClick={() => openView('padroes', b.id)}>Memória</button>}
            {openView && ['EM_REVISAO', 'APROVADO'].includes(b.status) && <button type="button" className="workspace-link"
              onClick={() => openView('checklist', b.id)}>Checklist</button>}
            <button type="button" className="workspace-link" onClick={() => void run(async () => {
              const bulletin = await request<Bulletin>('/boletins/' + b.id)
              setSelected(bulletin)
              setChecklist(bulletin.checklist ?? emptyChecklist)
            }, '')}>Conferir</button>
            {['PUBLICADO', 'EM_REVISAO', 'APROVADO', 'EM_CORRECAO'].includes(b.status) && <button className="workspace-link" onClick={() => {
              setShowForm(true); setRevises(b); setEnd(b.end); setKind(b.type ?? 'SEMANAL'); setTown(String(b.municipalityId ?? '')); setPeriods({})
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}>Reemitir</button>}
          </div></td></tr>} />
    </section>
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

function PreparationCards({ category, date, revision, openView }: { category: 'improprios' | 'novos'; date: string; revision: number; openView?: (id: string) => void }) {
  const list = usePage<PreparationPoint>('/boletins/preparacao?referencia=' + (date || priorSunday()) + '&categoria=' + category, revision)
  const unsuitable = category === 'improprios'
  return <section className="operation-panel workspace-filter-panel workspace-preparation">
    <WorkspacePanelTitle title={unsuitable ? 'Pontos incondicionalmente impróprios (vínculo vigente)' : 'Pontos novos (sem participação em boletim publicado)'} />
    <Listing list={list} empty="Nenhum ponto nesta condição." columns={[]} render={() => null} cards={(row) =>
      <li key={row.code} className="workspace-card workspace-heading-row"><div><h3>{row.code} · {row.municipality} / {row.beach}</h3>
        {row.unconditionallyUnsuitable && unsuitable && <p>{row.unconditionallyUnsuitable.reason} · Início {dateLabel(row.unconditionallyUnsuitable.start)}</p>}
        <small>{row.frequency} · {row.sampleCount} data(s) de coleta</small></div>
        {openView && <button type="button" className="workspace-action" onClick={() => openView(unsuitable ? 'cadastros' : 'padroes')}>
          {unsuitable ? 'Conferir vínculo' : 'Ver cálculos'}</button>}
      </li>} />
  </section>
}
