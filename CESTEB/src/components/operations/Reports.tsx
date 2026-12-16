import { useState } from 'react'
import { API, queryRoute, request, today, type Page } from '../../api/balneabilidade'
import { AnnualReport } from './AnnualReport'
import { Pagination, type PanelProps } from './Panels'
import { type Town } from './registryCatalogs'
import { useOptions, useRows } from './useRows'
import { WorkspaceBadge, WorkspaceHeading, WorkspaceNotice, WorkspacePanelTitle } from './Workspace'

const reports = [
  ['mensal', 'Operacional', 'Acompanhamento mensal'],
  ['publico', 'Pública', 'Acompanhamento mensal'],
  ['consolidado', 'Gerencial', 'Controle consolidado anual'],
  ['anual', 'Gerencial', 'Visões anuais (Mensal, Média Geométrica, OMS e Semanal)'],
  ['cadastro', 'Cadastral', 'Consultas cadastrais e Grupo Especial'],
  ['origem', 'Laboratorial', 'Resultado microbiológico por origem'],
  ['area', 'Pública', 'Classificação semanal e percentuais por área'],
  ['autolab', 'Campo', 'Ficha de coleta AutoLab'],
  ['cientifico', 'Científico', 'Classificação OMS e média geométrica'],
  ['cinco', 'Cálculo', 'Resultados das cinco amostras (Consulta Interna)'],
  ['plurianual', 'Planejamento', 'Comparação plurianual (vários anos)'],
] as const
type Report = (typeof reports)[number][0]
type Snapshot = { year: number; version: number
  pointDetails?: { code: string; beach: string; municipality: string; basin: string; collections: number; suitable: number; unsuitable: number; indeterminate: number }[] | null
  areas?: { level: string; name: string; points: number; collections: number; suitable: number; unsuitable: number; indeterminate: number }[] | null
  sources?: { bulletinId: string; code: string; version: number; pointCode: string; engineVersion?: string; criteria: string[] }[] | null }
const variants = {
  anual: [['anual-semanal', 'Classificação semanal'], ['anual-mensal', 'Classificação mensal'],
    ['anual-geometrica', 'Média geométrica'], ['anual-oms', 'Classificação OMS']],
  cadastro: [['cadastro', 'Cadastro de pontos do ano'], ['vinculos', 'Vínculos em aberto'], ['especial', 'Grupo Especial (uso interno)']],
} as const
const descriptions: Partial<Record<Report, string>> = {
  mensal: 'Último resultado apto por parâmetro em cada mês.',
  publico: 'Última classificação de boletim válido em cada mês.',
  area: 'Totais e percentuais das classificações semanais publicadas por UGRHI, município e litoral.',
  cinco: 'Cinco janelas ou datas de coleta registradas no último boletim do ano por ponto.',
  autolab: 'Registros AutoLab importados. Campos de campo dependem do contrato AutoLab.',
  cientifico: 'Média geométrica somente para séries de enterococos positivas, sem qualificadores e em uma única unidade.',
  consolidado: 'Versões preservadas por ano. Apenas o último ano consolidado pode ganhar nova versão.',
  plurianual: 'Comparação do total dos anos consolidados localmente. O acervo QualiPraia depende da carga histórica.',
}
const internalReports: Report[] = ['consolidado', 'cadastro', 'origem', 'autolab', 'cinco']

export function Reports({ session, revision, run }: PanelProps) {
  const [currentYear, currentMonth] = today().split('-').map(Number)
  const [report, setReport] = useState<Report>('mensal')
  const [variant, setVariant] = useState('')
  const [year, setYear] = useState(String(currentYear))
  const [group, setGroup] = useState('')
  const [townIds, setTownIds] = useState<string[]>([])
  const [basinIds, setBasinIds] = useState<string[]>([])
  const [years, setYears] = useState<string[]>([])
  const [origin, setOrigin] = useState('')
  const [page, setPage] = useState(1)
  const [fullYear, setFullYear] = useState(false)
  const [versionPath, setVersionPath] = useState('')
  const { rows: snapshot, error: snapshotError } = useRows<Snapshot>(report === 'consolidado' && versionPath ? versionPath : null, revision)
  const towns = useOptions<Town>('/cadastros/municipios')
  const groups = useOptions<{ id: string; description: string }>('/cadastros/grupos')
  const basins = [...new Map((towns.rows ?? []).filter((town) => town.ugrhiCode).map((town) => [town.ugrhiCode!, town.ugrhiName ?? town.ugrhiCode!]))]
  const subviews = report === 'anual' || report === 'cadastro' ? variants[report] : undefined
  const selected = subviews ? variant || subviews[0][0] : report
  const name = reports.find(([id]) => id === report)![2]
  const monthMatrix = report === 'mensal' || report === 'publico'
  const lastMonth = Number(year) === currentYear ? currentMonth : 12
  const aggregate = report === 'consolidado' || report === 'plurianual'
  const yearValid = /^\d{4}$/.test(year) && Number(year) >= 1900 && Number(year) <= currentYear
  const params = {
    ...(!aggregate && townIds.length && { municipios: townIds.join(',') }),
    ...(!aggregate && basinIds.length && { ugrhis: basinIds.join(',') }),
    ...(!aggregate && group && { grupo: group }), ...(report === 'origem' && origin && { origem: origin }),
    ...(report === 'plurianual' && years.length && { anos: years.join(',') }),
    ...(monthMatrix && !fullYear && { primeiroMes: Math.max(1, lastMonth - 3), ultimoMes: lastMonth }),
  }
  const base = '/relatorios/' + selected + '/' + year
  const { rows: data, error } = useRows<{ columns: string[]; page: Page<string[]>; total: number }>(
    yearValid ? queryRoute(base, { ...params, page }) : null, revision)
  const snapshotYears = useOptions<string>(aggregate ? '/relatorios/anos' : null, revision)
  function reset() { setGroup(''); setTownIds([]); setBasinIds([]); setYear(String(currentYear)); setYears([]); setOrigin(''); setFullYear(false); setPage(1) }
  function consolidate(value: string) {
    void run(() => request('/relatorios/consolidado/' + value, { method: 'POST', csrf: session.csrfToken }),
      'Versão do consolidado anual gravada.')
  }
  return <>
    <WorkspaceHeading label="Consultas, relatórios e histórico anual" title="Relatórios e Consultas"
      description="Filtros reutilizáveis por abrangência, classificação, exportação e consolidados anuais.">
      {yearValid && <><a className="operation-link workspace-action" href={API + queryRoute(base, { ...params, formato: 'csv' })}><i className="fas fa-file-csv" aria-hidden="true" /> Exportar planilha (CSV)</a>
        <a className="operation-link workspace-action primary" href={API + queryRoute(base, { ...params, formato: 'pdf' })}
          target="_blank" rel="noopener"><i className="fas fa-file-pdf" aria-hidden="true" /> Prévia em PDF da consulta</a></>}
    </WorkspaceHeading>
    <nav className="workspace-report-switcher" aria-label="Tipos de relatório">{reports.map(([id, category, text]) =>
      <button type="button" key={id} aria-current={report === id ? 'page' : undefined} onClick={() => {
        setReport(id); setVariant(''); setPage(1)
      }} title={text}><small>{category}{internalReports.includes(id) && <i className="fas fa-lock" aria-label="Consulta interna" />}</small>
        <span>{text}</span></button>)}</nav>
    <section className="operation-panel workspace-filter-panel">
      <WorkspacePanelTitle title={aggregate ? 'Referência do consolidado' : 'Filtros de abrangência (seleção múltipla)'}>
        <button type="button" className="workspace-link" onClick={reset}>Limpar filtros</button>
      </WorkspacePanelTitle>
      <div className={'workspace-report-filters' + (aggregate ? '' : ' workspace-coverage-filters')}>
        {!aggregate && <>
          <Choices label="UGRHIs" options={basins} values={basinIds} onChange={(value) => { setBasinIds(value); setPage(1) }} />
          <Choices label="Municípios" options={(towns.rows ?? []).map((town) => [String(town.id), town.name])}
            values={townIds} onChange={(value) => { setTownIds(value); setPage(1) }} />
          <label>Grupo<select value={group} onChange={(e) => { setGroup(e.target.value); setPage(1) }}><option value="">Todos</option>
            {(groups.rows ?? []).map((item) => <option key={item.id} value={item.id}>{item.description}</option>)}</select></label>
        </>}
        {report !== 'plurianual' && <label>Ano<input type="number" min={1900} max={currentYear} value={year}
          onChange={(e) => { setYear(e.target.value); setPage(1) }} /></label>}
        {report === 'plurianual' && <Choices label="Anos consolidados" options={(snapshotYears.rows ?? []).map((value) => [value, value])}
          values={years} onChange={(value) => { setYears(value); setPage(1) }} />}
        {report === 'origem' && <label>Origem<select value={origin} onChange={(e) => { setOrigin(e.target.value); setPage(1) }}>
          <option value="">Todas</option><option value="AUTOLAB">AutoLab</option><option value="CONVENIADO">Conveniado</option><option value="MANUAL_CETESB">Manual CETESB</option>
        </select></label>}
      </div>
      {!yearValid && <p role="alert">Informe um ano entre 1900 e {currentYear}.</p>}
      {(towns.error ?? groups.error ?? snapshotYears.error) && <p className="operation-error" role="alert">{towns.error ?? groups.error ?? snapshotYears.error}</p>}
    </section>
    <section className="operation-panel workspace-report-result">
      <WorkspacePanelTitle title={report === 'publico' ? name + ' — simbologia' : report === 'mensal' ? name + ' — resultados microbiológicos' : name}
        subtitle={descriptions[report]}>
        <div className="operation-actions">
          {monthMatrix && <button type="button" className="workspace-link" aria-pressed={fullYear}
            onClick={() => { setFullYear(!fullYear); setPage(1) }}>{fullYear ? 'Ver últimos meses' : 'Ver ano completo'}</button>}
          {data && <WorkspaceBadge tone="blue">{data.total} registro(s) no recorte</WorkspaceBadge>}
        </div>
      </WorkspacePanelTitle>
      {subviews && <nav className="workspace-report-variants" aria-label="Visões do relatório">
        {subviews.map(([id, title], index) => <button key={id} type="button"
          className={'workspace-action' + (selected === id ? ' primary' : '')} aria-pressed={selected === id}
          onClick={() => { setVariant(id); setPage(1) }}>{report === 'anual' && (index + 1) + '. '}{title}</button>)}
      </nav>}
      {report === 'publico' && <p className="workspace-classification-legend">
        <span><i className="workspace-classification-symbol is-suitable" aria-hidden="true" /> Própria</span>
        <span><i className="workspace-classification-symbol" aria-hidden="true" /> Imprópria</span>
      </p>}
      {report === 'consolidado' && <div className="operation-actions">
        <button type="button" disabled={!yearValid || snapshotYears.rows?.includes(year)} className="workspace-action primary" onClick={() => consolidate(year)}>Gerar consolidado de {year}</button>
      </div>}
      {error ? <p role="alert" className="operation-error">{error}</p> : !data ? yearValid && <p role="status">Carregando consulta…</p> : <>
        {data.total ? <div className={'operation-table' + (monthMatrix ? ' workspace-month-matrix' : '')}><table><thead><tr>{data.columns.map((column) => <th key={column} scope="col">{column}</th>)}
          {report === 'consolidado' && <th scope="col">Ação</th>}</tr></thead>
          <tbody>{data.page.items.map((row, index) => <tr key={page + '-' + index}>{row.map((cell, i) => <td key={i}>
            {cell === 'PROPRIA' || cell === 'IMPROPRIA' ? (report === 'publico'
              ? <span className={'workspace-classification-symbol' + (cell === 'PROPRIA' ? ' is-suitable' : '')}
                  role="img" aria-label={cell === 'PROPRIA' ? 'Própria' : 'Imprópria'} />
              : <WorkspaceBadge tone={cell === 'PROPRIA' ? 'green' : 'red'}>{cell === 'PROPRIA' ? 'Própria' : 'Imprópria'}</WorkspaceBadge>)
              : cell === 'INDETERMINADA' ? 'Sem classificação' : cell}
          </td>)}{report === 'consolidado' && <td><button type="button" className="workspace-link"
            onClick={() => setVersionPath('/relatorios/consolidado/' + row[0] + '/versoes/' + row[1])}>Ver detalhes</button>
            {row[0] === snapshotYears.rows?.[0] && row.at(-1) === 'Atual'
            ? <button type="button" className="workspace-action" onClick={() => consolidate(row[0])}>Gerar nova versão</button>
            : <small>Somente consulta</small>}</td>}</tr>)}</tbody></table></div> : <p>Nenhum registro para os filtros selecionados.</p>}
        <Pagination page={page} hasNext={data.page.hasNext} setPage={setPage} />
      </>}
      {report === 'plurianual' && <WorkspaceNotice title="Histórico anual">A comparação usa as versões mais recentes dos anuais consolidados.</WorkspaceNotice>}
    </section>
    {report === 'consolidado' && snapshotError && <p role="alert" className="operation-error">{snapshotError}</p>}
    {report === 'consolidado' && snapshot && <section className="operation-panel">
      <WorkspacePanelTitle title={'Consolidado de ' + snapshot.year + ' · versão ' + snapshot.version}>
        <button type="button" className="workspace-link" onClick={() => setVersionPath('')}>Fechar detalhes</button>
      </WorkspacePanelTitle>
      {!snapshot.pointDetails ? <p>Esta versão foi gravada antes do detalhamento por ponto e área. Os totais originais estão no acervo.</p> : <>
        <details open><summary>Pontos e classificações</summary><div className="operation-table"><table>
          <thead><tr>{['Ponto / Praia', 'Município', 'UGRHI', 'Coletas', 'Próprias', 'Impróprias', 'Indeterminadas'].map((col) => <th key={col} scope="col">{col}</th>)}</tr></thead>
          <tbody>{snapshot.pointDetails.map((point) => <tr key={point.code}><td>{point.code} · {point.beach}</td><td>{point.municipality}</td>
            <td>{point.basin}</td><td>{point.collections}</td><td>{point.suitable}</td><td>{point.unsuitable}</td><td>{point.indeterminate}</td></tr>)}</tbody>
        </table></div></details>
        <details><summary>Totais por área</summary><div className="operation-table"><table>
          <thead><tr>{['Área', 'Pontos', 'Coletas', 'Próprias', 'Impróprias', 'Indeterminadas'].map((col) => <th key={col} scope="col">{col}</th>)}</tr></thead>
          <tbody>{snapshot.areas?.map((area) => <tr key={area.level + area.name}><td>{area.level} · {area.name}</td><td>{area.points}</td>
            <td>{area.collections}</td><td>{area.suitable}</td><td>{area.unsuitable}</td><td>{area.indeterminate}</td></tr>)}</tbody>
        </table></div></details>
        <details><summary>Boletins e critérios de origem</summary><div className="operation-table"><table>
          <thead><tr>{['Boletim / Versão', 'Ponto', 'Motor', 'Critérios'].map((col) => <th key={col} scope="col">{col}</th>)}</tr></thead>
          <tbody>{snapshot.sources?.map((item) => <tr key={item.bulletinId + item.pointCode}><td>{item.code} · v{item.version}</td>
            <td>{item.pointCode}</td><td>{item.engineVersion ?? '—'}</td><td>{item.criteria.join(' · ') || '—'}</td></tr>)}</tbody>
        </table></div></details>
      </>}
    </section>}
    {report === 'cientifico' && <details><summary>Simulação de critérios parametrizados</summary><AnnualReport /></details>}
  </>
}

function Choices({ label, options, values, onChange }: {
  label: string; options: [string, string][]; values: string[]; onChange: (values: string[]) => void
}) {
  return <fieldset className="operation-fieldset"><legend>{label}</legend><div className="operation-actions workspace-choice-list">
    {options.map(([id, name]) => <button type="button" key={id} aria-pressed={values.includes(id)}
      onClick={() => onChange(values.includes(id) ? values.filter((value) => value !== id) : [...values, id])}>{name}</button>)}
  </div></fieldset>
}
