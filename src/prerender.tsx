import { StrictMode, type ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'
import { Links } from './Links'

export { jsonLd, llms, robots, sitemap } from './seo'

const html = (page: ReactNode) => renderToString(<StrictMode>{page}</StrictMode>)

/** Hotové HTML obou stránek, vkládá ho build/prerender.ts */
export const pages = { 'index.html': html(<App />), 'link.html': html(<Links />) }
