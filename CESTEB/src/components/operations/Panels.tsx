import type { ReactNode } from 'react'
import type { Session } from '../../api/balneabilidade'
import type { usePage } from './useRows'

export type Run = (action: () => Promise<unknown>, success: string) => Promise<void>
export type PanelProps = {
  session: Session; revision: number; run: Run; openPoints?: () => void
  openView?: (id: string, bulletinId?: string) => void; bulletinId?: string; startBulletin?: boolean
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="operation-panel"><h2>{title}</h2>{children}</section>
}

export function Listing<T>({ list, columns, render, empty, cards }: {
  list: ReturnType<typeof usePage<T>>; columns: string[]; render: (item: T) => ReactNode; empty: string; cards?: (item: T) => ReactNode
}) {
  if (list.error) return <p role="alert" className="operation-error">{list.error}</p>
  if (!list.data) return <p role="status">Carregando…</p>
  return <>
    {list.data.items.length > 0 ? cards ? <ul className="workspace-cards">
      {list.data.items.map(cards)}
    </ul> : <div className="operation-table"><table>
      <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{list.data.items.map(render)}</tbody>
    </table></div> : <p>{empty}</p>}
    <Pagination page={list.page} hasNext={list.data.hasNext} setPage={list.setPage} />
  </>
}

export function Pagination({ page, hasNext, setPage }: { page: number; hasNext: boolean; setPage: (page: number) => void }): ReactNode {
  return (page > 1 || hasNext) && <nav className="operation-actions" aria-label="Paginação">
    <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button><span>Página {page}</span>
    <button type="button" disabled={!hasNext} onClick={() => setPage(page + 1)}>Próxima</button>
  </nav>
}
