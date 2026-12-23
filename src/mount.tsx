import { StrictMode, type ReactNode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/mona-sans/wdth.css'
import './index.css'

/** Po buildu už je obsah v HTML a React ho jen oživí. Při vývoji ho teprve vykreslí. */
export function mount(page: ReactNode) {
  const root = document.getElementById('root')!
  const app = <StrictMode>{page}</StrictMode>
  if (root.firstElementChild) hydrateRoot(root, app)
  else createRoot(root).render(app)
}
