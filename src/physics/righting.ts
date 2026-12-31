import { Vector3 } from 'three'
import { yugoChassis, type Contacts } from './contacts'
import { DT } from './powertrain'
import type { Chassis } from './types'

/** On the roof: within 60° of upside down. */
const ROOF = -0.5
/** Either side faces the road within 30°. Pitch alone cannot trigger this. */
const SIDE = Math.cos(Math.PI / 6)
/** Back within 45° of level, the springs do the rest. */
const LEVEL = Math.SQRT1_2
/** How long it lies still before it is set back on its wheels. */
export const LIE = 1.6
/** Wedged in: give up and let it settle before the next attempt. */
const PATIENCE = 4

/**
 * Rolls a car stuck on its roof or side back onto its wheels where it lies.
 * It turns about its own length in contact with the road, so it needs no
 * more room than a car rolling over does, and obstacles still push it aside.
 */
export class Righting {
  chassis: Readonly<Chassis> = yugoChassis
  overturned = false
  private still = 0
  /** Seconds into the roll, or negative while nothing is being done. */
  private elapsed = -1
  private over = false
  /** It has begun to turn the car, so it finishes the job from any angle. */
  private begun = false
  private readonly axis = new Vector3()
  private readonly velocity = new Vector3()

  reset() {
    this.over = this.overturned = this.begun = false
    this.still = 0
    this.elapsed = -1
  }

  /** A written-off car stays as it fell, until the next reset. */
  end() {
    this.reset()
    this.over = true
  }

  /** Before the solver runs. True while it is moving the car. */
  step(contacts: Contacts, centre: Vector3, height: number, normal: Vector3, up: Vector3, right: Vector3, forward: Vector3) {
    if (this.over) return false
    const { body } = contacts, upright = up.dot(normal), side = Math.abs(right.dot(normal))
    // A tumbling car passes through these angles too. Only lying there counts.
    if (upright > LEVEL) this.begun = false
    if (this.elapsed < 0) {
      const v = body.linvel(), w = body.angvel()
      // A car balanced on its side can still be slowly tipping back on its own.
      const onSide = side >= SIDE
      const resting = (upright < ROOF || onSide || this.begun) &&
        Math.hypot(v.x, v.y, v.z) < 0.8 &&
        Math.hypot(w.x, w.y, w.z) < (onSide && !this.begun ? 0.3 : 0.6)
      this.still = resting ? this.still + DT : 0
      this.overturned = resting || this.begun
      if (this.still < LIE) return false
      this.elapsed = this.still = 0
      this.begun = this.overturned = true
    }
    this.elapsed += DT
    const { axis, velocity, chassis } = this
    const angle = Math.acos(Math.min(1, Math.max(-1, upright)))
    if (angle < 0.05 || this.elapsed > PATIENCE) {
      this.elapsed = -1
      body.setLinvel(velocity.set(0, 0, 0), true)
      body.setAngvel(velocity, true)
      return true
    }
    // From the roof, roll sideways. End over end would take twice the room.
    axis.crossVectors(up, normal)
    if (upright < 0) axis.copy(forward).multiplyScalar(axis.dot(forward) < 0 ? -1 : 1)
    axis.normalize().multiplyScalar(Math.min(2.6, 0.3 + 4 * this.elapsed, 0.3 + 3 * angle))
    // The height at which the lowest corner of the car just touches the road.
    const com = contacts.centre.y, end = Math.abs(forward.dot(normal))
    const clear = end * Math.max(-chassis.front, chassis.back) + Math.max(
      side * chassis.half + com * upright,
      side * chassis.half - (chassis.belt - com) * upright,
      side * (chassis.half - 0.125) - (chassis.roof - com) * upright)
    const lift = Math.min(2, Math.max(-2, (height + clear - centre.y) * 10))
    const v = body.linvel()
    body.resetForces(true)
    body.resetTorques(true)
    body.setLinvel(velocity.set(v.x * 0.95, lift, v.z * 0.95), true)
    body.setAngvel(axis, true)
    return true
  }
}
