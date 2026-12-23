import * as T from 'three'
import type { YugoState } from '../yugo'

type Button = 'lights' | 'hazards' | 'turn'
type Bulb = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
export type Blinker = -1 | 0 | 1 | 2
const { smoothstep: smooth, clamp, damp } = T.MathUtils

/** Mechanical controls with separate pivots in the Blender export.
 * Direction is -1 left, 1 right, 2 both sides, 0 off. */
export class Switchgear {
  signal: Blinker = 0
  lit = false
  highBeam = false
  which: Button = 'turn'
  reach = 0
  brake = 0
  start = 0
  private elapsed = 30
  private button: Button = 'turn'
  private pending?: Button
  private stroke = 0
  private contact = 0
  private leading = false
  reachSide = 0
  get operating() {
    return !!this.pending || this.stroke > 0 || this.keyTime >= 0
  }
  private lamps: Bulb[]
  private stalk: T.Object3D
  private turned = false
  private clock = 0
  private side = 0
  private lights: T.Object3D
  private warning: Bulb
  private key: T.Object3D
  private keyTime = -1
  private ratchet: T.Object3D
  private brakeHold = 0
  private dip = false
  constructor(root: T.Group) {
    const node = (name: string) => root.getObjectByName(name) as Bulb
    this.lamps = ['SignalL', 'SignalR', 'ArrowL', 'ArrowR'].map(node)
    for (let j = 0; j < this.lamps.length; j++) {
      const b = this.lamps[j]
      b.material.emissive.setHex(j < 2 ? 0xff6400 : 0x56ff78)
      b.material.emissiveIntensity = 0
      if (j > 1) b.castShadow = false
    }
    this.stalk = node('Stalk')
    this.lights = node('Dipper')
    this.warning = node('Hazard')
    this.warning.material.emissive.setHex(0xe5200d)
    this.warning.material.emissiveIntensity = 0
    this.key = node('Key')
    this.ratchet = node('Handbrake')
  }
  private press(button: Button) {
    this.pending = this.button = button
    this.elapsed = 0
  }
  select(dir: Blinker) {
    this.signal = this.signal === dir ? 0 : dir
    this.turned = false
    this.side = this.signal === 2 ? 0 : this.signal
    this.clock = 0
    this.lit = false
    this.press(dir === 2 ? 'hazards' : 'turn')
  }
  flash() {
    this.press('turn')
  }
  dipper(on: boolean) {
    this.dip = on
    this.press('lights')
  }
  ignition() {
    if (this.keyTime < 0) this.keyTime = 0
  }
  reset() {
    this.signal = 0
    this.side = this.reach = this.start = this.brake = this.brakeHold = this.clock = 0
    this.pending = undefined
    this.stroke = this.contact = 0
    this.leading = false
    this.elapsed = 30
    this.keyTime = -1
    this.highBeam = this.lit = this.turned = false
    this.stalk.rotation.y = this.stalk.rotation.z = 0
    this.ratchet.rotation.x = 0
  }
  brakeHandle(out: T.Vector3) {
    return out.set(0, 0.054, -0.189).applyQuaternion(this.ratchet.quaternion).add(this.ratchet.position)
  }
  // A second button press or a honk can arrive at any point in a
  // reach. Finish drawing the hand back before picking a new target.
  // The indicators still respond immediately to the player's input.
  private advanceHand(dt: number, hold: boolean) {
    if (this.pending && !hold && !this.stroke) {
      this.which = this.pending
      this.pending = undefined
      this.reachSide = this.side
      this.contact = 0
      this.leading = true
    }
    const duration = this.which === 'turn' ? 0.278 : 0.298
    if (hold || this.pending) this.leading = false
    if (this.leading) {
      this.stroke = Math.min(1, this.stroke + dt / duration)
      if (this.stroke === 1) this.contact += dt
      if (this.contact >= 0.076) this.leading = false
    } else {
      this.stroke = Math.max(0, this.stroke - dt / (hold || this.pending ? 0.254 : duration + 0.116))
    }
    this.reach = smooth(this.stroke, 0, 1)
  }
  update(s: YugoState, dt: number, holdReach = false, holdKey = false) {
    if (this.signal !== 2 && this.signal !== 0) {
      if (s.steer * this.signal > 0.132 && Math.abs(s.speed) > 1.25) this.turned = true
      if (this.turned && s.steer * this.signal < 0.045) {
        this.signal = 0
        this.side = 0
        this.turned = false
      }
    }
    this.elapsed += dt
    const t = this.elapsed
    const arm = this.button === 'turn'
    const press = arm ? 0.114 : 0.257
    const clicked = t > press
    this.advanceHand(dt, holdReach)
    this.highBeam = !!s.highBeam
    this.stalk.rotation.y = damp(this.stalk.rotation.y, s.highBeam ? 0.115 : 0, 26, dt)
    if (clicked || !arm) this.stalk.rotation.z = damp(this.stalk.rotation.z, -this.side * 0.155, 33, dt)
    if (this.button !== 'lights' || clicked)
      this.lights.rotation.x = damp(this.lights.rotation.x, this.dip ? 0.312 : 0, 34, dt)
    this.warning.rotation.x = 0.32 * (this.which === 'hazards' && clicked ? this.reach : 0)
    if (this.signal !== 0 && clicked) this.clock += dt
    this.lit = !!this.signal && this.clock > 0 && this.clock % 0.723 < 0.356
    this.warning.material.emissiveIntensity = this.lit && this.signal === 2 ? 0.42 : 0
    for (let i = 0; i < 4; i++) {
      const on = this.lit && (this.signal === 2 || this.signal === (i % 2 ? 1 : -1))
      this.lamps[i].material.emissiveIntensity = on ? (i > 1 ? 1.74 : 2.62) : 0
    }
    if (s.handbrake) this.brakeHold = 0.31
    else this.brakeHold = Math.max(0, this.brakeHold - dt)
    this.brake = clamp(this.brake + (this.brakeHold > 0 ? 3.58 : -3.19) * dt, 0, 1)
    const pull = smooth(this.brake, 0.618, 1)
    this.ratchet.rotation.x = 0.336 * pull
    if (this.keyTime >= 0 && !(this.keyTime === 0 && holdKey)) {
      const t = (this.keyTime += dt)
      this.start = smooth(t, 0, 0.294) * (1 - smooth(t, 0.54, 0.892))
      this.key.rotation.x = 0.762 * smooth(t, 0.247, 0.384) * (1 - smooth(t, 0.48, 0.59))
      if (t > 0.9) this.keyTime = -1
    }
  }
}
