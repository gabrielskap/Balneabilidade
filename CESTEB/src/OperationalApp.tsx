import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { request, type PortalData, type Session } from './api/balneabilidade'
import BarraAcessibilidade from './components/layout/BarraAcessibilidade'
import { SkipLink } from './components/common/SkipLink'
import VLibras from './components/common/VLibrasWidget'
import Subscriptions from './components/operations/Subscriptions'
import './operations.css'

const Office = lazy(() => import('./components/operations/Office'))
const PublicPortal = lazy(async () => ({ default: (await import('./components/views/PortalPublicoView')).PortalOperacional }))

function Login({ session, setSession }: { session: Session; setSession: (value: Session) => void }) {
  const [user, setUser] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSending(true)
    try {
      await request('/sessao', { method: 'POST', data: { user, password }, csrf: session.csrfToken })
      setSession(await request<Session>('/sessao'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.')
    } finally {
      setSending(false)
    }
  }
  return <section className="operation-panel operation-login">
    <h1>Área restrita</h1>
    {!session.localLogin ? <p role="status">O Autenticador CETESB ainda precisa ser configurado neste ambiente.</p> : <>
      <p>Use a conta configurada para o ambiente de desenvolvimento.</p>
      {error && <p className="operation-error" role="alert">{error}</p>}
      <form className="operation-stack" onSubmit={submit}>
        <label>Usuário<input autoComplete="username" required value={user} onChange={(e) => setUser(e.target.value)} /></label>
        <label>Senha<input type="password" autoComplete="current-password" required maxLength={256} value={password}
          onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="primary" disabled={sending}>{sending ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </>}
  </section>
}

export default function OperationalApp() {
  const restricted = window.location.pathname.startsWith('/area-restrita')
  const [session, setSession] = useState<Session>()
  const [portal, setPortal] = useState<PortalData>()
  const [environment, setEnvironment] = useState('')
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const load = restricted
      ? request<Session>('/sessao', { signal }).then((value) => {
        setSession(value)
        if (value.localLogin) setEnvironment('Ambiente de desenvolvimento')
      })
      : Promise.all([
        request<PortalData>('/publico/boletim', { signal }).then(setPortal),
        request<{ ambiente: string }>('/saude', { signal }).then((value) => {
          if (value.ambiente === 'desenvolvimento') setEnvironment('Ambiente de desenvolvimento')
        }),
      ])
    load.catch((failure: Error) => { if (!signal.aborted) setError(failure.message) })
    return () => controller.abort()
  }, [restricted])

  const loading = <p role="status" className="operation-panel">Carregando…</p>
  return <div className="operation-app">
    <SkipLink targetId="conteudo-principal" />
    {!restricted && <BarraAcessibilidade />}
    <header className="operation-header">
      <a href="/" className="operation-brand">
        <img src="/cetesb-logo.png" alt="" />
        <span><strong>CETESB</strong><small>{restricted ? 'Monitoramento da Qualidade de Águas Litorâneas' : 'Qualidade das Praias · Consulta pública'}</small></span>
      </a>
      <div className="operation-actions">
        {environment && <span className="operation-environment">{environment}</span>}
        {restricted ? <>
          <a className="operation-link" href="/">Portal público</a>
          {session?.user && <button disabled={loggingOut} type="button" onClick={async () => {
            setLoggingOut(true)
            try {
              await request('/sessao/sair', { method: 'POST', csrf: session.csrfToken })
              window.location.assign('/area-restrita')
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Não foi possível sair.')
              setLoggingOut(false)
            }
          }}>Sair</button>}
        </> : <a className="operation-link primary" href="/area-restrita"><i className="fas fa-sign-in-alt" aria-hidden="true" /> Acessar área restrita</a>}
      </div>
    </header>
    <main id="conteudo-principal" tabIndex={-1} className="operation-main">
      {error && <p className="operation-error" role="alert">{error}</p>}
      <Suspense fallback={loading}>
        {restricted ? session ? session.user ? <Office session={session} /> : <Login session={session} setSession={setSession} />
          : !error && loading : portal ? <><PublicPortal data={portal} /><Subscriptions /></> : !error && loading}
      </Suspense>
    </main>
    <footer id="rodape" className="operation-footer">
      <strong>CETESB</strong>
      <span>Companhia Ambiental do Estado de São Paulo</span>
      {!restricted && <span>Consulta de boletins publicados neste ambiente</span>}
    </footer>
    {!restricted && <VLibras />}
  </div>
}
