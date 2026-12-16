import { useRef, useState, type ComponentType } from 'react'
import { request, type Permission, type Session } from '../../api/balneabilidade'
import { BeachGroups } from './BeachGroups'
import { Bulletins } from './Bulletins'
import { Calculations } from './Calculations'
import { Flags } from './Flags'
import { Audits, CommunicationsWorkspace } from './History'
import { ImportWorkspace } from './Imports'
import { MonitoringPoints } from './MonitoringPoints'
import { Channels, Overview } from './Overview'
import type { PanelProps, Run } from './Panels'
import { PublicationChecklist } from './PublicationChecklist'
import { Reports } from './Reports'
import { LaboratoryResults } from './ResultViews'

const views: { id: string; name: string; icon: string; permission: Permission; component?: ComponentType<PanelProps>; group?: string }[] = [
  { id: 'overview', name: 'Visão Geral', icon: 'tachometer-alt', permission: 'BAL_OPERAR' },
  { id: 'importacao', name: 'AutoLab e Migração', icon: 'database', permission: 'BAL_IMPORTAR', component: ImportWorkspace, group: 'importacao' },
  { id: 'inconsistencias', name: 'AutoLab e Migração', icon: 'database', permission: 'BAL_OPERAR', component: (props) => <ImportWorkspace {...props} initial="pendencias" />, group: 'importacao' },
  { id: 'pontos', name: 'Pontos de Balneabilidade', icon: 'map-pin', permission: 'BAL_OPERAR', component: MonitoringPoints },
  { id: 'cadastros', name: 'Praias e Grupos', icon: 'layer-group', permission: 'BAL_OPERAR', component: BeachGroups },
  { id: 'resultados', name: 'Laboratórios e Resultados', icon: 'flask', permission: 'BAL_IMPORTAR', component: LaboratoryResults },
  { id: 'bandeiras', name: 'Bandeiras e Mastros', icon: 'flag', permission: 'BAL_SINALIZAR', component: Flags },
  { id: 'padroes', name: 'Padrões e Cálculos', icon: 'calculator', permission: 'BAL_OPERAR', component: Calculations },
  { id: 'boletins', name: 'Boletins', icon: 'newspaper', permission: 'BAL_OPERAR', component: Bulletins },
  { id: 'relatorios', name: 'Relatórios e Consultas', icon: 'chart-bar', permission: 'BAL_OPERAR', component: Reports },
  { id: 'checklist', name: 'Checklist e Publicação', icon: 'clipboard-check', permission: 'BAL_OPERAR', component: PublicationChecklist },
  { id: 'avisos', name: 'Comunicações e Avisos', icon: 'bell', permission: 'BAL_OPERAR', component: CommunicationsWorkspace },
  { id: 'canais', name: 'Canais Externos', icon: 'share-alt', permission: 'BAL_OPERAR', component: Channels },
  { id: 'auditoria', name: 'Segurança e Auditoria', icon: 'shield-alt', permission: 'BAL_OPERAR', component: Audits },
]

export default function Office({ session }: { session: Session }) {
  const allowed = views.filter((view) => session.permissions.includes(view.permission))
  const [active, setActive] = useState(() => allowed[0]?.id)
  const [bulletinId, setBulletinId] = useState<string>()
  const [startBulletin, setStartBulletin] = useState(false)
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<{ busy: boolean; error?: string; success?: string }>({ busy: false })
  const view = allowed.find((item) => item.id === active) ?? allowed[0]
  const PanelContent = view?.component
  const menu = allowed.filter((item, index) => !item.group || allowed.findIndex((entry) => entry.group === item.group) === index)
  const content = useRef<HTMLDivElement>(null)
  const canOpen = (id: string) => allowed.some((item) => item.id === id)
  function open(id: string, recordId?: string, start = false) {
    if (!canOpen(id) || (id === view?.id && recordId === bulletinId && start === startBulletin)) return
    setActive(id)
    setBulletinId(recordId)
    setStartBulletin(start)
    setState({ busy: false })
    requestAnimationFrame(() => {
      content.current?.querySelector('h1')?.focus({ preventScroll: true })
      window.scrollTo({ top: 0 })
    })
  }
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
  if (!view) return <p role="alert">Seu perfil não possui acesso às funções operacionais.</p>
  return <div className="operation-office">
    <aside aria-label="Funcionalidades da área restrita">
      <div className="operation-module">
        <p>Módulo</p>
        <h2><i className="fas fa-circle" aria-hidden="true" /> Balneabilidade</h2>
        <nav aria-label="Balneabilidade">{menu.map((item) => (
          <button key={item.id} type="button" disabled={state.busy} aria-current={(view.group ?? view.id) === (item.group ?? item.id) ? 'page' : undefined}
            onClick={() => open(item.id)} title={item.name}><i className={'fas fa-' + item.icon} aria-hidden="true" /><span>{item.name}</span></button>
        ))}</nav>
      </div>
      <details className="operation-profile">
        <summary aria-label={`Opções da conta ${session.user}`}>
          <span className="operation-profile-icon"><i className="fas fa-user" aria-hidden="true" /></span>
          <span><small>{session.localLogin ? 'Perfil local' : 'Perfil CETESB'}</small><strong>{session.user}</strong></span>
          <span className="operation-profile-badge">CETESB</span>
        </summary>
        <div className="operation-profile-actions">
          {session.localLogin && <p>Ambiente de desenvolvimento</p>}
          <a href="/">Portal público</a>
          <button type="button" disabled={state.busy} onClick={() => void run(async () => {
            await request('/sessao/sair', { method: 'POST', csrf: session.csrfToken })
            window.location.assign('/area-restrita')
          }, '')}>Sair</button>
        </div>
      </details>
    </aside>
    <div ref={content} className={'operation-content operation-stack' + (!PanelContent ? ' overview-content' : ' operation-workspace')}>
      {state.error && <p className="operation-error" role="alert">{state.error}</p>}
      {state.success && <p className="operation-success" role="status">{state.success}</p>}
      {PanelContent ? <fieldset key={view.id + (bulletinId ?? '') + startBulletin} disabled={state.busy} className="operation-stack operation-fieldset" aria-busy={state.busy}>
        <legend className="sr-only">{view.name}</legend>
        <PanelContent session={session} revision={revision} run={run} openView={open} bulletinId={bulletinId} startBulletin={startBulletin}
          openPoints={canOpen('pontos') ? () => open('pontos') : undefined} />
      </fieldset> : <>
        <Overview revision={revision} open={open} canOpen={canOpen} generateBulletin={() => open('boletins', undefined, true)} />
        {canOpen('avisos') && <footer className="overview-footer">
          <button type="button" onClick={() => open('avisos')}><i className="fas fa-eye" aria-hidden="true" /> Refs. e avisos técnicos</button>
        </footer>}
      </>}
    </div>
  </div>
}
