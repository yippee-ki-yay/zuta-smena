import { clamp, DT } from './powertrain'
import type { DriveInput } from './types'

/** Slide held with the wheel right over, in radians between the nose and the way the car travels. */
const ANGLE = 0.7
/** Slip angle at which the front tyres pull hardest. More only scrubs. */
const BITE = 0.2

/**
 * A key can only pull the handbrake all the way, which spins the car within
 * a second. This driver works the lever and the wheel like a rally driver
 * instead: lock the rear axle to break it loose, let it roll while it slides,
 * and hold the slide on the front wheels. The tyres still do all the work.
 */
export class Drift {
  /** Travel of the handbrake lever, 0 to 1. */
  lever = 0
  /** Share of the steering taken over, 0 to 1. */
  hold = 0
  /** Front wheel angle away from their direction of travel, positive to the right. */
  bite = 0
  private last = 0

  reset() {
    this.lever = this.hold = this.bite = this.last = 0
  }

  step(input: DriveInput, forward: number, side: number) {
    const slide = Math.atan2(side, Math.max(forward, 3))
    const swing = clamp((slide - this.last) / DT, -4, 4)
    this.last = slide
    this.lever = +input.handbrake
    this.hold = 0
    // With the footbrake down as well, the lever is all the player's. That
    // still turns the car around on the spot.
    if (!input.handbrake || !input.drift || input.brake > 0.05) return
    const pace = clamp((forward - 3) / 3)
    if (!pace) return
    const steer = clamp(input.steer, -1, 1)
    // Turning right, the tail goes out to the left and the car slides left.
    const wanted = -ANGLE * steer
    const room = steer ? Math.abs(wanted) - slide * Math.sign(wanted) : -Math.abs(slide)
    const ease = clamp((room + 0.4 * (1 - Math.abs(steer))) / 0.4)
    this.lever = 1 - pace * (1 - ease)
    this.hold = pace * clamp((Math.abs(slide) - 0.06) / 0.12)
    this.bite = clamp(1.1 * (slide - wanted) + 0.5 * swing, -BITE, BITE)
  }
}
