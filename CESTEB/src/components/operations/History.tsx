import { useState } from 'react'
import { API, queryRoute, request, timeLabel, type Audit } from '../../api/balneabilidade'
import { Listing, type PanelProps } from './Panels'
import { CatalogPanel } from './Registry'
import { contactCatalogs, type Town } from './registryCatalogs'
import { useOptions, usePage } from './useRows'
import { WorkspaceBadge, WorkspaceHeading, WorkspaceNotice, WorkspacePanelTitle, WorkspaceTabs } from './Workspace'

export function Audits({ revision, session }: PanelProps) {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const list = usePage<Audit>('/auditoria?' + new URLSearchParams(filters), revision)
  const columns = ['Importar / Incluir', 'Publicar boletins', 'Administrar cadastros', 'Registrar sinalização']
  const profiles = [['Técnico / Analista CETESB', true, true, true, true], ['Laboratório conveniado', true, false, false, false],
    ['Empresa operadora de bandeiras', false, false, false, true], ['Cidadão / Portal Público', false, false, false, false]] as const
  const permissions = ['BAL_IMPORTAR', 'BAL_PUBLICAR', 'BAL_OPERAR', 'BAL_SINALIZAR'] as const
  return <>
    <WorkspaceHeading label="Segurança de acesso e auditoria unificada" title="Segurança e Auditoria"
      description="Consulta das permissões da sessão e trilha de auditoria somente para leitura.">
      <a className="operation-link workspace-action" href={API + queryRoute('/auditoria', { ...filters, formato: 'csv' })}><i className="fas fa-download" aria-hidden="true" /> Exportar trilha (CSV)</a>
    </WorkspaceHeading>
    <WorkspaceNotice title={'Sessão ativa · ' + session.user}>{session.localLogin ? 'Autenticação local de desenvolvimento.' : 'Sessão autenticada.'}</WorkspaceNotice>
    <section className="operation-panel workspace-permissions">
      <WorkspacePanelTitle title="Perfis de acesso e permissões" subtitle="Matriz de referência dos perfis locais. A primeira linha mostra as permissões da sessão." />
      <div className="operation-table"><table><thead><tr><th scope="col">Perfil</th>{columns.map((title) => <th scope="col" key={title}>{title}</th>)}</tr></thead>
        <tbody>{[['Sessão atual', ...permissions.map((p) => session.permissions.includes(p))], ...profiles].map(([name, ...values], index) => <tr key={String(name)} data-session={index === 0}>
          <th scope="row">{name}</th>{values.map((on, index) => <td key={columns[index]}><WorkspaceBadge tone={on ? 'green' : 'neutral'}>{on ? 'Sim' : 'Não'}</WorkspaceBadge></td>)}
        </tr>)}</tbody></table></div>
    </section>
    <section className="operation-panel" aria-label="Trilha de auditoria">
    <form className="operation-grid workspace-audit-filters" onSubmit={(event) => {
      event.preventDefault()
      setFilters(Object.fromEntries([...new FormData(event.currentTarget)].filter(([, value]) => value)
        .map(([key, value]) => [key, key === 'de' || key === 'ate' ? new Date(String(value) + '-03:00').toISOString() : String(value)])))
      list.setPage(1)
    }}>
      <label>Pesquisar na trilha (objeto, usuário, ação)<input name="busca" type="search" /></label>
      <label>Módulo / Funcionalidade<input name="funcionalidade" /></label>
      <label>Resultado da integração<select name="integracao"><option value="">Todos</option>
        {['Sucesso', 'Parcial', 'Falha', 'Não se aplica'].map((status) => <option key={status}>{status}</option>)}</select></label>
      <details className="operation-wide"><summary>Filtrar por período</summary><div className="operation-grid workspace-filters">
        <label>Data e hora inicial em São Paulo<input name="de" type="datetime-local" /></label>
        <label>Data e hora final em São Paulo<input name="ate" type="datetime-local" /></label>
      </div></details>
      <div className="operation-actions"><button type="submit" className="workspace-action">Pesquisar</button>
        <button type="reset" className="workspace-link" onClick={() => { setFilters({}); list.setPage(1) }}>Limpar filtros</button></div>
    </form>
    <Listing list={list} columns={['Data/hora / Usuário', 'Módulo / Funcionalidade', 'Ação / Entidade', 'Valor anterior → novo', 'Integração']} empty="Nenhuma operação registrada."
      render={(a) => <tr key={a.id}><td><strong>{timeLabel(a.at)}</strong><small>{a.user}</small></td><td>{a.function ?? '—'}</td>
        <td><strong>{a.action}</strong><small>{a.entity}</small></td>
        <td>{(a.before || a.after) ? <details><summary>Ver detalhes</summary>
          {a.before && <><strong>Antes</strong><pre>{a.before}</pre></>}
          {a.after && <><strong>Depois</strong><pre>{a.after}</pre></>}</details> : '—'}</td>
        <td><WorkspaceBadge tone={/sucesso/i.test(a.integrationResult ?? '') ? 'green' : /parcial/i.test(a.integrationResult ?? '') ? 'amber' :
          /falha/i.test(a.integrationResult ?? '') ? 'red' : 'neutral'}>{a.integrationResult ?? 'Não se aplica'}</WorkspaceBadge></td></tr>} />
    </section>
  </>
}

const communicationTabs = [['avisos', 'Avisos do Ciclo'], ['cidadaos', 'Cidadãos'], ['instituicoes', 'Instituições'],
  ['eventos', 'Eventos e destinatários']] as const

export function CommunicationsWorkspace(props: PanelProps) {
  const [tab, setTab] = useState<(typeof communicationTabs)[number][0]>('avisos')
  const towns = useOptions<Town>(tab === 'cidadaos' || tab === 'instituicoes' ? '/cadastros/municipios' : null)
  const events = [
    ['Estoque abaixo do limite', 'Setor CETESB responsável pela sinalização.'],
    ['Planilha de trocas e retorno', 'Empresa operadora ativa recebe a planilha. O retorno é destinado à equipe CETESB.'],
    ['Inconsistências na carga do AutoLab', 'Equipe técnica CETESB, com indicação do lote de origem.'],
    ['Boletim publicado', 'Cidadãos com opção de recebimento e instituições ativas, após a publicação.'],
  ]
  return <>
    <WorkspaceHeading label="Cadastros de destinatários e avisos" title="Comunicações e Avisos"
      description="Avisos do ciclo, manutenção de cidadãos e instituições inscritos e eventos de comunicação." />
    <WorkspaceTabs label="Comunicações e Avisos" items={communicationTabs} selected={tab} onChange={setTab} />
    {tab === 'avisos' && <Notices {...props} />}
    {(tab === 'cidadaos' || tab === 'instituicoes') && <>
      {towns.error && <p role="alert" className="operation-error">{towns.error}</p>}
      <CatalogPanel key={tab} catalog={contactCatalogs(towns.rows ?? []).find((c) => c.route === 'destinatarios/' + tab)!}
        session={props.session} createLabel="Nova instituição" layout={{
          action: tab === 'cidadaos' && <a className="operation-link workspace-action primary" href="/#inscricao-boletins"><i className="fas fa-plus" aria-hidden="true" /> Nova inscrição</a>,
          filters: [{ name: 'busca', label: tab === 'cidadaos' ? 'Pesquisar cidadão (nome, e-mail, município)' : 'Pesquisar instituição, responsável ou e-mail', type: 'search' }],
          columns: tab === 'cidadaos' ? ['Nome / E-mail', 'Município / UF', 'Opção de recebimento', 'Situação'] :
            ['Instituição / Responsável', 'E-mail', 'Município / UF', 'Situação'],
          cells(row) {
            const municipality = towns.rows?.find((town) => town.id === row.municipalityId)?.name ?? row.municipalityId
            const location = [municipality, row.uf].filter(Boolean).join(' / ')
            const status = <WorkspaceBadge tone={row.active ? 'green' : 'neutral'}>{row.active ? 'Ativo' : 'Inativo'}</WorkspaceBadge>
            return tab === 'cidadaos' ? [<><strong>{row.name}</strong><small>{row.email}</small></>, location,
              row.optIn ? 'Recebe boletins' : 'Sem opção de recebimento', status] :
              [<><strong>{row.organisation}</strong><small>{row.name}</small></>, row.email, location, status]
          },
        }} />
    </>}
    {tab === 'eventos' && <section className="operation-panel">
      <WorkspaceNotice title="Eventos que geram comunicação">
        A lista identifica os destinatários previstos. O envio depende do serviço de e-mail institucional.
      </WorkspaceNotice>
      <div className="workspace-split workspace-filters">{events.map(([name, text]) => <article className="workspace-card" key={name}><h3>{name}</h3><p>{text}</p></article>)}</div>
    </section>}
  </>
}

function Notices({ revision, session, run, openView }: PanelProps) {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const list = usePage<{ id: string; at: string; subject: string; message: string; entity: string; resolvedAt?: string; resolvedBy?: string }>('/avisos?' + new URLSearchParams(filters), revision)
  return <section className="operation-panel" aria-label="Avisos do ciclo">
    <form className="operation-grid workspace-notice-filters" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const day = String(data.get('day') || '')
      setFilters({ assunto: String(data.get('subject') || ''), ...(day && { de: day + 'T00:00:00-03:00', ate: day + 'T23:59:59.9999999-03:00' }) })
      list.setPage(1)
    }}>
      <label>Filtrar por assunto / ocorrência<input name="subject" type="search" placeholder="Ex.: estoque, lote, ponto" /></label>
      <label>Filtrar por data<input name="day" type="date" /></label>
      <div className="operation-actions"><button type="submit" className="workspace-action">Pesquisar</button>
        <button type="reset" className="workspace-link" onClick={() => { setFilters({}); list.setPage(1) }}>Limpar filtros</button></div>
    </form>
    <Listing list={list} columns={[]} render={() => null} empty="Nenhum aviso encontrado."
      cards={(notice) => {
        const source = /estoque|sinalização/i.test(notice.subject) ? 'bandeiras' : /importação|autolab/i.test(notice.subject) ? 'inconsistencias' : 'boletins'
        return <li key={notice.id} className="workspace-card workspace-checklist-row">
          <div><div className="operation-actions"><WorkspaceBadge tone={source === 'bandeiras' ? 'amber' : source === 'inconsistencias' ? 'red' : 'blue'}>
            {source === 'bandeiras' ? 'Sinalização' : source === 'inconsistencias' ? 'AutoLab' : 'Boletins'}</WorkspaceBadge>
            <small>{timeLabel(notice.at)} · {notice.entity}</small></div><h3>{notice.subject}</h3><p>{notice.message}</p></div>
          <div className="operation-actions"><WorkspaceBadge tone={notice.resolvedAt ? 'green' : 'amber'}>
            {notice.resolvedAt ? 'Tratado em ' + timeLabel(notice.resolvedAt) : 'Pendente'}</WorkspaceBadge>
            {openView && <button type="button" className="workspace-action" onClick={() => openView(source)}>Abrir origem</button>}
            {!notice.resolvedAt && <button type="button" className="workspace-action primary" onClick={() => void run(
              () => request('/avisos/' + notice.id + '/tratamento', { method: 'PUT', csrf: session.csrfToken }), 'Aviso tratado.')}>Marcar como tratado</button>}
          </div>
        </li>
      }} />
  </section>
}
