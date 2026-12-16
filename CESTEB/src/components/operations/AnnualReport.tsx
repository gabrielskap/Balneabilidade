import { useState } from 'react'
import { queryRoute, today, type Annual } from '../../api/balneabilidade'
import { Listing, Panel, Pagination } from './Panels'
import { locationFields } from './queryFields'
import { usePage } from './useRows'

export function AnnualReport() {
  const currentYear = Number(today().slice(0, 4))
  const [query, setQuery] = useState<{ year: string; filters: Record<string, string> }>()
  const route = query ? '/consolidado/' + query.year : null
  const results = usePage<Annual>(route && query ? queryRoute(route, query.filters) : null)
  const simulation = usePage<AnnualSimulation>(route && query ? queryRoute(route + '/simulacao', query.filters) : null)
  const simulatedPoints = simulation.data?.items
  return <Panel title="Percentil 95 de enterococos">
    <form className="operation-grid" onSubmit={(e) => {
      e.preventDefault()
      const fields = new FormData(e.currentTarget)
      const filters = Object.fromEntries(locationFields.map(({ name }) => [name, String(fields.get(name)).trim()])
        .filter(([, value]) => value))
      results.setPage(1)
      simulation.setPage(1)
      setQuery({ year: String(fields.get('year')), filters })
    }}>
      <label>Ano<input name="year" type="number" required min={1900} max={currentYear} defaultValue={currentYear} /></label>
      {locationFields.map(({ name, label }) => <label key={name}>{label}<input name={name} /></label>)}
      <div className="operation-actions"><button className="primary">Consultar ano</button></div>
    </form>
    <p>Categoria microbiológica de referência da OMS. Séries com qualificadores aguardam revisão.</p>
    {query && <Listing list={results} empty="Nenhum ponto encontrado." columns={['Ponto', 'Amostras', 'P95 por 100 mL', 'Categoria']}
      render={(row) => <tr key={row.pointCode}><td>{row.pointCode}</td><td>{row.sampleCount}</td>
        <td>{row.percentile95?.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) ?? '—'}</td><td>{row.grade ?? '—'}</td></tr>} />}
    {query && <section className="operation-details">
      <h3>Simulação técnica de critérios cadastrados</h3>
      <p>Os resultados indicam quais regras vigentes correspondem aos dados. A simulação aguarda homologação e fica disponível para conferência interna.</p>
      {simulation.error ? <p role="alert" className="operation-error">{simulation.error}</p> :
        !simulatedPoints ? <p role="status">Carregando simulação…</p> :
        simulatedPoints.some((point) => point.who.length || point.annual.length) ? <div className="operation-table"><table>
        <thead><tr><th>Ponto</th><th>Tipo</th><th>Critério</th><th>Indicador calculado</th><th>Faixa</th></tr></thead>
        <tbody>{simulatedPoints.flatMap((point) => [
          ...point.who.map((rule) => ({ ...rule, kind: 'OMS' })),
          ...point.annual.map((rule) => ({ ...rule, kind: point.frequency === 'MENSAL' ? 'Anual mensal' : 'Anual semanal' })),
        ].map((rule) => <tr key={point.pointCode + rule.ruleId}><td>{point.pointCode}</td><td>{rule.kind}</td>
          <td>{rule.description} · {rule.grade}</td>
          <td>{rule.metric === null ? '—' : rule.metric.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) +
            (rule.kind === 'OMS' ? ' ' + (rule.unit ?? '') : '%')}
            {rule.numerator !== null && ' (' + rule.numerator + '/' + rule.denominator + ')'}</td>
          <td>{rule.matches === null ? rule.note : rule.matches ? 'Corresponde' : 'Fora da faixa'}</td></tr>))}</tbody>
      </table></div> : <p>Nenhum critério aplicável à data de referência.</p>}
      {simulation.data && <Pagination page={simulation.page} hasNext={simulation.data.hasNext} setPage={simulation.setPage} />}
    </section>}
  </Panel>
}

type SimulatedRule = { ruleId: string; description: string; grade: string; unit: string | null; metric: number | null
  numerator: number | null; denominator: number | null; matches: boolean | null; note: string | null }
type AnnualSimulation = { pointCode: string; frequency: string; who: SimulatedRule[]; annual: SimulatedRule[] }
