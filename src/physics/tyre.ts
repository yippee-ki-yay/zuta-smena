import { clamp, DT, RADIUS } from './powertrain'

// One steel rim and 13-inch road tyre. Store circumference speed (metres
// per second) so a wheel torque can be expressed as a force at the tread.
const INERTIA = 0.455 // kg m²
const STEP = (DT * RADIUS * RADIUS) / INERTIA
const ease = (t: number) => {
  const u = clamp(t)
  return u * u * (3 - 2 * u)
}

// A parabolic build-up to sliding, with longitudinal and lateral demand
// sharing one budget. The limit itself falls as the rubber starts sliding.
function gain(u: number) {
  return u < 1 ? 2 - u : 1 / u
}

export class Tyre {
  tread = 0
  spin = 0
  slipRatio = 0
  slipAngle = 0
  skid = 0
  fx = 0
  fy = 0
  private cable = 0
  private vx = 0
  private lateral = 0
  private relax = 0
  private peak = 0
  private pressure = 0
  private reference = 0
  private scale = 0
  private sliding = 0
  private falloff = 0
  private reaction = 0
  private x = 0

  reset(speed: number) {
    this.cable = 0
    this.tread = speed
    this.spin = this.lateral = this.relax = this.sliding = this.skid = 0
    this.slipRatio = this.slipAngle = this.fx = this.fy = 0
  }

  prepare(
    front: boolean,
    vx: number,
    vy: number,
    grip: number,
    load: number,
    rest: number,
    resistance: number,
    brake: number,
    handbrake: boolean,
    digital: boolean
  ) {
    this.vx = vx
    this.reference = Math.max(2.4, Math.abs(vx))
    // Slip stiffness changes less than the peak force does in the rain.
    const mu = clamp(grip / 0.92, 0.26, 1.25)
    const stress = clamp(load / rest - 1, -1, 2.8)
    this.peak = load * grip * clamp(1 - 0.087 * stress, 0.74, 1.08)
    this.falloff = 0.145 + 0.055 * (1 - mu)
    this.peak *= 1 - this.sliding * this.falloff
    const shape = (0.46 + 0.54 * mu) * (1 + 0.055 * stress)
    this.scale = this.reference * 0.128 * shape
    // The casing takes a fraction of a revolution to take up cornering
    // force. Shorten the relaxation when parking to avoid steering chatter.
    const speed = Math.hypot(vx, vy)
    const lag = Math.exp((-DT * Math.max(5, speed)) / (front ? 0.318 : 0.243)) * ease((speed - 1) / 4)
    const side = load > 0 ? vy / this.reference : 0
    this.relax = side + (this.relax - side) * lag
    this.slipAngle = Math.atan(this.relax)
    this.lateral = -this.relax / ((front ? 0.172 : 0.129) * shape)
    this.pressure = brake
    // Lever travel and cable tension take time to build at the drums.
    this.cable = clamp(this.cable + DT * (handbrake ? 7 : -14))
    if (this.cable) this.pressure = Math.max(this.pressure, 2250 * this.cable * this.cable)
    else if (digital && brake > 0 && speed > 1.7) {
      // A binary pedal gets a driver easing off at the threshold. A
      // physical trigger still has the full range, including lock-up.
      const corner = Math.min(1, Math.abs(this.lateral))
      const reserve = Math.sqrt(1 - (front ? 0.55 : 0.81) * corner * corner)
      this.pressure = Math.min(brake, this.peak * reserve * (front ? 0.966 : 0.904))
    }
    this.pressure += load * resistance * clamp(Math.abs(vx) * 4)
    // Reaction opposing a stationary wheel, used for a static brake hold.
    const stopped = -vx / this.scale
    this.reaction = this.peak * stopped * gain(Math.sqrt(stopped * stopped + this.lateral * this.lateral))
  }

  /**
   * Predict the end-of-step tread speed for a particular drive torque.
   * The brake can stop the wheel but cannot wind it up in reverse. The
   * rubber's high longitudinal stiffness needs an implicit solve at low
   * speed. For a given lateral slip solve x + a*x*gain(hypot(x,y)) = b
   * on the positive half-line. The curve is monotone with slope >= 1.
   * Trial evaluations leave state intact until the differential converges.
   */
  predict(drive: number) {
    const free = this.tread + STEP * drive
    const residual = free - STEP * this.reaction
    const drag = STEP * this.pressure
    if (Math.abs(residual) <= drag) {
      this.x = -this.vx / this.scale
      return 0
    }
    const delta = (free - Math.sign(residual) * drag - this.vx) / this.scale
    const b = Math.abs(delta),
      a = (STEP * this.peak) / this.scale
    const y2 = this.lateral * this.lateral
    let x = Math.max(0, b - a)
    for (let i = 0; i < 7; i++) {
      const u = Math.sqrt(x * x + y2)
      const slope = u < 1 ? 2 - u - (x * x) / Math.max(u, 1e-8) : y2 / (u * u * u)
      const correction = (b - x * (1 + a * gain(u))) / (1 + a * slope)
      x += correction
      if (correction < 0.000002) break
    }
    this.x = Math.sign(delta) * x
    return this.vx + this.x * this.scale
  }

  finish(drive: number) {
    const old = this.tread
    this.tread = this.predict(drive)
    this.spin += (0.5 * (old + this.tread) * DT) / RADIUS
    if (!this.peak) {
      this.fx = this.fy = this.slipAngle = this.slipRatio = this.skid = this.sliding = this.relax = 0
      return
    }
    const u = Math.hypot(this.x, this.lateral)
    const force = this.peak * gain(u)
    this.fx = this.x * force
    this.fy = this.lateral * force
    this.slipRatio = (this.tread - this.vx) / Math.max(this.reference, Math.abs(this.tread))
    const beyond = Math.max(0, u - 1)
    const sliding = (beyond * beyond) / (2.5 + beyond * beyond)
    this.sliding += (sliding - this.sliding) * (sliding > this.sliding ? 0.43 : 0.26)
    const rub = Math.hypot(this.tread - this.vx, this.relax * this.reference)
    const level = ease((u - 0.56) / 1.25) * ease((rub - 0.19) / 0.94)
    this.skid += (level - this.skid) * (level > this.skid ? 0.36 : 0.16)
  }
}
