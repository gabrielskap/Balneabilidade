import { useState } from 'react'
import { request, today, type Annual } from '../../api/balneabilidade'
import { Panel, type PanelProps } from './Panels'

export function AnnualReport({ run }: PanelProps) {
  const currentYear = Number(today().slice(0, 4))
  const [year, setYear] = useState(currentYear)
  const [results, setResults] = useState<Annual[]>()
  const [simulation, setSimulation] = useState<AnnualSimulation[]>()
  return <Panel title="Percentil 95 de enterococos">
    <form className="operation-actions" onSubmit={(e) => {
      e.preventDefault()
      void run(async () => {
        const [annual, preview] = await Promise.all([
          request<Annual[]>('/consolidado/' + year),
          request<AnnualSimulation[]>('/consolidado/' + year + '/simulacao'),
        ])
        setResults(annual)
        setSimulation(preview)
      }, '')
    }}>
      <label>Ano<input type="number" required min={1900} max={currentYear} value={year || ''} onChange={(e) => setYear(e.target.valueAsNumber)} /></label>
      <button className="primary">Consultar ano</button>
    </form>
    <p>Categoria microbiológica de referência da OMS. Séries com qualificadores aguardam revisão.</p>
    {results && (results.length > 0 ? <div className="operation-table"><table>
      <thead><tr><th>Ponto</th><th>Amostras</th><th>P95 por 100 mL</th><th>Categoria</th></tr></thead>
      <tbody>{results.map((row) => <tr key={row.pointCode}><td>{row.pointCode}</td><td>{row.sampleCount}</td>
        <td>{row.percentile95?.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) ?? '—'}</td><td>{row.grade ?? '—'}</td></tr>)}</tbody>
    </table></div> : <p>Nenhum ponto cadastrado.</p>)}
    {simulation && <section className="operation-details">
      <h3>Simulação técnica de critérios cadastrados</h3>
      <p>Os resultados indicam quais regras vigentes correspondem aos dados. A simulação aguarda homologação e fica disponível para conferência interna.</p>
      {simulation.some((point) => point.who.length || point.annual.length) ? <div className="operation-table"><table>
        <thead><tr><th>Ponto</th><th>Tipo</th><th>Critério</th><th>Indicador calculado</th><th>Faixa</th></tr></thead>
        <tbody>{simulation.flatMap((point) => [
          ...point.who.map((rule) => ({ ...rule, kind: 'OMS' })),
          ...point.annual.map((rule) => ({ ...rule, kind: point.frequency === 'MENSAL' ? 'Anual mensal' : 'Anual semanal' })),
        ].map((rule) => <tr key={point.pointCode + rule.ruleId}><td>{point.pointCode}</td><td>{rule.kind}</td>
          <td>{rule.description} · {rule.grade}</td>
          <td>{rule.metric === null ? '—' : rule.metric.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) +
            (rule.kind === 'OMS' ? ' ' + (rule.unit ?? '') : '%')}
            {rule.numerator !== null && ' (' + rule.numerator + '/' + rule.denominator + ')'}</td>
          <td>{rule.matches === null ? rule.note : rule.matches ? 'Corresponde' : 'Fora da faixa'}</td></tr>))}</tbody>
      </table></div> : <p>Nenhum critério aplicável à data de referência.</p>}
    </section>}
  </Panel>
}

type SimulatedRule = { ruleId: string; description: string; grade: string; unit: string | null; metric: number | null
  numerator: number | null; denominator: number | null; matches: boolean | null; note: string | null }
type AnnualSimulation = { pointCode: string; frequency: string; who: SimulatedRule[]; annual: SimulatedRule[] }
