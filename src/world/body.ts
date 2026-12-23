import type { Object3D } from 'three'

export interface Pose {
  x: number
  y: number
  z: number
  s: number
  rx: number
  ry: number
  rz: number
}

const TAU = Math.PI * 2
const wrap = (a: number) => a - TAU * Math.round(a / TAU)

/** Těleso na pružinách. Cíl se může měnit každý snímek, pohyb zůstane plynulý. */
export class Body {
  x = 0
  y = 0
  z = -30
  s = 0
  vx = 0
  vy = 0
  vz = 0
  vs = 0
  rx = 0
  ry = 0
  rz = 0
  wx = 0
  wy = 0
  wz = 0
  /** letí volně, cíl se ignoruje */
  loose = false
  goal: Pose = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0 }
  seed: number
  radius: number

  constructor(seed: number, radius: number) {
    this.seed = seed
    this.radius = radius
  }

  spring(dt: number, k: number, damping: number) {
    const c = 2 * Math.sqrt(k) * damping
    const g = this.goal
    this.vx += ((g.x - this.x) * k - this.vx * c) * dt
    this.vy += ((g.y - this.y) * k - this.vy * c) * dt
    this.vz += ((g.z - this.z) * k - this.vz * c) * dt
    this.scale(dt)
    this.turn(dt, k * 0.8, damping * 0.75)
    this.move(dt)
  }

  scale(dt: number) {
    this.vs += ((this.goal.s - this.s) * 130 - this.vs * 15) * dt
    this.s = Math.max(0.0001, this.s + this.vs * dt)
  }

  turn(dt: number, k: number, damping: number) {
    const c = 2 * Math.sqrt(k) * damping
    this.wx += (wrap(this.goal.rx - this.rx) * k - this.wx * c) * dt
    this.wy += (wrap(this.goal.ry - this.ry) * k - this.wy * c) * dt
    this.wz += (wrap(this.goal.rz - this.rz) * k - this.wz * c) * dt
  }

  move(dt: number) {
    this.x += this.vx * dt
    this.y += this.vy * dt
    this.z += this.vz * dt
    this.rx += this.wx * dt
    this.ry += this.wy * dt
    this.rz += this.wz * dt
  }

  apply(o: Object3D) {
    o.position.set(this.x, this.y, this.z)
    o.rotation.set(this.rx, this.ry, this.rz)
    o.scale.setScalar(this.s)
    o.visible = this.s > 0.01
  }
}

/** Odstrčí od sebe překrývající se tělesa. flat = kolize jen v rovině obrazovky. */
export function collide(bodies: Body[], flat: boolean, bounce: number, held: Body | null) {
  for (let i = 0; i < bodies.length; i++)
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i]
      const b = bodies[j]
      const reach = a.radius * a.s + b.radius * b.s
      const dx = b.x - a.x
      if (Math.abs(dx) > reach) continue
      const dy = b.y - a.y
      const dz = flat ? 0 : b.z - a.z
      const d2 = dx * dx + dy * dy + dz * dz
      if (d2 > reach * reach || d2 < 1e-6) continue
      const d = Math.sqrt(d2)
      const nx = dx / d
      const ny = dy / d
      const nz = dz / d
      const ma = a === held ? 0 : b === held ? 1 : (b.radius * b.s) ** 2 / ((a.radius * a.s) ** 2 + (b.radius * b.s) ** 2)
      const mb = a === held ? 1 : b === held ? 0 : 1 - ma
      const push = (reach - d) * 0.6
      a.x -= nx * push * ma
      a.y -= ny * push * ma
      a.z -= nz * push * ma
      b.x += nx * push * mb
      b.y += ny * push * mb
      b.z += nz * push * mb
      const along = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz
      if (along >= 0) continue
      const hit = -along * (1 + bounce)
      a.vx -= nx * hit * ma
      a.vy -= ny * hit * ma
      a.vz -= nz * hit * ma
      b.vx += nx * hit * mb
      b.vy += ny * hit * mb
      b.vz += nz * hit * mb
      const twist = ((b.vx - a.vx) * -ny + (b.vy - a.vy) * nx) * 0.12
      a.wz += twist * ma
      b.wz += twist * mb
    }
}
