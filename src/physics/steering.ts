import { clamp, DT, FRONT_WEIGHT, HALF_BASE } from './powertrain'
import type { Drift } from './drift'
import type { DriveInput } from './types'

// Road-wheel angle of the centreline bicycle model. The inner and outer
// wheels get their separate Ackermann angles at the suspension uprights.
export const PARK_LOCK = 0.526
// Leave the whole rack available while parking, in either direction. Blend
// in the speed-sensitive limit continuously from a brisk jog up to about
// 35 km/h. A junction taken at 20 km/h still has grip in hand, so the
// driver keeps most of the lock there instead of running wide.
export function steeringLock(speed: number) {
  const u = clamp((Math.abs(speed) - 3.2) / 6.4)
  const blend = u * u * (3 - 2 * u)
  return 0.029 + (PARK_LOCK - 0.029) / (1 + 0.0177 * speed * speed * blend)
}

/** A longer car needs more lock to get round the same corner. */
export const lockFor = (wheelbase: number) => (wheelbase / (2 * HALF_BASE)) ** 0.75

/**
 * The steering column is driven at 120 Hz. The first part of a key press is
 * for positioning within a lane. A continuous press reaches the stop in
 * about a fifth of a second, so the nose turns in as the key goes down.
 * The driver can use more of the rack to catch the tail in a slide.
 */
export class Steering {
  angle = 0
  /** Lock and quickness of the rack, against the stock car. */
  gain = 1
  /** More lock for a longer wheelbase, and the wheelbase itself. */
  reach = 1
  base = 2 * HALF_BASE
  private axis = 0
  private jolt = 0
  private push = 0

  reset() {
    this.angle = this.axis = this.jolt = this.push = 0
  }

  /** Something knocked the front wheels aside, by this many radians to the right. */
  kick(angle: number) {
    this.push = clamp(this.push + angle, -0.06, 0.06)
  }

  step(input: DriveInput, forward: number, side: number, yaw: number, drift?: Drift) {
    // The driver works against the wheel as it was before a knock.
    this.angle -= this.jolt
    const speed = Math.abs(forward)
    const stop = PARK_LOCK * this.reach
    const lock = Math.min(stop, steeringLock(Math.hypot(forward, side)) * this.gain * this.reach)
    const command = clamp(input.steer, -1, 1)
    // The centre of mass naturally moves sideways in a tight turn. Only
    // offer opposite lock if the back contact patches are also sliding.
    const frontSide = side + yaw * (1 - FRONT_WEIGHT) * this.base
    const rearSide = side - yaw * FRONT_WEIGHT * this.base
    const reference = Math.max(forward, 4)
    const sliding = Math.atan2(side, reference)
    const caster = Math.atan2(frontSide, reference)
    const rear = Math.atan2(rearSide, reference)
    const skid = Math.min(Math.abs(sliding), rear * Math.sign(side))
    const slipping = clamp((forward - 3) / 3) * clamp((skid - 0.055) / 0.1)
    const catchAngle = command * sliding > 0 ? slipping * Math.min(stop, Math.abs(caster)) : 0
    const fast = clamp((speed - 1) / 14)
    // Reverse across centre faster than winding on in the same direction.
    if (input.digitalSteer) {
      const reversal = this.axis * command < 0
      const slew = !command ? 9.5 : reversal ? 11 : 5.4 - 1.5 * fast + 4.8 * catchAngle
      this.axis += clamp(command - this.axis, -slew * DT, slew * DT)
    } else this.axis = command
    const u = this.axis
    const shaped = input.digitalSteer ? u * (1 - (0.18 + 0.34 * fast) * (1 - Math.abs(u))) : u
    // Trail steers the fronts towards their direction of travel when the
    // driver loosens their grip. Opposite lock follows a sliding rear axle.
    const sign = Math.sign(sliding)
    const catchUp = 0.275 * Math.max(0, yaw * sign)
    const trail = Math.sign(caster) * Math.min(Math.abs(caster), Math.max(0, Math.abs(sliding) - catchUp))
    const following = slipping * (command * sliding > 0 ? 1 : 0.83 * (1 - Math.abs(shaped)))
    let target = clamp(shaped * lock + trail * following, -stop, stop)
    if (drift?.hold) target += (clamp(caster + drift.bite, -stop, stop) - target) * drift.hold
    const unwind = target * this.angle <= 0 || Math.abs(target) < Math.abs(this.angle)
    // Keys have no travel of their own, so the driver's hands move faster
    // for them than they follow a stick that is already being eased over.
    const keys = input.digitalSteer
    const rate = Math.max(
      unwind ? Math.max(0.96, lock * (keys ? 7.5 : 5.7)) : Math.max(keys ? 0.9 : 0.51, Math.min(lock * (keys ? 5.6 : 3.65), 1.92)),
      slipping * 2.4,
      drift ? drift.hold * 4 : 0
    ) * this.gain
    const response = keys ? 30 : unwind ? 19 : 16.5
    this.angle += clamp((target - this.angle) * (1 - Math.exp(-DT * response)), -rate * DT, rate * DT)
    if (!target && Math.abs(this.angle) < 1e-6) this.angle = 0
    if (input.directSteer) this.angle = command * stop
    // A knock arrives over a few hundredths of a second and is held off again
    // in about a fifth.
    this.push *= Math.exp(-DT * 9)
    this.jolt += (this.push - this.jolt) * (1 - Math.exp(-DT * 45))
    if (Math.abs(this.push) + Math.abs(this.jolt) < 1e-5) this.push = this.jolt = 0
    const turned = clamp(this.angle + this.jolt, -stop, stop)
    this.jolt = turned - this.angle
    this.angle = turned
  }
}
