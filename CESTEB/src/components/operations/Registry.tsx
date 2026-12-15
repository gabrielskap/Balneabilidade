import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { dateLabel, request, today, type Page, type Point, type Session } from '../../api/balneabilidade'

type Option = { value: string | number; label: string }
type Value = string | number | boolean | (string | number)[] | null
type Form = Record<string, Value>
type Row = Form & { id: string }
type Town = { id: number; name: string; abbreviation: string; active: boolean; partner: boolean; ugrhiCode?: string; ugrhiName?: string }
type BeachRef = { id: string; name: string; municipalityIds: number[]; active: boolean }
type GroupRef = { id: string; description: string; start: string; end?: string; exclusive: boolean }
type Field = {
  key: string; label: string; kind?: 'number' | 'date' | 'email' | 'tel' | 'area' | 'options' | 'many' | 'emails'
  options?: Option[]; required?: boolean; limit?: number; step?: string; immutable?: boolean
}
type Catalog = { route: string; name: string; fields: Field[]; readOnly?: boolean; note?: string; lockStart?: boolean; lockRule?: boolean; editOnly?: boolean }
const catalogBase = '/cadastros/'
const week = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']
const weekdays = week.map((label, value) => ({ label, value }))
const yesNo = [{ value: 'true', label: 'Sim' }, { value: 'false', label: 'Não' }]
const statusOptions = [{ value: 'true', label: 'Ativo' }, { value: 'false', label: 'Inativo' }]
const status: Field = { key: 'active', label: 'Situação', kind: 'options', options: statusOptions, required: true }
const dates: Field[] = [{ key: 'start', label: 'Vigência inicial', kind: 'date', required: true }, { key: 'end', label: 'Vigência final', kind: 'date' }]
const confirmDiscard = () => window.confirm('As informações inseridas não foram salvas. Deseja abandonar a tela?')
const booleanValue = (key: string) => ['active', 'partner', 'publish', 'sundayFromAutoLab', 'exclusive', 'lastSample', 'optIn'].includes(key)
const optionLabels = (labels: string[]) => labels.map((label) => ({ value: label, label }))

function registryCatalogs(towns: Town[]): Catalog[] {
  const municipalityOptions = towns.map((town) => ({ value: town.id, label: town.name }))
  const townField: Field = { key: 'municipalityId', label: 'Município', kind: 'options', options: municipalityOptions, required: true }
  return [
    { route: 'praias', name: 'Praias', fields: [
      { key: 'name', label: 'Nome da praia', required: true, limit: 50 },
      { key: 'abbreviation', label: 'Sigla da praia', required: true, limit: 10, immutable: true },
      { key: 'lengthMeters', label: 'Extensão em metros', kind: 'number', step: '0.001', required: true },
      { key: 'municipalityIds', label: 'Municípios de abrangência', kind: 'many', options: municipalityOptions, required: true }, status,
    ] },
    { route: 'municipios', name: 'Municípios litorâneos', readOnly: true,
      note: 'Consulta da referência municipal. No ambiente de desenvolvimento, a carga padrão vem dos dados demonstrativos.',
      fields: [{ key: 'name', label: 'Município' }, { key: 'abbreviation', label: 'Sigla litorânea' },
        { key: 'partner', label: 'Conveniado', options: yesNo }, status, { key: 'ugrhiCode', label: 'Código UGRHI' }, { key: 'ugrhiName', label: 'UGRHI' }] },
    { route: 'laboratorios', name: 'Laboratórios conveniados', fields: [
      { key: 'name', label: 'Nome do laboratório', required: true, limit: 120 }, townField,
      { key: 'email', label: 'E-mail', kind: 'email', limit: 254 }, { key: 'phone', label: 'Telefone com DDD', kind: 'tel', limit: 30 },
      { key: 'collectionDays', label: 'Dias de coleta', kind: 'many', options: weekdays },
      { key: 'agreement', label: 'Detalhamento do convênio', kind: 'area', limit: 1000 }, status,
    ] },
    { route: 'grupos', name: 'Grupos de pontos', lockStart: true, fields: [
      { key: 'description', label: 'Descrição do grupo', required: true, limit: 50 },
      { key: 'publish', label: 'Apresenta no boletim', kind: 'options', options: yesNo, required: true },
      { key: 'sundayFromAutoLab', label: 'Gera data de domingo no AutoLab', kind: 'options', options: yesNo, required: true },
      { key: 'exclusive', label: 'Grupo exclusivo', kind: 'options', options: yesNo, required: true },
      { key: 'reason', label: 'Motivo da criação', kind: 'area', limit: 500 }, ...dates,
    ] },
    { route: 'operadores', name: 'Operadores de bandeiras', fields: [
      { key: 'name', label: 'Empresa operadora', required: true, limit: 120 },
      { key: 'emails', label: 'Endereços de e-mail', kind: 'emails' },
      { key: 'phone', label: 'Telefone 1 com DDD', kind: 'tel', limit: 30 },
      { key: 'alternatePhone', label: 'Telefone 2 com DDD', kind: 'tel', limit: 30 }, status,
    ] },
    { route: 'tipos-boletim', name: 'Tipos de boletim', readOnly: true,
      fields: [{ key: 'code', label: 'Código' }, { key: 'name', label: 'Tipo de boletim' }, status] },
  ]
}

function criterionCatalogs(): Catalog[] {
  const text = (key: string, label: string, required = true): Field => ({ key, label, required, limit: 60 })
  const number = (key: string, label: string, required = true): Field => ({ key, label, kind: 'number', step: 'any', required })
  const options = (key: string, label: string, list: string[], required = true): Field =>
    ({ key, label, kind: 'options', options: optionLabels(list), required })
  const signs = ['<', '<=', '=', '>=', '>']
  const common: Field[] = [options('indicator', 'Parâmetro', ['ENTEROCOCOS', 'ECOLI', 'COLIFORMES']), text('unit', 'Unidade padrão')]
  const limit = [options('sign', 'Sinal do limite', signs), number('limit', 'Valor de referência')]
  const bounds = (unit: string) => [options('lowerSign', 'Sinal inicial', signs, false), number('lowerBound', unit + ' inicial', false),
    options('upperSign', 'Sinal final', signs, false), number('upperBound', unit + ' final', false)]
  const description: Field = { key: 'description', label: 'Descritivo', kind: 'area', required: true, limit: 500 }
  const legal = [text('category', 'Categoria'), text('categoryCode', 'Sigla da categoria'), text('subcategory', 'Subcategoria', false),
    text('subcategoryCode', 'Sigla da subcategoria', false)]
  const annualGrade = options('grade', 'Classificação anual', ['Ótima', 'Boa', 'Regular', 'Ruim', 'Péssima'])
  const criteria = (kind: string, name: string, fields: Field[]): Catalog => ({ route: 'criterios/' + kind, name, lockRule: true,
    note: kind.startsWith('legal-') ? 'Os cálculos locais usam padrões legais vigentes aplicáveis. A homologação institucional dos limites permanece pendente.'
      : 'Cadastro para validação técnica. A aplicação destes critérios ao cálculo anual depende de homologação.',
    fields: [description, ...fields, ...dates] })
  return [
    criteria('legal-mensal', 'Padrão legal mensal', [...common, ...limit, ...legal]),
    criteria('legal-semanal', 'Padrão legal semanal', [...common, ...limit, number('percent', 'Percentual nas coletas'),
      { key: 'lastSample', label: 'Corresponde à última coleta', kind: 'options', options: yesNo, required: true }, ...legal]),
    criteria('oms', 'Critérios OMS', [...common, ...bounds('Valor'), options('grade', 'Classificação OMS', ['Muito Boa', 'Boa', 'Regular', 'Ruim'])]),
    criteria('anual-mensal', 'Critério anual mensal', [...common, ...limit, ...bounds('Percentual'), annualGrade]),
    criteria('anual-semanal', 'Critério anual semanal', [text('category', 'Categoria do padrão legal'), text('subcategory', 'Subcategoria do padrão legal', false),
      ...bounds('Percentual'), annualGrade]),
    { route: 'conversoes', name: 'Conversões de unidade', fields: [
      { ...text('source', 'Unidade de origem'), immutable: true }, { ...text('destination', 'Unidade de destino'), immutable: true },
      { ...number('factor', 'Fator multiplicador'), immutable: true },
      { ...description, required: false, label: 'Descrição da conversão', immutable: true }, status,
    ] },
  ]
}

function contactCatalogs(towns: Town[]): Catalog[] {
  const fields: Field[] = [
    { key: 'email', label: 'E-mail', kind: 'email', required: true, limit: 254 },
    { key: 'municipalityId', label: 'Município', kind: 'options', required: true, options: towns.map((town) => ({ value: town.id, label: town.name })) },
    { key: 'uf', label: 'UF', kind: 'options', options: optionLabels(['SP']), required: true }, status,
  ]
  return [
    { route: 'destinatarios/cidadaos', name: 'Cidadãos', editOnly: true,
      fields: [{ key: 'name', label: 'Nome do cidadão', required: true, limit: 120 }, ...fields,
        { key: 'optIn', label: 'Opção de recebimento', kind: 'options', options: yesNo, required: true }] },
    { route: 'destinatarios/instituicoes', name: 'Instituições', fields: [
      { key: 'name', label: 'Nome do responsável', required: true, limit: 120 },
      { key: 'organisation', label: 'Empresa ou instituição', required: true, limit: 160 }, ...fields,
    ] },
  ]
}

function useRows<T>(path: string, refresh = 0) {
  const [result, setResult] = useState<{ rows?: T; error?: string }>({})
  useEffect(() => {
    const controller = new AbortController()
    request<T>(path, { signal: controller.signal }).then((rows) => setResult({ rows })).catch((error: Error) => {
      if (!controller.signal.aborted) setResult({ error: error.message })
    })
    return () => controller.abort()
  }, [path, refresh])
  return result
}

function FieldInput({ field, value, disabled, onChange }: { field: Field; value: Value; disabled?: boolean; onChange: (value: Value) => void }) {
  const { label, kind, required, options, limit, step } = field
  const scalar = value === null || Array.isArray(value) ? '' : String(value)
  if (kind === 'many') {
    const selected = Array.isArray(value) ? value : []
    return <fieldset className="operation-checks" disabled={disabled}>
      <legend>{label}</legend>
      <div className="operation-choice-list">
        {options?.map((item) => <label key={item.value}><input type="checkbox" checked={selected.includes(item.value)}
          onChange={(e) => onChange(e.target.checked ? [...selected, item.value] : selected.filter((choice) => choice !== item.value))} />
          {item.label}</label>)}
      </div>
    </fieldset>
  }
  if (kind === 'options') return <label>{label}<select value={scalar} disabled={disabled} required={required} onChange={(e) => {
    const value = e.target.value
    const option = options?.find((item) => String(item.value) === value)
    onChange(value === '' ? null : booleanValue(field.key) ? value === 'true' : option?.value ?? value)
  }}><option value="">Selecione</option>{options?.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
  if (kind === 'area' || kind === 'emails') return <label>{label}<textarea rows={3} readOnly={disabled} maxLength={limit}
    placeholder={kind === 'emails' ? 'Separe os e-mails por vírgula ou nova linha' : undefined} required={required}
    value={Array.isArray(value) ? value.join(', ') : scalar} onChange={(e) => onChange(e.target.value)} /></label>
  return <label>{label}<input type={kind ?? 'text'} readOnly={disabled} required={required} maxLength={limit} step={step}
    value={scalar} onChange={(e) => onChange(kind === 'number' ? e.target.value === '' ? null : e.target.valueAsNumber : e.target.value)} /></label>
}

function display(field: Field, value: Value | undefined): string {
  const label = (item: string | number | boolean) => field.options?.find((opt) => String(opt.value) === String(item))?.label ?? String(item)
  if (value === null || value === undefined || value === '' || Array.isArray(value) && value.length === 0) return '—'
  if (Array.isArray(value)) return value.map(label).join(', ')
  if (field.kind === 'date') return dateLabel(String(value))
  return label(value)
}

function CatalogPanel({ catalog, session }: { catalog: Catalog; session: Session }) {
  const [edit, setEdit] = useState<{ id?: string; initial: Form; values: Form }>()
  const [version, setVersion] = useState(0)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState({ error: '', success: '' })
  const [busy, setBusy] = useState(false)
  const { rows, error } = useRows<Row[]>(catalogBase + catalog.route, version)
  const filtering = search.trim().toLocaleLowerCase()
  const filtered = rows?.filter((row) => catalog.fields.some((field) => display(field, row[field.key]).toLocaleLowerCase().includes(filtering)))
  async function save(event: FormEvent) {
    event.preventDefault()
    if (!edit) return
    const missing = catalog.fields.find((f) => f.kind === 'many' && f.required && !(edit.values[f.key] as Value[] | undefined)?.length)
    if (missing) { setMessage({ error: 'Selecione pelo menos um item em ' + missing.label + '.', success: '' }); return }
    setBusy(true)
    setMessage({ error: '', success: '' })
    try {
      const values = Object.fromEntries(catalog.fields.map((field) => {
        const value = edit.values[field.key]
        if (field.kind === 'emails') return [field.key, Array.isArray(value) ? value : String(value ?? '').split(/[,;\n]+/).map((email) => email.trim()).filter(Boolean)]
        if (field.kind === 'many') return [field.key, value ?? []]
        return [field.key, value === '' ? null : value ?? null]
      }))
      await request(catalogBase + catalog.route + (edit.id ? '/' + edit.id : ''), {
        method: edit.id ? 'PUT' : 'POST', data: values, csrf: session.csrfToken,
      })
      setEdit(undefined)
      setVersion((value) => value + 1)
      setMessage({ success: 'Registro salvo.', error: '' })
    } catch (error) {
      setMessage({ success: '', error: error instanceof Error ? error.message : 'Falha ao salvar cadastro.' })
    } finally { setBusy(false) }
  }
  return <div className="operation-stack">
    {message.error && <p className="operation-error" role="alert">{message.error}</p>}
    {message.success && <p className="operation-success" role="status">{message.success}</p>}
    {edit && <section className="operation-panel" aria-label={edit.id ? 'Alterar registro' : 'Novo registro'}>
      <h2>{edit.id ? 'Alterar registro' : 'Novo registro'}</h2>
      <form onSubmit={save}><fieldset disabled={busy} className="operation-fieldset operation-grid">
        {catalog.fields.map((field) => <FieldInput key={field.key} field={field} value={edit.values[field.key] ?? null}
          disabled={!!edit.id && (field.immutable || String(edit.initial.start ?? '') <= today() &&
            (catalog.lockStart && field.key === 'start' || catalog.lockRule && !['description', 'end'].includes(field.key)))}
          onChange={(value) => setEdit({ ...edit, values: { ...edit.values, [field.key]: value } })} />)}
        <div className="operation-actions"><button className="primary">Salvar</button><button type="button" onClick={() => {
          if (JSON.stringify(edit.initial) === JSON.stringify(edit.values) || confirmDiscard()) setEdit(undefined)
        }}>Cancelar</button></div>
      </fieldset></form>
    </section>}
    <section className="operation-panel"><h2>{catalog.name}</h2>
      {catalog.note && <p>{catalog.note}</p>}
      <div className="operation-actions">
        {!catalog.readOnly && !catalog.editOnly && !edit && <button className="primary" onClick={() => setEdit({ initial: {}, values: {} })}>Novo</button>}
        <label>Buscar na consulta<input type="search" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      </div>
      {error ? <p role="alert" className="operation-error">{error}</p> : !filtered ? <p role="status">Carregando…</p> :
        filtered.length === 0 ? <p>Nenhum registro encontrado.</p> :
          <div className="operation-table"><table>
            <thead><tr>{catalog.fields.map((field) => <th key={field.key} scope="col">{field.label}</th>)}
              {!catalog.readOnly && <th scope="col">Ações</th>}</tr></thead>
            <tbody>{filtered.map((row) => <tr key={row.id ?? String(row.code)}>
              {catalog.fields.map((field) => <td key={field.key}>{display(field, row[field.key])}</td>)}
              {!catalog.readOnly && <td><button disabled={!!edit} onClick={() => setEdit({ id: row.id, initial: row, values: row })}>Alterar</button></td>}
            </tr>)}</tbody>
          </table></div>}
    </section>
  </div>
}

export function Registries({ session }: { session: Session }) {
  return <TownCatalogs session={session} catalogs={registryCatalogs} />
}

export function Contacts({ session }: { session: Session }) {
  return <TownCatalogs session={session} catalogs={contactCatalogs} />
}

export function Criteria({ session }: { session: Session }) {
  return <CatalogTabs session={session} catalogs={criterionCatalogs()} />
}

function TownCatalogs({ session, catalogs }: { session: Session; catalogs: (towns: Town[]) => Catalog[] }) {
  const { rows, error } = useRows<Town[]>(catalogBase + 'municipios')
  if (error) return <p className="operation-error" role="alert">{error}</p>
  if (!rows) return <p role="status">Carregando referências…</p>
  return <CatalogTabs session={session} catalogs={catalogs(rows)} />
}

function CatalogTabs({ session, catalogs }: { session: Session; catalogs: Catalog[] }) {
  const [selected, setSelected] = useState(catalogs[0].route)
  const catalog = catalogs.find((item) => item.route === selected)!
  return <>
    <nav className="operation-actions" aria-label="Cadastros">{catalogs.map((item) =>
      <button key={item.route} aria-current={item.route === selected ? 'page' : undefined}
        onClick={() => setSelected(item.route)}>{item.name}</button>)}</nav>
    <CatalogPanel key={selected} catalog={catalog} session={session} />
  </>
}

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

function Pagination({ page, hasNext, setPage }: { page: number; hasNext: boolean; setPage: (page: number) => void }): ReactNode {
  return (page > 1 || hasNext) && <nav className="operation-actions" aria-label="Paginação">
    <button disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button><span>Página {page}</span>
    <button disabled={!hasNext} onClick={() => setPage(page + 1)}>Próxima</button>
  </nav>
}
