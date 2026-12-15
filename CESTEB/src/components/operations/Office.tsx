import { useState, type ComponentType } from 'react'
import type { Permission, Session } from '../../api/balneabilidade'
import { AnnualReport } from './AnnualReport'
import { Bulletins } from './Bulletins'
import { Flags } from './Flags'
import { Audits, Notices } from './History'
import { Imports } from './Imports'
import { MonitoringPoints } from './MonitoringPoints'
import type { PanelProps, Run } from './Panels'
import { Contacts, Criteria, Registries } from './Registry'
import { ImportReferences, LaboratoryResults } from './ResultViews'

const views: { name: string; icon: string; permission: Permission; component: ComponentType<PanelProps> }[] = [
  { name: 'Pontos de monitoramento', icon: 'map-marker-alt', permission: 'BAL_OPERAR', component: MonitoringPoints },
  { name: 'Importação de resultados', icon: 'vial', permission: 'BAL_IMPORTAR', component: Imports },
  { name: 'Boletins e publicação', icon: 'newspaper', permission: 'BAL_OPERAR', component: Bulletins },
  { name: 'Bandeiras', icon: 'flag', permission: 'BAL_SINALIZAR', component: Flags },
  { name: 'Consolidado anual', icon: 'chart-bar', permission: 'BAL_OPERAR', component: AnnualReport },
  { name: 'Auditoria', icon: 'shield-alt', permission: 'BAL_OPERAR', component: Audits },
  { name: 'Cadastros', icon: 'address-book', permission: 'BAL_OPERAR', component: Registries },
  { name: 'Padrões, critérios e conversões', icon: 'sliders-h', permission: 'BAL_OPERAR', component: Criteria },
  { name: 'Destinatários de boletins', icon: 'envelope', permission: 'BAL_OPERAR', component: Contacts },
  { name: 'Resultados laboratoriais', icon: 'flask', permission: 'BAL_IMPORTAR', component: LaboratoryResults },
  { name: 'Consultas de importação', icon: 'clipboard-list', permission: 'BAL_OPERAR', component: ImportReferences },
  { name: 'Avisos operacionais', icon: 'bell', permission: 'BAL_OPERAR', component: Notices },
]

export default function Office({ session }: { session: Session }) {
  const [active, setActive] = useState(() => views.findIndex((view) => session.permissions.includes(view.permission)))
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<{ busy: boolean; error?: string; success?: string }>({ busy: false })
  const PanelContent = views[active]?.component
  const run: Run = async (action, success) => {
    setState({ busy: true })
    try {
      await action()
      if (success) setRevision((version) => version + 1)
      setState({ busy: false, success })
    } catch (error) {
      setState({ busy: false, error: error instanceof Error ? error.message : 'Não foi possível concluir a operação.' })
    }
  }
  if (!PanelContent) return <p role="alert">Seu perfil não possui acesso às funções operacionais.</p>
  return <div className="operation-office">
    <aside aria-label="Funcionalidades da área restrita">
      <h2>Balneabilidade</h2>
      <nav>{views.map((view, index) => session.permissions.includes(view.permission) && (
        <button key={view.name} aria-current={active === index ? 'page' : undefined} onClick={() => {
          setActive(index); setState({ busy: false })
        }}><i className={'fas fa-' + view.icon} aria-hidden="true" /> {view.name}</button>
      ))}</nav>
    </aside>
    <div className="operation-stack">
      <h1>{views[active].name}</h1>
      {state.error && <p className="operation-error" role="alert">{state.error}</p>}
      {state.success && <p className="operation-success" role="status">{state.success}</p>}
      <fieldset disabled={state.busy} className="operation-stack operation-fieldset" aria-busy={state.busy}>
        <legend className="sr-only">{views[active].name}</legend>
        <PanelContent session={session} revision={revision} run={run} />
      </fieldset>
    </div>
  </div>
}
