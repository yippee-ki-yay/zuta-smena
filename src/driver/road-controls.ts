import { toShop } from '../device'
import type { DriveInput } from '../physics'

/** Brief taps must survive a slow frame or the space between two physics ticks.
 * Inputs never debit a bottle. Only metered flow at the engine does that. */
export class RoadControls {
  // One pull is two flashes. The off intervals interrupt even automatic
  // dipped beams, without touching the light switch or the tail lights.
  private flashTime = Infinity
  private burstTime = 0
  private heldNitro = false
  flashing = false
  dark = false
  flashStarted = false

  reset() {
    this.flashTime = Infinity
    this.burstTime = 0
    this.heldNitro = this.flashing = this.dark = this.flashStarted = false
  }

  prepare(dt: number, input: DriveInput & { flash: boolean }, remaining: number, locked = false) {
    this.flashTime += dt
    this.flashStarted = false
    if (this.flashTime >= .8 - 1e-8) {
      // Keep fractional time on a held key, but start a fresh pair at zero.
      this.flashStarted = input.flash
      this.flashTime = !input.flash ? Infinity :
        this.flashTime < 1.6 ? Math.max(0, this.flashTime - .8) : 0
    }
    const phase = this.flashTime + 1e-8
    this.flashing = phase < .2 || (phase >= .4 && phase < .6)
    this.dark = !this.flashing && phase < .8

    const pressed = !!input.nitro && !this.heldNitro
    this.heldNitro = !!input.nitro
    const cut = locked || input.throttle < 0.05 || input.brake > 0.02 || input.handbrake
    this.burstTime = cut || !remaining ? 0 : pressed ? 0.55 : Math.max(0, this.burstTime - dt)
    input.nitro = !cut && remaining > 0 && (this.heldNitro || this.burstTime > 0)
    if (pressed && !locked) {
      if (!remaining) return 'Nitro empty · ' + toShop
      if (cut) return 'Accelerate to use nitro'
    }
  }
}
