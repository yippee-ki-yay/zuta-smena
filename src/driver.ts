import * as T from 'three'
import type { YugoState } from './yugo'
import type { Switchgear } from './driver/switchgear'
import { Wristwatch } from './driver/watch'
import type { ConsoleLamp } from './driver/interior'
import { dressDriver } from './driver/coachwork'
import { Smoking } from './driver/smoking'
import { Exhale } from './driver/exhale'
import { DriverPosture } from './driver/posture'
import { poseSmoke } from './driver/drag-poses'
import { Cigarette } from './driver/cigarette'
import { Arm, skin, DriverLight, type DriverAssets } from './driver/anatomy'

const { clamp, smoothstep: blend, lerp } = T.MathUtils
const x = new T.Vector3(1, 0, 0)
const y = new T.Vector3(0, 1, 0)
const z = new T.Vector3(0, 0, 1)
const keyGrip = new T.Quaternion().setFromEuler(new T.Euler(-0.195, 0.615, 0.538, 'YXZ'))
// Rotation of the relaxed left hand in car space. Aim the two long
// fingers at the top of the pad. The wrist stays behind the knuckles.
const hornAim = new T.Quaternion().setFromEuler(new T.Euler(0.215, -0.132, -1.105, 'YXZ'))
const rake = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.488)
const centre = new T.Vector3(-0.344, 0.735, -0.299)
const rest = 0.482
// Ramp angular velocity in and out without a high mid-stroke peak.
const sweep = (t: number) => {
  const a = 0.155
  const k = 1 / (1 - a)
  return t < a ? (t * t * k) / (2 * a) : t > 1 - a ? 1 - ((1 - t) ** 2 * k) / (2 * a) : (t - a * 0.5) * k
}
// Where the lever stands in a gear. Up to six gears share the gates of an H.
// With more than that it only picks reverse, neutral or drive.
const bank = (g: number, gears = 4) =>
  g === 0 || gears > 6 ? 0 : g === -1 ? (gears === 6 ? 0.4 : -0.32) : g < 3 ? 0.21 : g < 5 ? -0.045 : -0.28
const fore = (g: number, gears = 4) =>
  gears > 6 ? (g < 0 ? -0.2 : g === 0 ? -0.06 : 0.16)
  : g === 0 ? 0 : g === 1 || g === 3 || g === 5 || (g < 0 && gears === 6) ? -0.265 : 0.25

export type RadioGesture = 'power' | 'tune' | 'volume'
type Action = RadioGesture | 'shift'
type Target = { action: Action; value: number }

export class Limb {
  arm: Arm
  hand: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  private wrist = new T.Vector3()
  private centre = new T.Vector3()
  private lift = new T.Vector3()
  private rotation = new T.Quaternion()
  private guiding = 0
  private grip = rest
  private regrip = -1
  private spin = 0
  private free = 0
  private lifted = 0
  private start = rest
  private end = rest
  constructor(
    readonly sign: number,
    root: T.Group,
    { geometry, forearms }: DriverAssets,
    material: T.MeshStandardMaterial,
    light: DriverLight
  ) {
    this.hand = new T.Mesh(geometry, material)
    this.arm = new Arm(sign, this.hand, forearms, light)
    this.hand.name = sign > 0 ? 'Right hand' : 'Left hand'
    this.hand.scale.x = sign
    this.hand.receiveShadow = true
    root.add(this.hand, this.arm.mesh)
  }
  reset() {
    this.arm.reset()
    this.guiding = 0
    this.spin = this.free = this.lifted = 0
    this.grip = rest
    this.regrip = -1
  }
  get repositioning() {
    return this.regrip >= 0 || this.free > 0.02
  }
  /** Grasp the raked rim, sliding a hand around to take another bite
   *  when the driver reaches their limit of wrist rotation. */
  steer(dt: number, delta: number, angle: number, away: boolean, canOpen: boolean, hurry: boolean) {
    const { hand, sign } = this
    const priorGrip = this.grip
    const omega = dt && !away ? sign * clamp(delta / dt, -7.45, 7.45) : 0
    const limit = dt * (Math.abs(omega) < 1e-3 ? 91 : 76)
    this.spin += clamp(omega - this.spin, -limit, limit)
    const step = this.spin * dt
    let release = 0
    if (away) {
      // A new gesture can interrupt the swing. Keep the fingers open
      // while handing off to it, instead of snapping back to the rim.
      release = Math.max(0, this.free - 5 * dt)
      this.grip = T.MathUtils.damp(this.grip, rest, 6.15, dt)
      this.regrip = -1
    } else if (this.regrip < 0) {
      // Regrip before the wrist folds over the top of the wheel or
      // the right palm runs into the knee near the bottom.
      const top = sign < 0 ? 0.855 : 0.925
      const bottom = sign < 0 ? -0.585 : -0.478
      const lowerRelease = sign < 0 ? -0.552 : -0.45
      this.grip = clamp(this.grip + step, bottom, top)
      if (canOpen && ((this.grip > top - 0.022 && step > 0) || (this.grip < lowerRelease && step < 0))) {
        this.start = this.grip
        this.end = step > 0 ? -0.313 : sign < 0 ? 0.8 : 0.86
        this.regrip = 0
      } else if (Math.abs(step) < 1e-3 && Math.abs(angle) < 0.16) {
        this.grip = T.MathUtils.damp(this.grip, rest, 7, dt)
      }
    } else {
      this.regrip += dt / (hurry ? 0.25 : 0.339)
      this.grip = lerp(this.start, this.end, blend(this.regrip, 0, 1))
      release = Math.sin(Math.PI * blend(this.regrip, 0, 1))
      if (this.regrip >= 1) {
        this.regrip = -1
        this.spin = 0
      }
    }
    this.rotation.setFromAxisAngle(z, sign * this.grip).premultiply(rake)
    hand.quaternion.copy(this.rotation)
    // Uncurl before lifting the palm over the rim. Close the fingers
    // only after settling back onto it at the new grip angle.
    hand.position
      .set(sign * 0.172, 0, 0)
      .applyQuaternion(hand.quaternion)
      .add(centre)
    hand.rotateX(0.062)
    hand.rotateY(-0.074 * sign)
    this.free = release
    this.lifted = 0
    this.clearRim(blend(release, 0.06, 0.82))
    this.shape(blend(release, 0, 0.36), 0, 0)
    // The broad, swept spokes lie 25.5° below horizontal. Open the fingers
    // while either passes under the palm or the steering wheel slides through it.
    const a = (sign < 0 ? Math.PI : 0) + sign * this.grip - angle
    const edge = blend(Math.max(Math.cos(a + 0.445), -Math.cos(a - 0.445)), Math.cos(0.9), Math.cos(0.59))
    const slip = Math.abs(delta - sign * (this.grip - priorGrip)) / Math.max(dt, 0.001)
    const speed = Math.abs(delta) / Math.max(dt, 0.001)
    const goal = Math.max(blend(slip, 0.6, 4.25), 0.66 * blend(speed, 3.1, 7.5))
    this.guiding = Math.max(edge, this.guiding + clamp(goal - this.guiding, -6.4 * dt, 11 * dt))
  }
  shape(loose: number, stick: number, dial: number, openPalm = 0) {
    const w = this.hand.morphTargetInfluences!
    w[0] = loose
    w[1] = stick
    w[2] = dial
    w[3] = openPalm
    w[4] = 0
    w[5] = 0
    w[6] = 0
    w[7] = 0
  }
  /** Clear the rubber along the current grip angle. Roll the watch
   * wrist inwards so it passes below the corner of the phone. */
  private clearRim(amount: number, pressing = false) {
    const lift = amount - this.lifted
    if (lift <= 0) return
    this.lifted = amount
    if (pressing) {
      // Draw the elbow back as the fingers open. A small inward roll
      // keeps the watch facing the driver as the hand leaves the rim.
      this.lift.set(-0.026, 0, 0.048)
      this.hand.rotateY(0.24 * lift)
    } else if (this.sign < 0) {
      const high = blend(this.grip, -0.38, 0.29)
      this.lift.set(-0.01, -0.02, lerp(0.038, 0.024, high))
      this.hand.rotateY(lerp(0.18, 0.45, high) * lift)
    } else this.lift.set(0.028, 0, 0.048)
    this.hand.position.addScaledVector(this.lift.applyQuaternion(this.rotation), lift)
  }
  release(amount: number, weight = 1) {
    this.clearRim(blend(amount, 0.015, this.sign < 0 ? 0.21 : 0.29) * weight)
    return Math.max(this.hand.morphTargetInfluences![0], blend(amount, 0, 0.125))
  }
  get hornDuration() {
    return 0.234 + 0.078 * blend(rest - this.grip, 0.105, 1.05) + 0.045 * blend(this.grip, 0.63, 1.092)
  }
  press(push: number) {
    if (push === 0) return
    const peel = push * 0.56
    this.clearRim(blend(peel, 0.015, 0.21), true)
    const open = Math.max(this.hand.morphTargetInfluences![0], blend(peel, 0, 0.125))
    const across = blend(push, 0.16, 0.79)
    const extend = blend(push, 0.25, 0.73)
    const arc = Math.sin(Math.PI * across)
    const press = blend(push, 0.79, 1)
    // The nearest pads of the index and middle fingers are 52.52 mm
    // ahead of the hand origin along the column. Seat both on the 37 mm
    // face, then follow its spring travel with 0.4 mm of compression.
    this.centre
      .set(-0.02862, -0.0193, 0.08952 - 0.006 * press)
      .applyQuaternion(rake)
      .add(centre)
    this.hand.position.lerp(this.centre, across)
    // Peel the fingers off the rim before moving inward. On release
    // the hand reverses the same arc, clearing the edge of the wheel.
    this.hand.position.x -= 0.038 * arc
    this.hand.position.z += 0.027 * arc
    this.hand.position.y += 0.014 * arc
    this.hand.quaternion.slerp(hornAim, blend(push, 0.035, 0.784))
    this.shape(open * (1 - extend), 0, 0)
    this.hand.morphTargetInfluences![6] = extend
  }
  controls(e: Switchgear) {
    const d = e.reach
    if (!d) return
    const open = this.release(d)
    const stick = e.which === 'turn'
    const t = this.centre
    if (stick) {
      // Approach the end of the stalk from outside the wheel. The
      // extended fingers reach behind the rim while the wrist stays clear.
      t.set(-0.576, 0.7 + e.reachSide * 0.023, -0.314)
      this.rotation.setFromAxisAngle(y, -0.5)
    } else {
      this.rotation.setFromAxisAngle(z, -0.147)
      const u = e.which === 'lights' ? -0.615 : -0.563
      t.set(u - 0.007, 0.703, -0.358 + 0.011 * (1 - d))
    }
    const reach = blend(d, 0.18, 1)
    this.hand.position.lerp(t, reach)
    this.hand.position.x -= 0.057 * Math.sin(reach * Math.PI)
    this.hand.position.z += 0.041 * Math.sin(reach * Math.PI)
    this.hand.quaternion.slerp(this.rotation, reach)
    this.shape(open, 0, 0)
  }
  pose(dt: number, firstPerson: boolean, watch?: T.Group) {
    const { hand } = this
    // Only alter the closed grip portion. Keep all other gestures independent.
    const w = this.hand.morphTargetInfluences!
    let closed = 1
    for (let i = 0; i < 7; i++) closed -= w[i]
    w[7] = this.guiding * Math.max(0, closed)
    this.arm.update(this.wrist, firstPerson, hand.quaternion, watch, dt)
  }
  dispose() {
    this.arm.mesh.geometry.dispose()
    this.arm.mesh.material.dispose()
  }
}

/** Poses are specified in vehicle coordinates, so the same driver is
 *  also visible through the windows with the external camera. */
export class Driver {
  /** The arms and what they hold: all there is of the driver from the seat. */
  readonly figure = new T.Group()
  private light: DriverLight
  private watch = new Wristwatch()
  private cigarette: Cigarette
  readonly smoking = new Smoking()
  private smoke: Exhale
  private posture: DriverPosture
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  left: Limb
  right: Limb
  glance = { yaw: 0, pitch: 0 }
  private goal = new T.Vector3()
  private pinch = new T.Vector3()
  private rotation = new T.Quaternion()
  private lastAngle = 0
  get columnAngle() {
    return this.lastAngle
  }
  private gear = 1
  /** Forward gears of the car. */
  private gears = 4
  private current?: Target
  private next?: Target
  private elapsed = 0
  private oldX = 0
  private oldZ = 0
  private tapTime = 2
  private tapPos = new T.Vector3()
  private tapNormal = new T.Vector3()
  private tapOrientation = new T.Quaternion()
  private held = 0
  private relaxed = 0
  private push = 0
  private strokeTime = 0.234
  private brakeReach = 0
  get minuteOfDay() {
    return this.watch.minuteOfDay
  }
  get touchingPhone() {
    return this.tapTime < 0.412
  }
  get hornTravel() {
    return blend(this.push, 0.79, 1)
  }
  get honking() {
    return this.push > 0.877
  }
  private volume = 0
  private tuning = 0
  private start = 0
  private dest = 0
  private gripStart = 0
  private gripEnd = 0
  private updateDial?: () => void
  constructor(
    private root: T.Group,
    assets: DriverAssets,
    private lever: T.Object3D,
    private tuner: T.Object3D,
    private level: T.Object3D,
    private controls: Switchgear,
    lamp: ConsoleLamp,
    body: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  ) {
    this.posture = new DriverPosture(body)
    this.light = new DriverLight(lamp)
    body.material.map = assets.portrait
    body.material.onBeforeCompile = shader => this.light.illuminate(shader)
    dressDriver(body.material)
    const material = skin(this.light)
    material.map = assets.forearms
    const { figure } = this
    figure.name = 'Arms'
    root.add(figure)
    figure.add(this.watch.root)
    this.left = new Limb(-1, figure, assets, material, this.light)
    this.right = new Limb(1, figure, assets, material, this.light)
    this.cigarette = new Cigarette(figure)
    this.smoke = new Exhale(figure)
    this.lever.rotation.set(fore(1), 0, bank(1))
  }
  /** Take hold of the controls of another car. They are in the same places. */
  refit(lever: T.Object3D, tuner: T.Object3D, level: T.Object3D, controls: Switchgear, gears: number) {
    this.gears = gears
    this.current = this.next = undefined
    level.rotation.copy(this.level.rotation)
    this.lever = lever
    this.lever.rotation.set(fore(this.gear, gears), 0, bank(this.gear, gears))
    this.tuner = tuner
    this.level = level
    this.controls = controls
  }
  /** Brown paper for the better brand. */
  smokes(fine: boolean) {
    this.cigarette.paper(fine)
  }
  tapPhone(position: T.Vector3, q: T.Quaternion) {
    const { controls } = this
    if (this.current || this.relaxed > 0 || this.brakeReach > 0.08 || controls.start > 0 || this.tapTime < 0.78) return
    this.tapTime = 0
    this.tapOrientation.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(0.67, 0.34, 0.849, 'YXZ')))
    // Measure back from the tip of the right index finger.
    this.tapNormal.set(0, 0, 1).applyQuaternion(q)
    this.tapPos.set(0.004, 0.037, -0.081).applyQuaternion(this.tapOrientation).negate().add(position)
  }
  private reachPhone(dt: number) {
    if (this.tapTime >= 1) return 0
    // Interrupt early taps by reversing the same path at the same
    // extension. The old fixed timestamp jumped straight to mid-return.
    const priority = !!this.current || this.controls.brake > 0
    if (priority && this.tapTime < 0.296) this.tapTime = 0.435 + (0.366 - this.tapTime) * (0.381 / 0.356)
    const t = (this.tapTime += dt * (priority ? 1.12 : 1))
    const amount = blend(t, 0.01, 0.366) * (1 - blend(t, 0.435, 0.816))
    const reach = blend(amount, 0.2, 1),
      open = this.right.release(amount)
    const press = blend(t, 0.296, 0.383) * (1 - blend(t, 0.405, 0.508))
    const { hand } = this.right
    hand.position.lerp(this.tapPos, reach)
    hand.position.addScaledVector(this.tapNormal, 0.014 * reach * (1 - press))
    const arc = Math.sin(reach * Math.PI)
    // Come round the near edge of the handset, below the glass.
    hand.position.z += 0.1 * arc
    // Swing left only once the fingers are back from the rim.
    hand.position.x -= 0.05 * arc * blend(reach, 0, 0.4)
    hand.position.y -= 0.05 * arc
    hand.quaternion.slerp(this.tapOrientation, reach)
    const shape = blend(reach, 0, 0.83)
    this.right.shape((1 - shape) * open, 0, 0)
    hand.morphTargetInfluences![4] = shape
    return blend(t, 0.018, 0.253) * (1 - blend(t, 0.52, 0.91))
  }
  private begin(target: Target) {
    this.oldX = this.lever.rotation.x
    this.oldZ = this.lever.rotation.z
    this.current = target
    this.elapsed = 0
    this.start = target.action === 'tune' ? this.tuning : this.volume
    this.dest =
      target.action === 'tune'
        ? this.tuning - target.value * 0.82
        : target.value === 0
          ? 0
          : -(0.61 + target.value * 3.1)
    this.gripStart = 0.398
    this.gripEnd = 0.79
  }
  private request(action: Action, value: number) {
    if (!this.current) {
      this.begin({ action, value })
      return
    }
    if (this.current.action === action) {
      // Track a continuous sweep of a volume slider, rapid presets, or
      // another gear requested while the hand is still holding the knob.
      if (action === 'shift' && this.elapsed < 0.591) {
        if (this.elapsed > 0.308) {
          this.oldX = this.lever.rotation.x
          this.oldZ = this.lever.rotation.z
          this.elapsed = 0.308
        }
        this.current.value = value
        return
      }
      if (action !== 'shift' && this.elapsed < 0.84) {
        if (this.elapsed > 0.39) {
          this.start = action === 'tune' ? this.tuning : this.volume
          this.gripStart = this.elapsed
          this.gripEnd = this.elapsed + 0.26
          if (this.gripEnd > 0.82) {
            this.elapsed = 0.56
            this.gripStart = 0.56
            this.gripEnd = 0.82
          }
        }
        this.dest = action === 'tune' ? this.dest - value * 0.82 : value === 0 ? 0 : -(0.61 + value * 3.1)
        this.current.value = value
        return
      }
    }
    // Gear changes take priority over another queued radio adjustment.
    if (this.next?.action !== 'shift' || action === 'shift') this.next = { action, value }
  }
  operate(action: RadioGesture, value: number) {
    this.request(action, value)
  }
  get tuningKnob() {
    return !!this.current && this.current.action !== 'shift' && this.elapsed > 0.475 && this.elapsed < 0.832
  }
  display(draw: () => void) {
    if (
      (this.current && this.current.action !== 'shift' && this.elapsed < 0.49) ||
      (this.next && this.next.action !== 'shift')
    )
      this.updateDial = draw
    else draw()
  }
  reset(gear: number) {
    this.controls.reset()
    this.left.reset()
    this.right.reset()
    this.brakeReach = 0
    this.cigarette.reset()
    this.smoking.reset()
    this.smoke.reset()
    this.tapTime = 2
    this.current = this.next = undefined
    this.gear = gear
    this.elapsed = this.lastAngle = this.push = this.held = this.relaxed = 0
    this.lever.rotation.set(fore(gear, this.gears), 0, bank(gear, this.gears))
    this.glance.yaw = this.glance.pitch = 0
    this.flush()
  }
  private flush() {
    this.updateDial?.()
    this.updateDial = undefined
  }
  update(s: YugoState, angle: number) {
    const dt = clamp(s.dt || 0, 0, 0.095)
    const e = this.controls
    const gear = s.gear ?? 1
    if (gear !== this.gear) {
      // An automatic with many gears changes them by itself, with the hand on the wheel.
      if (this.gears < 7 || Math.sign(gear) !== Math.sign(this.gear)) this.request('shift', gear)
      this.gear = gear
    }
    // Spring-centering towards neutral can run slightly faster than the driver's hands.
    if (dt) {
      const back = angle * this.lastAngle <= 0 || Math.abs(angle) < Math.abs(this.lastAngle)
      const step = (back ? 10.45 : 7.45) * dt
      angle = this.lastAngle + clamp(angle - this.lastAngle, -step, step)
    } else angle = this.lastAngle
    const delta = angle - this.lastAngle
    this.lastAngle = angle
    const smoke = this.smoking
    const urgent = !!(
      s.horn ||
      this.tapTime < 0.82 ||
      e.operating ||
      s.handbrake ||
      s.stalled ||
      s.inspecting ||
      s.shifting ||
      s.driverBusy ||
      s.reverse ||
      this.current ||
      e.start > 0.001 ||
      e.brake > 0.001 ||
      (s.braking && Math.abs(s.speed) > 1) ||
      Math.abs(delta) > dt * 1.4
    )
    smoke.update(
      dt,
      s.speed,
      s.steer,
      urgent,
      this.push > 0.001 || this.relaxed > 0.005 || this.held > 0 || !!this.next || Math.abs(angle) > 0.31
    )
    if (s.horn) this.held = Math.max(this.held, this.push < 0.8 ? this.left.hornDuration + 0.09 : 0.095)
    // Hold a new reach for the other hand to close on the rim. A
    // gearbox or horn command remains buffered through that handoff.
    const waitForRight = this.right.repositioning
    const waitForLeft = this.left.repositioning || smoke.away
    // The right hand comes back from the phone before it does anything else.
    const tapping = this.tapTime < 0.82
    e.update(
      s,
      dt,
      waitForRight || smoke.away || this.push > 0.045 || this.held > 0,
      waitForLeft || tapping || !!this.current || this.brakeReach > 0
    )
    const free = !waitForRight && !smoke.away && e.reach < 0.06
    if (!s.horn && free) this.held = Math.max(0, this.held - dt)
    if (this.push === 0) this.strokeTime = this.left.hornDuration
    this.push = clamp(this.push + dt * (this.held && free ? 1 / this.strokeTime : -3.02), 0, 1)
    this.relaxed = clamp(
      this.relaxed + dt * (s.cockpit && s.inspecting && !tapping && Math.abs(s.speed) < 2.5 ? 2.75 : -2.92),
      0,
      1
    )
    // Let the brake operate immediately while the right hand finishes a
    // shift or releases the radio. Never switch poses while still extended.
    const brakeTarget = waitForLeft || tapping || this.current || e.start > 0 ? 0 : e.brake
    this.brakeReach += clamp(brakeTarget - this.brakeReach, -3.26 * dt, 3.58 * dt)
    // Only the free hand may move to a fresh grip. Without this
    // interlock, both palms can lift off halfway through a tight turn.
    const leftBusy = smoke.away || this.push > 0 || e.reach > 0.01
    const rightBusy = tapping || !!this.current || this.relaxed > 0.12 || this.brakeReach > 0.1 || e.start > 0.05
    const leftQueued = leftBusy || this.held > 0 || e.operating
    const rightQueued = rightBusy || e.brake > 0
    this.left.steer(dt, delta, angle, leftBusy && !waitForRight, !rightQueued && !waitForRight, rightQueued)
    this.right.steer(
      dt,
      delta,
      angle,
      rightBusy && !waitForLeft,
      !leftQueued && !this.left.repositioning,
      leftQueued
    )
    this.left.controls(e)
    this.left.press(this.push)
    poseSmoke(this.left, smoke.draw, smoke.flick, smoke.snap, s.cockpit, smoke.inhale)
    const { hand } = this.right
    const resting = blend(this.relaxed, 0, 1)
    if (resting > 0) {
      const open = this.right.release(resting),
        d = blend(resting, 0.13, 1)
      this.goal.set(-0.207, 0.62, -0.071)
      this.rotation.setFromAxisAngle(z, 1.49)
      hand.position.lerp(this.goal, d)
      hand.position.x += 0.04 * Math.sin(Math.PI * d)
      hand.position.z += 0.061 * Math.sin(Math.PI * d)
      hand.quaternion.slerp(this.rotation, d)
      this.right.shape(open, 0, 0)
    }
    const phone = waitForLeft ? 0 : this.reachPhone(dt)
    let focus = 0,
      yaw = 0,
      pitch = 0
    if (e.start > 0) {
      // Approach from the passenger side of the column, pinching the
      // exposed edge of the key as it turns around the ignition axis.
      const d = blend(e.start, 0.12, 1),
        open = this.right.release(e.start, 1 - resting)
      const grip = blend(e.start, 0.5, 0.83)
      this.rotation.setFromAxisAngle(x, 0.46 * (blend(e.start, 0.85, 1) - 0.5)).multiply(keyGrip)
      this.pinch.set(-0.018, 0.065, -0.06).applyQuaternion(this.rotation)
      this.goal.set(-0.208, 0.694, -0.353).sub(this.pinch)
      hand.position.lerp(this.goal, d)
      const arc = Math.sin(Math.PI * d)
      hand.position.x += 0.105 * arc
      hand.position.y -= 0.04 * arc
      hand.quaternion.slerp(this.rotation, d)
      this.right.shape(Math.max(resting, open) * (1 - grip), 0, grip)
      focus = d
      yaw = 0.185
      pitch = 0.31
    } else if (this.brakeReach > 0) {
      const d = blend(this.brakeReach, 0.123, 0.917),
        open = this.right.release(this.brakeReach, 1 - resting)
      e.brakeHandle(this.goal)
      this.goal.y += 0.016
      hand.position.lerp(this.goal, d)
      hand.position.y += 0.025 * Math.sin(Math.PI * d)
      hand.position.z += 0.07 * Math.sin(Math.PI * d)
      this.rotation.setFromAxisAngle(z, 1.58)
      hand.quaternion.slerp(this.rotation, d)
      this.right.shape(Math.max(resting, open) * (1 - d * d), d * d, 0)
      focus = d
      yaw = 0.606
      pitch = 0.578
    } else if (this.current && !tapping && (!waitForLeft || this.elapsed > 0)) {
      const { action, value } = this.current
      const gearshift = action === 'shift'
      const t = (this.elapsed += dt * (this.next?.action === 'shift' && !gearshift ? 1.21 : 1))
      let reach = 0,
        grip = 0
      if (gearshift) {
        reach = blend(t, 0, 0.315) * (1 - blend(t, 0.593, 0.926))
        grip = blend(t, 0.219, 0.315) * (1 - blend(t, 0.53, 0.676))
        const r = this.lever.rotation
        r.x = this.oldX * (1 - blend(t, 0.292, 0.378)) + fore(value, this.gears) * blend(t, 0.394, 0.507)
        r.z = lerp(this.oldZ, bank(value, this.gears), blend(t, 0.351, 0.442))
        this.goal.set(0, 0.13, 0.041).applyQuaternion(this.lever.quaternion).add(this.lever.position)
        this.goal.y += 0.007
        this.rotation.setFromAxisAngle(z, 1.28 - 0.19 * r.x)
        focus = blend(t, 0, 0.272) * (1 - blend(t, 0.496, 0.94))
        yaw = 0.463
        pitch = 0.455
      } else {
        const tune = action === 'tune'
        reach = blend(t, 0, 0.382) * (1 - blend(t, 0.892, 1.338))
        grip = blend(t, 0.277, 0.391) * (1 - blend(t, 0.84, 0.961))
        const twist = blend(t, this.gripStart, this.gripEnd)
        const turn = lerp(this.start, this.dest, twist)
        if (tune) this.tuner.rotation.z = this.tuning = turn
        else this.level.rotation.z = this.volume = turn
        if (t >= 0.49) this.flush()
        this.rotation.setFromAxisAngle(z, 1.47 + clamp(this.dest - this.start, -0.71, 0.71) * (twist - 0.5))
        // Pass on the same side of the gear lever as the selected dial.
        this.rotation.premultiply(
          new T.Quaternion().setFromAxisAngle(y, tune ? (this.lever.rotation.z < -0.15 ? -0.04 : -0.395) : -0.55)
        )
        this.pinch.set(-0.018, 0.065, -0.06).applyQuaternion(this.rotation)
        this.goal.copy(tune ? this.tuner.position : this.level.position).sub(this.pinch)
        this.goal.z += tune ? 0.017 : 0.019
        focus = blend(t, 0.018, 0.39) * (1 - blend(t, 0.78, 1.369))
        yaw = tune ? 0.554 : 0.425
        pitch = 0.52
      }
      const open = this.right.release(reach, 1 - resting)
      reach = sweep(clamp((reach - 0.13) / 0.87, 0, 1))
      hand.position.lerp(this.goal, reach)
      const lift = Math.sin(Math.PI * reach)
      const volume = !gearshift && action !== 'tune'
      // Thread the narrow gap between the driver's right knee and
      // the stick in second gear on the way to the volume dial.
      hand.position.x += (volume ? lerp(0.055, -0.01, blend(reach, 0.32, 0.96)) : 0.047) * lift
      hand.position.y += ((volume ? 0.078 : 0.043) + 0.064 * resting) * lift
      hand.position.z += (volume ? 0.065 : 0.109) * (1 - resting) * lift
      hand.quaternion.slerp(this.rotation, reach)
      this.right.shape(Math.max(0, lerp(resting, 1, open) - grip), gearshift ? grip : 0, gearshift ? 0 : grip)
      if (t >= (gearshift ? 0.94 : 1.37)) {
        this.current = undefined
        if (this.next) {
          this.begin(this.next)
          this.next = undefined
        } else this.flush()
      }
    }
    if (phone > 0 && !focus) {
      focus = phone
      yaw = 0.3
      pitch = 0.178
    }
    if (!focus && e.reach && e.which !== 'turn') {
      focus = e.reach
      yaw = -0.181
      pitch = 0.226
    }
    // The city must remain in view when accelerating or changing lanes.
    const scale = focus * lerp(1, 0.116, blend(Math.abs(s.speed), 0.35, 6.5))
    this.glance.yaw = yaw * scale
    this.glance.pitch = pitch * scale
    if (!this.reduced?.matches && !focus) {
      const look = smoke.glance * (1 - blend(Math.abs(s.speed), 0.18, 1.04))
      this.glance.yaw -= look * (0.493 + clamp((1.45 - (s.aspect ?? 1.6)) * 0.42, 0, 0.4))
      this.glance.pitch += look * 0.131
    }
    this.watch.update(dt, s.period ?? 0)
    this.left.arm.gesture(smoke.draw, smoke.flick)
    this.left.pose(dt, s.cockpit, this.watch.root)
    this.right.pose(dt, s.cockpit)
    this.cigarette.update(this.left.hand, dt, s.speed, s.cockpit, !!s.night, smoke.draw, smoke.inhale, smoke.shed)
    this.posture.update(smoke, s.speed)
    this.smoke.update(
      dt,
      s.speed,
      s.cockpit,
      !!s.night,
      smoke.breath,
      this.posture.mouth,
      this.cigarette.tip,
      smoke.shed
    )
    this.light.update(this.root, this.cigarette.tip, this.cigarette.intensity, s.period ?? 0)
  }
  dispose() {
    this.cigarette.dispose()
    this.smoke.dispose()
    this.watch.dispose()
    this.left.arm.mesh.material.map?.dispose()
    this.left.dispose()
    this.right.dispose()
    if (this.left.hand.geometry !== this.right.hand.geometry) this.left.hand.geometry.dispose()
    this.right.hand.geometry.dispose()
    this.right.hand.material.dispose()
  }
}
