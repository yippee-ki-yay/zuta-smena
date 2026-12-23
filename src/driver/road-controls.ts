import type { DriveInput } from '../physics'

/** Brief taps must survive a slow frame or the space between two physics ticks.
 * Inputs never debit a bottle. Only metered flow at the engine does that. */
export class RoadControls {
  private flashTime = 0
  private burstTime = 0
  private heldBeam = false
  private heldNitro = false
  flashing = false
  flashStarted = false

  reset() {
    this.flashTime = this.burstTime = 0
    this.heldBeam = this.heldNitro = this.flashing = this.flashStarted = false
  }

  prepare(dt: number, input: DriveInput & { flash: boolean }, remaining: number, locked = false) {
    this.flashStarted = input.flash && !this.heldBeam
    this.heldBeam = input.flash
    this.flashTime = this.flashStarted ? 0.38 : Math.max(0, this.flashTime - dt)
    this.flashing = this.heldBeam || this.flashTime > 0

    const pressed = !!input.nitro && !this.heldNitro
    this.heldNitro = !!input.nitro
    const cut = locked || input.throttle < 0.05 || input.brake > 0.02 || input.handbrake
    this.burstTime = cut || !remaining ? 0 : pressed ? 0.55 : Math.max(0, this.burstTime - dt)
    input.nitro = !cut && remaining > 0 && (this.heldNitro || this.burstTime > 0)
    if (pressed && !locked) {
      if (!remaining) return 'Nitro empty · Open the map to refill'
      if (cut) return 'Accelerate to use nitro'
    }
  }
}
