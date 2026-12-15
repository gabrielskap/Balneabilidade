import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { defineCustomElements } from '@govbr-ds/webcomponents/loader'
import './index.css'
import OperationalApp from './OperationalApp.tsx'

const Prototype = import.meta.env.DEV && new URLSearchParams(window.location.search).has('prototipo')
  ? lazy(() => import('./App.tsx'))
  : null

// Inicializa os Web Components do GovBR-DS / SERPRO
defineCustomElements()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {Prototype ? <Suspense fallback={<p role="status">Carregando protótipo…</p>}><Prototype /></Suspense> : <OperationalApp />}
  </StrictMode>,
)

