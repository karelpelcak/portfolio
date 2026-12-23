import {
  DirectionalLight, InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, NoToneMapping, Object3D,
  PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, WebGLRenderer,
} from 'three'
import { jobs, projects, stack, type SceneId } from '../content'
import { Backdrop, type Half } from './backdrop'
import { Body, collide, type Pose } from './body'
import { Breakout } from './breakout'
import { CAM, chipPose, dotPose, FOV, slabPose, tilePose, VIEW, zone, type Env, type SlabPose } from './formations'
import { glassMaterial, shadowTexture, studio, tileMaterial } from './materials'
import { SlabGeometry } from './slab'
import { tech, type Tech } from './tech'
import { clamp, lerp, smooth, type Tracker } from './tracker'

const STEP = 1 / 120

export interface Hooks {
  label: HTMLElement
  onScore?(score: number): void
  onProject?(i: number): void
  onArea?(i: number): void
  onJob?(i: number): void
  onLink?(i: number): void
}

const blend = (a: Pose, b: Pose, t: number): Pose => ({
  x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), s: lerp(a.s, b.s, t),
  rx: lerp(a.rx, b.rx, t), ry: lerp(a.ry, b.ry, t), rz: lerp(a.rz, b.rz, t),
})

/** Kostka na /link nese navíc barvy pozadí. */
export type Cube = Tech & { glow?: [string, string] }

export class World {
  /** ruční výběr z DOM (hover, focus); null = řídí se scrollem */
  pickedProject: number | null = null
  pickedArea: number | null = null
  pickedLink: number | null = null
  pickedJob: number | null = null

  private cubes: Cube[]
  private ringY = 1.1
  private job = 0
  private tracker: Tracker
  private hooks: Hooks
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(FOV, 1, 1, 80)
  private backdrop = new Backdrop()
  private tiles: Body[]
  private meshes: Mesh[]
  private slab = new Body(99, 1)
  private slabMesh: Mesh<SlabGeometry, MeshPhysicalMaterial>
  private shape: SlabPose
  private shapeSpeed = { w: 0, h: 0, r: 0, d: 0, e: 0 }
  private chip = new Body(98, 0.1)
  private chipMesh: Mesh<SlabGeometry, MeshPhysicalMaterial>
  private chipSize = { w: 1, h: 0.4, r: 0.2, d: 0.1, e: 0.045 }
  private dots: Body[]
  private dotMeshes: Mesh[]
  private shadows: InstancedMesh
  private dummy = new Object3D()
  private game: Breakout
  private env: Env
  private time = 0
  private debt = 0
  private falling = false
  private playing = false
  private held: Body | null = null
  private hover: Body | null = null
  private pointer = { x: -1, y: -1, dx: 0, dy: 0, on: false, touch: false }
  private calm = matchMedia('(prefers-reduced-motion: reduce)')
  private ratio = 1
  private slow = 0
  private frames = -90
  private level = 0
  private trial: { before: number; level: number } | null = null
  private settled = false
  private abort = new AbortController()

  constructor(canvas: HTMLCanvasElement, tracker: Tracker, hooks: Hooks, cubes: Cube[] = tech) {
    this.cubes = cubes
    this.tracker = tracker
    this.hooks = hooks
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = NoToneMapping
    this.ratio = Math.min(window.devicePixelRatio, 1.75)
    this.camera.position.z = CAM

    this.scene.environment = studio(this.renderer)
    const sun = new DirectionalLight('#ffffff', 1.5)
    sun.position.set(-4, 9, 8)
    this.scene.add(sun, this.backdrop.mesh)

    const tile = new SlabGeometry({ w: 1, h: 1, r: 0.27, d: 0.34, e: 0.085 })
    this.tiles = cubes.map((_, i) => new Body(i, 0.56))
    this.meshes = cubes.map((t) => new Mesh(tile, tileMaterial(t)))
    this.scene.add(...this.meshes)

    const ball = new SphereGeometry(0.5, 32, 20)
    this.dots = [0, 1, 2].map((i) => new Body(100 + i, 0.5))
    this.dotMeshes = ['#ff5148', '#ffbd2e', '#27c93f'].map(
      (color) => new Mesh(ball, new MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 1, envMapIntensity: 0.6 })),
    )
    this.scene.add(...this.dotMeshes)

    this.env = {
      W: 16, tall: false, time: 0, px: 0, py: 0, mx: 0, my: 0, pointing: false, spin: 0,
      progress: {} as Env['progress'], project: 0, area: 0, ride: 0, slot: { x: 0, y: 0, w: 1, h: 1 }, slab: this.slab, calm: false,
      link: -1, rows: [], cubes: [],
    }
    this.shape = { x: 0, y: 0, z: 2, s: 1, rx: 0, ry: 0, rz: 0, w: 2, h: 2, r: 1, d: 1.7, e: 0.85, rough: 0 }
    this.slab.s = 0.001
    this.slab.z = 0
    this.slabMesh = new Mesh(new SlabGeometry(this.shape), glassMaterial())
    this.chipMesh = new Mesh(new SlabGeometry(this.chipSize), new MeshPhysicalMaterial({ color: '#08080c', roughness: 0.35, clearcoat: 1, envMapIntensity: 0.5, transparent: true }))
    this.scene.add(this.slabMesh, this.chipMesh)

    this.shadows = new InstancedMesh(
      new PlaneGeometry(1.75, 1.75),
      new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.55 }),
      this.tiles.length,
    )
    this.shadows.frustumCulled = false
    this.shadows.renderOrder = 5
    this.scene.add(this.shadows)

    this.game = new Breakout((x, y) => {
      const at = this.toPx(x, y, 0)
      this.backdrop.ripple(at.x, at.y)
    }, (score) => hooks.onScore?.(score))

    // Kostky přiletí z hloubky, jedna po druhé
    this.tiles.forEach((b, i) => {
      const a = i * 2.4
      b.x = Math.cos(a) * 2
      b.y = Math.sin(a) * 2
      b.z = -26 - i * 1.6
      b.rx = i
      b.ry = i * 2
    })
    this.listen(canvas)
    this.resize()
  }

  /* ---------- vstup ---------- */

  private listen(canvas: HTMLCanvasElement) {
    const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void, passive = true) =>
      window.addEventListener(type, fn, { passive, signal: this.abort.signal })

    on('pointermove', (e) => {
      const p = this.pointer
      if (p.on) {
        p.dx += e.clientX - p.x
        p.dy += e.clientY - p.y
      }
      p.x = e.clientX
      p.y = e.clientY
      p.on = true
      p.touch = e.pointerType === 'touch'
      this.game.takeOver(this.time)
    })
    on('pointerdown', (e) => {
      const control = (e.target as Element).closest?.('a[href], button, [data-solid]')
      const row = control?.closest<HTMLElement>('[data-row]')
      if (row && !this.calm.matches) {
        this.backdrop.ripple(e.clientX, e.clientY)
        this.tiles[Number(row.dataset.row)].wy += 26
      }
      if (e.button !== 0 || control) return
      Object.assign(this.pointer, { x: e.clientX, y: e.clientY, on: true, touch: e.pointerType === 'touch' })
      this.game.takeOver(this.time)
      const hit = this.pick(e.clientX, e.clientY)
      const free = this.falling || (this.current() === 'hero' && e.pointerType !== 'touch')
      if (hit && free) {
        this.held = hit
        document.documentElement.classList.add('grabbing')
        e.preventDefault()
        return
      }
      this.burst(e.clientX, e.clientY, hit)
    }, false)
    const release = (e: PointerEvent) => {
      if (this.held) {
        const b = this.held
        const speed = Math.hypot(b.vx, b.vy)
        if (speed > 26) {
          b.vx *= 26 / speed
          b.vy *= 26 / speed
        }
        this.held = null
        document.documentElement.classList.remove('grabbing')
      }
      if (e.pointerType === 'touch') this.pointer.on = false
    }
    on('pointerup', release)
    on('pointercancel', release)
    document.documentElement.addEventListener('pointerleave', () => { this.pointer.on = false }, { signal: this.abort.signal })
    // Na dotyku smí chycená kostka zastavit scroll, jinde ne
    on('touchstart', (e) => {
      const t = e.touches[0]
      if (this.falling && !(e.target as Element).closest?.('a, button') && this.pick(t.clientX, t.clientY)) e.preventDefault()
    }, false)
    const steer = (dir: number) => (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      this.game.steer = dir && (e.key === 'ArrowLeft' ? -1 : 1)
      this.game.takeOver(this.time)
    }
    on('keydown', steer(1))
    on('keyup', steer(0))
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault(), { signal: this.abort.signal })
  }

  private toWorld(px: number, py: number, z: number) {
    const k = ((CAM - z) / CAM) * (VIEW / this.tracker.height)
    return { x: (px - this.tracker.width / 2) * k, y: (this.tracker.height / 2 - py) * k }
  }

  private toPx(x: number, y: number, z: number) {
    const k = (CAM / (CAM - z)) * (this.tracker.height / VIEW)
    return { x: this.tracker.width / 2 + x * k, y: this.tracker.height / 2 - y * k }
  }

  private pick(px: number, py: number) {
    let best: Body | null = null
    for (const b of this.falling ? [...this.tiles, ...this.dots, this.slab] : this.tiles) {
      const p = this.toWorld(px, py, b.z)
      if (Math.max(Math.abs(p.x - b.x), Math.abs(p.y - b.y)) > b.radius * b.s) continue
      if (!best || b.z > best.z) best = b
    }
    return best
  }

  /** Vlna v pozadí, která odhodí kostky kolem. */
  private burst(px: number, py: number, hit: Body | null) {
    if (this.calm.matches) return
    this.backdrop.ripple(px, py)
    if (hit) {
      const side = Math.sign(this.toWorld(px, py, hit.z).x - hit.x) || 1
      hit.wy += side * 26
      hit.vz += 9
      hit.vs -= 5
    }
    if (this.playing) return
    for (const b of [...this.tiles, ...this.dots]) {
      if (b === hit) continue
      const p = this.toWorld(px, py, b.z)
      const dx = b.x - p.x
      const dy = b.y - p.y
      const d = Math.hypot(dx, dy) + 0.3
      const force = 26 * Math.exp(-d / 2.4)
      b.vx += (dx / d) * force
      b.vy += (dy / d) * force
      b.wz += (dx / d) * force * 0.5
      b.wx += (dy / d) * force * 0.5
    }
  }

  /** Kostky dané oblasti poskočí. */
  hop(area: number) {
    const ids = new Set(stack[area].tech)
    tech.forEach((t, i) => {
      if (!ids.has(t.id)) return
      this.tiles[i].vz += 10
      this.tiles[i].wy += 22
    })
  }

  /* ---------- stav scrollu ---------- */

  private pair() {
    const { sections, y, height } = this.tracker
    let b = 0
    for (let i = 0; i < sections.length; i++) if (sections[i].top - y < height * 1.05) b = i
    const a = Math.max(0, b - 1)
    const edge = b === 0 ? height * 2 : sections[b].top - y
    return { a: sections[a].id, b: sections[b].id, edge, t: b === 0 ? 0 : smooth(0.82, 0.22, edge / height) }
  }

  private current(): SceneId {
    const p = this.pair()
    return p.t > 0.5 ? p.b : p.a
  }

  private rings(id: SceneId): Half {
    const { width: w, height: h } = this.tracker
    const { tall, W, mx, my } = this.env
    const z = zone(id, W, tall)
    const unit = tall ? h * 0.52 : Math.min(w * 0.45, h * 0.86)
    const drift = this.calm.matches ? 0 : 1
    const x = w / 2 + (z.x / W) * w - mx * 14 * drift
    const y = h / 2 - (z.y / VIEW) * h + my * 10 * drift
    if (id === 'hero') return { scene: id, x: w / 2 - mx * 24 * drift, y: h * 1.24, size: Math.max(w * 0.5, h * 0.8) }
    if (id === 'links') return { scene: id, x: w * (tall ? 0.8 : 0.9) - mx * 20 * drift, y: h * this.ringY, size: tall ? h * 0.62 : Math.max(w * 0.62, h * 0.8) }
    // Slunce zapadající za koleje
    if (id === 'work') return { scene: id, x: w * 0.5 - mx * 24 * drift, y: h * (tall ? 0.86 : 0.9), size: Math.max(w * 0.5, h * 0.62) }
    if (id === 'projects') return { scene: id, x: w * 1.02, y: h * 0.5 + (y - h / 2), size: unit * 1.15 }
    if (id === 'contact') return { scene: id, x: w * 0.5 - mx * 20 * drift, y: h * 1.12, size: Math.max(w * 0.55, h * 0.75) }
    return { scene: id, x, y, size: unit }
  }

  resize() {
    const { width, height } = this.tracker
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  /* ---------- snímek ---------- */

  frame(delta: number) {
    const dt = Math.min(delta, 0.05)
    this.time += dt
    this.adapt(delta)
    const { tracker, env, pointer } = this
    const size = this.renderer.domElement
    if (size.width !== Math.floor(tracker.width * this.ratio) || size.height !== Math.floor(tracker.height * this.ratio)) this.resize()

    const calm = this.calm.matches
    env.W = (VIEW * tracker.width) / tracker.height
    env.tall = tracker.width / tracker.height < 1
    env.time = this.time
    env.calm = calm
    env.pointing = pointer.on
    const p = this.toWorld(pointer.x, pointer.y, 0)
    const ease = 1 - Math.exp(-dt * 7)
    env.mx = lerp(env.mx, pointer.on ? clamp((pointer.x / tracker.width) * 2 - 1, -1, 1) : 0, ease)
    env.my = lerp(env.my, pointer.on ? clamp(1 - (pointer.y / tracker.height) * 2, -1, 1) : 0, ease)
    if (pointer.on) {
      env.px = p.x
      env.py = p.y
    }
    env.spin += dt * (calm ? 0.08 : 0.35 + env.mx * 2.4)
    for (const s of tracker.sections) env.progress[s.id] = s.p
    this.choose()
    if (tracker.rows.length) this.chooseLink(dt)

    const pair = this.pair()
    const contact = pair.b === 'contact' && pair.t > (this.falling ? 0.2 : 0.5)
    if (contact !== this.falling) this.fall(contact)
    const play = (pair.b === 'game' && pair.t > 0.85) || (pair.a === 'game' && pair.t < 0.15)
    if (play !== this.playing) {
      this.playing = play
      this.game.reset(this.tiles, this.dots[0])
    }

    this.aim(pair.a, pair.b, pair.t)
    this.flick(dt)

    this.debt = Math.min(this.debt + dt, STEP * 6)
    while (this.debt >= STEP) {
      this.debt -= STEP
      this.step(STEP, pair.a === 'hero' && pair.t < 0.4)
    }
    this.morph(dt)
    this.draw(pair, dt)
  }

  /** Aktivní projekt a oblast: co je pod kurzorem, jinak podle scrollu. */
  private choose() {
    const { tracker, env } = this
    if (tracker.slots.length) {
      let near = 0
      let best = Infinity
      tracker.slots.forEach((s, i) => {
        const d = Math.abs(s.y + s.h / 2 - tracker.y - tracker.height * 0.52)
        if (d < best) {
          best = d
          near = i
        }
      })
      const i = Math.min(this.pickedProject ?? near, projects.length - 1)
      if (i !== env.project) {
        env.project = i
        this.hooks.onProject?.(i)
      }
      const s = tracker.slots[i]
      const k = VIEW / tracker.height
      env.slot = {
        x: (s.x + s.w / 2 - tracker.width / 2) * k,
        y: (tracker.height / 2 - (s.y + s.h / 2 - tracker.y)) * k,
        w: s.w * k,
        h: Math.min(s.h * k, (s.w * k) / Math.max(3.7, projects[i].tech.length * 1.12 + 0.3)),
      }
    }
    // Vlak ve stanici chvíli stojí, mezi stanicemi se rozjede a zabrzdí
    const u = (env.progress.work ?? 0) * (jobs.length - 1)
    const from = Math.min(jobs.length - 2, Math.floor(u))
    env.ride = this.pickedJob ?? from + smooth(0.3, 0.7, u - from)
    const job = Math.round(env.ride)
    if (job !== this.job) {
      this.job = job
      this.hooks.onJob?.(job)
    }
    const area = this.pickedArea ?? Math.min(stack.length - 1, Math.floor(env.progress.stack * stack.length * 0.999))
    if (area !== env.area) {
      env.area = area
      this.hooks.onArea?.(area)
    }
  }

  /** Aktivní odkaz: pod kurzorem nebo ve fokusu. Na dotyku si je sklo prochází samo. */
  private chooseLink(dt: number) {
    const { tracker, env, pointer } = this
    const k = VIEW / tracker.height
    const units = (b: { x: number; y: number; w: number; h: number }) => ({
      x: (b.x + b.w / 2 - tracker.width / 2) * k,
      y: (tracker.height / 2 - (b.y + b.h / 2 - tracker.y)) * k,
      w: b.w * k,
      h: b.h * k,
    })
    env.rows = tracker.rows.map(units)
    env.cubes = tracker.cubes.map(units)
    let link = this.pickedLink ?? -1
    const idle = this.pickedLink === null && !(pointer.on && !pointer.touch)
    if (idle && !env.calm && this.time > 3) {
      const seen = env.rows.flatMap((r, i) => (Math.abs(r.y) < VIEW / 2 - r.h ? [i] : []))
      if (seen.length) link = seen[Math.floor((this.time - 3) / 1.8) % seen.length]
    }
    if (link !== env.link) {
      env.link = link
      this.hooks.onLink?.(link)
    }
    const row = env.rows[link]
    this.ringY = lerp(this.ringY, row ? 0.5 - row.y / VIEW : 1.05, 1 - Math.exp(-dt * 4))
    this.backdrop.tint(this.cubes[link]?.glow ?? ['#0b1e8a', '#2f6bff'], dt)
  }

  private aim(a: SceneId, b: SceneId, t: number) {
    const { env } = this
    const sa = slabPose(a, env)
    const sb = slabPose(b, env)
    const steering = this.playing ? this.slab.goal.x : null
    Object.assign(this.slab.goal, blend(sa, sb, t))
    if (steering !== null) this.slab.goal.x = steering
    for (const k of ['w', 'h', 'r', 'd', 'e', 'rough'] as const) this.target[k] = lerp(sa[k], sb[k], t)

    this.tiles.forEach((body, i) => {
      const late = clamp(t * 1.5 - ((i * 0.618) % 1) * 0.5)
      const own = late === 0 ? tilePose(a, i, env, sa) : late === 1 ? tilePose(b, i, env, sb) : blend(tilePose(a, i, env, sa), tilePose(b, i, env, sb), late)
      // Uprostřed přeletu se rozletí do prostoru
      const arc = this.calm.matches ? 0 : Math.sin(late * Math.PI)
      own.z += arc * (2 + (i % 5) * 0.8)
      own.rz += arc * ((i % 3) - 1) * 1.6
      own.ry += arc * ((i % 2) * 2 - 1) * 1.2
      if (body === this.hover && !this.playing) {
        own.s *= 1.14
        own.z += 0.5
      }
      body.goal = own
    })
    const ca = chipPose(a, env, sa)
    const cb = chipPose(b, env, sb)
    this.chip.goal = blend(ca, cb, t)
    for (const k of ['w', 'h', 'r'] as const) this.chipSize[k] = lerp(ca[k], cb[k], t)
    this.dots.forEach((body, i) => { body.goal = blend(dotPose(a, i, env, sa), dotPose(b, i, env, sb), t) })
    if (a === 'hero' && t < 0.3 && (this.held ?? this.hover)) this.slab.goal.z = (this.held ?? this.hover)!.z - 1.5
  }

  private target = { w: 2, h: 2, r: 1, d: 1.7, e: 0.85, rough: 0 }

  /** Rychlý pohyb kurzoru strká do kostek. */
  private flick(dt: number) {
    const { pointer } = this
    const speed = Math.hypot(pointer.dx, pointer.dy) / Math.max(dt, 0.008)
    if (pointer.on && !this.held && !this.playing && speed > 500) {
      const k = VIEW / this.tracker.height
      for (const b of this.tiles) {
        const p = this.toWorld(pointer.x, pointer.y, b.z)
        const d = Math.hypot(b.x - p.x, b.y - p.y)
        const reach = this.falling ? 1.3 : 1
        if (d > reach) continue
        const f = (1 - d / reach) * (this.falling ? 16 : 11)
        b.vx += clamp(pointer.dx * k, -0.9, 0.9) * f
        b.vy += clamp(-pointer.dy * k, -0.9, 0.9) * f
        b.wz -= clamp(pointer.dx * k, -0.9, 0.9) * f * 0.8
      }
    }
    pointer.dx = pointer.dy = 0
  }

  private fall(on: boolean) {
    this.falling = on
    if (!on) {
      this.held = null
      document.documentElement.classList.remove('grabbing')
      return
    }
    for (const b of [...this.tiles, ...this.dots, this.slab]) {
      const spread = (((b.seed * 0.618) % 1) - 0.5) * this.env.W * 0.85
      b.vx = (spread - b.x) * 1.1
      b.vy = 2 + (b.seed % 5)
      b.wz = (b.seed % 7) - 3
    }
  }

  private step(dt: number, floating: boolean) {
    const { env, held } = this
    const loose = this.falling
    if (held) {
      const p = this.toWorld(this.pointer.x, this.pointer.y, held.z)
      held.vx += ((p.x - held.x) * 260 - held.vx * 24) * dt
      held.vy += ((p.y - held.y) * 260 - held.vy * 24) * dt
      held.goal.rz = 0
      held.wz -= held.vx * 0.9 * dt
      held.vz += ((loose ? 0 : 0.8) - held.z) * 60 * dt - held.vz * 12 * dt
      held.scale(dt)
      held.turn(dt, 40, 0.5)
      held.move(dt)
    }

    if (loose) {
      const all = [...this.tiles, ...this.dots, this.slab]
      const { tracker } = this
      const floor = -VIEW / 2 - ((tracker.docHeight - tracker.y - tracker.height) / tracker.height) * VIEW + 0.12
      const wall = env.W / 2
      this.slab.radius = this.target.r
      for (const b of all) {
        if (b === held) continue
        const r = b.radius * b.s
        b.vy -= 26 * dt
        b.vx *= 1 - 0.35 * dt
        b.vz += (-b.z * 50 - b.vz * 12) * dt
        b.goal.rx = b.goal.ry = 0
        b.wx += (-Math.sin(b.rx) * 40 - b.wx * 6) * dt
        b.wy += (-Math.sin(b.ry) * 40 - b.wy * 6) * dt
        b.scale(dt)
        b.move(dt)
        if (b.y < floor + r) {
          b.y = floor + r
          if (b.vy < 0) b.vy = b.vy < -1.2 ? -b.vy * 0.42 : 0
          b.vx *= 1 - 2.6 * dt
          b.wz += (-b.vx / r - b.wz) * Math.min(1, 14 * dt)
        } else b.wz *= 1 - 0.8 * dt
        if (Math.abs(b.x) > wall - r) {
          b.x = Math.sign(b.x) * (wall - r)
          b.vx *= -0.5
        }
      }
      collide(all, true, 0.32, held)
      return
    }

    if (this.playing) this.game.step(dt, env, this.tiles, this.dots[0], this.slab, this.shape.w)
    const [k, damping] = this.calm.matches ? [50, 1] : floating ? [9, 0.42] : [58, 0.62]
    for (const b of this.tiles) if (b !== held && !b.loose) b.spring(dt, k, damping)
    for (const b of this.dots) if (!b.loose) b.spring(dt, 130, 0.5)
    this.slab.spring(dt, floating ? 60 : this.playing ? 190 : env.rows.length ? 105 : 62, this.calm.matches ? 1 : 0.68)
    this.chip.spring(dt, 130, 0.8)
    if (floating) collide(this.tiles, false, 0.5, held)
  }

  /** Rozměry skla jsou taky na pružinách, proto se při proměně zhoupne jako želé. */
  private morph(dt: number) {
    const steps = Math.max(1, Math.ceil(dt / STEP))
    const h = dt / steps
    for (const k of ['w', 'h', 'r', 'd', 'e'] as const)
      for (let i = 0; i < steps; i++) {
        const v = this.shapeSpeed[k]
        this.shapeSpeed[k] = v + ((this.target[k] - this.shape[k]) * 90 - v * (this.calm.matches ? 19 : 11)) * h
        this.shape[k] += this.shapeSpeed[k] * h
      }
    this.shape.rough = lerp(this.shape.rough, this.target.rough, 1 - Math.exp(-dt * 6))
  }

  private draw(pair: { a: SceneId; b: SceneId; edge: number; t: number }, dt: number) {
    const { tracker, env } = this
    this.backdrop.update(this.time, tracker.width, tracker.height, this.rings(pair.a), this.rings(pair.b), pair.edge, this.calm.matches ? 0 : tracker.speed)
    if ((pair.a === 'hero' || pair.a === 'links') && pair.edge > 0 && tracker.name.y + tracker.name.h > tracker.y) {
      const n = tracker.name
      this.backdrop.drawName(
        n.h / n.w > 0.35 ? ['Karel', 'Pelčák'] : ['Karel Pelčák'],
        { ...n, y: n.y - tracker.y },
        { x: this.pointer.x, y: this.pointer.y, on: this.pointer.on && !env.calm },
        env.calm ? 0 : this.time,
        dt,
        Math.max(1, this.ratio),
      )
    } else this.backdrop.hideName()

    this.tiles.forEach((b, i) => {
      b.apply(this.meshes[i])
      // Co je před sklem, nesmí se v něm lámat: průhledné objekty se do lomu nepočítají
      ;(this.meshes[i].material as MeshPhysicalMaterial).transparent = b.z > this.slab.z
      const d = this.dummy
      d.rotation.set(b.rx, b.ry, 0)
      d.position.set(0.05, -0.17, -0.19).multiplyScalar(b.s).applyEuler(d.rotation)
      d.position.x += b.x
      d.position.y += b.y
      d.position.z += b.z
      d.rotation.z = b.rz
      d.scale.setScalar(b.s)
      d.updateMatrix()
      this.shadows.setMatrixAt(i, d.matrix)
    })
    this.shadows.instanceMatrix.needsUpdate = true
    this.dots.forEach((b, i) => {
      b.apply(this.dotMeshes[i])
      ;(this.dotMeshes[i].material as MeshPhysicalMaterial).transparent = b.z > this.slab.z
    })
    this.chip.apply(this.chipMesh)
    this.chipMesh.geometry.resize(this.chipSize)

    this.slab.goal.s = 1
    this.slab.apply(this.slabMesh)
    this.slabMesh.geometry.resize(this.shape)
    const glass = this.slabMesh.material
    glass.roughness = this.shape.rough
    glass.thickness = 0.5 + this.shape.d * 0.75
    // Lokomotiva je z mléčného skla, aby na teplém pozadí nezanikla
    glass.emissive.setScalar(0.3 * ((pair.a === 'work' ? 1 - pair.t : 0) + (pair.b === 'work' ? pair.t : 0)))

    this.tag()
    this.renderer.render(this.scene, this.camera)
  }

  private tag() {
    const { pointer } = this
    const free = pointer.on && !pointer.touch && !this.playing && !this.env.rows.length
    this.hover = this.held ?? (free ? this.pick(pointer.x, pointer.y) : null)
    const i = this.hover ? this.tiles.indexOf(this.hover) : -1
    const { label } = this.hooks
    label.classList.toggle('on', i >= 0)
    const grab = this.hover !== null && (this.falling || this.current() === 'hero')
    document.documentElement.classList.toggle('grab', grab)
    if (i < 0) return
    const b = this.tiles[i]
    const at = this.toPx(b.x, b.y - b.s * 0.62, b.z)
    if (label.textContent !== this.cubes[i].name) label.textContent = this.cubes[i].name
    label.style.transform = `translate(${at.x.toFixed(1)}px, ${(at.y + 8).toFixed(1)}px) translateX(-50%)`
  }

  /**
   * Když počítač nestíhá, zkusí ubrat rozlišení nebo efekty. Pokud to nepomůže
   * (snímky brzdí prohlížeč, třeba úsporný režim), vrátí předchozí kvalitu a přestane.
   */
  private adapt(delta: number) {
    if (this.settled || delta > 0.25) return
    if (++this.frames <= 0) return
    this.slow += delta
    if (this.frames < 75) return
    const now = this.slow / this.frames
    this.slow = this.frames = 0
    if (this.trial) {
      if (now > this.trial.before * 0.9) {
        this.quality(this.trial.level)
        this.settled = true
        return
      }
      this.trial = null
    }
    if (now < 0.021) return
    if (this.level >= 4) this.settled = true
    else {
      this.trial = { before: now, level: this.level }
      this.quality(this.level + 1)
    }
  }

  private quality(level: number) {
    this.level = level
    const full = Math.min(window.devicePixelRatio, 1.75)
    this.ratio = Math.min(full, [1.75, 1.35, 1, 1, 0.75][level])
    this.slabMesh.material.dispersion = level < 3 ? 3 : 0
    this.renderer.transmissionResolutionScale = level < 3 ? 1 : 0.6
  }

  dispose() {
    this.abort.abort()
    this.backdrop.dispose()
    this.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return
      o.geometry.dispose()
      const m = o.material as MeshPhysicalMaterial
      m.map?.dispose()
      m.dispose()
    })
    this.scene.environment?.dispose()
    this.renderer.dispose()
    document.documentElement.classList.remove('grab', 'grabbing')
  }
}
