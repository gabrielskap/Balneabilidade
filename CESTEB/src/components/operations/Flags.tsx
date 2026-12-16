import { useState } from 'react'
import { request, type Flag, type Session } from '../../api/balneabilidade'
import { Listing, Panel, type PanelProps, type Run } from './Panels'
import QueryFilters from './QueryFilters'
import { locationFields } from './queryFields'
import { useFilteredPage } from './useRows'

function FlagRow({ flag, run, session }: { flag: Flag; run: Run; session: Session }) {
  const [value, setValue] = useState(flag.installed || '')
  return <tr>
    <td>{flag.pointCode}</td><td>{flag.expected}</td>
    <td>{flag.installed ?? 'Sem confirmação'}{flag.installed && flag.installed !== flag.expected && <strong> · Divergência</strong>}</td>
    <td><form className="operation-actions" onSubmit={(e) => {
      e.preventDefault()
      void run(() => request('/bandeiras/' + encodeURIComponent(flag.pointCode),
        { method: 'PUT', data: { installed: value }, csrf: session.csrfToken }), 'Bandeira em campo registrada.')
    }}>
      <select required aria-label={'Bandeira instalada em ' + flag.pointCode} value={value} onChange={(e) => setValue(e.target.value)}>
        <option value="">Selecione</option><option value="VERDE">Verde</option><option value="VERMELHA">Vermelha</option><option value="SEM_BANDEIRA">Sem bandeira</option>
      </select><button>Registrar</button>
    </form></td>
  </tr>
}

export function Flags({ session, revision, run }: PanelProps) {
  const { list, applyFilters } = useFilteredPage<Flag>('/bandeiras', revision)
  return <Panel title="Sinalização do boletim vigente">
    <QueryFilters fields={locationFields} onApply={applyFilters} />
    <Listing list={list} columns={['Ponto', 'Bandeira prevista', 'Bandeira em campo', 'Atualização']} empty="Nenhuma bandeira prevista no boletim vigente."
      render={(flag) => <FlagRow key={flag.pointCode + (flag.updatedAt ?? '')} flag={flag} run={run} session={session} />} />
  </Panel>
}
