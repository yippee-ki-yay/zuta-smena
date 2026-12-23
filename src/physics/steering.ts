import { clamp, DT, FRONT_WEIGHT, HALF_BASE } from './powertrain'
import type { DriveInput } from './types'

// Road-wheel angle of the centreline bicycle model. The inner and outer
// wheels get their separate Ackermann angles at the suspension uprights.
export const PARK_LOCK = 0.526
// Leave the whole rack available while parking, in either direction. Blend
// in the speed-sensitive limit continuously as we leave walking pace.
export function steeringLock(speed: number) {
  const u = clamp((Math.abs(speed) - 1.8) / 6)
  const blend = u * u * (3 - 2 * u)
  return 0.029 + (PARK_LOCK - 0.029) / (1 + 0.0177 * speed * speed * blend)
}

/**
 * The steering column is driven at 120 Hz. The first part of a key press is
 * for positioning within a lane. A continuous press still reaches the stop.
 * The driver can use more of the rack to catch the tail in a slide.
 */
export class Steering {
  angle = 0
  private axis = 0

  reset() {
    this.angle = this.axis = 0
  }

  step(input: DriveInput, forward: number, side: number, yaw: number) {
    const speed = Math.abs(forward)
    const lock = steeringLock(Math.hypot(forward, side))
    const command = clamp(input.steer, -1, 1)
    // The centre of mass naturally moves sideways in a tight turn. Only
    // offer opposite lock if the back contact patches are also sliding.
    const frontSide = side + yaw * (1 - FRONT_WEIGHT) * 2 * HALF_BASE
    const rearSide = side - yaw * FRONT_WEIGHT * 2 * HALF_BASE
    const reference = Math.max(forward, 4)
    const sliding = Math.atan2(side, reference)
    const caster = Math.atan2(frontSide, reference)
    const rear = Math.atan2(rearSide, reference)
    const skid = Math.min(Math.abs(sliding), rear * Math.sign(side))
    const slipping = clamp((forward - 3) / 3) * clamp((skid - 0.055) / 0.1)
    const catchAngle = command * sliding > 0 ? slipping * Math.min(PARK_LOCK, Math.abs(caster)) : 0
    const fast = clamp((speed - 1) / 14)
    // Reverse across centre faster than winding on in the same direction.
    if (input.digitalSteer) {
      const reversal = this.axis * command < 0
      const slew = !command ? 7.2 : reversal ? 6.9 : 3.42 - 0.92 * fast + 4.8 * catchAngle
      this.axis += clamp(command - this.axis, -slew * DT, slew * DT)
    } else this.axis = command
    const u = this.axis
    const shaped = input.digitalSteer ? u * (1 - (0.24 + 0.42 * fast) * (1 - Math.abs(u))) : u
    // Trail steers the fronts towards their direction of travel when the
    // driver loosens their grip. Opposite lock follows a sliding rear axle.
    const sign = Math.sign(sliding)
    const catchUp = 0.275 * Math.max(0, yaw * sign)
    const trail = Math.sign(caster) * Math.min(Math.abs(caster), Math.max(0, Math.abs(sliding) - catchUp))
    const following = slipping * (command * sliding > 0 ? 1 : 0.83 * (1 - Math.abs(shaped)))
    const target = clamp(shaped * lock + trail * following, -PARK_LOCK, PARK_LOCK)
    const unwind = target * this.angle <= 0 || Math.abs(target) < Math.abs(this.angle)
    const rate = Math.max(unwind ? Math.max(0.96, lock * 5.7) : Math.max(0.51, lock * 3.65), slipping * 2.4)
    const response = input.digitalSteer ? 23 : unwind ? 19 : 16.5
    this.angle += clamp((target - this.angle) * (1 - Math.exp(-DT * response)), -rate * DT, rate * DT)
    if (!target && Math.abs(this.angle) < 1e-6) this.angle = 0
  }
}
