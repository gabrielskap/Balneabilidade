import { booleanValue, type Field, type Value } from './registryCatalogs'

export function FieldInput({ field, value, disabled, onChange }: { field: Field; value: Value; disabled?: boolean; onChange: (value: Value) => void }) {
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
