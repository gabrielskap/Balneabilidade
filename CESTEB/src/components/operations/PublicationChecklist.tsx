import { useState, type FormEvent } from 'react'
import { API, bulletinStatus, dateLabel, request, timeLabel, type Bulletin, type BulletinSummary, type Checklist } from '../../api/balneabilidade'
import { bulletinTypes } from './bulletinTypes'
import type { PanelProps } from './Panels'
import { useOptions, useRows } from './useRows'
import { WorkspaceBadge, WorkspaceHeading, WorkspaceNotice } from './Workspace'

const required = [
  ['samplesChecked', 'Validar amostras, ocorrências e inconsistências dos lotes'],
  ['classificationsChecked', 'Conferir classificações e memória de cálculo'],
  ['readyForPortal', 'Conferir pontos, período e versão para publicação'],
] as const satisfies readonly (readonly [keyof Checklist, string])[]
const emptyChecklist: Checklist = { samplesChecked: false, classificationsChecked: false, readyForPortal: false }

export function PublicationChecklist({ session, revision, run, bulletinId }: PanelProps) {
  const [id, setId] = useState(bulletinId ?? '')
  const [form, setForm] = useState<'activity' | 'schedule'>()
  const { rows: versions, error: listError } = useOptions<BulletinSummary>('/boletins', revision)
  const selected = id || versions?.[0]?.id
  const path = selected ? '/boletins/' + selected : null
  const { rows: bulletin, error } = useRows<Bulletin>(path, revision)
  const checklist = bulletin?.checklist ?? emptyChecklist
  const editable = bulletin?.status === 'EM_REVISAO'
  const approved = bulletin?.status === 'APROVADO'
  const missing = bulletin?.activities?.filter((activity) => activity.blocking && !activity.completedAt) ?? []
  const canPublish = session.permissions.includes('BAL_PUBLICAR') && approved && missing.length === 0
  function update(suffix: string, method: 'PUT' | 'POST', data: unknown, message: string) {
    if (!path) return
    void run(async () => {
      await request(path + suffix, { method, csrf: session.csrfToken, data })
      setForm(undefined)
    }, message)
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (form === 'activity') update('/atividades', 'POST',
      { title: data.get('title'), responsible: data.get('responsible'), blocking: data.has('blocking'), dependsOn: data.getAll('dependsOn') }, 'Atividade adicionada.')
    if (form === 'schedule') update('/programacao', 'PUT',
      { at: new Date(String(data.get('at')) + '-03:00').toISOString() }, 'Publicação programada.')
  }
  return <>
    <WorkspaceHeading label="Checklist configurável e publicação" title="Checklist e Publicação"
      description="Checklist por versão, publicação imediata ou programada e documento disponível no acervo.">
      <button className="workspace-action" type="button" disabled={!editable && !approved && bulletin?.status !== 'PUBLICADO'}
        onClick={() => setForm(form === 'activity' ? undefined : 'activity')}><i className="fas fa-plus" aria-hidden="true" /> Adicionar atividade</button>
      <button className="workspace-action" type="button" disabled={!canPublish} onClick={() => setForm(form === 'schedule' ? undefined : 'schedule')}><i className="fas fa-calendar-alt" aria-hidden="true" /> Programar publicação</button>
      <button className="workspace-action primary" type="button" disabled={!canPublish}
        onClick={() => update('/publicacao', 'POST', undefined, 'Boletim publicado no portal.')}><i className="fas fa-paper-plane" aria-hidden="true" /> Publicar agora</button>
    </WorkspaceHeading>
    <section className="operation-panel workspace-filter-panel workspace-checklist-selection">
      <label>Boletim selecionado<select value={selected ?? ''} onChange={(e) => { setId(e.target.value); setForm(undefined) }}>
        {!selected && <option value="">Nenhum boletim disponível</option>}
        {(versions ?? []).map((version) => <option key={version.id} value={version.id}>
          {version.code} · versão {version.revision} · {bulletinTypes[version.type ?? 'SEMANAL']} · {bulletinStatus[version.status] ?? version.status}
        </option>)}
      </select></label>
      {bulletin && <div><span className="workspace-muted">Período / Solicitante</span>
        <strong>{bulletin.ownPeriod ? dateLabel(bulletin.ownPeriod.start) + ' a ' : ''}{dateLabel(bulletin.ownPeriod?.end ?? bulletin.end)} · {bulletin.generatedBy ?? '—'}</strong>
        <a className="operation-link" href={API + path + '/documento/pdf'}>Ver documento / PDF</a>
      </div>}
    </section>
    {(listError ?? error) && <p role="alert" className="operation-error">{listError ?? error}</p>}
    {bulletin?.schedule && <WorkspaceNotice title="Publicação programada">
      {timeLabel(bulletin.schedule.at)} · {bulletin.schedule.actor}{' '}
      {session.permissions.includes('BAL_PUBLICAR') && <button type="button" className="workspace-link"
        onClick={() => update('/programacao', 'PUT', { at: null }, 'Programação cancelada.')}>Cancelar programação</button>}
    </WorkspaceNotice>}
    {bulletin && (editable || missing.length > 0) && <WorkspaceNotice title="Pendências anteriores à publicação" warning>
      {missing.length ? missing.map((activity) => activity.title).join(' · ') : 'Conclua o checklist técnico e aprove a revisão para liberar a publicação.'}
    </WorkspaceNotice>}
    {form && <section className="operation-panel"><form key={form} className="operation-grid" onSubmit={submit}>
      {form === 'activity' ? <>
        <label>Atividade<input name="title" required maxLength={180} /></label>
        <label>Responsável<input name="responsible" required maxLength={120} /></label>
        <label><input name="blocking" type="checkbox" disabled={bulletin?.status === 'PUBLICADO'} /> Bloqueia a publicação</label>
        {!!bulletin?.activities?.length && <label>Atividades predecessoras<select name="dependsOn" multiple>
          {bulletin.activities.map((activity) => <option key={activity.id} value={activity.id}>{activity.title}</option>)}
        </select></label>}
      </> : <label>Data e hora em São Paulo<input name="at" type="datetime-local" step="1" required /></label>}
      <div className="operation-actions"><button className="workspace-action primary">Salvar</button>
        <button type="button" onClick={() => setForm(undefined)}>Cancelar</button></div>
    </form></section>}
    {bulletin && <section className="operation-panel workspace-checklist">
      {required.map(([key, title], index) => <article key={key} className="workspace-checklist-row">
        <div><small className="workspace-activity-number">#{index + 1}</small> <strong>{title}</strong> <WorkspaceBadge tone="blue">Anterior à publicação</WorkspaceBadge> <WorkspaceBadge tone="red">Bloqueante</WorkspaceBadge></div>
        <div className="operation-actions"><WorkspaceBadge tone={checklist[key] ? 'green' : 'amber'}>{checklist[key] ? 'Concluída' : 'Pendente'}</WorkspaceBadge>
          {editable && <button type="button" className="workspace-action" onClick={() => update('/checklist', 'PUT',
            { ...checklist, [key]: !checklist[key] }, 'Checklist atualizado.')}>{checklist[key] ? 'Reabrir' : 'Marcar como concluída'}</button>}</div>
      </article>)}
      {bulletin.activities?.map((activity, index) => <article key={activity.id} className="workspace-checklist-row">
        <div><small className="workspace-activity-number">#{required.length + index + 1}</small> <strong>{activity.title}</strong>{' '}
          {activity.blocking && <WorkspaceBadge tone="blue">Anterior à publicação</WorkspaceBadge>}{' '}
          <WorkspaceBadge tone={activity.blocking ? 'red' : 'neutral'}>{activity.blocking ? 'Bloqueante' : 'Acompanhamento'}</WorkspaceBadge>
          <small className="workspace-muted">{activity.responsible}{activity.completedAt && ' · ' + timeLabel(activity.completedAt) + ' · ' + activity.completedBy}</small>
          {!!activity.dependsOn?.length && <small className="workspace-muted">Após {activity.dependsOn.map((id) =>
            bulletin.activities?.find((item) => item.id === id)?.title ?? id).join(', ')}</small>}
        </div>
        <div className="operation-actions"><WorkspaceBadge tone={activity.completedAt ? 'green' : 'amber'}>{activity.completedAt ? 'Concluída' : 'Pendente'}</WorkspaceBadge>
          {(editable || approved || bulletin.status === 'PUBLICADO' && !activity.blocking) &&
            <button type="button" className="workspace-action" onClick={() => update('/atividades/' + activity.id, 'PUT',
              { completed: !activity.completedAt }, 'Atividade atualizada.')}>{activity.completedAt ? 'Reabrir' : 'Marcar como concluída'}</button>}
        </div>
      </article>)}
      {editable && <div className="workspace-checklist-row"><strong>Autorizar a versão para publicação</strong>
        <button type="button" className="workspace-action primary" disabled={!Object.values(checklist).every(Boolean)}
          onClick={() => update('/revisao', 'POST', { approve: true, checklist }, 'Revisão aprovada.')}>Aprovar revisão</button>
      </div>}
    </section>}
  </>
}
