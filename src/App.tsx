import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { builds, email, jobs, links, projects, stack } from './content'
import { Lift } from './Lift'
import { useWorld } from './world/useWorld'

const contacts = [
  { name: 'Instagram', href: links.instagram },
  { name: 'GitHub', href: links.github },
  { name: 'itch.io', href: links.itch },
  { name: 'a další', href: '/link' },
]

/** Odkaz se natahuje za kurzorem. */
const magnet = {
  onPointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === 'touch') return
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1)}px`)
    e.currentTarget.style.setProperty('--my', `${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px`)
  },
  onPointerLeave(e: PointerEvent<HTMLElement>) {
    e.currentTarget.style.removeProperty('--mx')
    e.currentTarget.style.removeProperty('--my')
  },
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const label = useRef<HTMLDivElement>(null)
  const [score, setScore] = useState(0)
  const [project, setProject] = useState(0)
  const [area, setArea] = useState(0)
  const [job, setJob] = useState(0)
  const world = useWorld(canvas, label, { onScore: setScore, onProject: setProject, onArea: setArea, onJob: setJob })

  const pickProject = (i: number | null) => () => {
    if (world.current) world.current.pickedProject = i
  }
  const pickJob = (i: number | null) => () => {
    if (world.current) world.current.pickedJob = i
  }
  const pickArea = (i: number | null) => () => {
    if (world.current) world.current.pickedArea = i
  }

  return (
    <>
      <canvas ref={canvas} className="world" aria-hidden="true" />
      <div ref={label} className="tag" aria-hidden="true" />

      <nav aria-label="Hlavní">
        <a href="#tvorba">Tvorba</a>
        <a href="#projekty">Projekty</a>
        <a href="#praxe">Praxe</a>
        <a href="#stack">Stack</a>
        <a href="#kontakt">Kontakt</a>
      </nav>

      <main>
        <header data-scene="hero" className="hero">
          <h1 data-name>Karel Pelčák</h1>
          <p>Fullstack, AI, desktop a mobilní vývojář ze Zlína.</p>
          <small className="hint">Chyť kostku a hoď s ní.</small>
        </header>

        {builds.map((b, i) => (
          <section key={b.id} data-scene={b.id} className={`build ${i % 2 ? 'flip' : ''}`} id={i === 0 ? 'tvorba' : undefined}>
            <div className="pin">
              <div className="copy">
                <h2 style={{ '--word': Math.max(...b.title.split(' ').map((w) => w.length)) } as CSSProperties}>{b.title}</h2>
                <p>{b.text}</p>
                {b.id === 'game' && <output aria-label="Skóre">{score}</output>}
                <small className="hint">{b.hint}</small>
              </div>
            </div>
          </section>
        ))}

        <Lift />

        <section data-scene="projects" className="projects">
          <h2>Projekty</h2>
          <ul>
            {projects.map((p, i) => (
              <li key={p.name} data-on={i === project || undefined}>
                {/* Bez href je to jen text, ukončený projekt nikam nevede */}
                <a href={p.href} onPointerEnter={pickProject(i)} onPointerLeave={pickProject(null)} onFocus={pickProject(i)} onBlur={pickProject(null)}>
                  <h3 style={{ '--word': p.name.length } as CSSProperties}>{p.name}</h3>
                  <span className="slot" data-slot aria-hidden="true" />
                  <p>{p.text}</p>
                  <small>
                    {p.ended && <strong>Ukončeno</strong>}
                    {p.label}
                  </small>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section data-scene="work" className="work" id="praxe">
          <div className="pin">
            <h2>Praxe</h2>
            <ol>
              {jobs.map((j, i) => (
                <li key={j.where} data-on={i === job || undefined} onPointerEnter={pickJob(i)} onPointerLeave={pickJob(null)}>
                  <small>{j.when}</small>
                  <h3>{j.role}</h3>
                  <b>{j.where}</b>
                  <p>{j.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section data-scene="stack" className="stack" id="stack">
          <div className="pin">
            <div className="copy">
              <h2>Stack</h2>
              <ul>
                {stack.map((s, i) => (
                  <li key={s.area} data-on={i === area || undefined}>
                    <button
                      type="button"
                      onPointerEnter={pickArea(i)}
                      onPointerLeave={pickArea(null)}
                      onFocus={pickArea(i)}
                      onBlur={pickArea(null)}
                      onClick={() => world.current?.hop(i)}
                    >
                      <b>{s.area}</b>
                      <span>{s.items}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer data-scene="contact" className="contact" id="kontakt">
        <h2>Napiš mi</h2>
        <ul>
          <li className="mail">
            <a href={`mailto:${email}`} data-text={email} {...magnet}>
              {email}
            </a>
          </li>
          {contacts.map((c) => (
            <li key={c.name}>
              <a href={c.href} data-text={c.name} {...magnet}>
                {c.name}
              </a>
            </li>
          ))}
        </ul>
      </footer>
    </>
  )
}
