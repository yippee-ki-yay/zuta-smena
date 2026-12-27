import RAPIER from '@dimforge/rapier3d-compat'
import { Quaternion } from 'three'
import { Contacts } from './physics/contacts'
import { DT } from './physics/powertrain'
import { RunningGear } from './physics/wheels'
import type { DriveInput, Ground, Nearby, VehicleState, Gear, Transmission, Setup, Chassis } from './physics/types'

export type {
  Chassis,
  Collider,
  DriveInput,
  Ground,
  Impact,
  Nearby,
  ObjectId,
  Setup,
  Surface,
  VehicleState,
  Gear,
  Transmission,
} from './physics/types'

let initialized: Promise<void> | undefined

/** Call once, then reset to a street position before the first step. */
export async function createPhysics(ground: Ground, nearby: Nearby): Promise<Physics> {
  await (initialized ??= RAPIER.init())
  return new Physics(ground, nearby)
}

export class Physics {
  readonly state: VehicleState = {
    x: 0,
    y: 0,
    z: 0,
    heading: 0,
    quaternion: new Quaternion(),
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    rpm: 880,
    gear: 1,
    transmission: 'auto',
    clutch: 0,
    shifting: false,
    stalled: false,
    boost: 0,
    travel: [0, 0, 0, 0],
    roll: 0,
    steer: 0,
    braking: false,
    brake: 0,
    sideSpeed: 0,
    yawRate: 0,
    longitudinalG: 0,
    lateralG: 0,
    engineLoad: 0,
    wheelSpeeds: [0, 0, 0, 0],
    wheelRoll: [0, 0, 0, 0],
    wheelLoad: [0, 0, 0, 0],
    slipRatios: [0, 0, 0, 0],
    slipAngles: [0, 0, 0, 0],
    wheelSurfaces: ['road', 'road', 'road', 'road'],
    wheelGrip: [1, 1, 1, 1],
    slip: 0,
    skids: [0, 0, 0, 0],
    grounded: true,
    overturned: false,
    surface: 'road',
    impacts: [],
  }
  private readonly contacts = new Contacts()
  private readonly car = new RunningGear()
  private readonly ground: Ground
  private readonly nearby: Nearby
  private remaining = 0
  /** Bottle seconds metered in the last step(), including partial ticks. */
  nitroUsed = 0

  constructor(ground: Ground, nearby: Nearby) {
    this.ground = ground
    this.nearby = nearby
  }

  /** World metres, y at road level, heading clockwise from north in radians. */
  reset(x: number, y: number, z: number, heading: number, speed = 0): void {
    this.remaining = 0
    this.nitroUsed = 0
    this.state.braking = false
    this.state.brake = 0
    this.car.reset(this.state, this.contacts, this.ground, x, y, z, heading, speed)
  }

  /** A reusable visual sample only. Never feed this back to the simulation. */
  get renderState() {
    return this.car.display.sample(this.state, this.remaining / DT)
  }

  /** Model one 70 kg passenger. The animation supplies the supported fraction. */
  setPassenger(seated: number) {
    const load = Math.min(1, Math.max(0, seated))
    this.contacts.setPassenger(70 * load, 0.68 * (1 - load))
  }

  /** Fit the running gear with other parts. Takes effect on the next tick. */
  tune(setup: Readonly<Setup>) {
    this.car.tune(setup)
  }

  /** Another car around the same driver. Follow with a reset. */
  fit(chassis: Readonly<Chassis>) {
    this.contacts.fit(chassis)
    this.car.fit(chassis)
  }

  get mass() {
    return this.contacts.mass
  }

  /** On a fast display some frames only update the visual pose. */
  willStep(dt: number) {
    return dt > 0 && this.remaining + dt + 1e-10 >= DT
  }

  setTransmission(next: Transmission) {
    this.car.power.mode(next, this.state.speed)
    this.car.read(this.state, this.contacts)
  }
  shift(target: Gear, clutch = 0) {
    const error = this.car.power.select(target, this.state.speed, clutch)
    this.car.read(this.state, this.contacts)
    return error
  }
  killEngine() {
    this.car.power.kill()
    this.car.righting.end()
    this.car.read(this.state, this.contacts)
  }
  /** Stop the engine, as an empty tank does. */
  cut() {
    this.car.power.cut()
    this.car.read(this.state, this.contacts)
  }
  start(clutch = 0) {
    const error = this.car.power.restart(clutch)
    this.car.read(this.state, this.contacts)
    return error
  }
  /** Supply elapsed seconds. Never replay a long stall after a tab switch. */
  step(dt: number, input: DriveInput, nitroSeconds = 0): VehicleState {
    this.state.impacts.length = 0
    this.state.pothole = undefined
    this.nitroUsed = 0
    if (!(dt > 0)) return this.state
    const available = input.nitro && Number.isFinite(nitroSeconds) ? Math.max(0, nitroSeconds) : 0
    this.remaining += Math.min(dt, 0.25)
    if (this.remaining + 1e-10 >= DT) {
      this.contacts.sync(this.nearby, this.remaining)
      while (this.remaining + 1e-10 >= DT) {
        this.nitroUsed += this.car.step(input, this.state, this.ground, this.contacts, available - this.nitroUsed)
        this.remaining -= DT
      }
      this.car.read(this.state, this.contacts)
    }
    return this.state
  }

  dispose(): void {
    this.contacts.dispose()
  }
}
