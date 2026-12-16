import { bulletinFile, bulletinStatus, dateLabel, timeLabel, type OverviewData } from '../../api/balneabilidade'
import { useRows } from './useRows'
import { WorkspaceBadge, WorkspaceHeading, WorkspaceNotice } from './Workspace'
import './overview.css'

type OverviewTarget = 'importacao' | 'boletins' | 'checklist' | 'inconsistencias' | 'resultados' | 'pontos' | 'bandeiras' | 'canais'
type OverviewNavigation = { open: (target: OverviewTarget) => void; canOpen: (target: OverviewTarget) => boolean }

const number = new Intl.NumberFormat('pt-BR')
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })

export function Overview({ revision, open, canOpen, generateBulletin }: OverviewNavigation & { revision: number; generateBulletin: () => void }) {
  const { rows, error } = useRows<OverviewData>('/visao-geral', revision)
  return <>
    <header className="overview-heading">
      <div>
        <p className="overview-eyebrow">Programa de praias · Qualidade das águas litorâneas</p>
        <h1 tabIndex={-1}>Balneabilidade</h1>
        <p>Painel consolidado de amostragem microbiológica, consistência, classificação semanal e despacho para canais públicos.</p>
      </div>
      <div className="overview-actions">
        {canOpen('importacao') && <button type="button" onClick={() => open('importacao')}><i className="fas fa-upload" aria-hidden="true" /> Importar resultados</button>}
        {canOpen('boletins') && <button type="button" className="primary" onClick={generateBulletin}><i className="fas fa-file-invoice" aria-hidden="true" /> Gerar boletim</button>}
      </div>
    </header>
    {error ? <p role="alert" className="operation-error">Não foi possível carregar a visão geral. {error}</p>
      : rows ? <OverviewContent data={rows} open={open} canOpen={canOpen} />
      : <p role="status">Carregando indicadores…</p>}
  </>
}

function OverviewContent({ data, open, canOpen }: OverviewNavigation & { data: OverviewData }) {
  const { draft, cyclePublication } = data
  const prep = draft ?? cyclePublication
  const period = dateLabel(data.cycleStart) + ' a ' + dateLabel(data.cycleEnd)
  const inconsistencyCount = data.importIssues + data.unresolvedDuplicates
  const cards = [
    { label: 'Pontos monitorados', value: number.format(data.activePoints),
      description: number.format(data.municipalities) + (data.municipalities === 1 ? ' município com pontos ativos' : ' municípios com pontos ativos'),
      detail: data.activePoints ? percent.format(data.georeferencedPoints / data.activePoints) + ' georreferenciados' : 'Sem pontos cadastrados', icon: 'map-pin', tone: 'blue', badge: data.activePoints ? 'green' : '' },
    { label: 'Resultados no ciclo', value: number.format(data.cycleResults), description: period,
      detail: data.cycleResults ? percent.format(data.approvedResults / data.cycleResults) + ' aptos para cálculo' : 'Sem resultados no ciclo', icon: 'flask', tone: 'green', badge: data.cycleResults ? 'blue' : '' },
    { label: 'Inconsistências abertas', value: number.format(inconsistencyCount), description: 'Importações e duplicidades',
      detail: inconsistencyCount ? 'Revisão necessária' : 'Sem inconsistências abertas', icon: 'exclamation-triangle', tone: 'amber', badge: inconsistencyCount ? 'amber' : '' },
    { label: 'Boletim em preparação', value: draft?.code ?? 'Sem rascunho',
      description: draft?.ownPeriod ? dateLabel(draft.ownPeriod.start) + ' a ' + dateLabel(draft.ownPeriod.end) : draft ? dateLabel(draft.end) : 'Nenhuma versão em preparação',
      detail: draft ? bulletinStatus[draft.status] : 'Aguardando geração', icon: 'newspaper', tone: 'blue', badge: draft ? 'amber' : '' },
  ]
  const steps = [
    { label: 'Recebimento', complete: data.cycleResults > 0 || !!prep, target: 'importacao' },
    { label: 'Consistência', complete: !!prep || (data.approvedResults > 0 && data.pendingBatches + data.importIssues + data.unresolvedDuplicates === 0), target: 'inconsistencias' },
    { label: 'Cálculos', complete: !!prep, target: 'boletins' },
    { label: 'Revisão', complete: !!prep?.checklistComplete, target: 'checklist' },
    { label: 'Boletim', complete: !!prep, target: 'boletins' },
    { label: 'Checklist', complete: !!prep?.checklistComplete, target: 'checklist' },
    { label: 'Publicação', complete: !!cyclePublication && !draft, target: 'canais' },
    { label: 'Bandeiras', complete: !!cyclePublication && !draft && cyclePublication.id === data.latestPublication?.id &&
      data.flagsToConfirm === 0 && data.flagDivergences === 0, target: 'bandeiras' },
  ] as const
  const current = steps.findIndex((step) => !step.complete)
  const issues = ([
    { label: 'Inconsistências de importação', count: data.importIssues, detail: 'Ocorrências em lotes que ainda precisam de tratamento.', icon: 'file-import', target: 'inconsistencias', badge: 'Revisão obrigatória', tone: 'red', showEmpty: true },
    { label: 'Pontos novos sem histórico mínimo', count: data.newWeeklyPointsWithoutHistory, detail: 'Pontos semanais sem publicação anterior e com menos de cinco datas de coleta aptas na janela.', icon: 'map-marker-alt', target: 'pontos', badge: 'Atenção', tone: 'amber', showEmpty: true },
    { label: 'Divergências de bandeira', count: data.flagDivergences, detail: 'Diferenças entre as bandeiras esperadas e as informadas para o boletim vigente.', icon: 'flag', target: 'bandeiras', badge: 'Campo', tone: 'red', showEmpty: true },
    { label: 'Lotes aguardando revisão', count: data.pendingBatches, detail: 'Revise os resultados para liberar a carga.', icon: 'clipboard-check', target: 'importacao', badge: 'Atenção', tone: 'amber', showEmpty: false },
    { label: 'Duplicidades sem resolução', count: data.unresolvedDuplicates, detail: 'Confira os resultados divergentes por amostra.', icon: 'copy', target: 'resultados', badge: 'Revisão obrigatória', tone: 'red', showEmpty: false },
    { label: 'Sinalizações sem confirmação', count: data.flagsToConfirm, detail: 'Confirme a instalação das bandeiras do boletim vigente.', icon: 'flag', target: 'bandeiras', badge: 'Campo', tone: 'amber', showEmpty: false },
  ] as const).filter(({ count, showEmpty }) => count !== null && (showEmpty || count > 0))
  const issueTypes = issues.filter(({ count }) => (count ?? 0) > 0).length
  return <>
    <ul className="overview-cards" aria-label="Indicadores operacionais">
      {cards.map(({ label, value, description, detail, icon, tone, badge }) => <li key={label} className="overview-surface overview-card">
        <div className="overview-card-heading"><h2>{label}</h2><span className={'overview-icon ' + tone}><i className={'fas fa-' + icon} aria-hidden="true" /></span></div>
        <strong className={label === 'Boletim em preparação' ? 'overview-bulletin-value' : undefined}>{value}</strong>
        <p>{description}</p>
        <div className="overview-card-detail"><span className={'overview-label ' + badge}>{detail}</span></div>
      </li>)}
    </ul>
    <section className="overview-surface overview-section overview-flow" aria-labelledby="overview-flow">
      <div className="overview-section-heading"><h2 id="overview-flow">Fluxo operacional</h2><p>Da entrada do resultado à publicação</p></div>
      <ol className="overview-steps">
        {steps.map(({ label, complete, target }, index) => {
          const active = index === current
          const status = complete ? 'Concluído' : active && (index > 0 || data.pendingBatches > 0) ? 'Em andamento' : 'Pendente'
          const content = <>
            <span className="overview-step-number" aria-hidden="true">{complete ? <i className="fas fa-check" /> : index + 1}</span>
            <strong>{label}</strong><small>{status}</small>
          </>
          return <li key={label} data-complete={complete} aria-current={active ? 'step' : undefined}>
            {canOpen(target) ? <button type="button" onClick={() => open(target)}>{content}</button> : <span>{content}</span>}
          </li>
        })}
      </ol>
    </section>
    <div className="overview-columns">
      <section className="overview-surface overview-section" aria-labelledby="overview-issues">
        <div className="overview-section-heading">
          <div><h2 id="overview-issues">Pendências do fluxo</h2><p>Acompanhe as ocorrências e acesse o fluxo de tratamento.</p></div>
          <span className={'overview-label ' + (issueTypes ? 'amber' : '')}>{issueTypes === 0 ? 'Sem pendências' : issueTypes === 1 ? '1 tipo de pendência' : issueTypes + ' tipos de pendência'}</span>
        </div>
        <ul className="overview-list">{issues.map(({ label, count: issueCount, detail, icon, target, badge, tone }) => {
            const count = issueCount ?? 0
            const content = <><span className={'overview-list-icon ' + (count > 0 ? tone : 'neutral')}><i className={'fas fa-' + icon} aria-hidden="true" /></span>
              <span><strong>{number.format(count)} · {label}</strong><small>{detail}</small></span>
              <span className={'overview-label ' + (count > 0 ? tone : '')}>{count > 0 ? badge : 'Sem pendências'}</span></>
            return <li key={label}>{canOpen(target)
              ? <button type="button" className="overview-row" onClick={() => open(target)}>{content}</button>
              : <div className="overview-row">{content}</div>}</li>
          })}</ul>
      </section>
      <PublicationChannels data={data} openChannels={() => open('canais')} />
    </div>
  </>
}

function PublicationChannels({ data, openChannels }: { data: OverviewData; openChannels?: () => void }) {
  const latest = data.latestPublication
  const channels = [
    { label: 'Mapa da Qualidade das Praias', icon: 'map', url: '/#consulta', local: true },
    { label: 'Site / PDF', icon: 'file-pdf', url: latest ? bulletinFile(latest.id, 'pdf') : '/', local: true },
    { label: 'App', icon: 'mobile-alt', local: false },
    { label: 'Monitor de TV', icon: 'tv', local: false },
  ]
  return <section className="overview-surface overview-section" aria-labelledby="overview-channels">
    <div className="overview-section-heading">
      <div><h2 id="overview-channels">Publicação e canais</h2><p>Status de sincronização das saídas públicas do programa</p></div>
      {openChannels && <div className="overview-actions"><button type="button" onClick={openChannels}><i className="fas fa-external-link-alt" aria-hidden="true" /> Ver canais</button></div>}
    </div>
    <ul className="overview-list">{channels.map(({ label, icon, url, local }) => <li key={label} className="overview-row">
      <span className="overview-list-icon"><i className={'fas fa-' + icon} aria-hidden="true" /></span>
      <span>{url ? <a href={url}>{label}</a> : <strong>{label}</strong>}
        <small>{local ? latest?.publishedAt ? 'Publicado em ' + timeLabel(latest.publishedAt) : 'Aguardando publicação no portal' : 'Integração externa pendente'}</small>
      </span>
      <span className={'overview-label ' + (local && latest ? 'green' : '')}>
        {local ? latest ? 'Publicado' : 'Sem boletim' : 'Sem integração'}
      </span>
    </li>)}</ul>
  </section>
}

export function Channels({ revision }: { revision: number }) {
  const { rows, error } = useRows<OverviewData>('/visao-geral', revision)
  const latest = rows?.latestPublication
  const channels = [
    ['Mapa da Qualidade das Praias', '/#consulta', 'Mapa público vinculado ao boletim vigente.'],
    ['Site / PDF', latest ? bulletinFile(latest.id, 'pdf') : '/', 'Documento disponibilizado no portal público.'],
    ['App', '', 'Atualização do aplicativo institucional.'],
    ['Monitor de TV', '', 'Distribuição ao monitor de TV.'],
    ['Rede social', '', 'Publicação no canal institucional.'],
    ['E-mail / destinatários', '', 'Distribuição a cidadãos e instituições cadastrados.'],
  ]
  return <>
    <WorkspaceHeading label="Seis canais de divulgação independentes" title="Canais Externos"
      description={latest ? 'Distribuição da versão publicada ' + latest.code + ' · versão ' + latest.revision + '.' :
        'Disponibilidade da versão publicada e situação de cada canal de divulgação.'} />
    <WorkspaceNotice title="Independência por canal">
      O mapa público e o PDF consultam a versão vigente. A entrega externa depende da integração e da confirmação de cada destino.
    </WorkspaceNotice>
    {error ? <p role="alert" className="operation-error">{error}</p> : !rows ? <p role="status">Carregando canais…</p> :
      <div className="workspace-channel-grid">{channels.map(([label, url, description]) => <section className="operation-panel workspace-channel" key={label}>
        <div className="workspace-heading-row"><h2>{label}</h2>
          <WorkspaceBadge tone={url && latest ? 'green' : 'neutral'}>{url ? latest ? 'Disponível no portal' : 'Sem boletim' : 'Sem integração'}</WorkspaceBadge></div>
        {latest && <p className="workspace-muted">Boletim <strong>{latest.code} · versão {latest.revision}</strong></p>}
        {url && latest?.publishedAt && <p><strong>Publicado em</strong> {timeLabel(latest.publishedAt)}</p>}
        <p>{description}</p>
        {url ? <a href={url} className="operation-link workspace-action">{label === 'Site / PDF' && latest ? 'Abrir PDF' : 'Abrir portal'}</a>
          : <p className="workspace-muted">Aguardando o serviço da CETESB.</p>}
      </section>)}</div>}
  </>
}
