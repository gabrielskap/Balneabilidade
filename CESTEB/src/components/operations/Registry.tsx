import { useState, type FormEvent } from 'react'
import { dateLabel, request, today, type Session } from '../../api/balneabilidade'
import { FieldInput } from './FieldInput'
import { catalogBase, confirmDiscard, contactCatalogs, criterionCatalogs, registryCatalogs, type Catalog, type Field, type Town, type Value } from './registryCatalogs'
import { useRows } from './useRows'

type Form = Record<string, Value>
type Row = Form & { id: string }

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
