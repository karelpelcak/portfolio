import type { Body } from './body'
import { brickGrid, type Env } from './formations'
import { clamp } from './tracker'

/** Breakout, kde cihly jsou technologie, pálka je skleněná deska a životy zbylé kuličky. */
export class Breakout {
  score = 0
  lives = 3
  steer = 0
  private vx = 0
  private vy = 0
  private wait = 0.7
  private rebuild = 0
  private handUntil = -1
  onHit: (x: number, y: number) => void
  onScore: (score: number) => void

  constructor(onHit: (x: number, y: number) => void, onScore: (score: number) => void) {
    this.onHit = onHit
    this.onScore = onScore
  }

  takeOver(time: number) {
    this.handUntil = time + 3
  }

  reset(bricks: Body[], ball: Body) {
    for (const b of bricks) b.loose = false
    ball.loose = false
    this.wait = 0.7
    this.vx = this.vy = 0
    this.lives = 3
    this.rebuild = 0
  }

  step(dt: number, e: Env, bricks: Body[], ball: Body, paddle: Body, paddleWidth: number) {
    const { z, size } = brickGrid(e)
    const left = z.x - z.w / 2
    const right = z.x + z.w / 2
    const top = z.y + z.h / 2 + 0.25
    const floor = paddle.goal.y
    const r = 0.21
    const human = e.time < this.handUntil || this.steer !== 0
    const speed = (e.tall ? 5.4 : 7.6) + Math.min(3, this.score / 400)

    // Bez zásahu hraje sama, jen trochu nepřesně
    const wish = this.steer
      ? paddle.x + this.steer * 3
      : human
        ? e.px
        : ball.x + Math.sin(e.time * 1.7) * paddleWidth * 0.36
    paddle.goal.x = clamp(wish, left + paddleWidth / 2, right - paddleWidth / 2)

    for (const b of bricks) {
      if (!b.loose) continue
      b.vy -= 22 * dt
      b.move(dt)
      b.scale(dt)
    }

    if (this.rebuild > 0) {
      this.rebuild -= dt
      if (this.rebuild <= 0) {
        for (const b of bricks) {
          b.loose = false
          b.vx = b.vy = b.vz = 0
        }
        this.lives = 3
      }
    }

    ball.loose = this.wait <= 0
    if (!ball.loose) {
      this.wait -= dt * (e.calm && !human ? 0 : 1)
      if (this.wait <= 0) {
        this.vx = speed * 0.45 * (Math.sin(e.time * 9) > 0 ? 1 : -1)
        this.vy = speed * 0.9
        ball.x = paddle.x
        ball.y = floor + 0.5
      }
      return
    }

    ball.x += this.vx * dt
    ball.y += this.vy * dt
    ball.z += (0 - ball.z) * Math.min(1, dt * 12)
    ball.scale(dt)

    if (ball.x < left + r) { ball.x = left + r; this.vx = Math.abs(this.vx) }
    if (ball.x > right - r) { ball.x = right - r; this.vx = -Math.abs(this.vx) }
    if (ball.y > top - r) { ball.y = top - r; this.vy = -Math.abs(this.vy) }

    const reach = paddleWidth / 2 + r
    if (this.vy < 0 && ball.y < floor + 0.21 + r && ball.y > floor - 0.3 && Math.abs(ball.x - paddle.x) < reach) {
      const angle = clamp((ball.x - paddle.x) / reach, -1, 1) * 1.05
      this.vx = Math.sin(angle) * speed
      this.vy = Math.cos(angle) * speed
      ball.y = floor + 0.21 + r
      paddle.vy -= 3
      paddle.wz -= angle * 2.5
    }

    if (ball.y < floor - 1.6) {
      this.wait = 0.9
      this.lives--
      if (this.lives <= 0 && this.rebuild <= 0) this.rebuild = 0.4
      return
    }

    const half = size / 2
    for (const b of bricks) {
      if (b.loose) continue
      const nx = clamp(ball.x, b.x - half, b.x + half)
      const ny = clamp(ball.y, b.y - half, b.y + half)
      const dx = ball.x - nx
      const dy = ball.y - ny
      if (dx * dx + dy * dy > r * r) continue
      if (Math.abs(dx) > Math.abs(dy)) this.vx = Math.sign(dx) * Math.abs(this.vx)
      else this.vy = (Math.sign(dy) || Math.sign(ball.y - b.y) || 1) * Math.abs(this.vy)
      b.loose = true
      b.vx = -dx * 14 + (Math.random() - 0.5) * 4
      b.vy = 4 + Math.random() * 3
      b.vz = 5 + Math.random() * 4
      b.wx = (Math.random() - 0.5) * 14
      b.wy = (Math.random() - 0.5) * 14
      b.wz = (Math.random() - 0.5) * 10
      this.score += 10
      this.onScore(this.score)
      this.onHit(b.x, b.y)
      break
    }
    if (this.rebuild <= 0 && bricks.every((b) => b.loose)) this.rebuild = 1.3
  }
}
