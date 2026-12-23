import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/mona-sans/wdth.css'
import './index.css'
import { Links } from './Links.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Links />
  </StrictMode>,
)
