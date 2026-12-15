import { useEffect, useState, type FormEvent } from 'react'
import { request, type Session } from '../../api/balneabilidade'

export default function Subscriptions() {
  const [towns, setTowns] = useState<{ id: number; name: string }[]>([])
  const [feedback, setFeedback] = useState({ error: '', success: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    request<typeof towns>('/publico/municipios', { signal: controller.signal }).then(setTowns).catch((error: Error) => {
      if (!controller.signal.aborted) setFeedback({ error: error.message, success: '' })
    })
    return () => controller.abort()
  }, [])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true)
    setFeedback({ error: '', success: '' })
    try {
      const session = await request<Session>('/sessao')
      await request('/publico/inscricoes', { method: 'POST', csrf: session.csrfToken,
        data: { name: data.get('name'), email: data.get('email'), municipalityId: Number(data.get('municipality')), uf: 'SP', optIn: data.has('optIn') } })
      setFeedback({ error: '', success: 'Solicitação recebida. O cadastro fica sujeito à confirmação pela equipe.' })
      form.reset()
    } catch (error) {
      setFeedback({ error: (error as Error).message, success: '' })
    } finally { setBusy(false) }
  }
  return <section className="operation-panel operation-subscriptions">
    <h2>Solicitar recebimento de boletins</h2>
    <p>O envio por e-mail depende da ativação do serviço de notificações.</p>
    {feedback.error && <p role="alert" className="operation-error">{feedback.error}</p>}
    {feedback.success && <p role="status" className="operation-success">{feedback.success}</p>}
    <form onSubmit={submit}><fieldset className="operation-fieldset operation-grid" disabled={busy || towns.length === 0}>
      <label>Nome<input name="name" autoComplete="name" required maxLength={120} /></label>
      <label>E-mail<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label>Município em SP<select name="municipality" required><option value="">Selecione</option>
        {towns.map((town) => <option key={town.id} value={town.id}>{town.name}</option>)}</select></label>
      <div className="operation-checks"><label><input name="optIn" type="checkbox" required /> Desejo receber boletins por e-mail</label></div>
      <div className="operation-actions"><button className="primary">Solicitar inscrição</button></div>
    </fieldset></form>
  </section>
}
