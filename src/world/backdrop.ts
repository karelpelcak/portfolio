import { CanvasTexture, Color, LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import type { SceneId } from '../content'

const RIPPLES = 4
/** počet předkreslených tučností, mezi nimi se prolíná */
const STEPS = 12

/** Pět barev od pozadí ke středu kruhů. */
const palettes: Record<SceneId, string[]> = {
  hero: ['#0b1e8a', '#1b4dff', '#5aa2ff', '#ffb1c8', '#ff6a5c'],
  web: ['#0a1766', '#1b3fe0', '#3f86ff', '#8fd0ff', '#e6f7ff'],
  mobile: ['#6a0f4c', '#b3195f', '#f2476a', '#ff8f6b', '#ffd9a0'],
  desktop: ['#023a3c', '#046a63', '#12a88b', '#7fe0b0', '#e9ffd2'],
  ai: ['#260d63', '#4a1fc4', '#8257ff', '#ff8ad4', '#ffd27a'],
  game: ['#07070f', '#11123a', '#1d2170', '#3240c4', '#ff6a5c'],
  floor: ['#000000', '#0c0203', '#240507', '#5a0b0e', '#c1201b'],
  projects: ['#eef1ff', '#e0e7ff', '#cbd8ff', '#a9c0ff', '#ff8f9c'],
  work: ['#ffcb3d', '#ffb52e', '#ff9838', '#ff7a4d', '#ff5d5d'],
  stack: ['#0a1766', '#14309e', '#2a5cf0', '#6fb0ff', '#ffb1c8'],
  links: ['#0b1e8a', '#1236ad', '#1a49cf', '#2459e8', '#2f6bff'],
  contact: ['#ff6a5c', '#ff8a86', '#ffb1c8', '#ffd3df', '#fff1f4'],
}
const linear = Object.fromEntries(
  Object.entries(palettes).map(([id, list]) => [id, list.map((c) => new Color(c))]),
) as Record<SceneId, Color[]>

const goal = new Color()
const end = new Color()

const fragmentShader = /* glsl */ `
uniform vec2 uRes;
uniform float uTime, uEdge, uBulge, uSway;
uniform vec3 uA[5], uB[5];
uniform vec3 uRingA, uRingB;
uniform vec4 uName;
uniform sampler2D uNameMap;
uniform vec3 uRipple[${RIPPLES}];
varying vec2 vUv;

vec3 rings(vec2 p, vec3 c, vec3 pal[5]) {
  vec2 q = p - c.xy;
  float a = atan(q.y, q.x);
  float d = length(q) / c.z * (1. + .016 * sin(a * 3. + uTime * .5) + .011 * sin(a * 5. - uTime * .7));
  float aa = 1.2 / c.z;
  vec3 col = pal[0];
  for (int i = 0; i < 4; i++) {
    float r = i == 0 ? .92 : i == 1 ? .66 : i == 2 ? .43 : .23;
    float inside = r - d;
    col *= 1. - .34 * exp(min(inside, 0.) * 11.);
    vec3 band = pal[i + 1];
    band *= .9 + .16 * smoothstep(0., .3, inside);
    band *= 1. + .55 * exp(-max(inside, 0.) * 90.);
    col = mix(col, band, smoothstep(-aa, aa, inside));
  }
  return col;
}

void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uRes;
  float crest = 0.;
  for (int i = 0; i < ${RIPPLES}; i++) {
    float age = uTime - uRipple[i].z;
    if (age > 0. && age < 1.8) {
      vec2 q = p - uRipple[i].xy;
      float dist = length(q);
      float wave = (dist - age * uRes.y * .95) / (uRes.y * .07);
      float hit = exp(-wave * wave) * (1. - age / 1.8);
      p -= q / max(dist, 1.) * hit * uRes.y * .055 * sin(wave * 2.2 + 1.2);
      crest += hit;
    }
  }

  float x = p.x / uRes.x;
  float edge = uEdge - uBulge * (1. - pow(2. * x - 1., 2.)) + uSway * sin(x * 7. + uTime * 2.);
  float below = p.y - edge;
  vec3 col;
  if (below < -1.5) col = rings(p, uRingA, uA);
  else if (below > 1.5) col = rings(p, uRingB, uB);
  else col = mix(rings(p, uRingA, uA), rings(p, uRingB, uB), smoothstep(-1.5, 1.5, below));
  if (uEdge > 0. && uEdge < uRes.y) {
    float lip = smoothstep(-1.5, 1.5, below);
    col *= 1. - .3 * exp(min(below, 0.) / 26.) * (1. - lip);
    col *= 1. + .5 * exp(-max(below, 0.) / 4.) * lip;
  }

  vec2 n = (p - uName.xy) / uName.zw;
  if (n.x > 0. && n.x < 1. && n.y > 0. && n.y < 1. && below < 0.) {
    float ink = texture2D(uNameMap, vec2(n.x, 1. - n.y)).a;
    col = mix(col, vec3(1.), ink);
  }

  col *= 1. + crest * .4;
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`

export interface Half {
  scene: SceneId
  x: number
  y: number
  size: number
}

export class Backdrop {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>
  private canvas = document.createElement('canvas')
  private g = this.canvas.getContext('2d')!
  private map = new CanvasTexture(this.canvas)
  private next = 0
  private weights: number[] = []
  private glyphs = new Map<string, { canvas: HTMLCanvasElement; width: number; pad: number }>()

  constructor() {
    this.map.generateMipmaps = false
    this.map.minFilter = LinearFilter
    const material = new ShaderMaterial({
      depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader,
      uniforms: {
        uRes: { value: new Vector2(1, 1) },
        uTime: { value: 0 },
        uEdge: { value: 0 },
        uBulge: { value: 0 },
        uSway: { value: 0 },
        uA: { value: linear.hero },
        uB: { value: linear.web },
        uRingA: { value: new Vector3() },
        uRingB: { value: new Vector3() },
        uName: { value: new Vector4(0, -9999, 1, 1) },
        uNameMap: { value: this.map },
        uRipple: { value: Array.from({ length: RIPPLES }, () => new Vector3(0, 0, -99)) },
      },
    })
    this.mesh = new Mesh(new PlaneGeometry(2, 2), material)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -10
  }

  private get u() {
    return this.mesh.material.uniforms
  }

  /** Přelije pozadí stránky s odkazy do barev aktivního odkazu. */
  tint([from, to]: [string, string], dt: number) {
    const ease = 1 - Math.exp(-dt * 4.5)
    linear.links.forEach((c, i) => c.lerp(goal.set(from).lerp(end.set(to), i / 4), ease))
  }

  ripple(x: number, y: number) {
    this.u.uRipple.value[this.next].set(x, y, this.u.uTime.value)
    this.next = (this.next + 1) % RIPPLES
  }

  update(time: number, width: number, height: number, a: Half, b: Half, edge: number, speed: number) {
    const u = this.u
    u.uTime.value = time
    u.uRes.value.set(width, height)
    u.uA.value = linear[a.scene]
    u.uB.value = linear[b.scene]
    u.uRingA.value.set(a.x, a.y, a.size)
    u.uRingB.value.set(b.x, b.y, b.size)
    u.uEdge.value = edge
    const open = Math.max(0, Math.min(1, edge / height))
    u.uBulge.value = Math.sin(open * Math.PI) * height * 0.13
    u.uSway.value = Math.sin(open * Math.PI) * Math.min(22, Math.abs(speed) * 0.35)
  }

  /** Písmeno v dané tučnosti, vykreslené jednou a pak už jen kopírované. */
  private glyph(ch: string, step: number, size: number) {
    const key = `${ch}${step}`
    let g = this.glyphs.get(key)
    if (!g) {
      const canvas = document.createElement('canvas')
      const c = canvas.getContext('2d')!
      const font = `${Math.round(330 + (570 * step) / STEPS)} ${size}px "Mona Sans Variable", sans-serif`
      c.font = font
      const width = c.measureText(ch).width
      const pad = Math.ceil(size * 0.08)
      canvas.width = Math.ceil(width) + pad * 2
      canvas.height = Math.ceil(size * 1.25)
      c.font = font
      c.fillStyle = '#fff'
      c.fillText(ch, pad, size * 0.95)
      g = { canvas, width: width / size - 0.035, pad }
      this.glyphs.set(key, g)
    }
    return g
  }

  /**
   * Jméno se skládá po písmenech: u kurzoru písmena tuční a rozšiřují se,
   * ostatní jim uhýbají, takže celek pořád vyplní stejnou šířku.
   */
  drawName(lines: string[], rect: { x: number; y: number; w: number; h: number }, pointer: { x: number; y: number; on: boolean }, time: number, dt: number, ratio: number) {
    this.u.uName.value.set(rect.x, rect.y, rect.w, rect.h)
    const W = Math.round(Math.min(2400, rect.w * ratio))
    const H = Math.round((W * rect.h) / rect.w)
    const rowH = H / lines.length
    const size = Math.round(rowH)
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W
      this.canvas.height = H
      this.map.dispose()
      this.weights = []
      this.glyphs.clear()
      for (const ch of new Set(lines.join(''))) for (let i = 0; i <= STEPS; i++) this.glyph(ch, i, size)
    }
    const ease = 1 - Math.exp(-dt * 9)
    let changed = false
    let n = 0
    const rows = lines.map((line, row) =>
      [...line].map((ch, i) => {
        const cx = rect.x + ((i + 0.5) / line.length) * rect.w
        const cy = rect.y + ((row + 0.5) * rect.h) / lines.length
        const dist = Math.hypot(pointer.x - cx, (pointer.y - cy) * 1.2) / (rect.h / lines.length)
        const wave = 0.5 + 0.5 * Math.sin(time * 1.3 - (i + row * 3) * 0.55)
        const goal = pointer.on ? Math.exp(-dist * dist * 0.55) : wave * 0.75
        const old = this.weights[n]
        const k = old === undefined ? goal : old + (goal - old) * ease
        if (old === undefined || Math.abs(k - old) > 0.0004) changed = true
        this.weights[n++] = k
        const step = Math.min(STEPS - 1, Math.floor(k * STEPS))
        const f = k * STEPS - step
        const a = this.glyph(ch, step, size)
        const b = this.glyph(ch, step + 1, size)
        const stretch = 0.9 + 0.24 * k
        return { a, b, f, stretch, width: (a.width * (1 - f) + b.width * f) * stretch }
      }),
    )
    if (!changed) return
    const g = this.g
    g.clearRect(0, 0, W, H)
    g.globalCompositeOperation = 'lighter'
    rows.forEach((row, r) => {
      const total = row.reduce((sum, l) => sum + l.width, 0)
      const px = Math.min(W / total, rowH * 1.12)
      const zoom = px / size
      let x = 0
      for (const l of row) {
        for (const [sprite, alpha] of [[l.a, 1 - l.f], [l.b, l.f]] as const) {
          g.globalAlpha = alpha
          g.drawImage(
            sprite.canvas,
            x - (sprite.pad * zoom + px * 0.0175) * l.stretch,
            rowH * (r + 0.5) + px * 0.36 - size * 0.95 * zoom,
            sprite.canvas.width * zoom * l.stretch,
            sprite.canvas.height * zoom,
          )
        }
        x += l.width * px
      }
    })
    this.map.needsUpdate = true
  }

  hideName() {
    this.u.uName.value.set(0, -99999, 1, 1)
  }

  dispose() {
    this.map.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
