import type { ReactNode } from 'react'

export function WorkspaceHeading({ label, title, description, children }: {
  label: string; title: string; description: string; children?: ReactNode
}) {
  return <header className="workspace-heading">
    <div><p className="workspace-label">{label}</p><h1 tabIndex={-1}>{title}</h1><p>{description}</p></div>
    {children && <div className="operation-actions">{children}</div>}
  </header>
}

export function WorkspaceTabs<T extends string>({ label, selected, onChange, items }: {
  label: string; selected: T; onChange: (value: T) => void; items: readonly (readonly [T, string])[]
}) {
  return <nav className="workspace-tabs" aria-label={label}>
    {items.map(([value, text]) => <button key={value} type="button" aria-current={selected === value ? 'page' : undefined}
      onClick={() => onChange(value)}>{text}</button>)}
  </nav>
}

export function WorkspaceNotice({ title, children, warning = false }: { title: string; children: ReactNode; warning?: boolean }) {
  return <div className={'workspace-notice' + (warning ? ' warning' : '')}>
    <i className={warning ? 'fas fa-exclamation-triangle' : 'fas fa-info-circle'} aria-hidden="true" />
    <p><strong>{title}</strong> {children}</p>
  </div>
}

export function WorkspacePanelTitle({ title, children, subtitle }: { title: string; children?: ReactNode; subtitle?: string }) {
  return <div className="workspace-panel-title">
    <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{children}
  </div>
}

export function WorkspaceBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'green' | 'red' | 'blue' | 'amber' | 'neutral' }) {
  return <span className={'workspace-badge ' + tone}>{children}</span>
}
