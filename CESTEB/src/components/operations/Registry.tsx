import { useState, type FormEvent, type ReactNode } from 'react'
import { dateLabel, request, today, type Session } from '../../api/balneabilidade'
import { FieldInput } from './FieldInput'
import { Listing } from './Panels'
import QueryFilters, { type QueryField } from './QueryFilters'
import { periodFields } from './queryFields'
import { catalogBase, confirmDiscard, type Catalog, type Field, type Value } from './registryCatalogs'
import { useFilteredPage } from './useRows'
import { WorkspaceBadge, WorkspacePanelTitle } from './Workspace'

type Form = Record<string, Value>
type Row = Form & { id: string }

function display(field: Field, value: Value | undefined): string {
  const label = (item: string | number | boolean) => field.options?.find((opt) => String(opt.value) === String(item))?.label ?? String(item)
  if (value === null || value === undefined || value === '' || Array.isArray(value) && value.length === 0) return '—'
  if (Array.isArray(value)) return value.map(label).join(', ')
  if (field.kind === 'date') return dateLabel(String(value))
  return label(value)
}

export function CatalogPanel({ catalog, session, createLabel = 'Novo', cardLayout, startNew = false, revision = 0, layout }: {
  catalog: Catalog; session: Session; createLabel?: string; startNew?: boolean; revision?: number; cardLayout?: 'groups' | 'operators'
  layout?: { columns: string[]; cells: (row: Row) => ReactNode[]; formCatalogs?: Catalog[]; notice?: ReactNode; filters?: QueryField[]; action?: ReactNode }
}) {
  const [edit, setEdit] = useState<{ id?: string; replaces?: string; initial: Form; values: Form; route?: string } | undefined>(() => startNew ? { initial: {}, values: {} } : undefined)
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState({ error: '', success: '' })
  const [busy, setBusy] = useState(false)
  const { list, applyFilters } = useFilteredPage<Row>(catalogBase + catalog.route, revision + version)
  const formCatalog = layout?.formCatalogs?.find((entry) => entry.route === edit?.route) ?? layout?.formCatalogs?.[0] ?? catalog
  const rowRoute = (row: Row) => layout?.formCatalogs?.find((entry) => entry.route === 'criterios/' + row.kind)?.route
  const filters: QueryField[] = [{ name: 'busca', label: 'Buscar na consulta', type: 'search' }]
  if (catalog.route === 'grupos' || catalog.route.startsWith('criterios/')) filters.push(...periodFields)
  async function save(event: FormEvent) {
    event.preventDefault()
    if (!edit) return
    const missing = formCatalog.fields.find((f) => f.kind === 'many' && f.required && !(edit.values[f.key] as Value[] | undefined)?.length)
    if (missing) { setMessage({ error: 'Selecione pelo menos um item em ' + missing.label + '.', success: '' }); return }
    setBusy(true)
    setMessage({ error: '', success: '' })
    try {
      const values = Object.fromEntries(formCatalog.fields.map((field) => {
        const value = edit.values[field.key]
        if (field.kind === 'emails') return [field.key, Array.isArray(value) ? value : String(value ?? '').split(/[,;\n]+/).map((email) => email.trim()).filter(Boolean)]
        if (field.kind === 'many') return [field.key, value ?? []]
        return [field.key, value === '' ? null : value ?? null]
      }))
      await request(catalogBase + formCatalog.route + (edit.replaces ? '/' + edit.replaces + '/versoes' : edit.id ? '/' + edit.id : ''), {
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
      <h2>{edit.replaces ? 'Nova versão do critério' : edit.id ? 'Alterar registro' : 'Novo registro'}</h2>
      {edit.replaces && <p>O início da nova vigência deve ser futuro. A vigência anterior termina na véspera.</p>}
      <form onSubmit={save}><fieldset disabled={busy} className="operation-fieldset operation-grid">
        {layout?.formCatalogs && !edit.id && !edit.replaces && <label>Periodicidade<select value={formCatalog.route}
          onChange={(event) => setEdit({ ...edit, route: event.target.value })}>
          {layout.formCatalogs.map((entry) => <option key={entry.route} value={entry.route}>{entry.route.endsWith('-mensal') ? 'Mensal' : 'Semanal'}</option>)}
        </select></label>}
        {formCatalog.fields.map((field) => <FieldInput key={field.key} field={field} value={edit.values[field.key] ?? null}
          disabled={!!edit.replaces && ['indicator', 'grade', 'categoryCode', 'subcategoryCode', 'subcategory', 'lastSample'].includes(field.key) ||
            !!edit.id && (field.immutable || String(edit.initial.start ?? '') <= today() &&
            (catalog.lockStart && field.key === 'start' || catalog.lockRule && !['description', 'end'].includes(field.key)))}
          onChange={(value) => setEdit({ ...edit, values: { ...edit.values, [field.key]: value } })} />)}
        <div className="operation-actions"><button className="primary">Salvar</button><button type="button" onClick={() => {
          if (JSON.stringify(edit.initial) === JSON.stringify(edit.values) || confirmDiscard()) setEdit(undefined)
        }}>Cancelar</button></div>
      </fieldset></form>
    </section>}
    <section className={'operation-panel' + (cardLayout === 'groups' ? ' workspace-group-cards' : '')}>
      <WorkspacePanelTitle title={catalog.name} subtitle={catalog.note}>
        {layout?.action}
        {!catalog.readOnly && !catalog.editOnly && !edit && <button type="button" className="workspace-action" onClick={() => setEdit({ initial: {}, values: {} })}><i className="fas fa-plus" aria-hidden="true" /> {createLabel}</button>}
      </WorkspacePanelTitle>
      {layout?.notice}
      {(!layout || !!layout.filters?.length) && <div className="workspace-filters"><QueryFilters fields={layout?.filters ?? filters} onApply={applyFilters} /></div>}
      <Listing list={list} columns={[...(layout?.columns ?? [...catalog.fields.map((field) => field.label), ...(catalog.lockRule ? ['Versão'] : [])]), ...(catalog.readOnly ? [] : ['Ações'])]}
        {...(cardLayout && { cards: (row: Row) => <li key={row.id}><CatalogCard layout={cardLayout} row={row} catalog={catalog}>
          <button className="workspace-link" type="button" disabled={!!edit} onClick={() => setEdit({ id: row.id, initial: row, values: row })}>Editar {cardLayout === 'operators' ? 'empresa' : 'grupo'}</button>
        </CatalogCard></li> })}
        empty="Nenhum registro encontrado." render={(row) => <tr key={row.id ?? String(row.code)}>
          {layout ? layout.cells(row).map((cell, index) => <td key={layout.columns[index]}>{cell}</td>) : <>
            {catalog.fields.map((field) => <td key={field.key}>{field.key === 'active'
              ? <WorkspaceBadge tone={row.active ? 'green' : 'neutral'}>{display(field, row[field.key])}</WorkspaceBadge> : display(field, row[field.key])}</td>)}
            {catalog.lockRule && <td><WorkspaceBadge>v{row.version ?? 1}</WorkspaceBadge></td>}
          </>}
          {!catalog.readOnly && <td><div className="operation-actions">
            <button className="workspace-link" disabled={!!edit} onClick={() => setEdit({ id: row.id, initial: row, values: row, route: rowRoute(row) })}>{catalog.route === 'conversoes' ? 'Alterar situação' : catalog.route.startsWith('destinatarios/') ? 'Alterar' : 'Editar'}</button>
            {catalog.lockRule && (!row.end || String(row.end) >= today()) && <button className="workspace-link" disabled={!!edit}
              onClick={() => setEdit({ replaces: row.id, initial: row, values: { ...row, start: '', end: null }, route: rowRoute(row) })}>Nova versão</button>}
          </div></td>}
        </tr>} />
    </section>
  </div>
}

function CatalogCard({ layout, row, catalog, children }: { layout: 'groups' | 'operators'; row: Row; catalog: Catalog; children: ReactNode }) {
  const label = (key: string) => display(catalog.fields.find((field) => field.key === key)!, row[key])
  return <article className="workspace-card">
    <div className="workspace-heading-row"><h3>{layout === 'groups' ? label('description') : label('name')}</h3>
      {layout === 'operators' ? <WorkspaceBadge tone={row.active ? 'green' : 'neutral'}>{label('active')}</WorkspaceBadge> :
        <WorkspaceBadge tone="blue">{row.pointCount ?? 0} pontos</WorkspaceBadge>}</div>
    {layout === 'groups' ? <>
      <p>{label('reason')}</p>
      <div className="operation-actions">
        <WorkspaceBadge tone="green">Apresenta boletim · {label('publish')}</WorkspaceBadge>
        <WorkspaceBadge tone="blue">Domingo AutoLab · {label('sundayFromAutoLab')}</WorkspaceBadge>
        <WorkspaceBadge>Exclusivo · {label('exclusive')}</WorkspaceBadge>
      </div>
      <p>Vigência de {label('start')} {row.end ? 'a ' + label('end') : 'sem fim definido'}</p>
    </> : <>
      <p><strong>E-mails</strong> {label('emails')}</p>
      <p><strong>Telefones</strong> {label('phone')}{row.alternatePhone && ' / ' + label('alternatePhone')}</p>
    </>}
    {children}
  </article>
}
