import type { Impact, VehicleState } from '../physics'

type Sample = Pick<VehicleState, 'speed' | 'longitudinalG' | 'lateralG' | 'yawRate' | 'sideSpeed' | 'grounded' | 'travel'>
  & { impacts: readonly Pick<Impact, 'id' | 'energy' | 'localX' | 'localZ'>[] }

const limit = (x: number, max: number) => Math.max(-max, Math.min(max, x))
const ramp = (x: number) => {
  const t = Math.max(0, Math.min(1, x))
  return t*t*(3-2*t)
}

// Closed-form critically damped spring. No per-frame integration error or
// overshoot after a long frame. A kick peaks at 1 / omega seconds.
class Spring {
  private position = 0
  private velocity = 0
  constructor(private omega: number, private max: number) {}
  reset() { this.position = this.velocity = 0 }
  step(dt: number, target: number, kick = 0) {
    const { omega, max } = this
    const v = limit(this.velocity + kick*omega*Math.E, max*omega*Math.E)
    const d = this.position - target
    const e = Math.exp(-omega*dt)
    this.position = target + (d+(v+omega*d)*dt)*e
    this.velocity = (v-omega*(v+omega*d)*dt)*e
    // Limit only the rendered pose. Clipping spring state at sampled times
    // changes the return stroke depending on whether a frame hit the peak.
    return limit(this.position, max)
  }
}

// The dash phone sits near the right screen edge on squarer monitors. Leave
// enough clearance for simultaneous braking, lateral load and turn preview.
export function cabinGain(aspect: number, height: number) {
  if (aspect < 1.29 || height < 610) return .72 // Compact phone
  // Conservative projected height across the sliding arm's range in
  // DashboardPhone.position(). Don't toggle the 226px mount threshold.
  const phoneHeight = height*(.36+.245*Math.min(.225, aspect-1.29))
  const clearance = .18+2*Math.max(0, aspect-1.515)
  return Math.min(.9, clearance, Math.max(0, (phoneHeight-226)/54))
}

// Metres in the car's local axes, radians of clockwise preview, degrees of FOV.
export class DriverInertia {
  x = 0
  y = 0
  z = 0
  look = 0
  slip = 0
  fov = 0
  private lateral = new Spring(18, .024)
  private vertical = new Spring(24, .017)
  private longitudinal = new Spring(19, .027)
  private preview = new Spring(13, .051)
  private drift = new Spring(11, .21)
  private fast = 0
  private slow = 0
  private ready = false

  reset() {
    this.lateral.reset()
    this.longitudinal.reset()
    this.vertical.reset()
    this.preview.reset()
    this.drift.reset()
    this.x = this.y = this.z = this.look = this.slip = this.fov = 0
    this.ready = false
  }

  step(dt: number, s: Sample, automatic = true, impact = 0, reduced = false) {
    if (reduced) {
      if (this.ready) this.reset()
      return this
    }
    const [fl, fr, rl, rr] = s.travel
    // Seat-biased heave. Reject sustained compression (e.g. on a bank)
    // and ignore suspension droop while the wheels are off the ground.
    const heave = s.grounded ? fl*.32 + fr*.23 + rl*.27 + rr*.18 : 0
    const speed = Math.hypot(s.speed, s.sideSpeed)
    const fov = Math.min(3.1, speed*.084)
    if (!this.ready) {
      this.fast = this.slow = heave
      this.fov = fov
      this.ready = true
    }
    if (dt <= 0) return this

    // A single inertial lurch toward the point of contact, with no free-
    // running vibration. The generic shake signal is a fallback, not additive.
    let dx = 0, dy = 0, dz = 0
    for (const hit of s.impacts) {
      if (hit.energy <= 0) continue
      if (hit.id === '@ground') dy -= hit.energy*.017
      else {
        const weight = hit.energy / Math.max(.3, Math.hypot(hit.localX, hit.localZ))
        dx += weight*hit.localX*.023
        dz += weight*hit.localZ*.027
        dy -= hit.energy*.006
      }
    }
    if (!dy) dy = -.017*impact
    const moving = s.grounded ? ramp((speed-.12)/1.65) : 0
    this.x = this.lateral.step(dt, -moving*limit(s.lateralG, 1)*.022, dx)
    this.z = this.longitudinal.step(dt, moving*limit(s.longitudinalG, 1)*.024, dz)
    this.fast += (heave-this.fast)*(1-Math.exp(-dt*32))
    this.slow += (heave-this.slow)*(1-Math.exp(-dt*5.6))
    this.y = limit(this.vertical.step(dt, 0, dy) + (this.slow-this.fast)*.155, .017)

    // On a bend preview the measured yaw. As the rear steps out, favour the
    // direction of travel instead. No automatic look in reverse or at rest.
    const forward = automatic && s.grounded ? ramp((s.speed-1.25)/5.75) : 0
    const beta = Math.atan2(s.sideSpeed, Math.max(4.5, s.speed))
    const sliding = ramp((Math.abs(beta)-.035)/.215)
    const turn = limit(s.yawRate*.105, .051)
    const course = limit(beta*.14, .051)
    this.look = this.preview.step(dt, forward*(turn+(course-turn)*sliding))
    this.slip = this.drift.step(dt, forward*sliding*limit(beta*.52, .21))
    this.fov += (fov-this.fov)*(1-Math.exp(-dt*3.9))
    return this
  }
}
