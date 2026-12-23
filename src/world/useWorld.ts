import { useEffect, useRef, type RefObject } from 'react'
import { Tracker } from './tracker'
import type { Cube, Hooks, World } from './World'

/** Spustí měření scrollu hned a 3D svět, jakmile se dostáhne. Bez WebGL zůstane čitelná stránka. */
export function useWorld(canvas: RefObject<HTMLCanvasElement | null>, label: RefObject<HTMLElement | null>, hooks: Omit<Hooks, 'label'>, cubes?: Cube[]) {
  const world = useRef<World | null>(null)
  const latest = useRef(hooks)
  useEffect(() => {
    latest.current = hooks
  })

  useEffect(() => {
    const root = document.documentElement
    const tracker = new Tracker()
    let raf = 0
    let last = performance.now()
    let gone = false

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      tracker.update()
      world.current?.frame((now - last) / 1000)
      last = now
    }
    raf = requestAnimationFrame(loop)

    const load = async () => {
      const [{ World }] = await Promise.all([
        import('./World'),
        document.fonts.load('700 40px "Mona Sans Variable"', 'Karel Pelčák').catch(() => []),
      ])
      if (gone || !canvas.current || !label.current) return
      world.current = new World(canvas.current, tracker, {
        label: label.current,
        onScore: (n) => latest.current.onScore?.(n),
        onProject: (i) => latest.current.onProject?.(i),
        onArea: (i) => latest.current.onArea?.(i),
        onJob: (i) => latest.current.onJob?.(i),
        onLink: (i) => latest.current.onLink?.(i),
      }, cubes)
      root.classList.add('gl')
      tracker.measure()
    }
    load().catch((error) => {
      root.classList.add('nogl')
      console.warn('3D scénu se nepodařilo spustit, stránka běží bez ní.', error)
    })

    return () => {
      gone = true
      cancelAnimationFrame(raf)
      tracker.dispose()
      world.current?.dispose()
      world.current = null
      root.classList.remove('gl')
    }
  }, [canvas, label, cubes])

  return world
}
