import { builds, jobs, projects, stack, type SceneId } from '../content'
import type { Body, Pose } from './body'
import type { SlabSize } from './slab'
import { tech, techIndex } from './tech'
import { clamp, lerp, type Box } from './tracker'

/** Výška záběru v rovině z = 0 je vždy 10 jednotek. */
export const VIEW = 10
export const FOV = 30
/** vzdálenost kamery od roviny z = 0 */
export const CAM = VIEW / 2 / Math.tan((FOV * Math.PI) / 360)
/** Posune bod do hloubky z tak, aby na obrazovce zůstal na stejném místě. */
const depth = (z: number) => (CAM - z) / CAM

export interface Zone {
  x: number
  y: number
  w: number
  h: number
}

export interface Env {
  /** šířka záběru v jednotkách */
  W: number
  tall: boolean
  time: number
  /** kurzor v jednotkách v rovině z = 0 a normalizovaně −1 až 1 */
  px: number
  py: number
  mx: number
  my: number
  pointing: boolean
  /** úhel oběžné dráhy v AI scéně */
  spin: number
  progress: Record<SceneId, number>
  project: number
  area: number
  /** poloha vlaku: 0 = první stanice, celé číslo = stojí ve stanici */
  ride: number
  /** místo pro kostky u aktivního projektu, v jednotkách */
  slot: Box
  slab: Body
  calm: boolean
  /** /link: aktivní řádek (−1 = žádný), řádky a místa pro kostky v jednotkách, x a y jsou středy */
  link: number
  rows: Box[]
  cubes: Box[]
}

export interface SlabPose extends Pose, SlabSize {
  rough: number
}

const indices = (ids: string[]) => ids.map((id) => techIndex.get(id)!)
const members = Object.fromEntries(builds.map((b) => [b.id, indices(b.tech)])) as Record<string, number[]>
const projectTech = projects.map((p) => indices(p.tech))
const jobTech = jobs.map((j) => indices(j.tech))
const areaTech = stack.map((s) => new Set(indices(s.tech)))
const COUNT = tech.length

const side: Partial<Record<SceneId, number>> = { web: 1, mobile: -1, desktop: 1, ai: -1, game: 1, stack: 1 }

/** Část obrazovky, kde se scéna skládá. Na výšku je to spodní část, jinak půlka vedle textu. */
export function zone(scene: SceneId, W: number, tall: boolean): Zone {
  if (tall) return { x: 0, y: -1.75, w: W * 0.92, h: 5.7 }
  return { x: (side[scene] ?? 0) * W * 0.215, y: -0.25, w: W * 0.5, h: 7.9 }
}

/** Bod na skle přepočítaný podle aktuálního náklonu desky, takže kostky drží s ní. */
function onSlab(slab: Body, x: number, y: number, z: number, s: number): Pose {
  const cy = Math.cos(slab.ry)
  const sy = Math.sin(slab.ry)
  const cx = Math.cos(slab.rx)
  const sx = Math.sin(slab.rx)
  const X = x * cy + z * sy
  const Z = -x * sy + z * cy
  return { x: slab.x + X, y: slab.y + y * cx - Z * sx, z: slab.z + y * sx + Z * cx, s, rx: slab.rx, ry: slab.ry, rz: 0 }
}

const rnd = (i: number, k: number) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function ambient(i: number, z: Zone, e: Env): Pose {
  const a = i * 2.4 + e.time * 0.06
  const reach = 0.35 + rnd(i, 4) * 0.75
  return {
    x: z.x + Math.cos(a) * reach * z.w * 0.52,
    y: z.y + Math.sin(a) * reach * z.h * 0.5,
    z: -4.5 - rnd(i, 5) * 4,
    s: e.tall ? 0.6 : 0.95,
    rx: Math.sin(e.time * 0.5 + i) * 0.5,
    ry: Math.cos(e.time * 0.4 + i) * 0.6,
    rz: rnd(i, 6) - 0.5,
  }
}

function away(i: number, e: Env, flip = 1): Pose {
  const left = i % 2 ? 1 : -1
  return { x: left * flip * (e.W / 2 + 2.5), y: (rnd(i, 7) - 0.5) * 12, z: 0, s: 0.5, rx: 0, ry: left, rz: left }
}

export function brickGrid(e: Env) {
  const z = zone('game', e.W, e.tall)
  const cols = 8
  const cell = z.w / cols
  return { z, cols, cell, size: cell * 0.86 }
}

/** Čočka, která jezdí za kurzorem a láme jméno. */
function lens(e: Env, big: number, home: { x: number; y: number; reach: number }): SlabPose {
  const sway = e.calm ? 0 : 1
  return {
    x: e.pointing ? e.px * 0.9 : home.x + Math.sin(e.time * 0.45) * home.reach,
    y: e.pointing ? e.py * 0.9 : home.y + Math.sin(e.time * 0.8) * 0.8,
    z: 1.9, s: 1, w: big * 2, h: big * 2, r: big, d: big * 0.97, e: big * 0.485, rough: 0,
    rx: -e.my * 0.35 * sway, ry: e.mx * 0.35 * sway, rz: 0,
  }
}

export function slabPose(scene: SceneId, e: Env): SlabPose {
  const z = zone(scene, e.W, e.tall)
  const p = e.progress[scene]
  const sway = e.calm ? 0 : 1
  const tilt = {
    rx: -e.my * 0.2 * sway + (0.5 - p) * 0.25 * sway,
    ry: e.mx * 0.32 * sway + ((side[scene] ?? 0) * -0.2 + (0.5 - p) * 0.5) * sway,
    rz: 0,
  }
  const at = { x: z.x, y: z.y, z: 0, s: 1 }
  switch (scene) {
    case 'hero':
      return lens(e, e.tall ? 0.82 : 1.75, { x: 0, y: 0.9, reach: e.W * 0.3 })
    case 'links': {
      const row = e.rows[e.link]
      if (!row) return lens(e, e.tall ? 0.6 : 1.3, e.tall ? { x: 0, y: 3.6, reach: e.W * 0.3 } : { x: -e.W * 0.28, y: 0.6, reach: 1.6 })
      const k = depth(-0.4)
      return {
        x: row.x * k, y: row.y * k, z: -0.4, s: 1, w: row.w * k, h: row.h * k, r: row.h * 0.5, d: 0.6, e: 0.29, rough: 0.06,
        rx: -e.my * 0.08 * sway, ry: e.mx * 0.07 * sway, rz: 0,
      }
    }
    case 'web': {
      const m = Math.min(z.w / 8.8, z.h / 6.2)
      return { ...at, ...tilt, w: 8.6 * m, h: 5.9 * m, r: 0.55 * m, d: 0.55, e: 0.24, rough: 0.2 }
    }
    case 'mobile': {
      const m = Math.min(z.w / 4.2, z.h / (e.tall ? 8.6 : 7.6))
      return { ...at, y: z.y - (e.tall ? 0.35 : 0), ...tilt, w: 3.75 * m, h: 7.6 * m, r: 0.85 * m, d: 0.55, e: 0.27, rough: 0.16 }
    }
    case 'desktop': {
      const m = Math.min(z.w / 8.8, z.h / 6.2)
      return { ...at, ...tilt, w: 8.7 * m, h: 5.7 * m, r: 0.4 * m, d: 0.4, e: 0.19, rough: 0.05 }
    }
    case 'ai': {
      const m = Math.min(z.w / 8.4, z.h / 6.4)
      const breathe = 1 + Math.sin(e.time * 1.6) * 0.03 * sway
      const r = 1.75 * m * breathe
      return { ...at, ...tilt, w: r * 2, h: r * 2, r, d: r * 2, e: r, rough: 0 }
    }
    case 'game':
      return { ...at, y: z.y - z.h / 2 + 0.3, rx: 0, ry: 0, rz: 0, w: z.w * 0.24, h: 0.42, r: 0.21, d: 0.6, e: 0.2, rough: 0.05 }
    case 'projects': {
      const n = projectTech[e.project].length
      const s = e.slot.h
      return {
        x: e.slot.x, y: e.slot.y, z: -0.3, s: 1, w: s * (n * 1.12 + 0.3), h: s * 1.42, r: s * 0.5, d: 0.6, e: 0.29, rough: projects[e.project].ended ? 0.5 : 0.12,
        rx: -e.my * 0.25 * sway, ry: e.mx * 0.3 * sway, rz: 0,
      }
    }
    case 'work': {
      const { k, rail, x } = railway(e)
      return { x, y: rail + 0.86 * k, z: 0, s: 1, rx: 0, ry: e.mx * 0.12 * sway, rz: 0, w: 2.5 * k, h: 1.2 * k, r: 0.42 * k, d: 0.95 * k, e: 0.22 * k, rough: 0.04 }
    }
    case 'stack': {
      const g = stackGrid(e)
      return { ...at, rx: tilt.rx * 0.6, ry: tilt.ry * 0.5, rz: 0, w: g.cols * g.cell + 0.5, h: g.rows * g.cell + 0.5, r: 0.7, d: 0.5, e: 0.24, rough: 0.24 }
    }
    case 'contact': {
      const r = e.tall ? 0.85 : 1.35
      return { ...at, rx: 0, ry: 0, rz: 0, w: r * 2, h: r * 2, r, d: r * 2, e: r, rough: 0 }
    }
    case 'floor':
      return { x: 0, y: 9, z: 0, s: 1, rx: 0, ry: 0, rz: 0, w: 1, h: 1, r: 0.5, d: 1, e: 0.5, rough: 0 }
  }
}

/** Koleje, stanice a lokomotiva. Vagony jedou za ní doleva mimo obraz. */
function railway(e: Env) {
  const k = e.tall ? 0.56 : 1
  const rail = e.tall ? -4.35 : -4.1
  const span = e.tall ? 0.18 : 0.23
  const x = (e.ride - (jobs.length - 1) / 2) * span * e.W
  const stop = Math.round(e.ride)
  return { k, rail, x, stop, waiting: Math.abs(e.ride - stop) < 0.16, wagon: 0.92 * k, gap: 1.04 * k }
}

function stackGrid(e: Env) {
  const z = zone('stack', e.W, e.tall)
  const cols = e.tall ? 7 : 6
  const rows = Math.ceil(COUNT / cols)
  return { z, cols, rows, cell: Math.min((z.w - 0.5) / cols, (z.h - 0.5) / rows) }
}

/** Kde má být kostka i v dané scéně. */
export function tilePose(scene: SceneId, i: number, e: Env, size: SlabPose): Pose {
  const z = zone(scene, e.W, e.tall)
  const mine = members[scene] ?? []
  const n = mine.indexOf(i)
  /** kostka leží těsně na skle */
  const front = (s: number) => size.d / 2 + 0.17 * s + 0.05

  switch (scene) {
    case 'hero': {
      const top = i % 2 === 0
      const half = Math.ceil(COUNT / 2)
      const u = (Math.floor(i / 2) + 0.5 + (rnd(i, 1) - 0.5) * 0.7) / half
      const depth = rnd(i, 3)
      const bob = e.calm ? 0 : 1
      return {
        x: (u * 2 - 1) * e.W * 0.53,
        y: (top ? 3.1 + rnd(i, 2) * 1.5 : -3 - rnd(i, 2) * 1.7) + Math.sin(e.time * 0.7 + i * 1.9) * 0.2 * bob,
        z: -2.6 + depth * 3.4,
        s: (e.tall ? 0.72 : 1.15) * (0.85 + depth * 0.5),
        rx: Math.sin(e.time * 0.5 + i) * 0.35 * bob - e.my * 0.25,
        ry: Math.cos(e.time * 0.42 + i * 2.1) * 0.45 * bob + e.mx * 0.35,
        rz: (rnd(i, 8) - 0.5) * 0.7 + Math.sin(e.time * 0.3 + i) * 0.1 * bob,
      }
    }
    case 'web': {
      if (n < 0) return ambient(i, z, e)
      const m = size.w / 8.6
      return onSlab(e.slab, ((n % 4) - 1.5) * 1.95 * m, (0.72 - Math.floor(n / 4) * 2.02) * m, front(1.5 * m), 1.5 * m)
    }
    case 'mobile': {
      if (n < 0) return ambient(i, z, e)
      const m = size.w / 3.75
      const over = Math.abs(e.px - e.slab.x) < size.w / 2 && Math.abs(e.py - e.slab.y) < size.h / 2 && e.pointing
      const pose = onSlab(e.slab, ((n % 2) - 0.5) * 1.62 * m, (1.35 - Math.floor(n / 2) * 1.75) * m, front(1.24 * m), 1.24 * m)
      if (over && !e.calm) pose.rz = Math.sin(e.time * 26 + n * 2) * 0.09
      return pose
    }
    case 'desktop': {
      if (n < 0) return ambient(i, z, e)
      const m = size.w / 8.7
      const local = (e.px - e.slab.x) / m
      const near = e.pointing ? clamp(1 - Math.abs(e.py - (e.slab.y - 1.9 * m)) / (2.6 * m)) : 0
      const sizes = mine.map((_, j) => 0.92 + 0.95 * near * Math.exp(-(((j - 2.5) * 1.15 - local) ** 2) / 1.5))
      const total = sizes.reduce((a, b) => a + b + 0.2, -0.2)
      let x = -total / 2
      for (let j = 0; j < n; j++) x += sizes[j] + 0.2
      return onSlab(e.slab, (x + sizes[n] / 2) * m, (-2.5 + sizes[n] / 2) * m, front(sizes[n] * m), sizes[n] * m)
    }
    case 'ai': {
      const m = size.w / 3.5
      if (n < 0) {
        const a = i * 2.4 - e.spin * 0.35
        const r = (3.7 + rnd(i, 4) * 0.7) * m
        return { x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r * 0.82, z: -3 - Math.sin(a) * 1.5, s: 0.42 * m, rx: a, ry: a * 0.7, rz: 0 }
      }
      const a = (n / mine.length) * Math.PI * 2 + e.spin
      const X = Math.cos(a) * 3.15 * m
      const Z = Math.sin(a) * 3.15 * m
      const tip = -0.42 - e.my * 0.25
      return { x: z.x + X, y: z.y + Z * Math.sin(tip) + X * 0.18, z: Z * Math.cos(tip), s: 1.08 * m, rx: 0.15, ry: -Math.cos(a) * -0.35, rz: 0.08 }
    }
    case 'game': {
      const g = brickGrid(e)
      const row = Math.floor(i / g.cols)
      const inRow = Math.min(g.cols, COUNT - row * g.cols)
      return {
        x: z.x + ((i % g.cols) - (inRow - 1) / 2) * g.cell,
        y: z.y + z.h / 2 - (row + 0.5) * g.cell,
        z: 0, s: g.size, rx: 0, ry: 0, rz: 0,
      }
    }
    case 'floor':
      return away(i, e, -1)
    case 'projects': {
      const list = projectTech[e.project]
      const k = list.indexOf(i)
      if (k < 0) return away(i, e)
      const s = e.slot.h
      const pose = onSlab(e.slab, (k - (list.length - 1) / 2) * s * 1.12, 0, front(s), s)
      // Ukončený projekt: kostky se o sebe unaveně opírají
      if (projects[e.project].ended) {
        pose.rz = -0.3
        pose.y -= s * 0.1
        pose.s *= 0.9
      }
      return pose
    }
    case 'work': {
      const { k, rail, x, stop, waiting, wagon, gap } = railway(e)
      const unload = waiting ? jobTech[stop] : []
      const j = unload.indexOf(i)
      if (j >= 0) {
        const s = 1.3 * k
        const hover = e.calm ? 0 : Math.sin(e.time * 2 + j) * 0.07
        const edge = e.W / 2 - ((unload.length - 1) / 2) * s * 1.14 - s * 0.85
        return {
          x: clamp(x, -edge, edge) + (j - (unload.length - 1) / 2) * s * 1.14, y: rail + 2.45 * k + hover, z: 0.4, s,
          rx: -0.08, ry: e.mx * 0.3 + (e.calm ? 0 : Math.sin(e.time * 1.4 + j) * 0.2), rz: 0,
        }
      }
      // Za jízdy vagony na kolejích poskakují
      const rattle = waiting || e.calm ? 0 : Math.abs(Math.sin(e.time * 16 + i * 1.3)) * 0.07 * k
      return { x: x - 1.95 * k - i * gap, y: rail + 0.06 + wagon / 2 + rattle, z: 0, s: wagon, rx: 0, ry: 0, rz: 0 }
    }
    case 'stack': {
      const g = stackGrid(e)
      const on = areaTech[e.area].has(i)
      const row = Math.floor(i / g.cols)
      const x = ((i % g.cols) - (g.cols - 1) / 2) * g.cell
      const y = ((g.rows - 1) / 2 - row) * g.cell
      const lift = on ? 0.95 + (e.calm ? 0 : Math.sin(e.time * 2 + i) * 0.12) : 0
      const s = g.cell * (on ? (e.tall ? 0.8 : 0.92) : 0.58)
      return onSlab(e.slab, x, y, front(s) + lift, s)
    }
    case 'links': {
      const c = e.cubes[i]
      if (!c) return away(i, e)
      const on = i === e.link
      const live = e.calm ? 0 : 1
      const z = on ? 0.85 : 0.1
      return {
        x: c.x * depth(z), y: c.y * depth(z), z, s: c.h * (on ? 1.26 : 1), rx: on ? -0.12 * live : 0,
        ry: (on ? Math.sin(e.time * 2.4) * 0.5 : Math.sin(e.time * 0.9 + i * 0.8) * 0.16) * live,
        rz: on ? -0.09 * live : 0,
      }
    }
    case 'contact':
      return { x: lerp(-0.44, 0.44, rnd(i, 1)) * e.W, y: 6 + rnd(i, 2) * 6, z: 0, s: e.tall ? 0.72 : 1.18, rx: 0, ry: 0, rz: 0 }
  }
}

/** Tmavá kapsle: adresní řádek prohlížeče, na telefonu ostrůvek. */
export function chipPose(scene: SceneId, e: Env, size: SlabPose): SlabPose {
  const m = size.w / (scene === 'mobile' ? 3.75 : 8.6)
  const [w, h, y] = scene === 'mobile' ? [1.15 * m, 0.33 * m, 0.42 * m] : [3.6 * m, 0.42 * m, 0.5 * m]
  if (scene === 'work') {
    const h = 0.1
    return { x: 0, y: railway(e).rail, z: 0, s: 1, rx: 0, ry: 0, rz: 0, w: e.W * 1.15, h, r: h / 2, d: 0.7, e: 0.045, rough: 0 }
  }
  const on = scene === 'web' || scene === 'mobile'
  return { ...onSlab(e.slab, 0, size.h / 2 - y, size.d / 2 + 0.05, on ? 1 : 0.001), w, h, r: h / 2, d: 0.1, e: 0.045, rough: 0 }
}

/** Tři kuličky: semafor okna, tečky na ploše telefonu, „AI píše“, míček a životy. */
export function dotPose(scene: SceneId, i: number, e: Env, size: SlabPose): Pose {
  const z = zone(scene, e.W, e.tall)
  const flat = { rx: 0, ry: 0, rz: 0 }
  switch (scene) {
    case 'links':
    case 'hero': {
      const row = scene === 'links' && e.rows[e.link]
      if (row) {
        const hop = e.calm ? 0 : Math.max(0, Math.sin(e.time * 4.5 - i * 0.75)) * 0.12
        const u = row.h * 0.24
        return { x: row.x + row.w / 2 - row.h * 0.42 - (2 - i) * u, y: row.y + hop, z: 0.1, s: row.h * 0.15, ...flat }
      }
      const a = e.time * 0.9 + (i / 3) * Math.PI * 2
      return { x: e.slab.x + Math.cos(a) * size.r * 1.35, y: e.slab.y + Math.sin(a) * size.r * 1.35, z: 1.6, s: e.tall ? 0.24 : 0.34, ...flat }
    }
    case 'web':
    case 'desktop': {
      const m = size.w / 8.6
      return onSlab(e.slab, -size.w / 2 + (0.5 + i * 0.42) * m, size.h / 2 - 0.5 * m, size.d / 2 + 0.05, 0.27 * m)
    }
    case 'mobile': {
      const m = size.w / 3.75
      return onSlab(e.slab, (i - 1) * 0.32 * m, -2.6 * m, size.d / 2 + 0.05, 0.17 * m)
    }
    case 'ai': {
      const m = size.w / 3.5
      const hop = e.calm ? 0 : Math.max(0, Math.sin(e.time * 4.5 - i * 0.75)) * 0.34
      return { x: z.x + (i - 1) * 0.62 * m, y: z.y + (hop - 0.1) * m, z: size.d / 2 + 0.5, s: 0.4 * m, ...flat }
    }
    case 'game':
      return i === 0
        ? { x: e.slab.x, y: e.slab.y + 0.5, z: 0, s: 0.42, ...flat }
        : { x: z.x + z.w / 2 - i * 0.42, y: z.y - z.h / 2 - 0.25, z: 0, s: 0.24, ...flat }
    case 'work': {
      // Kola lokomotivy, točí se podle ujeté dráhy
      const { k, rail } = railway(e)
      return { x: e.slab.x + (i - 1) * 0.72 * k, y: rail + 0.05 + 0.23 * k, z: 0.42 * k, s: 0.46 * k, rx: 0, ry: 0, rz: -e.slab.x / (0.23 * k) }
    }
    case 'stack':
      return onSlab(e.slab, (i - 1) * 0.36, -size.h / 2 - 0.4, 0, 0.2)
    case 'projects':
      return onSlab(e.slab, (i - 1) * 0.3, -size.h / 2 - 0.3, 0, 0.16)
    case 'contact':
      return { x: (i - 1) * 2, y: 7, z: 0, s: e.tall ? 0.45 : 0.7, ...flat }
    case 'floor':
      return { x: (i - 1) * 2, y: 8, z: 0, s: 0.3, ...flat }
  }
}
