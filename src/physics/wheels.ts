import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Contacts } from './contacts'
import {
  clamp, DT, FRONT_WEIGHT, GRAVITY, HALF_BASE, HALF_TRACK, MASS, Powertrain, RADIUS,
} from './powertrain'
import { lockFor, Steering, steeringLock } from './steering'
import { Drift } from './drift'
import { DisplayPose } from './pose'
import { Righting } from './righting'
import { Tyre } from './tyre'
import { stock, type Chassis, type DriveInput, type Ground, type Setup, type Surface, type VehicleState } from './types'

const UP = new Vector3(0, 1, 0)
const GRIP = { road: 0.92, paving: 0.82, grass: 0.54, water: 0.31 }
const ROLLING = { road: 0.014, paving: 0.026, grass: 0.087, water: 0.26 }
const TRAVEL = 0.106
const WEIGHT = MASS * GRAVITY
// Below this size, or slower than 25 km/h, a pothole only shakes the car.
export const CRATER = 0.6
const CRATER_SPEED = 7

class Wheel {
  readonly tyre = new Tyre()
  condition = 1
  readonly contact = new Vector3()
  readonly velocity = new Vector3()
  readonly forward = new Vector3()
  readonly right = new Vector3()
  x: number
  z: number
  readonly front: boolean
  readonly load: number
  travel = 0
  normalForce = 0
  grip = 0
  rolling = 0
  speed = 0
  lateral = 0
  surface: Surface = 'road'
  pothole: ReturnType<Ground>['pothole']
  dip = 0
  /** The hole this tyre is in and has already been jolted by. */
  struck: ReturnType<Ground>['pothole']

  constructor(index: number) {
    this.front = index < 2
    this.x = index % 2 === 0 ? -HALF_TRACK : HALF_TRACK
    this.z = this.front ? -HALF_BASE : HALF_BASE
    this.load = WEIGHT * (this.front ? FRONT_WEIGHT : 1 - FRONT_WEIGHT) * 0.5
  }
}

/** Four independent sprung contact patches, all forces applied at road height. */
export class RunningGear {
  readonly power = new Powertrain()
  readonly display = new DisplayPose()
  readonly righting = new Righting()
  private readonly steering = new Steering()
  private readonly drift = new Drift()
  private readonly wheels = [0, 1, 2, 3].map(i => new Wheel(i))
  private readonly forward = new Vector3()
  private readonly right = new Vector3()
  private readonly up = new Vector3()
  private readonly normal = new Vector3()
  private readonly centre = new Vector3()
  private readonly force = new Vector3()
  private readonly scratch = new Vector3()
  private readonly scratch2 = new Vector3()
  private readonly position = new Vector3()
  private readonly rotation = new Quaternion()
  private readonly velocity = new Vector3()
  private readonly omega = new Vector3()
  private readonly scratchOrigin = new Vector3()
  private setup: Readonly<Setup> = stock
  private airTime = 0
  private height = 0
  private surface: Surface = 'road'

  tune(setup: Readonly<Setup>) {
    this.setup = setup
    this.power.tune(setup)
    this.steering.gain = setup.steer
  }

  /** Move the axles and the wheels on them. */
  fit(chassis: Readonly<Chassis>) {
    const { halfBase, halfTrack } = chassis
    this.righting.chassis = chassis
    this.wheels.forEach((w, i) => {
      w.x = i % 2 === 0 ? -halfTrack : halfTrack
      w.z = w.front ? -halfBase : halfBase
    })
    this.steering.base = 2 * halfBase
    this.steering.reach = lockFor(2 * halfBase)
  }

  /**
   * Query at each wheel, fitting a support plane across the two average axle
   * heights. The plane steers gravity and grip. Individual deviations still
   * reach the springs, so mounting a kerb with one tyre moves that corner.
   */
  private terrain(ground: Ground, origin: Vector3) {
    const { position, rotation, right, forward, normal, wheels } = this
    this.up.set(0, 1, 0).applyQuaternion(rotation)
    right.set(1, 0, 0).applyQuaternion(rotation)
    forward.set(0, 0, -1).applyQuaternion(rotation)
    const refY = position.y + origin.y
    let minY = Infinity, maxY = -Infinity
    for (const wheel of wheels) {
      const point = wheel.contact.copy(position).addScaledVector(right, wheel.x).addScaledVector(forward, -wheel.z)
      const sample = ground(origin.x + point.x, origin.z + point.z, refY)
      point.y = sample.y - origin.y
      wheel.surface = sample.surface
      wheel.pothole = sample.pothole
      wheel.dip = sample.dip ?? 0
      wheel.condition = clamp(sample.grip ?? 1, 0.05, 1.5)
      const { setup } = this, base = GRIP[sample.surface]
      // Long suspension keeps the tyre pressed into cobbles and ruts.
      const hold = base + (GRIP.road - base) * setup.rough
      const lost = 1 - wheel.condition
      wheel.grip = hold * (1 - (lost > 0 ? Math.min(0.95, lost * setup.wet) : lost)) * setup.grip
      wheel.rolling = ROLLING[sample.surface] * setup.rolling
      minY = Math.min(minY, point.y)
      maxY = Math.max(maxY, point.y)
    }
    const mid = ground(position.x + origin.x, position.z + origin.z, refY)
    this.height = mid.y - origin.y
    this.surface = mid.surface
    // At a bridge edge a single sample may snap to a deck metres *above*
    // the axle. Do not let that change the grade around the other tyres.
    if (maxY - this.height > 0.6) {
      for (const w of wheels) {
        if (w.contact.y > this.height + 0.6 && w.contact.y > position.y + 0.6) {
          w.contact.y = this.height
        }
      }
    }
    const [fl, fr, rl, rr] = wheels
    const across = this.scratch.copy(fr.contact).add(rr.contact).sub(fl.contact).sub(rl.contact)
    const back = this.scratch2.copy(rl.contact).add(rr.contact).sub(fl.contact).sub(fr.contact)
    normal.crossVectors(back, across).normalize()
    // Four tyres can briefly span two decks, or the car can turn over. In
    // either case the tyre plane is a poor description of the road beneath it.
    if (maxY - minY > 1 || normal.y < 0.91 || this.up.y < 0.52) {
      const x = position.x + origin.x, z = position.z + origin.z
      const dx = ground(x - 0.5, z, refY).y - ground(x + 0.5, z, refY).y
      const dz = ground(x, z - 0.5, refY).y - ground(x, z + 0.5, refY).y
      normal.set(Math.abs(dx) < 0.36 ? dx : 0, 1, Math.abs(dz) < 0.36 ? dz : 0).normalize()
    }
  }

  reset(state: VehicleState, contacts: Contacts, ground: Ground, x: number, y: number, z: number,
    heading: number, speed: number) {
    this.power.reset(speed)
    this.display.reset()
    this.steering.reset()
    this.drift.reset()
    this.righting.reset()
    this.airTime = 0
    this.position.set(0, 0, 0)
    this.rotation.setFromAxisAngle(UP, -heading)
    this.terrain(ground, this.scratchOrigin.set(x, y, z))
    // Preserve the exact compass bearing even with a transverse road slope.
    const n = this.normal
    this.forward.y = -(n.x * this.forward.x + n.z * this.forward.z) / n.y
    this.forward.normalize()
    this.right.crossVectors(this.forward, n).normalize()
    this.rotation.setFromRotationMatrix(new Matrix4().makeBasis(this.right, n, this.forward.negate()))
    contacts.reset(x, y, z, this.rotation, speed)
    state.impacts.length = 0
    state.travel.fill(0)
    state.skids.fill(0)
    state.roll = state.slip = 0
    state.grounded = Math.abs(this.height) < TRAVEL
    state.overturned = false
    state.braking = false
    state.brake = 0
    state.longitudinalG = state.lateralG = 0
    state.wheelSpeeds.fill(speed)
    state.wheelRoll.fill(0)
    state.slipAngles.fill(0)
    state.slipRatios.fill(0)
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i]
      w.travel = 0
      w.tyre.reset(speed)
      state.wheelLoad[i] = state.grounded ? w.load : 0
      state.wheelSurfaces[i] = w.surface
      state.wheelGrip[i] = w.condition
    }
    this.read(state, contacts)
  }

  step(input: DriveInput, state: VehicleState, ground: Ground, contacts: Contacts, nitroSeconds: number) {
    const { body, origin } = contacts
    const { power, position, rotation, omega, velocity, forward, right, wheels } = this
    position.copy(body.translation())
    rotation.copy(body.rotation()).normalize()
    velocity.copy(body.linvel())
    omega.copy(body.angvel())
    this.terrain(ground, origin)
    // A streamed terrain correction or a different deck can place the whole
    // body underneath its new floor. Reseat it once instead of converting
    // metres of penetration into a spring impulse. Downward steps stay physical.
    if (this.height - position.y > 0.32) {
      position.y = this.height
      velocity.y = clamp(velocity.y, -0.6, 0.6)
      body.setTranslation(position, true)
      body.setLinvel(velocity, true)
      this.airTime = 0
    }
    this.display.capture(state, origin, position, rotation, this.steering.angle)
    contacts.support(position, this.height, this.normal)
    this.centre.copy(contacts.centre).applyQuaternion(rotation).add(position)
    const speed = velocity.dot(forward)
    const side = velocity.dot(right)
    this.potholes(speed, state, contacts)
    this.drift.step(input, speed, side)
    this.steering.step(input, speed, side, -omega.dot(this.up), this.drift)
    power.step(input, speed, side)
    body.resetForces(true)
    body.resetTorques(true)
    state.grounded = false
    state.braking = power.brake > 0 || input.handbrake
    state.brake = power.brake
    state.slip = 0
    for (let i = 0; i < 4; i++) {
      const wheel = wheels[i]
      this.suspension(wheel)
      state.travel[i] = wheel.travel
    }

    // Left and right springs are coupled by the front anti-roll bar and the
    // rear transverse leaf spring. Lifted wheels cannot pull on the ground.
    for (let i = 0; i < 4; i += 2) {
      const left = wheels[i], right = wheels[i + 1]
      const antiRoll = (left.travel - right.travel) * (i === 0 ? 5500 : 2100) * this.setup.antiRoll
      if (left.normalForce > 0 && right.normalForce > 0) {
        const transfer = clamp(antiRoll, -left.normalForce, right.normalForce)
        left.normalForce += transfer
        right.normalForce -= transfer
      }
    }
    // A proportioning valve limits rear drum pressure as the weight
    // moves onto the front axle. The handbrake bypasses the valve.
    const { brakes } = this.setup
    const frontBrake = WEIGHT * .392 * power.brake * brakes
    const rearBrake = WEIGHT * Math.min(.114 * power.brake, .041 + .043 * power.brake) * brakes
    for (let i = 0; i < 4; i++) {
      const w = wheels[i]
      state.wheelLoad[i] = w.normalForce
      state.wheelSurfaces[i] = w.surface
      state.wheelGrip[i] = w.condition
      const request = w.front ? frontBrake : Math.min(rearBrake, w.normalForce * .62)
      // Ease the brakes on over the last few centimetres of a stop.
      const park = power.holding ? w.normalForce * (.02 + .42 * Math.abs(w.speed)) : 0
      w.tyre.prepare(w.front, w.speed, w.lateral, w.grip, w.normalForce, w.load, w.rolling,
        Math.max(request, park),
        w.front ? 0 : this.drift.lever, power.digitalBrake)
    }
    const planted = wheels[0].normalForce > 0 && wheels[1].normalForce > 0
    const used = power.inject(input, speed, planted ? nitroSeconds : 0)
    const drive = power.drive(wheels[0].tyre, wheels[1].tyre)
    let longitudinal = 0, lateral = 0
    state.roll = 0
    for (let i = 0; i < 4; i++) {
      const w = wheels[i], t = w.tyre
      t.finish(w.front ? drive : 0)
      state.wheelSpeeds[i] = t.tread
      state.wheelRoll[i] = t.spin
      state.roll += t.spin * .25
      state.slipRatios[i] = t.slipRatio
      state.slipAngles[i] = t.slipAngle
      state.skids[i] = t.skid
      state.slip = Math.max(state.slip, t.skid)
      if (w.normalForce <= 0) continue
      state.grounded = true
      const hold = power.holding ? w.normalForce / this.normal.y : 0
      this.force.copy(w.forward).multiplyScalar(t.fx + hold * w.forward.y)
        .addScaledVector(w.right, t.fy + hold * w.right.y)
      longitudinal += this.force.dot(forward)
      lateral += this.force.dot(right)
      this.force.addScaledVector(this.normal, w.normalForce)
      body.addForceAtPoint(this.force, w.contact, true)
    }
    // Air resistance of the upright hatchback. Double the area in a slide.
    const drag = 0.426 * this.setup.drag * velocity.length() + 0.46 * Math.abs(velocity.dot(right))
    body.addForce(this.force.copy(velocity).multiplyScalar(-drag), true)
    // A wing presses the body down onto its springs, and they load the tyres.
    if (this.setup.downforce && state.grounded)
      body.addForce(this.force.copy(this.normal).multiplyScalar(-this.setup.downforce * speed * speed), true)
    // Springs, tyre ratings and maximum brake pressures stay unchanged
    // when carrying a fare. Acceleration follows the actual gross weight.
    state.longitudinalG = (longitudinal - drag * speed) / (contacts.mass * GRAVITY)
    state.lateralG = (lateral - drag * side) / (contacts.mass * GRAVITY)
    const righting = this.righting.step(contacts, this.centre, this.height, this.normal, this.up, right, forward)
    const before = state.impacts.length
    contacts.advance(position, rotation, velocity, omega, state.impacts)
    state.overturned = this.righting.overturned
    if (righting) {
      // Being set back on its wheels is no crash, whatever it brushes on the way.
      for (let i = before; i < state.impacts.length; i++) state.impacts[i].energy = 0
      this.airTime = 0
      return used
    }
    const descent = -velocity.dot(this.normal)
    if (this.airTime > 0.08 && descent > 3.5 &&
      (state.grounded || body.linvel().y - velocity.y > 2.3)) {
      // Hard tyre-first landings and roof contacts both have an impact sound.
      const corner = wheels.reduce((a, b) => a.travel > b.travel ? a : b)
      const x = state.grounded ? corner.x : 0, z = state.grounded ? corner.z : 0
      const point = this.scratch.set(x, 0, z).applyQuaternion(rotation).add(position).add(origin)
      state.impacts.push({
        id: '@ground', x: point.x, z: point.z, y: this.height + origin.y, localX: x, localZ: z,
        speed: descent, energy: clamp((descent - 3) / 18), impulse: contacts.mass * descent, vx: 0, vz: 0, spin: 0,
      })
      this.airTime = 0
    }
    this.airTime = state.grounded ? 0 : this.airTime + DT
    return used
  }

  /**
   * The springs feel the hole itself. On top of that the far edge knocks the
   * front wheel towards its own side, and a deep one taken fast bends it.
   */
  private potholes(speed: number, state: VehicleState, contacts: Contacts) {
    const pace = Math.abs(speed)
    // Long suspension swallows part of the blow, as it does on cobbles.
    const soften = 1 - this.setup.rough
    for (const w of this.wheels) {
      const hole = w.pothole
      if (!hole) {
        w.struck = undefined
        continue
      }
      if (w.struck === hole || w.dip < hole.depth * 0.35 || w.normalForce <= 0) continue
      w.struck = hole
      if (w.front && pace > 1.5) state.pothole = { size: hole.size, side: Math.sign(w.x) }
      if (w.front) this.steering.kick(Math.sign(w.x) * steeringLock(speed) * (0.1 + 0.2 * hole.size) *
        clamp((pace - 1.5) / 6) * soften)
      // The rear tyre follows through the same hole. Count it once.
      if (w.front !== speed > 0 || hole.size < CRATER || pace < CRATER_SPEED) continue
      const { origin } = contacts, closing = pace * hole.depth / (0.42 * hole.long)
      state.impacts.push({
        id: '@ground', wheel: true, x: w.contact.x + origin.x, y: w.contact.y + origin.y, z: w.contact.z + origin.z,
        localX: w.x, localZ: w.z, speed: closing, impulse: w.load / GRAVITY * closing,
        energy: Math.min(0.06, 0.016 + 0.003 * (pace - CRATER_SPEED) * hole.size) * soften, vx: 0, vz: 0, spin: 0,
      })
    }
  }

  private suspension(w: Wheel) {
    const { normal, up, forward, right, position } = this
    const alignment = up.dot(normal)
    // Vertical displacement required to keep a round tyre tangent to the road.
    const restY = position.y + right.y * w.x - forward.y * w.z
    const compression = ((w.contact.y - restY) * normal.y + RADIUS * (1 - alignment)) / Math.max(0.45, alignment)
    w.normalForce = w.speed = w.lateral = 0
    // Radial tyre stiffness in series with the main spring and shock.
    // Solve the load balance implicitly over the fixed tick. A shallow
    // pothole unloads the patch before the whole hub follows it down.
    const tyre = 149000
    const spring = (w.load / (TRAVEL - w.load / tyre)) * this.setup.spring
    const rate = tyre + spring
    const mismatch = tyre * compression - rate * w.travel
    const base = (w.front ? 2680 : 1770) * (mismatch < 0 ? 1.15 : .86)
    // Fast bumps open the damper valves. At ordinary body speeds the
    // low-speed circuit still controls pitch, roll and rebound.
    const speed = Math.abs(mismatch / (base + DT * rate))
    const damper = base / DT * (.19 + .81 / (1 + .42 * speed * speed))
    let travel = w.travel + mismatch / (rate + damper)
    // A rising-rate stop shares the last 42 mm with the main spring.
    const over = travel - .064
    if (over > 0) {
      const rubber = 1.55e6 * Math.min(.10, over)
      travel -= over * rubber / (rate + damper + rubber)
    }
    const load = w.load + tyre * (compression - travel)
    if (load <= 0 || compression < -TRAVEL || compression > .7 || alignment < .48) {
      w.travel = Math.max(-TRAVEL, (damper * w.travel - w.load) / (spring + damper))
      return
    }
    w.travel = clamp(travel, -TRAVEL, TRAVEL)
    w.normalForce = Math.min(load, w.load * 5)
    const velocity = w.velocity.copy(w.contact).sub(this.centre).cross(this.omega).negate().add(this.velocity)
    // The inner front wheel turns a little more sharply than the outer one.
    const delta = w.front ? Math.atan2(Math.sin(this.steering.angle),
      Math.cos(this.steering.angle) - w.x * Math.sin(this.steering.angle) / this.steering.base) : 0
    w.forward.copy(forward).multiplyScalar(Math.cos(delta)).addScaledVector(right, Math.sin(delta))
    w.right.crossVectors(w.forward, normal).normalize()
    w.forward.crossVectors(normal, w.right)
    w.speed = velocity.dot(w.forward)
    w.lateral = velocity.dot(w.right)
  }

  read(state: VehicleState, contacts: Contacts) {
    const { body, origin } = contacts
    const p = body.translation(), v = body.linvel()
    state.x = origin.x + p.x
    state.y = origin.y + p.y
    state.z = origin.z + p.z
    state.vx = v.x
    state.vy = v.y
    state.vz = v.z
    state.quaternion.copy(body.rotation()).normalize()
    this.forward.set(0, 0, -1).applyQuaternion(state.quaternion)
    state.speed = this.velocity.copy(v).dot(this.forward)
    state.heading = Math.atan2(this.forward.x, -this.forward.z)
    state.steer = this.steering.angle
    state.engineLoad = this.power.engineLoad
    state.boost = this.power.boost
    state.sideSpeed = this.velocity.dot(this.right.set(1, 0, 0).applyQuaternion(state.quaternion))
    state.yawRate = -this.omega.copy(body.angvel()).dot(this.up.set(0, 1, 0).applyQuaternion(state.quaternion))
    state.gear = this.power.gear
    state.clutch = this.power.clutch
    state.transmission = this.power.transmission
    state.shifting = this.power.shifting
    state.stalled = this.power.stalled
    state.rpm = this.power.rpm
    state.surface = this.surface
  }
}
