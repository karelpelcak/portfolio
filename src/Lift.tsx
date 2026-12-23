import { useEffect, useRef, useState } from 'react'
import corridor from './assets/floors/2.webp'
import desk from './assets/floors/5.webp'
import meeting from './assets/floors/4.webp'
import office from './assets/floors/1.webp'
import { links } from './content'

const rooms = [corridor, office, meeting, desk]
const ride = [13, 12, 11, 10, 9, 13]

/** Výtah z The Endless Floor. Scroll ho přiveze do 13. patra, tlačítko jede znovu. */
export function Lift() {
  const root = useRef<HTMLElement>(null)
  const [floor, setFloor] = useState(1)
  const [step, setStep] = useState(0)
  const [room, setRoom] = useState(0)
  const moving = step > 0

  // Číslo patra se čte z --p, které nastavuje Tracker
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = requestAnimationFrame(read)
      const p = parseFloat(root.current?.style.getPropertyValue('--p') || '1')
      setFloor(Math.min(13, 1 + Math.floor(p / 0.027)))
    }
    raf = requestAnimationFrame(read)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (!moving) return
    const t = setTimeout(() => {
      if (step === ride.length - 1) return setStep(0)
      if (step === 2) setRoom((r) => (r + 1) % rooms.length)
      setStep(step + 1)
    }, step === 1 ? 700 : 380)
    return () => clearTimeout(t)
  }, [step, moving])

  return (
    <section ref={root} data-scene="floor" data-solid className="floor" id="projekty">
      <div className="pin">
        <div className="cabin" data-shut={moving || undefined}>
          {rooms.map((src, i) => (
            <img key={src} src={src} alt={i === room ? 'Záběr ze hry The Endless Floor' : ''} hidden={i !== room} loading="lazy" />
          ))}
          <div className="floor-text">
            <h2>The Endless Floor</h2>
            <p>Krátká hororová hra. Zmáčkneš dolů a dveře se zase otevřou ve 13. patře. Najdi, co se změnilo.</p>
            <div className="floor-actions">
              <button type="button" disabled={moving} onClick={() => setStep(1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 8h16l-8 10z" />
                </svg>
                Jet dolů
              </button>
              <a href={links.endlessFloor}>Zahrát na itch.io</a>
            </div>
          </div>
          <i className="door" aria-hidden="true" />
          <i className="door" aria-hidden="true" />
          <output aria-label="Patro">{moving ? ride[step] : floor}</output>
        </div>
      </div>
    </section>
  )
}
