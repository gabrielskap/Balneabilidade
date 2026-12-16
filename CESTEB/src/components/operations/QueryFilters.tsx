import type { FormEvent } from 'react'

export type QueryField = { name: string; label: string; type?: 'date' | 'search' }

export default function QueryFilters({ fields, onApply }: {
  fields: readonly QueryField[]
  onApply: (values: Record<string, string>) => void
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const entries = Array.from(new FormData(event.currentTarget), ([name, value]) => [name, String(value).trim()])
    onApply(Object.fromEntries(entries.filter(([, value]) => value !== '')))
  }

  return <form className="operation-grid" onSubmit={submit}>
    {fields.map(({ name, label, type }) => <label key={name}>{label}<input name={name} type={type ?? 'text'} /></label>)}
    <div className="operation-actions">
      <button type="submit">Pesquisar</button>
      <button type="reset" onClick={() => onApply({})}>Limpar filtros</button>
    </div>
  </form>
}
