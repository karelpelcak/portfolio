import {
  siBetterauth, siBlender, siClaude, siCloudflare, siDocker, siGo, siGodotengine, siHono, siKotlin, siN8n, siNextdotjs,
  siNuxt, siOdin, siPostgresql, siPython, siReact, siRust, siShadcnui, siSwift, siTailwindcss, siTypescript, siUnrealengine,
  siVercel,
} from 'simple-icons'

export interface Tech {
  id: string
  name: string
  color: string
  ink?: string
  /** SVG cesta v poli 24×24, nebo krátký text */
  path?: string
  /** výřez cesty, když není 24×24: x, y, velikost */
  view?: [number, number, number]
  text?: string
}

// Pořadí určuje rozložení v mřížce: příbuzné technologie leží vedle sebe
export const tech: Tech[] = [
  { id: 'typescript', name: 'TypeScript', color: '#2f74c0', path: siTypescript.path },
  { id: 'python', name: 'Python', color: '#ffd43b', ink: '#2b5b84', path: siPython.path },
  { id: 'rust', name: 'Rust', color: '#c4532a', path: siRust.path },
  { id: 'go', name: 'Go', color: '#00a6d6', path: siGo.path },
  { id: 'odin', name: 'Odin', color: '#3882d2', path: siOdin.path },
  { id: 'swift', name: 'Swift', color: '#f05138', path: siSwift.path },
  { id: 'kotlin', name: 'Kotlin', color: '#7f52ff', path: siKotlin.path },
  { id: 'swiftui', name: 'SwiftUI', color: '#0a6cff', text: 'UI' },
  { id: 'reactnative', name: 'React Native', color: '#20232a', ink: '#61dafb', path: siReact.path },
  { id: 'react', name: 'React', color: '#61dafb', ink: '#12303a', path: siReact.path },
  { id: 'next', name: 'Next.js', color: '#0c0c0e', path: siNextdotjs.path },
  { id: 'nuxt', name: 'Nuxt', color: '#0c1f1a', ink: '#00dc82', path: siNuxt.path },
  { id: 'hono', name: 'Hono', color: '#e36002', path: siHono.path },
  { id: 'tailwind', name: 'Tailwind CSS', color: '#0f172a', ink: '#38bdf8', path: siTailwindcss.path },
  { id: 'shadcn', name: 'shadcn/ui', color: '#f4f4f5', ink: '#0c0c0e', path: siShadcnui.path },
  { id: 'betterauth', name: 'Better Auth', color: '#ffffff', ink: '#0c0c0e', path: siBetterauth.path },
  { id: 'postgres', name: 'Postgres', color: '#336791', path: siPostgresql.path },
  { id: 'cloudflare', name: 'Cloudflare', color: '#f38020', path: siCloudflare.path },
  { id: 'vercel', name: 'Vercel', color: '#0c0c0e', path: siVercel.path },
  { id: 'docker', name: 'Docker', color: '#1d63ed', path: siDocker.path },
  { id: 'tests', name: 'Testy', color: '#1fa463', path: 'M9.4 18.6 3.2 12.4l2.5-2.5 3.7 3.7 8.9-8.9 2.5 2.5z' },
  { id: 'evals', name: 'Eval testy', color: '#5b2be0', path: 'M3 14h4.6v7H3zM9.7 8.5h4.6V21H9.7zM16.4 3H21v18h-4.6z' },
  { id: 'ai', name: 'AI', color: '#c026ff', text: 'AI' },
  { id: 'claude', name: 'Claude', color: '#d97757', path: siClaude.path },
  { id: 'codex', name: 'Codex', color: '#f4f4f5', ink: '#0c0c0e', text: 'Codex' },
  { id: 'n8n', name: 'n8n', color: '#ea4b71', path: siN8n.path },
  { id: 'godot', name: 'Godot', color: '#478cbf', path: siGodotengine.path },
  { id: 'unreal', name: 'Unreal Engine', color: '#15161c', path: siUnrealengine.path },
  { id: 'blender', name: 'Blender', color: '#e87d0d', path: siBlender.path },
  { id: 'raylib', name: 'raylib', color: '#ffffff', ink: '#0c0c0e', text: 'raylib' },
]

export const techIndex = new Map(tech.map((t, i) => [t.id, i]))
