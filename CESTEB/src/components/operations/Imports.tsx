import { useState, type FormEvent } from 'react'
import { dateLabel, request, timeLabel, type Batch, type BatchDetail } from '../../api/balneabilidade'
import { Listing, Panel, type PanelProps } from './Panels'
import QueryFilters from './QueryFilters'
import { monitoringFilters } from './queryFields'
import { useFilteredPage } from './useRows'

const CSV_HEADER = 'amostra;ponto;data;indicador;resultado;unidade;laboratorio'
const csvExample = CSV_HEADER + '\nLAB-001;ST-001;2026-12-09;ENTEROCOCOS;35;UFC/100ML;Laboratório de teste'
const autoLabExample = JSON.stringify([{
  externalId: 'EXEMPLO-001', infoAguasNumber: 12345, sampleCode: 'AM-001', reportCode: 'LAUDO-001',
  collectedAt: '2026-12-09T09:15:00-03:00', enteredAt: '2026-12-10T10:00:00-03:00', laboratory: 'Laboratório de teste',
  indicator: 'ENTEROCOCOS', unit: 'UFC/100ML', sign: '=', value: 35, collectionType: 0, referenceSunday: null,
}], null, 2)

export function Imports({ session, revision, run }: PanelProps) {
  const { list, applyFilters } = useFilteredPage<Batch>('/lotes', revision)
  const [csv, setCsv] = useState('')
  const [fileError, setFileError] = useState('')
  const [batchDetail, setBatchDetail] = useState<BatchDetail>()
  const canReview = session.permissions.includes('BAL_OPERAR')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      await request('/lotes', { method: 'POST', data: { csv }, csrf: session.csrfToken })
      setCsv('')
      list.setPage(1)
    }, 'Lote recebido. Verifique a situação e as inconsistências na lista.')
  }
  return <>
    <Panel title="Enviar resultados para validação">
      <p>Use CSV separado por ponto e vírgula, com datas no formato AAAA-MM-DD. O lote precisa de aprovação técnica para entrar no cálculo.</p>
      <form onSubmit={submit} className="operation-stack">
        <label>Arquivo CSV<input type="file" accept=".csv,text/csv" onChange={async (event) => {
          const file = event.target.files?.[0]
          if (!file) return
          setFileError('')
          try {
            if (file.size > 1_000_000) throw new Error('O arquivo excede o limite de 1 MB.')
            setCsv(await file.text())
          } catch (error) {
            setFileError(error instanceof Error ? error.message : 'Falha ao ler o arquivo.')
          }
          event.target.value = ''
        }} /></label>
        {fileError && <p role="alert" className="operation-error">{fileError}</p>}
        <label>Conteúdo do CSV<textarea rows={5} maxLength={250000} required value={csv}
          onChange={(e) => setCsv(e.target.value)} placeholder={csvExample} /></label>
        <div className="operation-actions">
          <button className="primary">Enviar lote</button>
          <a href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csvExample)} download="modelo-resultados.csv">Baixar modelo</a>
        </div>
      </form>
    </Panel>
    {canReview && <Panel title="Carga local de arquivo AutoLab">
      <p>Use o formato JSON do modelo local. Carga, consistência e conversão são verificadas antes da aprovação do lote.</p>
      <form className="operation-actions" onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const file = new FormData(form).get('autolab')
        void run(async () => {
          if (!(file instanceof File) || file.size === 0 || file.size > 1_000_000) throw new Error('Envie um arquivo JSON de até 1 MB.')
          let rows: unknown
          try { rows = JSON.parse((await file.text()).replace(/^\uFEFF/, '')) }
          catch { throw new Error('O arquivo não contém JSON válido.') }
          if (!Array.isArray(rows)) throw new Error('Use uma lista de registros, como no modelo.')
          setBatchDetail(await request<BatchDetail>('/lotes/autolab-arquivo', { method: 'POST', data: rows, csrf: session.csrfToken }))
          form.reset()
          list.setPage(1)
        }, 'Arquivo processado. Confira as inconsistências e a situação antes de aprovar.')
      }}>
        <label>Arquivo JSON<input type="file" name="autolab" accept="application/json,.json" required /></label>
        <button className="primary">Processar arquivo</button>
        <a href={'data:application/json;charset=utf-8,' + encodeURIComponent(autoLabExample)} download="modelo-autolab-local.json">Baixar modelo JSON</a>
      </form>
    </Panel>}
    <Panel title="Lotes recebidos">
      <QueryFilters fields={monitoringFilters} onApply={applyFilters} />
      <Listing list={list} columns={['Recebido em', 'Origem', 'Resultados', 'Situação', 'Revisão']} empty="Nenhum lote recebido."
        render={(batch) => <tr key={batch.id}>
          <td>{timeLabel(batch.createdAt)}</td><td>{batch.createdBy}</td><td>{batch.count}</td>
          <td>{batch.status}{batch.issues.length > 0 && <details><summary>{batch.issues.length} inconsistência(s)</summary>
            <ul>{batch.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul></details>}</td>
          <td><div className="operation-actions">
            <button type="button" onClick={() => void run(async () => {
              setBatchDetail(await request<BatchDetail>('/lotes/' + batch.id))
            }, '')}>Conferir</button>
          </div></td></tr>} />
    </Panel>
    {batchDetail && <Panel title={'Resultados do lote de ' + timeLabel(batchDetail.createdAt)}>
      <div className="operation-actions">
        <strong>{batchDetail.status}</strong>
        {canReview && batchDetail.status === 'PENDENTE' && <button type="button" className="primary" onClick={() => review(batchDetail.id, true)}>Aprovar lote</button>}
        {canReview && ['PENDENTE', 'INCONSISTENTE'].includes(batchDetail.status) && <button type="button" onClick={() => review(batchDetail.id, false)}>Rejeitar lote</button>}
      </div>
      {!!batchDetail.issueDetails?.length && <ul>{batchDetail.issueDetails.map((issue) => <li key={issue.row}>
        Registro {issue.row}{issue.externalId && ' · ' + issue.externalId} · {issue.stage} · {issue.message}
      </li>)}</ul>}
      {!!batchDetail.autoLabRows?.length && <details className="operation-details"><summary>Valores originais e padronizados</summary>
        <ul>{batchDetail.autoLabRows.map(({ original, result: { sample } }) => <li key={original.externalId}>
          {original.externalId} · {original.sign}{original.value} {original.unit} → {sample.qualifier}{sample.value} {sample.unit}
          {sample.referenceSunday && ' · Domingo informado ' + dateLabel(sample.referenceSunday)}
        </li>)}</ul>
      </details>}
      {batchDetail.samples.length === 0 ? <p>Nenhum resultado válido neste lote.</p> : <div className="operation-table"><table>
        <thead><tr><th>Identificador</th><th>Ponto</th><th>Coleta</th><th>Indicador</th><th>Resultado</th><th>Laboratório</th></tr></thead>
        <tbody>{batchDetail.samples.map((sample) => <tr key={sample.id}><td>{sample.id}</td><td>{sample.pointCode}</td>
          <td>{dateLabel(sample.collectedOn)}</td><td>{sample.indicator}</td>
          <td>{sample.qualifier}{sample.value} {sample.unit}</td><td>{sample.laboratory}</td></tr>)}</tbody>
      </table></div>}
    </Panel>}
  </>
  function review(id: string, approve: boolean) {
    void run(async () => {
      const result = await request<BatchDetail>('/lotes/' + id + '/revisao', { method: 'POST', data: { approve }, csrf: session.csrfToken })
      setBatchDetail(result)
    }, approve ? 'Lote aprovado.' : 'Lote rejeitado.')
  }
}
