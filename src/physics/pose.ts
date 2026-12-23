import { Quaternion, Vector3 } from 'three'
import { clamp } from './powertrain'
import type { VehicleState } from './types'

/**
 * Present the two most recent 120 Hz poses at the display's cadence. Keeping
 * the camera and wheels on the same timeline avoids repeated frames on a
 * fast monitor and alternating short/long steps when the GPU is busy.
 * No prediction through walls. Simulation consumers always get the latest
 * committed state, including the current gear, forces and impact events.
 */
export class DisplayPose {
  private readonly p = new Vector3()
  private readonly q = new Quaternion()
  private readonly lastTravel = new Float64Array(4)
  private readonly lastRoll = new Float64Array(4)
  private readonly orientation = new Quaternion()
  private readonly travel = [0, 0, 0, 0]
  private readonly roll = [0, 0, 0, 0]
  private readonly result = {} as VehicleState
  private steer = 0
  private ready = false

  reset() {
    this.ready = false
  }

  capture(state: VehicleState, origin: Vector3, p: Vector3, q: Quaternion, steer: number) {
    this.p.copy(origin).add(p)
    this.q.copy(q)
    this.steer = steer
    for (let i = 0; i < 4; i++) {
      this.lastTravel[i] = state.travel[i]
      this.lastRoll[i] = state.wheelRoll[i]
    }
    this.ready = true
  }

  sample(state: VehicleState, phase: number) {
    if (!this.ready) return state
    const a = clamp(phase)
    const pose = Object.assign(this.result, state)
    pose.x = this.p.x + a * (state.x - this.p.x)
    pose.y = this.p.y + a * (state.y - this.p.y)
    pose.z = this.p.z + a * (state.z - this.p.z)
    const q = this.orientation.slerpQuaternions(this.q, state.quaternion, a)
    pose.quaternion = q
    pose.heading = Math.atan2(-2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y))
    pose.steer = this.steer + a * (state.steer - this.steer)
    pose.travel = this.travel
    pose.wheelRoll = this.roll
    pose.roll = 0
    for (let i = 0; i < 4; i++) {
      this.travel[i] = this.lastTravel[i] + a * (state.travel[i] - this.lastTravel[i])
      this.roll[i] = this.lastRoll[i] + a * (state.wheelRoll[i] - this.lastRoll[i])
      pose.roll += 0.25 * this.roll[i]
    }
    return pose
  }
}
