import { useState, type FormEvent } from 'react'
import { dateLabel, request, today, type Page, type Point, type Session } from '../../api/balneabilidade'
import { FieldInput } from './FieldInput'
import { Pagination } from './Panels'
import { catalogBase, confirmDiscard, statusOptions, weekdays, type Option, type Town, type Value } from './registryCatalogs'
import { useRows } from './useRows'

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
  const towns = useRows<Town[]>(catalogBase + 'municipios')
  const beaches = useRows<BeachRef[]>(catalogBase + 'praias')
  const groups = useRows<GroupRef[]>(catalogBase + 'grupos')
  const [editing, setEditing] = useState<Point | 'new'>()
  const [form, setForm] = useState(emptyPoint)
  const [initial, setInitial] = useState(emptyPoint)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState({ error: '', success: '' })
  const [busy, setBusy] = useState(false)
  const list = useRows<Page<Point>>('/pontos?page=' + page + '&busca=' + encodeURIComponent(query), version)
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
      open(point); setVersion((value) => value + 1); setPage(1)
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
    <section className="operation-panel"><h2>Pontos cadastrados</h2>
      <div className="operation-actions"><button className="primary" disabled={!!editing} onClick={() => open('new')}>Novo</button>
        <label>Buscar ponto<input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} /></label>
      </div>
      {[list.error, towns.error, beaches.error, groups.error].filter(Boolean).map((error) => <p key={error} className="operation-error" role="alert">{error}</p>)}
      {!list.rows ? <p role="status">Carregando…</p> : list.rows.items.length === 0 ? <p>Nenhum ponto encontrado.</p> :
        <div className="operation-table"><table><thead><tr>
          {['Código', 'InfoÁguas', 'Praia', 'Município', 'Situação', 'Ações'].map((label) => <th key={label} scope="col">{label}</th>)}
        </tr></thead><tbody>{list.rows.items.map((point) => <tr key={point.code}><td>{point.code}</td><td>{point.registration?.infoAguasNumber ?? '—'}</td>
          <td>{beaches.rows?.find((b) => b.id === point.registration?.beachId)?.name ?? point.beach}</td><td>{point.municipality}</td>
          <td>{point.active ? 'Ativo' : 'Inativo'}</td><td><button disabled={!!editing} onClick={() => open(point)}>Alterar {point.code}</button></td></tr>)}</tbody></table></div>}
      <Pagination page={page} hasNext={!!list.rows?.hasNext} setPage={setPage} />
    </section>
  </div>
}

function Memberships({ point, groups, session, onUpdate }: { point: Point; groups: GroupRef[]; session: Session; onUpdate: (point: Point) => void }) {
  type Membership = NonNullable<Point['registration']>['memberships'][number]
  const [mode, setMode] = useState<'new' | 'edit' | 'end'>()
  const [target, setTarget] = useState<Membership>()
  const [days, setDays] = useState<number[]>([])
  const [groupId, setGroupId] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const path = '/pontos/' + encodeURIComponent(point.code) + '/vinculos'
  function begin(action: typeof mode, membership?: Membership) {
    setTarget(membership); setDays(membership?.collectionDays ?? []); setGroupId(membership?.groupId ?? '')
    setMode(action); setMessage('')
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!mode || !point.registration) return
    const data = new FormData(event.currentTarget)
    setBusy(true); setMessage('')
    try {
      const saved = await request<Membership>(path + (target ? '/' + target.id : '') + (mode === 'end' ? '/encerramento' : ''),
        { method: mode === 'edit' ? 'PUT' : 'POST', csrf: session.csrfToken, data: mode === 'end' ? { end: data.get('end') }
          : { groupId, start: data.get('start'), reason: data.get('reason'), collectionDays: days } })
      onUpdate({ ...point, registration: { ...point.registration,
        memberships: [...point.registration.memberships.filter((m) => m.id !== saved.id), saved] } })
      setMode(undefined)
    } catch (error) { setMessage((error as Error).message) }
    finally { setBusy(false) }
  }
  return <div className="operation-details">
    <h3>Vínculos de monitoramento</h3>
    {message && <p role="alert" className="operation-error">{message}</p>}
    <div className="operation-table"><table><thead><tr><th>Grupo</th><th>Início</th><th>Final</th><th>Motivo</th><th>Ações</th></tr></thead>
      <tbody>{point.registration?.memberships.map((m) => <tr key={m.id}>
        <td>{groups.find((g) => g.id === m.groupId)?.description ?? m.groupId}</td>
        <td>{dateLabel(m.start)}</td><td>{m.end ? dateLabel(m.end) : 'Em aberto'}</td><td>{m.reason ?? '—'}</td>
        <td><div className="operation-actions"><button disabled={!!mode || !!m.end} onClick={() => begin('edit', m)}>Alterar vínculo</button>
          <button disabled={!!mode || !!m.end} onClick={() => begin('end', m)}>Encerrar vínculo</button></div></td>
      </tr>)}</tbody></table></div>
    {!mode ? <button type="button" onClick={() => begin('new')}>Vincular grupo</button> :
      <form key={mode + (target?.id ?? '')} onSubmit={submit}><fieldset className="operation-fieldset operation-grid" disabled={busy}>
        {mode === 'end' ? <label>Data final do vínculo<input name="end" type="date" required min={target?.start} /></label> :
          <>
            <label>Grupo<select disabled={mode === 'edit'} required value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">Selecione</option>{groups.map((group) => <option key={group.id} value={group.id}>{group.description}</option>)}
            </select></label>
            <label>Início do vínculo<input type="date" name="start" required defaultValue={target?.start} readOnly={!!target && target.start <= today()} /></label>
            <label>Motivo<input name="reason" maxLength={500} defaultValue={target?.reason} /></label>
            {groups.find((g) => g.id === groupId)?.description.toLocaleLowerCase() === 'intensificado' &&
              <FieldInput field={{ key: 'days', label: 'Dias de coleta', kind: 'many', options: weekdays }}
                value={days} onChange={(value) => setDays(value as number[])} />}
          </>}
        <div className="operation-actions"><button className="primary">{mode === 'end' ? 'Confirmar encerramento' : 'Salvar vínculo'}</button>
          <button type="button" onClick={() => setMode(undefined)}>Cancelar</button></div>
      </fieldset></form>}
  </div>
}
