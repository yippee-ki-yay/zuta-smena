import type { VehicleState } from '../physics'
import { clamp, FRONT_WEIGHT, GRAVITY, MASS } from '../physics/powertrain'

type Motor = Pick<GamepadHapticActuator, 'playEffect' | 'reset'>
type Cues = Pick<
  VehicleState,
  'wheelLoad' | 'wheelSurfaces' | 'skids' | 'speed' | 'sideSpeed' | 'impacts' | 'shifting' | 'gear'
>

/** Short pulses on an actively used controller. No polling or timers are
 * left running when gameplay pauses or the controller disconnects. */
export class ControllerFeedback {
  private motor?: Motor
  private failed?: Motor
  private active = 0
  private cooling = 0
  private previous = new Float32Array(4)
  private shifted = false
  private strong = 0
  private weak = 0
  private ready = false

  reset() {
    if (this.motor && this.active > 0) {
      try {
        void this.motor.reset().catch(() => {})
      } catch {
        /* Already disconnected. */
      }
    }
    this.motor = undefined
    this.ready = false
    this.active = this.cooling = this.strong = this.weak = 0
  }

  step(dt: number, s: Cues, motor?: Motor) {
    if (motor !== this.motor) this.reset()
    if (!motor || this.failed === motor || !motor.playEffect || dt <= 0) return
    this.motor = motor
    this.active -= dt
    this.cooling -= dt
    const motion = clamp((Math.hypot(s.speed, s.sideSpeed) - 0.6) / 4)
    let hit = 0,
      bump = 0,
      front = 0,
      rear = 0,
      grit = 0
    for (const impact of s.impacts) hit = Math.max(hit, impact.energy)
    for (let i = 0; i < 4; i++) {
      const nominal = 0.5 * MASS * GRAVITY * (i < 2 ? FRONT_WEIGHT : 1 - FRONT_WEIGHT)
      const load = s.wheelLoad[i] / nominal
      if (this.ready && load > 0) {
        // Rapid compression is a kerb or a landing. Slow brake dive is quiet.
        const rise = (load - this.previous[i]) / Math.max(1 / 120, dt)
        bump = Math.max(bump, clamp((rise - 10) / 65))
      }
      this.previous[i] = load
      if (load <= 0) continue
      const slide = clamp((s.skids[i] - 0.1) / 0.9) * clamp(Math.sqrt(load))
      if (i < 2) front = Math.max(front, slide)
      else rear = Math.max(rear, slide)
      if (s.wheelSurfaces[i] === 'grass') grit += 0.018 * motion
    }
    const engage = this.ready && this.shifted && !s.shifting && s.gear !== 0
    this.ready = true
    this.shifted = s.shifting
    // The heavy motor carries impacts, shifts and rear breakaway. The
    // lighter motor gives early feedback on front grip and rough ground.
    this.strong = Math.max(
      this.strong,
      0.77 * Math.sqrt(hit),
      bump * 0.31,
      rear * 0.18,
      engage ? 0.14 * motion : 0
    )
    this.weak = Math.max(this.weak, 0.48 * Math.sqrt(hit), bump * 0.21, front * 0.26, grit)
    if (this.cooling > 0 && hit <= 0.05) return
    if (Math.max(this.strong, this.weak) < 0.025) {
      this.strong = this.weak = 0
      return
    }
    const duration = hit > 0.05 ? 110 : 68
    this.active = duration * 0.001
    this.cooling = this.active - 0.008
    try {
      void motor
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration,
          strongMagnitude: clamp(this.strong),
          weakMagnitude: clamp(this.weak),
        })
        .catch(() => {
          this.failed = motor
        })
    } catch {
      this.failed = motor
    }
    this.strong = this.weak = 0
  }
}
