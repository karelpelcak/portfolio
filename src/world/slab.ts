import { BufferAttribute, BufferGeometry } from 'three'

const CORNER = 10
const BEVEL = 6
const LOOP = 4 * (CORNER + 1)
const SIGN = [[1, 1], [-1, 1], [-1, -1], [1, -1]]

export interface SlabSize {
  /** šířka, výška, poloměr rohu, tloušťka, zaoblení hrany */
  w: number
  h: number
  r: number
  d: number
  e: number
}

/**
 * Zaoblená deska, kterou jde plynule přetvářet: okno, telefon, pálka.
 * Když jsou všechny rozměry stejné a zaoblení maximální, vyjde přesně koule.
 */
export class SlabGeometry extends BufferGeometry {
  private last = ''

  constructor(size: SlabSize) {
    super()
    // přední hrana, konec boku (kvůli UV), zadní hrana
    const rings = 2 * (BEVEL + 1) + 1
    const count = rings * LOOP + 2
    for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const)
      this.setAttribute(name, new BufferAttribute(new Float32Array(count * n), n))

    const index: number[] = []
    const front = rings * LOOP
    const back = front + 1
    const last = (rings - 1) * LOOP
    for (let i = 0; i < LOOP; i++) {
      const j = (i + 1) % LOOP
      index.push(front, i, j, back, last + j, last + i)
      for (let k = 0; k < rings - 1; k++) {
        if (k === BEVEL + 1) continue
        const a = k * LOOP
        const b = a + LOOP
        index.push(a + i, b + i, b + j, a + i, b + j, a + j)
      }
    }
    this.setIndex(index)
    this.resize(size)
  }

  resize(size: SlabSize) {
    const w = Math.max(0.02, size.w)
    const h = Math.max(0.02, size.h)
    const d = Math.max(0.02, size.d)
    const r = Math.min(Math.max(0.01, size.r), w / 2, h / 2)
    const e = Math.min(Math.max(0.005, size.e), r, d / 2)
    const key = [w, h, r, d, e].map((n) => n.toFixed(4)).join()
    if (key === this.last) return
    this.last = key

    const pos = this.attributes.position.array as Float32Array
    const nor = this.attributes.normal.array as Float32Array
    const uv = this.attributes.uv.array as Float32Array
    let v = 0
    const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, flip: boolean) => {
      pos.set([x, y, z], v * 3)
      nor.set([nx, ny, nz], v * 3)
      uv.set([flip ? 0.5 - x / w : 0.5 + x / w, 0.5 + y / h], v * 2)
      v++
    }
    const ring = (phi: number, zMid: number, flip: boolean) => {
      const sin = Math.sin(phi)
      const cos = Math.cos(phi)
      for (let c = 0; c < 4; c++)
        for (let k = 0; k <= CORNER; k++) {
          const a = ((c + k / CORNER) * Math.PI) / 2
          const nx = Math.cos(a)
          const ny = Math.sin(a)
          const reach = r - e + e * sin
          put(
            SIGN[c][0] * (w / 2 - r) + nx * reach,
            SIGN[c][1] * (h / 2 - r) + ny * reach,
            zMid + e * cos,
            nx * sin,
            ny * sin,
            cos,
            flip,
          )
        }
    }
    const mid = d / 2 - e
    for (let k = 0; k <= BEVEL; k++) ring((k / BEVEL) * (Math.PI / 2), mid, false)
    ring(Math.PI / 2, -mid, false)
    for (let k = 0; k <= BEVEL; k++) ring((1 + k / BEVEL) * (Math.PI / 2), -mid, true)
    put(0, 0, d / 2, 0, 0, 1, false)
    put(0, 0, -d / 2, 0, 0, -1, true)

    for (const name of ['position', 'normal', 'uv']) this.attributes[name].needsUpdate = true
    this.computeBoundingSphere()
  }
}
