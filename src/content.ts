export const email = 'contact@karelpelcak.eu'

export const links = {
  github: 'https://github.com/karelpelcak',
  instagram: 'https://www.instagram.com/karelpelcak',
  itch: 'https://kpgamehub.itch.io/',
  endlessFloor: 'https://kpgamehub.itch.io/the-endless-floor',
}

/** Pořadí scén na stránce. Každá má v DOM sekci s data-scene. */
export type SceneId =
  | 'hero'
  | 'web'
  | 'mobile'
  | 'desktop'
  | 'ai'
  | 'game'
  | 'floor'
  | 'projects'
  | 'work'
  | 'stack'
  | 'contact'
  | 'links'

export type BuildId = 'web' | 'mobile' | 'desktop' | 'ai' | 'game'

/** tech = id kostek, které se ve scéně poskládají na sklo (viz src/world/tech.ts) */
export const builds: { id: BuildId; title: string; text: string; hint: string; tech: string[] }[] = [
  {
    id: 'web',
    title: 'Weby',
    text: 'Od databáze a přihlášení po poslední animaci. Rychlé, na Cloudflare nebo Vercelu.',
    hint: 'Klikni na kostku a roztoč ji.',
    tech: ['next', 'react', 'typescript', 'tailwind', 'shadcn', 'betterauth', 'postgres', 'cloudflare'],
  },
  {
    id: 'mobile',
    title: 'Mobilní aplikace',
    text: 'Nativně ve Swiftu a Kotlinu. Nebo jednou v React Native pro obě platformy.',
    hint: 'Najeď na telefon, ikony se rozklepou.',
    tech: ['swift', 'swiftui', 'kotlin', 'reactnative'],
  },
  {
    id: 'desktop',
    title: 'Desktop',
    text: 'Programy, které běží přímo u tebe. Bez prohlížeče a klidně i bez internetu.',
    hint: 'Přejeď kurzorem přes dock.',
    tech: ['rust', 'go', 'swift', 'python', 'typescript', 'docker'],
  },
  {
    id: 'ai',
    title: 'Umělá inteligence',
    text: 'Agenti a automatizace, které drží na uzdě eval testy.',
    hint: 'Kurzorem roztočíš oběžnou dráhu.',
    tech: ['claude', 'codex', 'n8n', 'python', 'evals', 'tests'],
  },
  {
    id: 'game',
    title: 'Hry',
    text: 'Godot, Unreal Engine, Blender, Odin a raylib. Tuhle si můžeš zahrát hned.',
    hint: 'Pálku ovládáš kurzorem nebo šipkami.',
    tech: [],
  },
]

export interface Project {
  name: string
  text: string
  label: string
  tech: string[]
  href?: string
  /** projekt už neběží: bez odkazu a s cedulkou */
  ended?: boolean
}

export const projects: Project[] = [
  {
    name: 'kpworkspace',
    text: 'Desktopová aplikace, která spojuje terminál, editor, náhled prohlížeče, Git a Kanban do jednoho pracovního prostoru.',
    label: 'kpworkspace.net',
    tech: ['rust', 'next'],
    href: 'https://kpworkspace.net',
  },
  {
    name: 'Promethiq',
    text: 'Obchodní platforma s umělou inteligencí: analýza trhu a podklady pro rozhodování.',
    label: 'Python, Next.js, Hono, Cloudflare',
    tech: ['python', 'next', 'hono', 'cloudflare'],
  },
  {
    name: 'KPHub',
    text: 'Weby a aplikace na míru. Místo, kde nabízím své služby klientům.',
    label: 'Next.js, Vercel',
    tech: ['next', 'vercel'],
    href: 'https://kphub.cz',
  },
  {
    name: 'PySync',
    text: 'Synchronizace souborů mezi macOS a Linuxem přes vlastní server na Raspberry Pi. Má příkazovou řádku i desktopovou aplikaci.',
    label: 'Python',
    tech: ['python'],
    href: 'https://github.com/karelpelcak/PySync',
  },
  {
    name: 'Flowforge',
    text: 'Vizuální editor workflow, který běží celý v prohlížeči.',
    label: 'TypeScript, Angular, Tailwind, testy',
    tech: ['typescript', 'tailwind', 'tests'],
    href: 'https://github.com/karelpelcak/flowforge',
  },
  {
    name: 'Clipforge',
    text: 'Lokální editor, který ze záznamu hry a webkamery udělá vertikální klip. Video neopustí počítač.',
    label: 'TypeScript, React',
    tech: ['typescript', 'react'],
    href: 'https://github.com/karelpelcak/clipforge-local',
  },
  {
    name: 'musiFy',
    text: 'Widget do OBS, který streamerům ukazuje právě hranou skladbu ze Spotify.',
    label: 'Next.js, TypeScript, Tailwind',
    tech: ['next', 'typescript', 'tailwind'],
    href: 'https://github.com/karelpelcak/musiFy',
  },
  {
    name: 'Doggys',
    text: 'Sociální platforma pro majitele psů.',
    label: 'Hono, Cloudflare, Tailwind',
    tech: ['hono', 'cloudflare', 'tailwind'],
    ended: true,
  },
]

/** Stanice vlaku, od nejstarší. tech = kostky, které vlak ve stanici vyloží. */
export const jobs: { when: string; role: string; where: string; text: string; tech: string[] }[] = [
  {
    when: '2020 až 2024',
    role: 'Informační technologie',
    where: 'Střední škola, maturitní obor',
    text: 'Základy programování, sítí, databází a webového vývoje.',
    tech: [],
  },
  {
    when: '11/2024 až 2/2026',
    role: 'Vývojář front-endu',
    where: 'RegioJet, Brno',
    text: 'Webová platforma v Next.js a mobilní aplikace v React Native pro největšího soukromého železničního a autobusového dopravce ve střední Evropě.',
    tech: ['next', 'reactnative', 'tailwind'],
  },
  {
    when: '1/2026 až 4/2026',
    role: 'Full stack engineer',
    where: 'Develit.io, Web3',
    text: 'Web3 aplikace, mimo jiné Emi: procesor pro nákup a prodej stablecoinů pro stable-labs.',
    tech: ['hono', 'cloudflare', 'nuxt'],
  },
  {
    when: '10/2026 až dosud',
    role: 'AI-Gen developer',
    where: 'HP Tronic',
    text: 'Vývoj s generativní AI, jako externista.',
    tech: ['python', 'react', 'ai'],
  },
]

export const stack: { area: string; items: string; tech: string[] }[] = [
  {
    area: 'Jazyky',
    items: 'TypeScript, Python, Rust, Go, Swift, Kotlin, Odin',
    tech: ['typescript', 'python', 'rust', 'go', 'swift', 'kotlin', 'odin'],
  },
  {
    area: 'Web',
    items: 'React, Next.js, Nuxt, Hono, Tailwind, shadcn/ui, Better Auth, Postgres',
    tech: ['react', 'next', 'nuxt', 'hono', 'tailwind', 'shadcn', 'betterauth', 'postgres'],
  },
  { area: 'Mobil', items: 'SwiftUI, React Native, Kotlin', tech: ['swiftui', 'reactnative', 'kotlin', 'swift'] },
  { area: 'AI', items: 'Claude, Codex, n8n, eval testy', tech: ['ai', 'claude', 'codex', 'n8n', 'evals'] },
  { area: 'Provoz', items: 'Cloudflare, Vercel, Docker, testy', tech: ['cloudflare', 'vercel', 'docker', 'tests'] },
  { area: 'Hry', items: 'Godot, Unreal Engine, Blender, raylib', tech: ['godot', 'unreal', 'blender', 'raylib'] },
]
