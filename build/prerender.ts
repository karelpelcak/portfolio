import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import react from '@vitejs/plugin-react'
import { build, type Plugin } from 'vite'

interface Rendered {
  pages: Record<string, string>
  jsonLd(page: string, modified?: string): unknown
  llms(): string
  robots(): string
  sitemap(modified?: string): string
}

/** Datum poslední změny obsahu podle gitu */
function lastChange(root: string) {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', 'src', 'index.html', 'link.html'], { cwd: root, encoding: 'utf8' }).trim() || undefined
  } catch {
    return undefined
  }
}

/**
 * Vloží do HTML hotový obsah stránek a strukturovaná data, aby je přečetli i roboti bez JavaScriptu.
 * Z obsahu webu taky vyrobí robots.txt, sitemap.xml a llms.txt.
 */
export function prerender(): Plugin {
  let root = ''
  let modified: string | undefined
  let ready: Promise<Rendered>

  const render = async (): Promise<Rendered> => {
    const outDir = resolve(root, 'node_modules/.prerender')
    await build({
      root,
      configFile: false,
      publicDir: false,
      logLevel: 'warn',
      plugins: [react()],
      build: { ssr: 'src/prerender.tsx', outDir, emptyOutDir: true, rolldownOptions: { output: { entryFileNames: 'prerender.mjs' } } },
    })
    return import(`${pathToFileURL(resolve(outDir, 'prerender.mjs')).href}?${Date.now()}`)
  }

  return {
    name: 'prerender',
    apply: 'build',
    configResolved(config) {
      root = config.root
    },
    buildStart() {
      modified = lastChange(root)
      ready = render()
    },
    transformIndexHtml: {
      order: 'post',
      async handler(html, { path, bundle }) {
        const page = path.slice(1)
        const { pages, jsonLd } = await ready
        const files = Object.keys(bundle ?? {})
        const fonts = files.filter((f) => /mona-sans-latin(-ext)?-wdth-normal.*\.woff2$/.test(f))
        const body = pages[page]
        if (body) {
          for (const [, url] of body.matchAll(/"\/(assets\/[^"]+)"/g)) {
            if (!files.includes(url)) throw new Error(`${page} odkazuje na soubor, který v buildu není: ${url}`)
          }
        }
        return {
          html: body ? html.replace('<div id="root"></div>', () => `<div id="root">${body}</div>`) : html,
          tags: [
            ...fonts.map((f) => ({
              tag: 'link',
              attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${f}`, crossorigin: true },
              injectTo: 'head' as const,
            })),
            ...(body
              ? [{
                  tag: 'script',
                  attrs: { type: 'application/ld+json' },
                  children: JSON.stringify(jsonLd(page, modified)).replaceAll('<', '\\u003c'),
                  injectTo: 'head' as const,
                }]
              : []),
          ],
        }
      },
    },
    async generateBundle() {
      const { llms, robots, sitemap } = await ready
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llms() })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots() })
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(modified) })
    },
  }
}
