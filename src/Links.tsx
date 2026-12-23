import { useRef, useState } from 'react'
import { linkRows } from './linkList'
import { useWorld } from './world/useWorld'

export function Links() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const label = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(-1)
  const world = useWorld(canvas, label, { onLink: setActive }, linkRows)

  const pick = (i: number | null) => () => {
    if (world.current) world.current.pickedLink = i
  }

  return (
    <>
      <canvas ref={canvas} className="world" aria-hidden="true" />
      <div ref={label} className="tag" aria-hidden="true" />
      <main data-scene="links" className="links">
        <header>
          <h1 data-name>Karel Pelčák</h1>
          <p>Fullstack, AI, desktop a mobilní vývojář ze Zlína.</p>
        </header>
        <ul>
          {linkRows.map((l, i) => (
            <li key={l.id} data-on={i === active || undefined}>
              <a href={l.href} rel={l.id === 'portfolio' ? undefined : 'me'} data-row={i} onPointerEnter={pick(i)} onPointerLeave={pick(null)} onFocus={pick(i)} onBlur={pick(null)}>
                <span className="cube" data-cube aria-hidden="true" style={{ color: l.color }} />
                <b>{l.name}</b>
                <span className="handle">{l.handle}</span>
              </a>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
