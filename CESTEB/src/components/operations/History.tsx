import { useState } from 'react'
import { timeLabel, type Audit } from '../../api/balneabilidade'
import { Listing, Panel, type PanelProps } from './Panels'
import { usePage } from './useRows'

export function Audits({ revision }: PanelProps) {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const list = usePage<Audit>('/auditoria?' + new URLSearchParams(filters), revision)
  return <Panel title="Histórico de operações">
    <HistoryFilters fields={{ usuario: 'Usuário', funcionalidade: 'Funcionalidade', acao: 'Ação' }} onApply={(value) => { setFilters(value); list.setPage(1) }} />
    <Listing list={list} columns={['Data', 'Usuário', 'Funcionalidade', 'Ação', 'Entidade', 'Integração', 'Alterações']} empty="Nenhuma operação registrada."
      render={(a) => <tr key={a.id}><td>{timeLabel(a.at)}</td><td>{a.user}</td><td>{a.function ?? '—'}</td><td>{a.action}</td><td>{a.entity}</td>
        <td>{a.integrationResult ?? '—'}</td>
        <td>{(a.before || a.after) && <details><summary>Ver detalhes</summary>
          {a.before && <><strong>Antes</strong><pre>{a.before}</pre></>}
          {a.after && <><strong>Depois</strong><pre>{a.after}</pre></>}</details>}</td></tr>} />
  </Panel>
}

function HistoryFilters({ fields, onApply }: { fields: Record<string, string>; onApply: (value: Record<string, string>) => void }) {
  return <form className="operation-grid" onSubmit={(e) => {
    e.preventDefault()
    const data = Object.fromEntries([...new FormData(e.currentTarget)].filter(([, value]) => value).map(([key, value]) =>
      [key, key === 'de' || key === 'ate' ? new Date(String(value)).toISOString() : String(value)]))
    onApply(data)
  }}>
    {Object.entries(fields).map(([key, label]) => <label key={key}>{label}<input name={key} /></label>)}
    <label>Data e hora inicial<input name="de" type="datetime-local" /></label>
    <label>Data e hora final<input name="ate" type="datetime-local" /></label>
    <div className="operation-actions"><button>Pesquisar</button><button type="reset" onClick={() => onApply({})}>Limpar</button></div>
  </form>
}

export function Notices({ revision }: PanelProps) {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const list = usePage<{ id: string; at: string; subject: string; message: string; entity: string }>('/avisos?' + new URLSearchParams(filters), revision)
  return <Panel title="Avisos do ciclo">
    <HistoryFilters fields={{ assunto: 'Assunto ou tipo' }} onApply={(value) => { setFilters(value); list.setPage(1) }} />
    <Listing list={list} columns={['Data e hora', 'Assunto', 'Mensagem', 'Referência']} empty="Nenhum aviso encontrado."
      render={(notice) => <tr key={notice.id}><td>{timeLabel(notice.at)}</td><td>{notice.subject}</td><td>{notice.message}</td><td>{notice.entity}</td></tr>} />
  </Panel>
}
