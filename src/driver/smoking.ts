import { MathUtils } from 'three'

const { smoothstep: ease, clamp } = MathUtils
const beginWithdraw = 2.06,
  ashAt = 3.32,
  finish = 4.46
const gap = [41, 56, 35, 48, 62, 39, 53]

/** An occasional idle movement. Driven by simulation time so opening
 * a menu, losing focus or suspending the tab never advances the gesture. */
export class Smoking {
  private delay = 6.6
  private cycle = 0
  private quiet = 0
  private elapsed = -1
  private abort = 0
  private withdraw = 0
  private releaseDraw = 0
  private releaseFlick = 0
  private releaseSnap = 0
  private releaseHeat = 0
  private releaseBreath = 0
  private releaseLook = 0
  private lastSpeed = 0
  private still = true
  private fired = false
  draw = 0
  flick = 0
  snap = 0
  inhale = 0
  breath = 0
  window = 0
  glance = 0
  shed = false
  get active() {
    return this.elapsed >= 0
  }
  get away() {
    return this.draw + this.flick > 0.00001
  }
  get returning() {
    return this.withdraw > 0
  }
  reset() {
    this.cycle = this.quiet = this.lastSpeed = 0
    this.delay = 6.6
    this.window = 0
    this.home()
  }
  private home() {
    this.elapsed = -1
    this.abort = this.withdraw = this.draw = this.flick = this.snap = this.breath = this.inhale = this.glance = 0
    this.shed = this.fired = false
  }
  private finish(complete: boolean) {
    this.quiet = 0
    this.delay = complete || this.fired ? gap[this.cycle++ % gap.length] : 11.5
    this.home()
  }
  private interrupt() {
    // Follow the same spatial path back inside. Even if the player
    // steers during the throw the window stays down until the hand clears.
    this.withdraw = clamp(0.1 + 0.235 * (this.flick + this.draw), 0.14, 0.335)
    this.abort = 0
    this.releaseDraw = this.draw
    this.releaseFlick = this.flick
    this.releaseSnap = this.snap
    this.releaseBreath = this.breath
    this.releaseHeat = this.inhale
    this.releaseLook = this.glance
  }
  update(dt: number, speed: number, steer: number, urgent: boolean, busy: boolean) {
    this.shed = false
    if (dt <= 0) return
    const velocity = Math.abs(speed)
    const acceleration = Math.abs(speed - this.lastSpeed) / dt
    this.lastSpeed = speed
    const quiet = !urgent && !busy && velocity < 13.6 && Math.abs(steer) < 0.033 && acceleration < 1.8
    this.quiet = quiet ? this.quiet + dt : 0
    if (!this.active) {
      this.delay -= dt
      if (this.delay <= 0 && this.quiet > (velocity < 0.35 ? 0.85 : 2.25)) {
        this.elapsed = 0
        this.still = velocity < 0.25
      }
    }
    if (this.active) {
      const unsafe = urgent || Math.abs(steer) > 0.066 || velocity > 16.6 || acceleration > 4.0
      if (this.withdraw === 0 && unsafe) this.interrupt()
      if (this.withdraw > 0) {
        this.abort += dt
        const release = 1 - ease(this.abort, 0, this.withdraw)
        this.draw = this.releaseDraw * release
        this.flick = this.releaseFlick * release
        this.snap = this.releaseSnap * release
        this.inhale = this.releaseHeat * release
        this.breath = this.releaseBreath * release
        this.glance = this.releaseLook * release
        if (release === 0) this.finish(false)
      } else {
        const t = (this.elapsed += dt)
        const swing = ease(t, beginWithdraw, 2.92)
        this.draw = ease(t, 0, 0.88) * (1 - swing)
        this.inhale = ease(t, 0.846, 1.17) * (1 - ease(t, 1.804, 2.135))
        this.flick = swing * (1 - ease(t, 3.72, finish))
        this.snap =
          -0.6 * ease(t, 2.995, 3.205) +
          1.6 * ease(t, 3.205, ashAt) -
          1.2 * ease(t, 3.356, 3.506) +
          0.2 * ease(t, 3.506, 3.68)
        this.breath = ease(t, 2.383, 2.695) * (1 - ease(t, 3.058, 3.837))
        this.glance = this.still ? ease(t, 2.14, 2.97) * (1 - ease(t, 3.37, 4.46)) : 0
        if (!this.fired && t >= ashAt) {
          this.snap = 1
          this.shed = this.fired = true
        }
        if (t >= finish) this.finish(true)
      }
    }
    // This Yugo has a manual side glass. Roll down ahead of the reach
    // and wind up with a slightly slower stroke after the arm returns.
    const lower =
      this.active && ((!this.returning && this.elapsed >= 1.02 && this.elapsed < 4.22) || this.flick > 0.037)
    this.window = clamp(this.window + dt * (lower ? 1.32 : -1.04), 0, 1)
  }
}
