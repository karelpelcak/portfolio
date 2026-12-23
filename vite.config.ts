import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { prerender } from './build/prerender.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), cloudflare(), prerender()],
  // Stránky / a /link, plus 404
  build: { rolldownOptions: { input: ['index.html', 'link.html', '404.html'] } },
})
