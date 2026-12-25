import { Quaternion, Vector3, MathUtils } from 'three'
const { clamp, smoothstep } = MathUtils
export const upperArm = 0.292,
  forearm = 0.264
const softPlus = (x: number, width: number) => (x < -width ? 0 : x > width ? x : (x + width) ** 2 / (4 * width))
const v = () => new Vector3()

/** Shoulder and elbow in car space. The rim, buttons and knobs constrain
 * the palm. Pick an elbow on the intersection circle of the two bones,
 * allowing the shoulder girdle to travel for a long reach. */
export class ArmJoint {
  private axis = v()
  private down = v()
  private side = v()
  private guide = v()
  private anchor = v().set(0, 0, -1)
  private end = v()
  private thumb = v()
  private centre = v()
  private aim = v()
  private slope = v()
  private base = v()
  private upper = v()
  private pivot = v()
  private front = v()
  private bend = new Quaternion()
  private follow = v()
  private prior = v()
  private lag = v()
  private seeded = false
  settled = true
  reset() {
    this.seeded = false
  }
  draw = 0
  flick = 0
  solve(sign: number, wrist: Vector3, q: Quaternion, shoulder: Vector3, elbow: Vector3, dt = 0) {
    const { axis, down, side, guide, thumb, end, centre, aim, slope, base, upper, pivot, front } = this
    const draw = this.draw,
      flick = this.flick,
      smoking = draw + flick
    end.set(0, 0, -1).applyQuaternion(q)
    thumb.set(0, 1, 0).applyQuaternion(q)
    base.set(-0.344 + sign * 0.176, 0.907, 0.164)
    shoulder.copy(base)
    // Retract the shoulder as the hand nears the face. For a low,
    // outstretched reach the shoulder drops and comes forward with it.
    const short = 1 - smoothstep(wrist.distanceTo(base), 0.1, 0.294)
    const low = smoothstep(0.775 - wrist.y, 0, 0.31)
    shoulder.z += short * 0.072 - 0.035 * low
    shoulder.y += short * 0.018 - 0.043 * low
    const span = axis.subVectors(wrist, shoulder).length()
    axis.normalize()
    const reach = softPlus(span - 0.537, 0.024) - softPlus(0.185 - span, 0.022)
    shoulder.addScaledVector(axis, reach)
    const d = span - reach
    const along = 0.5 * (d + (upperArm * upperArm - forearm * forearm) / d)
    const sag = Math.sqrt(Math.max(0, upperArm * upperArm - along * along))
    centre.copy(shoulder).addScaledVector(axis, along)
    // Transport an elbow-down reference from a forward reach. Projecting
    // a fixed point onto the reach plane is singular when reaching down
    // for the parking brake and can flip an elbow through the torso.
    down
      .set(sign * 0.238, -1, 0)
      .normalize()
      .applyQuaternion(this.bend.setFromUnitVectors(this.anchor, axis))
    const press = sign < 0 ? (1 - smoking) * smoothstep(end.x, 0.53, 0.93) : 0
    if (press > 0) {
      down.x -= press * 0.77
      down.y += press * 0.35
    }
    if (smoking > 0) {
      guide.set(-draw * 0.596 - flick * 0.617, draw * 0.78 + flick * 0.683, -draw * 0.08 + flick * 0.081)
      guide.addScaledVector(centre, -smoking)
      down.multiplyScalar(1 - smoking).addScaledVector(guide, 4.1)
    }
    down.projectOnPlane(axis).normalize()
    side.crossVectors(axis, down).normalize()
    const amount = sag / forearm,
      axial = (d - along) / forearm
    // The elbow can only sweep around the reach axis. Deviation across the
    // wrist costs more than flexion, so the elbow leads the thumb turn.
    let phi = 0
    const stiffness = 1.2 + smoking * 3.8
    for (let i = 0; i < 3; i++) {
      const x = Math.cos(phi),
        y = Math.sin(phi)
      aim
        .copy(axis)
        .multiplyScalar(axial)
        .addScaledVector(down, -amount * x)
        .addScaledVector(side, -amount * y)
      slope
        .copy(down)
        .multiplyScalar(amount * y)
        .addScaledVector(side, -amount * x)
      const dev = aim.dot(thumb),
        dv = slope.dot(thumb)
      const error = phi * stiffness + 2.1 * dev * dv - 0.73 * slope.dot(end)
      const jac = stiffness + 2.1 * dv * dv + 0.73 * amount * amount
      phi = clamp(phi - error / jac, -0.6, 0.6)
    }
    elbow
      .copy(centre)
      .addScaledVector(down, sag * Math.cos(phi))
      .addScaledVector(side, sag * Math.sin(phi))
    // A small shoulder roll finishes the reach when a long forearm would
    // otherwise force the palm sideways. Reconstruct both bones to length.
    front.subVectors(wrist, elbow).normalize()
    const angle = Math.acos(clamp(end.dot(front), -1, 1))
    const turn = clamp(softPlus(angle - 0.32, 0.18) * 0.6, 0, 0.42) * (1 - 0.85 * smoking)
    if (turn > 0) {
      pivot.crossVectors(front, end).normalize()
      front.applyQuaternion(this.bend.setFromAxisAngle(pivot, turn))
      elbow.copy(wrist).addScaledVector(front, -forearm)
    }
    // Small, time-based elbow follow-through. Integrate a linearly moving
    // target between samples so a fast reversal feels the same at 30 and
    // 120 Hz. Only the tangential component is free. Restore the bone
    // length before applying hard clearances around the cabin.
    this.settled = true
    if (this.seeded && dt > 0 && this.prior.distanceToSquared(elbow) < 0.18 ** 2) {
      const tau = 0.021,
        e = Math.exp(-dt / tau),
        mix = (tau / dt) * (1 - e)
      this.lag.subVectors(this.follow, this.prior).multiplyScalar(e)
      this.lag.addScaledVector(this.prior, mix).addScaledVector(elbow, -mix)
      const error = this.lag.length()
      if (error > 0.000012) {
        this.lag.multiplyScalar((0.022 * Math.tanh(error / 0.022)) / error)
        this.settled = false
      } else this.lag.set(0, 0, 0)
    } else this.lag.set(0, 0, 0)
    this.prior.copy(elbow)
    this.seeded = true
    this.follow.copy(elbow).add(this.lag)
    if (!this.settled) elbow.subVectors(this.follow, wrist).setLength(forearm).add(wrist)
    // The inner door trim limits lateral travel. The right elbow leads
    // the reach to the low radio controls, outside the right trouser leg.
    const leftLimit = -0.618
    const rightLimit = -0.2 + 0.108 * low
    const x =
      sign < 0 ? elbow.x + softPlus(leftLimit - elbow.x, 0.016) : elbow.x + softPlus(rightLimit - elbow.x, 0.025)
    if (Math.abs(x - elbow.x) > 1e-7) {
      const armX = x - wrist.x
      pivot.subVectors(elbow, wrist)
      pivot.x = 0
      pivot.setLength(Math.sqrt(Math.max(0.0001, forearm * forearm - armX * armX)))
      pivot.x = armX
      elbow.copy(wrist).add(pivot)
    }
    if (sign < 0) {
      // Keep the forearm low, out of the driver's view of the road and
      // the door mirror, when reaching across the horn.
      const near = (1 - smoothstep(elbow.z, -0.035, 0.061)) * (1 - smoothstep(elbow.x, -0.543, -0.459))
      const cap = 0.757 - 0.024 * smoothstep(wrist.y, 0.84, 0.903)
      const dy = elbow.y - near * softPlus(elbow.y - cap, 0.021) - wrist.y
      const dx = elbow.x - wrist.x
      if (near > 0 && elbow.y > cap - 0.021) {
        elbow.y = wrist.y + dy
        elbow.z = wrist.z + Math.sqrt(Math.max(0.0001, forearm ** 2 - dx ** 2 - dy ** 2))
      }
    } else {
      // A hand lifted off the top of the rim passes below the phone. Keep
      // the forearm under its corner. Taps come from nearer the driver.
      const near =
        smoothstep(wrist.y, 0.835, 0.872) *
        smoothstep(wrist.z, -0.272, -0.238) *
        (1 - smoothstep(wrist.z, -0.19, -0.13))
      const drop = near * softPlus(elbow.y - 0.76, 0.012)
      if (drop > 0) {
        const dy = elbow.y - drop - wrist.y
        const dx = elbow.x - wrist.x
        elbow.y = wrist.y + dy
        elbow.z = wrist.z + Math.sqrt(Math.max(0.0001, forearm ** 2 - dx ** 2 - dy ** 2))
      }
    }
    upper.subVectors(shoulder, elbow).setLength(upperArm)
    shoulder.copy(elbow).add(upper)
  }
}
