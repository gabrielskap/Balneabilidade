import { useState, type FormEvent } from 'react'
import { dateLabel, request, timeLabel, type BulletinSummary, type Flag, type Point } from '../../api/balneabilidade'
import { Listing, type PanelProps } from './Panels'
import { CatalogPanel } from './Registry'
import QueryFilters from './QueryFilters'
import { locationFields } from './queryFields'
import { registryCatalogs } from './registryCatalogs'
import { useFilteredPage, useOptions, usePage, useRows } from './useRows'
import { WorkspaceBadge, WorkspaceHeading, WorkspaceNotice, WorkspacePanelTitle, WorkspaceTabs } from './Workspace'

type Bulletin = { id: string; code: string; revision: number; end: string; publishedAt: string | null }
type MastNote = { pointCode: string; mastStatus: string; observation: string }
type Comparison = Flag & { bulletinId: string; municipality?: string; beach?: string; note?: MastNote; mastStatus?: string }
type Return = { bulletin: Bulletin; flag: Flag & { mastStatus?: string; observation?: string; executedAt?: string; swapped?: boolean | null }
  late: boolean; deadline?: string | null }
type Stock = { green: number; red: number; masts: number; at: string; updatedBy: string }
type Plan = { bulletin: Bulletin | null; operator: { name: string; emails: string[] } | null; canGenerate: boolean
  saved?: { id: string; version: number; at: string; receivedAt?: string; receiptEvidence?: string } | null
  rows: { code: string; municipality: string; beach: string; previous?: string; next: string; mastStatus?: string; reason: string; observation?: string }[] }
const tabs = [['comparativo', 'Comparativo de sinalização'], ['planilha', 'Planilha de trocas'], ['retornos', 'Retornos e prazo de 24h'],
  ['estoque', 'Estoque (mínimos 50/10)'], ['operadoras', 'Empresa Operadora']] as const
const operators = registryCatalogs([]).find((catalog) => catalog.route === 'operadores')!
const colors: Record<string, string> = { VERDE: 'Verde', VERMELHA: 'Vermelha', SEM_BANDEIRA: 'Sem bandeira' }
const masts: Record<string, string> = { OK: 'OK', MANUTENCAO: 'Em manutenção', SEM_MASTRO: 'Sem mastro' }

export function Flags(props: PanelProps) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('comparativo')
  const [edit, setEdit] = useState<'note' | 'return'>()
  const [point, setPoint] = useState<Comparison>()
  const technician = props.session.permissions.includes('BAL_OPERAR')
  const enabled = tabs.filter(([key]) => technician || (key !== 'planilha' && key !== 'operadoras'))
  const bulletin = useRows<{ bulletin: Bulletin | null }>('/sinalizacao/boletim', props.revision)
  function open(mode: typeof edit, row?: Comparison) { setEdit(mode); setPoint(row) }
  return <>
    <WorkspaceHeading label="Bandeiras, mastros, estoque e operadora" title="Bandeiras e Mastros"
      description="Sinalização publicada, trocas previstas, retornos em até 24 horas, estoque e empresa operadora.">
      {technician && <button type="button" className="workspace-action" onClick={() => open('note')}>Informação adicional</button>}
      <button type="button" className="workspace-action primary" disabled={!bulletin.rows?.bulletin} onClick={() => open('return')}>
        <i className="fas fa-flag" aria-hidden="true" /> Registrar retorno
      </button>
    </WorkspaceHeading>
    <WorkspaceTabs label="Bandeiras e Mastros" items={enabled} selected={tab} onChange={(value) => { setTab(value); open(undefined) }} />
    {bulletin.error && <p className="operation-error" role="alert">{bulletin.error}</p>}
    {edit && <FlagEditor key={edit + (point?.pointCode ?? '')} {...props} mode={edit} point={point}
      bulletin={bulletin.rows?.bulletin} onClose={() => open(undefined)} />}
    {tab === 'comparativo' && <FlagComparison revision={props.revision} bulletin={bulletin.rows?.bulletin}
      onReport={(row) => open('return', row)} />}
    {tab === 'planilha' && technician && <FlagPlan {...props} />}
    {tab === 'retornos' && <FlagReturns revision={props.revision} />}
    {tab === 'estoque' && <FlagInventory {...props} />}
    {tab === 'operadoras' && technician && <CatalogPanel catalog={operators} session={props.session} createLabel="Nova empresa operadora" cardLayout="operators" />}
  </>
}

function Color({ value }: { value?: string | null }) {
  return <WorkspaceBadge tone={value === 'VERDE' ? 'green' : value === 'VERMELHA' ? 'red' : 'neutral'}>
    {value ? colors[value] ?? value : 'Sem confirmação'}
  </WorkspaceBadge>
}

function FlagComparison({ revision, bulletin, onReport }: { revision: number; bulletin?: Bulletin | null; onReport: (row: Comparison) => void }) {
  const { list, applyFilters } = useFilteredPage<Comparison>('/bandeiras', revision)
  return <section className="operation-panel" aria-label="Comparativo de sinalização">
    <WorkspaceNotice title="Como a comparação é feita">
      A cor indicada pelo boletim vigente é comparada com a bandeira registrada em campo. A última ficha AutoLab depende da integração externa.
    </WorkspaceNotice>
    <details className="workspace-filters"><summary>Filtros de sinalização</summary><QueryFilters fields={locationFields} onApply={applyFilters} /></details>
    <Listing list={list} columns={['Ponto', 'Último boletim publicado', 'Última ficha AutoLab', 'Mastro / Info adicional', 'Situação em campo', 'Ação']}
      empty="Nenhuma bandeira prevista no boletim vigente." render={(row) => {
        const divergence = !!row.installed && row.installed !== row.expected
        const mastStatus = row.note?.mastStatus ?? row.mastStatus
        return <tr key={row.pointCode} data-divergent={divergence}>
          <td><strong>{row.pointCode}</strong><small>{[row.municipality, row.beach].filter(Boolean).join(' / ')}</small></td>
          <td><Color value={row.expected} />{bulletin && <small>{bulletin.code} ({dateLabel(bulletin.end)})</small>}</td>
          <td><WorkspaceBadge>Sem integração</WorkspaceBadge></td>
          <td>{mastStatus ? masts[mastStatus] : 'Sem informação'}{row.note?.observation && <small>{row.note.observation}</small>}</td>
          <td><WorkspaceBadge tone={!row.installed ? 'amber' : divergence ? 'red' : row.updatedAt ? 'green' : 'neutral'}>
            {!row.installed ? 'Sem retorno' : divergence ? 'Divergente' : row.updatedAt ? 'Conforme' : 'A confirmar'}
          </WorkspaceBadge>{row.installed && <small>Em campo · {colors[row.installed]}</small>}</td>
          <td><button type="button" className="workspace-link" onClick={() => onReport(row)}>Registrar retorno</button></td>
        </tr>
      }} />
  </section>
}

function FlagEditor({ mode, point, bulletin, session, revision, run, onClose }: PanelProps & {
  mode: 'note' | 'return'; point?: Comparison; bulletin?: Bulletin | null; onClose: () => void
}) {
  const possible = useOptions<Point>(!point && mode === 'note' ? '/pontos' : null, revision)
  const reportable = useOptions<Comparison>(!point && mode === 'return' ? '/bandeiras' : null, revision)
  const title = mode === 'note' ? 'Informação adicional' : 'Registrar retorno'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const code = encodeURIComponent(point?.pointCode ?? String(data.get('point')))
    const mastStatus = data.get('mastStatus') || null
    const observation = data.get('observation')
    const executedAt = data.get('executedAt')
    const swapped = data.get('swapped')
    void run(async () => {
      if (mode === 'return' && !bulletin) throw new Error('Aguarde a consulta do boletim vigente.')
      await request(mode === 'note' ? '/sinalizacao/mastros/' + code : '/bandeiras/' + code, { method: 'PUT', csrf: session.csrfToken,
        data: mode === 'note' ? { mastStatus, observation } : {
          bulletinId: bulletin?.id, installed: data.get('installed'), mastStatus, observation,
          executedAt: executedAt ? new Date(String(executedAt) + '-03:00').toISOString() : null,
          swapped: swapped ? swapped === 'sim' : null,
        } })
      onClose()
    }, mode === 'note' ? 'Informação do mastro registrada.' : 'Retorno de campo registrado.')
  }
  const options = mode === 'note'
    ? possible.rows?.filter((p) => p.active).map((p) => ({ code: p.code, label: p.municipality + ' / ' + p.beach }))
    : reportable.rows?.map((p) => ({ code: p.pointCode, label: [p.municipality, p.beach].filter(Boolean).join(' / ') }))
  return <section className="operation-panel">
    <WorkspacePanelTitle title={title} subtitle={point?.pointCode} />
    {(possible.error || reportable.error) && <p className="operation-error" role="alert">{possible.error ?? reportable.error}</p>}
    <form className="operation-grid" onSubmit={submit}>
      {!point && <label>Ponto<select name="point" required defaultValue=""><option value="">Selecione</option>
        {options?.map((p) => <option value={p.code} key={p.code}>{p.code} · {p.label}</option>)}</select></label>}
      {mode === 'return' && <>
        <label>Bandeira em campo<select name="installed" required defaultValue={point?.installed ?? ''}><option value="">Selecione</option>
          {Object.entries(colors).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Troca executada?<select name="swapped" defaultValue=""><option value="">Não informado</option>
          <option value="sim">Sim</option><option value="nao">Não</option></select></label>
        <label>Data e hora da execução em São Paulo<input name="executedAt" type="datetime-local" /></label>
      </>}
      <label>Situação do mastro<select name="mastStatus" required={mode === 'note'} defaultValue={point?.note?.mastStatus ?? point?.mastStatus ?? ''}>
        <option value="">Selecione</option>{Object.entries(masts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>Observação<input name="observation" maxLength={500} required={mode === 'note'} defaultValue={point?.note?.observation} /></label>
      <div className="operation-actions"><button className="primary">Salvar</button><button type="button" onClick={onClose}>Cancelar</button></div>
    </form>
  </section>
}

function FlagPlan({ revision, session, run }: PanelProps) {
  const [bulletinId, setBulletinId] = useState('')
  const bulletins = useOptions<BulletinSummary>('/boletins', revision)
  const { rows: plan, error } = useRows<Plan>('/sinalizacao/planilha' + (bulletinId ? '?boletim=' + bulletinId : ''), revision)
  if (error) return <p role="alert" className="operation-error">{error}</p>
  if (!plan) return <p role="status">Carregando planilha…</p>
  const bulletin = plan.bulletin
  const csvCell = (value: string | undefined) => {
    const text = value ?? ''
    return '"' + (/^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'
  }
  const csv = [['Ponto', 'Município', 'Praia', 'Cor anterior', 'Nova cor', 'Mastro', 'Motivo', 'Observação'],
    ...plan.rows.map((row) => [row.code, row.municipality, row.beach, row.previous, row.next, row.mastStatus, row.reason, row.observation])]
    .map((row) => row.map(csvCell).join(';')).join('\r\n')
  return <section className="operation-panel">
    <WorkspacePanelTitle title="Planilha de trocas anterior à publicação"
      subtitle={bulletin ? bulletin.code + ' · Versão ' + bulletin.revision + ' · ' + (plan.operator?.name ?? 'Sem operadora ativa') : 'Aguardando boletim em preparação.'}>
      {bulletin && <a className="operation-link workspace-action" download={'trocas-' + bulletin.code + '-v' + bulletin.revision + '.csv'}
        href={'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + csv)}>Baixar planilha CSV</a>}
    </WorkspacePanelTitle>
    <div className="operation-grid">
      <label>Boletim<select value={bulletinId} onChange={(event) => setBulletinId(event.target.value)}>
        <option value="">Boletim em preparação ou última planilha</option>
        {bulletins.rows?.map((item) => <option key={item.id} value={item.id}>{item.code} · versão {item.revision}</option>)}
      </select></label>
      {plan.canGenerate && bulletin && <div className="operation-actions"><button type="button" className="workspace-action"
        onClick={() => void run(() => request('/sinalizacao/planilha', { method: 'POST',
          data: { bulletinId: bulletin.id }, csrf: session.csrfToken }), 'Versão da planilha guardada.')}>
        {plan.saved ? 'Gerar nova versão' : 'Guardar planilha'}
      </button></div>}
    </div>
    {bulletins.error && <p role="alert" className="operation-error">{bulletins.error}</p>}
    <p className="workspace-muted">O envio à operadora depende da integração de notificações.</p>
    {plan.saved && <p>Versão da planilha {plan.saved.version} · {timeLabel(plan.saved.at)}
      {plan.saved.receivedAt && <> · Recebida em {timeLabel(plan.saved.receivedAt)} · {plan.saved.receiptEvidence}</>}</p>}
    {plan.saved && !plan.saved.receivedAt && plan.operator && <form className="operation-grid workspace-filters" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      void run(() => request('/sinalizacao/planilha/' + plan.saved!.id + '/recebimento', { method: 'PUT', csrf: session.csrfToken,
        data: { at: new Date(String(data.get('at')) + '-03:00').toISOString(), evidence: data.get('evidence') } }), 'Recebimento registrado.')
    }}>
      <label>Recebimento pela operadora em São Paulo<input name="at" type="datetime-local" step="1" required /></label>
      <label>Evidência do recebimento<input name="evidence" required maxLength={500} /></label>
      <div className="operation-actions"><button className="workspace-action primary">Registrar recebimento</button></div>
    </form>}
    {plan.rows.length === 0 ? <p>Nenhuma troca ou intervenção prevista.</p> :
      <div className="operation-table"><table><thead><tr><th>Ponto</th><th>Cor anterior → nova</th><th>Mastro</th><th>Motivo / Informação adicional</th></tr></thead>
        <tbody>{plan.rows.map((row) => <tr key={row.code}><td><strong>{row.code} · {row.municipality} / {row.beach}</strong></td>
          <td><Color value={row.previous} /> → <Color value={row.next} /></td><td>{row.mastStatus ? masts[row.mastStatus] : '—'}</td>
          <td>{row.reason}{row.observation && <small>{row.observation}</small>}</td></tr>)}</tbody>
      </table></div>}
  </section>
}

function FlagReturns({ revision }: { revision: number }) {
  const list = usePage<Return>('/sinalizacao/retornos', revision)
  return <section className="operation-panel" aria-label="Retornos e prazo de 24 horas">
    <WorkspaceNotice title="Prazo de 24 horas e retorno semanal">
      O prazo começa no recebimento confirmado da planilha pela operadora. A ausência de retorno fica distinta de uma troca não executada.
    </WorkspaceNotice>
    <Listing list={list} columns={['Boletim / Ponto', 'Bandeira registrada', 'Mastro', 'Data da execução', 'Prazo / Observação']}
      empty="Nenhum retorno ou sinalização pendente." render={({ flag, bulletin, late, deadline }) => {
        const reported = flag.updatedAt ? flag.executedAt ?? flag.updatedAt : null
        return <tr key={bulletin.id + flag.pointCode}>
          <td><strong>{bulletin.code} v{bulletin.revision} · {flag.pointCode}</strong></td>
          <td><Color value={flag.updatedAt ? flag.installed : null} />
            {flag.swapped != null && <small>{flag.swapped ? 'Troca executada' : 'Troca não executada'}</small>}</td>
          <td>{flag.mastStatus ? masts[flag.mastStatus] : '—'}</td>
          <td>{flag.executedAt ? timeLabel(flag.executedAt) : '—'}</td>
          <td><WorkspaceBadge tone={late ? 'red' : reported ? 'green' : 'amber'}>
            {!deadline ? 'Sem recebimento confirmado' : reported ? late ? 'Fora do prazo' : 'Dentro do prazo' : late ? 'Prazo vencido' : 'Aguardando retorno'}
          </WorkspaceBadge>{flag.observation && <small>{flag.observation}</small>}</td>
        </tr>
      }} />
  </section>
}

function FlagInventory({ revision, session, run }: PanelProps) {
  const { rows, error } = useRows<{ inventory: Stock | null }>('/sinalizacao/estoque', revision)
  const inventory = rows?.inventory
  const entries = [['green', 'Bandeiras verdes', 50], ['red', 'Bandeiras vermelhas', 50], ['masts', 'Mastros', 10]] as const
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const data = Object.fromEntries(entries.map(([key]) => [key, Number(values.get(key))]))
    void run(() => request('/sinalizacao/estoque', { method: 'PUT', csrf: session.csrfToken, data }), 'Estoque atualizado.')
  }
  return <section className="operation-panel">
    <WorkspaceNotice title="Limites mínimos de estoque">O alerta é gerado abaixo de 50 bandeiras por cor ou abaixo de 10 mastros.</WorkspaceNotice>
    {error ? <p className="operation-error" role="alert">{error}</p> : !rows ? <p role="status">Carregando estoque…</p> : <>
      <div className="workspace-cards workspace-inventory">{entries.map(([key, label, limit]) => {
        const quantity = inventory?.[key]
        const low = quantity !== undefined && quantity < limit
        return <article key={key} className="workspace-card" data-divergent={low}><h3>{label}</h3><strong>{quantity ?? '—'}</strong>
          <div><WorkspaceBadge tone={low ? 'red' : inventory ? 'green' : 'neutral'}>
            {inventory ? low ? 'Abaixo de ' + limit : 'OK (mín. ' + limit + ')' : 'Sem registro'}
          </WorkspaceBadge></div>
        </article>
      })}</div>
      <form key={inventory?.at ?? 'new'} className="operation-grid" onSubmit={submit}>
        {entries.map(([key, label]) => <label key={key}>{label}<input name={key} type="number" min="0" max="2147483647" step="1"
          required defaultValue={inventory?.[key]} /></label>)}
        <button className="primary">Atualizar estoque</button>
      </form>
      {inventory && <p className="workspace-muted">Última atualização · {timeLabel(inventory.at)} por {inventory.updatedBy}</p>}
    </>}
  </section>
}
