import type { SceneId } from '../content'

export interface Section {
  id: SceneId
  el: HTMLElement
  top: number
  height: number
  /** průchod připnutou sekcí 0–1 */
  p: number
}

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Měří sekce na stránce a převádí scroll na CSS proměnné --p a --in. */
export class Tracker {
  sections: Section[] = []
  slots: Box[] = []
  /** řádky a místa pro kostky na /link */
  rows: Box[] = []
  cubes: Box[] = []
  name: Box = { x: 0, y: 0, w: 1, h: 1 }
  width = 1
  height = 1
  docHeight = 1
  y = 0
  speed = 0
  private observer: ResizeObserver
  private cssIn = new Map<Section, string>()

  constructor() {
    this.observer = new ResizeObserver(this.measure)
    this.observer.observe(document.body)
    window.addEventListener('resize', this.measure)
    this.measure()
  }

  measure = () => {
    const y = window.scrollY
    this.width = document.documentElement.clientWidth
    this.height = window.innerHeight
    this.docHeight = document.documentElement.scrollHeight
    const page = (el: Element): Box => {
      const r = el.getBoundingClientRect()
      return { x: r.left, y: r.top + y, w: r.width, h: r.height }
    }
    this.sections = [...document.querySelectorAll<HTMLElement>('[data-scene]')].map((el) => {
      const b = page(el)
      return { id: el.dataset.scene as SceneId, el, top: b.y, height: b.h, p: 0 }
    })
    this.slots = [...document.querySelectorAll('[data-slot]')].map(page)
    this.rows = [...document.querySelectorAll('[data-row]')].map(page)
    this.cubes = [...document.querySelectorAll('[data-cube]')].map(page)
    const name = document.querySelector('[data-name]')
    if (name) this.name = page(name)
    this.cssIn.clear()
  }

  update() {
    const y = window.scrollY
    this.speed += (y - this.y - this.speed) * 0.25
    this.y = y
    for (const s of this.sections) {
      const room = s.height - this.height
      s.p = room > 4 ? clamp((y - s.top) / room) : 0
      const entry = clamp((y + this.height - s.top) / this.height)
      const css = `${s.p.toFixed(3)} ${entry.toFixed(3)}`
      if (this.cssIn.get(s) === css) continue
      this.cssIn.set(s, css)
      s.el.style.setProperty('--p', s.p.toFixed(3))
      s.el.style.setProperty('--in', entry.toFixed(3))
    }
  }

  dispose() {
    this.observer.disconnect()
    window.removeEventListener('resize', this.measure)
  }
}

export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a))
  return t * t * (3 - 2 * t)
}
