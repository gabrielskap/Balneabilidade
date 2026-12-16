import { useState, type FormEvent } from 'react'
import { dateLabel, request, today, type Point, type Session } from '../../api/balneabilidade'
import { FieldInput } from './FieldInput'
import { Listing, type PanelProps } from './Panels'
import QueryFilters from './QueryFilters'
import { CatalogPanel } from './Registry'
import { locationFields } from './queryFields'
import { catalogBase, registryCatalogs, weekdays, type Town } from './registryCatalogs'
import { useFilteredPage, useOptions } from './useRows'
import { WorkspaceBadge, WorkspaceHeading, WorkspacePanelTitle, WorkspaceTabs } from './Workspace'

type Membership = NonNullable<Point['registration']>['memberships'][number]
type MembershipRow = { pointCode: string; group: string; membership: Membership }
type Mode = 'new' | 'edit' | 'end'
type Group = { id: string; description: string }
const tabs = [['cadastros', 'Praias e Grupos'], ['vinculos', 'Vínculos e Vigências'], ['municipios', 'Municípios litorâneos (consulta)'],
  ['tipos', 'Tipos de boletim']] as const

export function BeachGroups({ session, revision, run }: PanelProps) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('cadastros')
  const [newBeach, setNewBeach] = useState(0)
  const [newLink, setNewLink] = useState(0)
  const towns = useOptions<Town>(catalogBase + 'municipios')
  const catalogs = registryCatalogs(towns.rows ?? [])
  const catalog = (route: string) => catalogs.find((item) => item.route === route)!
  function changeTab(value: typeof tab) { setTab(value); setNewBeach(0); setNewLink(0) }
  return <>
    <WorkspaceHeading label="Cadastros e grupos de pontos" title="Praias, Municípios e Grupos de Ponto"
      description="Cadastro de praias, consulta de municípios litorâneos e vínculos entre pontos e grupos com período de vigência.">
      <button className="workspace-action" type="button" onClick={() => { setTab('cadastros'); setNewBeach((value) => value + 1) }}>Nova praia</button>
      <button className="workspace-action primary" type="button" onClick={() => { setTab('vinculos'); setNewLink((value) => value + 1) }}>Novo vínculo</button>
    </WorkspaceHeading>
    <WorkspaceTabs label="Praias, municípios e grupos" items={tabs} selected={tab} onChange={changeTab} />
    {towns.error && <p className="operation-error" role="alert">{towns.error}</p>}
    {tab === 'cadastros' && <div className="workspace-split">
      <CatalogPanel key={newBeach} catalog={catalog('praias')} session={session} createLabel="Nova praia" startNew={newBeach > 0} />
      <CatalogPanel catalog={catalog('grupos')} session={session} createLabel="Novo grupo" cardLayout="groups" />
    </div>}
    {tab === 'vinculos' && <Links key={newLink} session={session} revision={revision} run={run} create={newLink > 0} />}
    {tab === 'municipios' && <CatalogPanel catalog={catalog('municipios')} session={session} />}
    {tab === 'tipos' && <CatalogPanel catalog={catalog('tipos-boletim')} session={session} />}
  </>
}

function Links({ session, revision, run, create }: PanelProps & { create: boolean }) {
  const { list, applyFilters } = useFilteredPage<MembershipRow>('/vinculos', revision)
  const groups = useOptions<Group>(catalogBase + 'grupos', revision)
  const [form, setForm] = useState<{ mode: Mode; row?: MembershipRow } | undefined>(() => create ? { mode: 'new' } : undefined)
  const date = today()
  return <section className="operation-panel">
    <WorkspacePanelTitle title="Vínculos dos pontos aos grupos" subtitle="A alteração preserva o mesmo vínculo. O encerramento informa a data final e mantém o histórico.">
      <button className="workspace-action primary" type="button" disabled={!!form} onClick={() => setForm({ mode: 'new' })}>Incluir vínculo</button>
    </WorkspacePanelTitle>
    {groups.error && <p className="operation-error" role="alert">{groups.error}</p>}
    {form && <MembershipEditor key={form.mode + (form.row?.membership.id ?? '')} mode={form.mode} pointCode={form.row?.pointCode}
      target={form.row?.membership} groups={groups.rows ?? []} session={session} onCancel={() => setForm(undefined)}
      onSave={(save) => void run(async () => { await save(); setForm(undefined) }, 'Vínculo atualizado.')} />}
    <QueryFilters fields={locationFields} onApply={applyFilters} />
    <Listing list={list} columns={['Ponto', 'Grupo', 'Início', 'Fim', 'Motivo / dias', 'Situação', 'Ações']} empty="Nenhum vínculo encontrado."
      render={(row) => {
        const m = row.membership
        const status = m.end && m.end < date ? 'Encerrado' : m.start > date ? 'Programado' : 'Vigente'
        return <tr key={row.pointCode + m.id}>
          <td><strong>{row.pointCode}</strong></td><td>{row.group}</td><td>{dateLabel(m.start)}</td><td>{m.end ? dateLabel(m.end) : '—'}</td>
          <td>{m.reason || '—'}{m.collectionDays?.length ? <small>{m.collectionDays.map((day) => weekdays[day]?.label).filter(Boolean).join(', ')}</small> : null}</td>
          <td><WorkspaceBadge tone={status === 'Vigente' ? 'green' : 'neutral'}>{status}</WorkspaceBadge></td>
          <td><div className="operation-actions">
            <button className="workspace-link" disabled={!!form || !!m.end} onClick={() => setForm({ mode: 'edit', row })}>Alterar</button>
            {!m.end && <button className="workspace-link" disabled={!!form} onClick={() => setForm({ mode: 'end', row })}>Encerrar</button>}
          </div></td>
        </tr>
      }} />
  </section>
}

export function MembershipEditor({ mode, pointCode, target, groups, session, onSave, onCancel }: {
  mode: Mode; pointCode?: string; target?: Membership; groups: Group[]; session: Session
  onSave: (save: () => Promise<Membership>) => void; onCancel: () => void
}) {
  const [days, setDays] = useState(target?.collectionDays ?? [])
  const [groupId, setGroupId] = useState(target?.groupId ?? '')
  const points = useOptions<Point>(pointCode ? null : '/pontos')
  const intensified = groups.some((group) => group.id === groupId && group.description.toLocaleLowerCase() === 'intensificado')
  const title = mode === 'end' ? 'Encerrar vínculo' : mode === 'edit' ? 'Alterar vínculo' : 'Incluir vínculo'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const path = '/pontos/' + encodeURIComponent(pointCode ?? String(data.get('point'))) + '/vinculos'
      + (target ? '/' + target.id : '') + (mode === 'end' ? '/encerramento' : '')
    onSave(() => request<Membership>(path, { method: mode === 'edit' ? 'PUT' : 'POST', csrf: session.csrfToken,
      data: mode === 'end' ? { end: data.get('end') }
        : { groupId, start: data.get('start'), reason: data.get('reason'), collectionDays: intensified ? days : [] } }))
  }
  return <form onSubmit={submit} className="workspace-card operation-stack" aria-label={title}>
    <h3>{title}{pointCode && ' · ' + pointCode}</h3>
    {points.error && <p className="operation-error" role="alert">{points.error}</p>}
    <div className="operation-grid">
      {!pointCode && <label>Ponto<select name="point" required defaultValue="">
        <option value="">Selecione</option>{points.rows?.filter((point) => point.active && point.registration).map((point) =>
          <option key={point.code} value={point.code}>{point.code} · {point.municipality} / {point.beach}</option>)}
      </select></label>}
      {mode === 'end' ? <label>Data final do vínculo<input name="end" type="date" required min={target?.start} /></label> : <>
        <label>Grupo<select disabled={mode === 'edit'} required value={groupId} onChange={(e) => setGroupId(e.target.value)}>
          <option value="">Selecione</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.description}</option>)}
        </select></label>
        <label>Início do vínculo<input type="date" name="start" required defaultValue={target?.start} readOnly={!!target && target.start <= today()} /></label>
        <label>Motivo<input name="reason" maxLength={500} defaultValue={target?.reason} /></label>
        {intensified && <FieldInput field={{ key: 'days', label: 'Dias de coleta', kind: 'many', options: weekdays }}
          value={days} onChange={(value) => setDays(value as number[])} />}
      </>}
      <div className="operation-actions"><button className="primary">{mode === 'end' ? 'Confirmar encerramento' : 'Salvar vínculo'}</button>
        <button type="button" onClick={onCancel}>Cancelar</button></div>
    </div>
  </form>
}
