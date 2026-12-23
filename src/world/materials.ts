import {
  BackSide, CanvasTexture, Color, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, PMREMGenerator, Scene,
  ShaderMaterial, SphereGeometry, SRGBColorSpace, type WebGLRenderer,
} from 'three'
import type { Tech } from './tech'

/** Fotostudio pro odlesky: barevná místnost a tři softboxy. */
export function studio(renderer: WebGLRenderer) {
  const scene = new Scene()
  scene.add(
    new Mesh(
      new SphereGeometry(20, 32, 16),
      new ShaderMaterial({
        side: BackSide,
        vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec3 v; void main(){
          vec3 c = mix(vec3(.16,.2,.62), vec3(.75,.85,1.), smoothstep(-.6,.9,v.y));
          c = mix(c, vec3(1.,.5,.55), smoothstep(.2,1.,-v.y) * .8);
          gl_FragColor = vec4(c, 1.); }`,
      }),
    ),
  )
  const box = (w: number, h: number, x: number, y: number, z: number, power: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(power, power, power) }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    scene.add(m)
  }
  box(14, 5, 0, 13, 5, 9)
  box(3, 14, -14, 2, 4, 6)
  box(2, 10, 14, -1, 6, 4)
  const pmrem = new PMREMGenerator(renderer)
  const texture = pmrem.fromScene(scene, 0.03).texture
  pmrem.dispose()
  return texture
}

export function tileMaterial(t: Tech) {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  const base = new Color(t.color)
  const shade = (by: number) => `#${base.clone().offsetHSL(0, 0, by).getHexString()}`
  const fill = g.createLinearGradient(0, 0, 0, size)
  fill.addColorStop(0, shade(0.07))
  fill.addColorStop(1, shade(-0.06))
  g.fillStyle = fill
  g.fillRect(0, 0, size, size)
  g.fillStyle = t.ink ?? '#ffffff'
  if (t.path) {
    const [x, y, side] = t.view ?? [0, 0, 24]
    const scale = (size * 0.54) / side
    g.translate(size * 0.23, size * 0.23)
    g.scale(scale, scale)
    g.translate(-x, -y)
    g.fill(new Path2D(t.path))
  } else {
    const text = t.text ?? t.name
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '700 100px "Mona Sans Variable", sans-serif'
    const px = Math.min(270, (100 * size * 0.68) / g.measureText(text).width)
    g.font = `700 ${px}px "Mona Sans Variable", sans-serif`
    g.fillText(text, size / 2, size * 0.52)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return new MeshPhysicalMaterial({ map, roughness: 0.55, specularIntensity: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.1, envMapIntensity: 0.5 })
}

export function glassMaterial() {
  return new MeshPhysicalMaterial({
    transmission: 1,
    roughness: 0.02,
    ior: 1.42,
    thickness: 1.4,
    dispersion: 3,
    envMapIntensity: 0.95,
    iridescence: 0.35,
    iridescenceIOR: 1.25,
  })
}

export function shadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const g = canvas.getContext('2d')!
  const fade = g.createRadialGradient(64, 64, 14, 64, 64, 64)
  fade.addColorStop(0, 'rgba(0,0,0,.9)')
  fade.addColorStop(0.5, 'rgba(0,0,0,.38)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = fade
  g.fillRect(0, 0, 128, 128)
  return new CanvasTexture(canvas)
}
