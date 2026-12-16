import { useDeferredValue, useMemo, useState, type FormEvent } from 'react'
import { dateLabel, queryRoute, request, today, type Point, type PortalData, type Session } from '../../api/balneabilidade'
import CoastalMap, { type MapBeachPoint } from '../map/CoastalMap'
import { MembershipEditor } from './BeachGroups'
import { FieldInput } from './FieldInput'
import { Pagination } from './Panels'
import { catalogBase, confirmDiscard, statusOptions, weekdays, type Option, type Town, type Value } from './registryCatalogs'
import { useOptions, usePage, useRows } from './useRows'
import { WorkspaceBadge, WorkspaceHeading } from './Workspace'

type BeachRef = { id: string; name: string; municipalityIds: number[]; active: boolean }
type GroupRef = { id: string; description: string; start: string; end?: string; exclusive: boolean }

type PointForm = {
  infoAguasNumber: number | null; description: string; municipalityId: number | null; beachId: string
  reference: string; northDistance: number | null; frequency: string; registeredOn: string; active: boolean
  kind: string; latitude: number | null; longitude: number | null; easting: number | null; northing: number | null; zone: number | null
  groups: { groupId: string; start: string; reason: string; collectionDays: number[] }[]
}
const emptyPoint: PointForm = { infoAguasNumber: null, description: '', municipalityId: null, beachId: '',
  reference: '', northDistance: null, frequency: '', registeredOn: '', active: true,
  kind: '', latitude: null, longitude: null, easting: null, northing: null, zone: null, groups: [] }

export function MonitoringPoints({ session }: { session: Session }) {
  const towns = useOptions<Town>(catalogBase + 'municipios')
  const beaches = useOptions<BeachRef>(catalogBase + 'praias')
  const groups = useOptions<GroupRef>(catalogBase + 'grupos')
  const [editing, setEditing] = useState<Point | 'new'>()
  const [form, setForm] = useState(emptyPoint)
  const [initial, setInitial] = useState(emptyPoint)
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState({ error: '', success: '' })
  const [busy, setBusy] = useState(false)
  const [classification, setClassification] = useState('')
  const [search, setSearch] = useState('')
  const searchTerm = useDeferredValue(search)
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const list = usePage<Point>(queryRoute('/pontos', {
    ...(classification && { classificacao: classification }), ...(searchTerm.trim() && { busca: searchTerm.trim() }),
  }), version)
  const published = useRows<PortalData>('/publico/boletim', version)
  const publishedPoints = useMemo(() => new Map(published.rows?.bulletin?.points.map((point) => [point.code, point])), [published.rows])
  const selected = list.data?.items.find((point) => point.code === selectedCode) ?? list.data?.items[0]
  const status = (code: string) => publishedPoints.get(code)?.status ?? 'INDETERMINADA'
  const mapPoints: MapBeachPoint[] = (list.data?.items ?? [])
    .filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude) && (point.latitude !== 0 || point.longitude !== 0))
    .map((point) => ({ id: point.code, code: point.code, name: point.beach, municipality: point.municipality,
      latitude: point.latitude, longitude: point.longitude, status: status(point.code).toLowerCase(),
      flagColor: status(point.code) === 'PROPRIA' ? 'verde' : status(point.code) === 'IMPROPRIA' ? 'vermelha' : 'cinza',
      result: publishedPoints.get(point.code)?.category ?? 'Sem classificação publicada', resultLabel: 'Classificação publicada' }))
  const town = towns.rows?.find((t) => t.id === form.municipalityId)
  const legacy = !!editing && editing !== 'new' && !editing.registration
  const isNew = editing === 'new'
  const update = <K extends keyof PointForm>(key: K, value: PointForm[K]) => setForm((state) => ({ ...state, [key]: value }))
  function open(point: Point | 'new') {
    const r = point === 'new' ? null : point.registration
    const values: PointForm = r ? { ...emptyPoint, ...r.coordinates, infoAguasNumber: r.infoAguasNumber, description: r.description,
      municipalityId: r.municipalityId, beachId: r.beachId, reference: r.reference, northDistance: r.northDistance,
      frequency: r.frequency, registeredOn: r.registeredOn, active: point !== 'new' && point.active }
      : point === 'new' ? emptyPoint : { ...emptyPoint, kind: 'LAT_LONG', latitude: point.latitude, longitude: point.longitude, active: point.active }
    setEditing(point); setForm(values); setInitial(values); setMessage({ error: '', success: '' })
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!editing) return
    if (editing !== 'new' && editing.active !== form.active && !window.confirm('Confirma a alteração de situação do ponto?')) return
    if (isNew && !form.groups.length) { setMessage({ error: 'Selecione pelo menos um grupo inicial.', success: '' }); return }
    const { latitude, longitude, easting, northing, zone, kind } = form
    const data = { description: form.description, reference: form.reference, frequency: form.frequency,
      coordinates: { kind, latitude, longitude, easting, northing, zone },
      ...(editing === 'new' ? { infoAguasNumber: form.infoAguasNumber, municipalityId: form.municipalityId, beachId: form.beachId,
        northDistance: form.northDistance, registeredOn: form.registeredOn, memberships: form.groups } : { active: form.active }) }
    setMessage({ error: '', success: '' }); setBusy(true)
    try {
      const point = await request<Point>(editing === 'new' ? '/pontos' : '/pontos/' + encodeURIComponent(editing.code),
        { method: editing === 'new' ? 'POST' : 'PUT', data, csrf: session.csrfToken })
      setEditing(undefined); setSelectedCode(point.code); setVersion((value) => value + 1); list.setPage(1)
      setMessage({ error: '', success: 'Ponto ' + point.code + (isNew ? ' cadastrado.' : ' alterado.') })
    } catch (error) { setMessage({ error: (error as Error).message, success: '' }) }
    finally { setBusy(false) }
  }
  const select = (label: string, value: Value, options: Option[], onChange: (value: Value) => void, disabled = false) =>
    <FieldInput field={{ key: label, label, kind: 'options', required: true, options }} value={value} onChange={onChange} disabled={disabled} />
  const input = (label: string, key: 'description' | 'reference' | 'registeredOn', limit: number, locked = false) =>
    <FieldInput field={{ key, label, limit, kind: key === 'registeredOn' ? 'date' : undefined, required: true }} value={form[key]}
      onChange={(value) => update(key, String(value ?? ''))} disabled={locked} />
  const number = (label: string, key: 'infoAguasNumber' | 'northDistance' | 'latitude' | 'longitude' | 'easting' | 'northing', step: string, locked = false) =>
    <FieldInput field={{ key, label, kind: 'number', step, required: true }} value={form[key]}
      onChange={(value) => update(key, value as number | null)} disabled={locked} />
  return <div className="operation-stack">
    <WorkspaceHeading label="Rede de amostragem · Cadastro geoespacial" title="Pontos e Mapas de Balneabilidade"
      description="Visualização geoespacial, classificação publicada e gestão cadastral das estações.">
      <button className="workspace-action primary" type="button" disabled={!!editing} onClick={() => open('new')}><i className="fas fa-plus" aria-hidden="true" /> Novo / complementar ponto</button>
    </WorkspaceHeading>
    {message.error && <p role="alert" className="operation-error">{message.error}</p>}
    {message.success && <p role="status" className="operation-success">{message.success}</p>}
    {editing && <section className="operation-panel">
      <h2>{editing === 'new' ? 'Novo ponto de Balneabilidade' : 'Alterar ponto ' + editing.code}</h2>
      {isNew && <p>Informe o número corporativo existente. A validação do vínculo com o InfoÁguas aguarda integração.</p>}
      {legacy && <p>Ponto legado de demonstração. A alteração disponível cobre coordenadas e situação.</p>}
      <form onSubmit={submit}><fieldset className="operation-grid operation-fieldset" disabled={busy}>
        {!legacy ? <>
          {number('Número corporativo InfoÁguas', 'infoAguasNumber', '1', !isNew)}
          {input('Descrição do ponto', 'description', 100)}
          {select('Município', form.municipalityId, (towns.rows ?? []).filter((t) => !isNew || t.active).map((t) => ({ value: t.id, label: t.name })),
            (v) => setForm({ ...form, municipalityId: v as number | null, beachId: '' }), !isNew)}
          {select('Praia', form.beachId, (beaches.rows ?? []).filter((b) => isNew ? b.active && town && b.municipalityIds.includes(town.id) : b.id === form.beachId)
            .map((b) => ({ value: b.id, label: b.name })), (v) => update('beachId', String(v ?? '')), !isNew)}
          <p>UGRHI <strong>{town?.ugrhiName ? [town.ugrhiCode, town.ugrhiName].filter(Boolean).join(' · ') : '—'}</strong></p>
          {input('Local de referência', 'reference', 100)}
          {number('Distância ao extremo norte em metros', 'northDistance', '0.001', !isNew)}
          {input('Data de cadastramento', 'registeredOn', 10, !isNew)}
          {select('Periodicidade de coleta', form.frequency, [{ value: 'SEMANAL', label: 'Semanal' }, { value: 'MENSAL', label: 'Mensal' }],
            (v) => update('frequency', String(v ?? '')))}
          {!isNew && <p>Número sequencial <strong>{editing.registration?.sequence}</strong></p>}
        </> : <p>{editing.municipality} · {editing.beach}</p>}
        <p>Datum <strong>SIRGAS 2000</strong></p>
        {!legacy && select('Tipo de coordenada', form.kind, [{ value: 'LAT_LONG', label: 'Latitude e longitude' }, { value: 'UTM', label: 'UTM' }],
          (v) => update('kind', String(v ?? '')))}
        {form.kind === 'LAT_LONG' && <>{number('Latitude', 'latitude', '0.000001')}{number('Longitude', 'longitude', '0.000001')}</>}
        {form.kind === 'UTM' && <>{number('UTM E', 'easting', '0.001')}{number('UTM N', 'northing', '0.001')}
          {select('Fuso UTM', form.zone, [{ value: 22, label: '22 Sul' }, { value: 23, label: '23 Sul' }], (v) => update('zone', v as number | null))}</>}
        {isNew ? <p>Situação <strong>Ativo</strong></p> :
          select('Situação', String(form.active), statusOptions, (v) => update('active', v === 'true'))}
        {isNew && <fieldset className="operation-checks operation-wide"><legend>Grupos iniciais</legend>
          <FieldInput field={{ key: 'groups', label: 'Selecione um ou mais grupos', kind: 'many',
            options: (groups.rows ?? []).map((g) => ({ value: g.id, label: g.description })) }}
            value={form.groups.map((g) => g.groupId)} onChange={(value) => update('groups', (value as string[]).map((groupId) =>
              form.groups.find((g) => g.groupId === groupId) ?? { groupId, start: '', reason: '', collectionDays: [] }))} />
          {!groups.rows?.length && <p>Cadastre pelo menos um grupo no menu Cadastros.</p>}
          {form.groups.map((membership) => <div className="operation-grid" key={membership.groupId}>
            <strong>{groups.rows?.find((g) => g.id === membership.groupId)?.description}</strong>
            <label>Início do vínculo<input type="date" required value={membership.start} onChange={(e) =>
              update('groups', form.groups.map((g) => g === membership ? { ...g, start: e.target.value } : g))} /></label>
            <label>Motivo do vínculo<input maxLength={500} value={membership.reason} onChange={(e) =>
              update('groups', form.groups.map((g) => g === membership ? { ...g, reason: e.target.value } : g))} /></label>
            {groups.rows?.find((g) => g.id === membership.groupId)?.description.toLocaleLowerCase() === 'intensificado' &&
              <FieldInput field={{ key: 'collectionDays', label: 'Dias de coleta', kind: 'many', options: weekdays }}
                value={membership.collectionDays} onChange={(value) => update('groups', form.groups.map((g) =>
                  g === membership ? { ...g, collectionDays: value as number[] } : g))} />}
          </div>)}
        </fieldset>}
        <div className="operation-actions"><button className="primary">Salvar ponto</button>
          <button type="button" onClick={() => { if (JSON.stringify(initial) === JSON.stringify(form) || confirmDiscard()) setEditing(undefined) }}>Cancelar</button>
        </div>
      </fieldset></form>
      {!isNew && !legacy && <Memberships key={editing.code} point={editing} groups={groups.rows ?? []} session={session}
        onUpdate={(point) => { setEditing(point); setVersion((v) => v + 1) }} />}
    </section>}
    {[towns.error, beaches.error, groups.error, published.error].filter(Boolean).map((error, index) => <p key={index} className="operation-error" role="alert">{error}</p>)}
    <div className={'workspace-point-layout' + (expanded ? ' expanded' : '')}>
      <div className="operation-stack">
        <section className="operation-panel">
          <input type="search" aria-label="Buscar município, praia ou código" placeholder="Buscar município, praia ou código…" value={search}
            onChange={(event) => { setSearch(event.target.value); list.setPage(1) }} />
          <div className="operation-actions workspace-point-filters" aria-label="Filtrar pontos pela classificação publicada">
            {([['', 'Todos'], ['PROPRIA', 'Própria'], ['IMPROPRIA', 'Imprópria'], ['INDETERMINADA', 'Sem classificação']] as const).map(([code, name]) =>
              <button key={name} type="button" aria-pressed={classification === code} className={classification === code ? 'primary' : undefined}
                onClick={() => { setClassification(code); list.setPage(1) }}>{name}</button>)}
          </div>
          {list.data && <small className="workspace-muted" role="status">{list.data.items.length} ponto(s) nesta página</small>}
        </section>
        {list.error ? <p role="alert" className="operation-error">{list.error}</p>
          : !list.data ? <p role="status">Carregando pontos…</p> : list.data.items.length === 0 ? <p>Nenhum ponto encontrado.</p> :
            <ul className="workspace-point-list">{list.data.items.map((point) =>
              <li key={point.code} className="workspace-card" data-selected={selected?.code === point.code}>
                <div className="workspace-heading-row">
                  <button type="button" className="workspace-link" aria-pressed={selected?.code === point.code}
                    onClick={() => setSelectedCode(point.code)}>{point.municipality} · {point.beach}</button>
                  <PointStatus value={status(point.code)} />
                </div>
                <small>{point.code} · {point.active ? 'Ativo' : 'Inativo'}</small>
                <div className="workspace-heading-row workspace-point-meta">
                  <small>{publishedPoints.get(point.code)?.category ?? 'Sem categoria publicada'}</small>
                  <button type="button" className="workspace-link" disabled={!!editing}
                    onClick={() => open(point)} aria-label={'Editar ' + point.code}>Editar</button>
                </div>
              </li>)}</ul>}
        {list.data && <Pagination page={list.page} hasNext={list.data.hasNext} setPage={list.setPage} />}
      </div>
      <div className="operation-stack">
        <div className="workspace-map">
          <div className="workspace-map-tools"><span>Satélite Esri · SIRGAS 2000</span><button type="button" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Reduzir mapa' : 'Ampliar mapa'}</button></div>
          <CoastalMap points={mapPoints} selectedPointId={selected?.code ?? null} onSelectPoint={setSelectedCode}
            mapLayer="balneabilidade" isExpanded={expanded} showReferenceBeachCounts={false} />
          <div className="workspace-map-legend"><PointStatus value="PROPRIA" /><PointStatus value="IMPROPRIA" /><PointStatus value="INDETERMINADA" /></div>
        </div>
        {selected && <section className="operation-panel">
          <div className="workspace-heading-row">
            <div><WorkspaceBadge tone="blue">{selected.code}</WorkspaceBadge> <PointStatus value={status(selected.code)} />
              <h2>{selected.municipality} · {selected.beach}</h2></div>
            <button className="workspace-action" type="button" disabled={!!editing} onClick={() => open(selected)}>Editar cadastro</button>
          </div>
          <p>{selected.registration?.reference}{selected.registration?.registeredOn && ' · Cadastro em ' + dateLabel(selected.registration.registeredOn)}</p>
          <div className="workspace-cards">
            <article className="workspace-card"><h3>Identificação cadastral</h3>
              <p>Nº corporativo · {selected.registration?.infoAguasNumber ?? '—'}</p>
              <p>Município · {selected.municipality}</p>
              <p>Praia / Distância · {selected.beach}{selected.registration && ' / ' + selected.registration.northDistance + ' m'}</p>
            </article>
            <article className="workspace-card"><h3>Coordenadas (SIRGAS 2000)</h3>
              <p>Lat/Long · {selected.latitude} / {selected.longitude}</p>
              {selected.registration?.coordinates.kind === 'UTM' && <p>UTM {selected.registration.coordinates.zone}S · {selected.registration.coordinates.easting} / {selected.registration.coordinates.northing}</p>}
            </article>
            <article className="workspace-card"><h3>Balneabilidade e grupos</h3>
              <p>Periodicidade · {selected.registration?.frequency ?? '—'}</p>
              <p>Grupos · {selected.registration?.memberships.filter((item) => item.start <= today() && (!item.end || item.end >= today()))
                .map((item) => groups.rows?.find((group) => group.id === item.groupId)?.description).filter(Boolean).join(', ') || '—'}</p>
            </article>
          </div>
          <p className="workspace-muted">A sincronização cadastral depende da integração com o AutoLab.</p>
        </section>}
      </div>
    </div>
  </div>
}

function PointStatus({ value }: { value: string }) {
  return <WorkspaceBadge tone={value === 'PROPRIA' ? 'green' : value === 'IMPROPRIA' ? 'red' : 'neutral'}>
    {value === 'PROPRIA' ? 'Própria' : value === 'IMPROPRIA' ? 'Imprópria' : 'Sem classificação'}
  </WorkspaceBadge>
}

function Memberships({ point, groups, session, onUpdate }: { point: Point; groups: GroupRef[]; session: Session; onUpdate: (point: Point) => void }) {
  type Membership = NonNullable<Point['registration']>['memberships'][number]
  const [edit, setEdit] = useState<{ mode: 'new' | 'edit' | 'end'; target?: Membership }>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  return <div className="operation-details">
    <h3>Vínculos de monitoramento</h3>
    {message && <p role="alert" className="operation-error">{message}</p>}
    <div className="operation-table"><table><thead><tr><th>Grupo</th><th>Início</th><th>Final</th><th>Motivo</th><th>Ações</th></tr></thead>
      <tbody>{point.registration?.memberships.map((m) => <tr key={m.id}>
        <td>{groups.find((g) => g.id === m.groupId)?.description ?? m.groupId}</td>
        <td>{dateLabel(m.start)}</td><td>{m.end ? dateLabel(m.end) : 'Em aberto'}</td><td>{m.reason ?? '—'}</td>
        <td><div className="operation-actions">
          <button disabled={!!edit || !!m.end} onClick={() => setEdit({ mode: 'edit', target: m })}>Alterar vínculo</button>
          <button disabled={!!edit || !!m.end} onClick={() => setEdit({ mode: 'end', target: m })}>Encerrar vínculo</button>
        </div></td>
      </tr>)}</tbody></table></div>
    {!edit ? <button type="button" onClick={() => setEdit({ mode: 'new' })}>Vincular grupo</button> :
      <fieldset className="operation-fieldset" disabled={busy}>
        <MembershipEditor mode={edit.mode} pointCode={point.code} target={edit.target} groups={groups} session={session}
          onCancel={() => setEdit(undefined)} onSave={async (save) => {
            if (!point.registration) return
            setBusy(true); setMessage('')
            try {
              const saved = await save()
              onUpdate({ ...point, registration: { ...point.registration,
                memberships: [...point.registration.memberships.filter((m) => m.id !== saved.id), saved] } })
              setEdit(undefined)
            } catch (error) { setMessage((error as Error).message) }
            finally { setBusy(false) }
          }} />
      </fieldset>}
  </div>
}
