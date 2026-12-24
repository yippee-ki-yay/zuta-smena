import type { Quaternion } from 'three'

export type Surface = 'road' | 'paving' | 'grass' | 'water'

/** refY selects the correct level under a bridge or inside a tunnel. */
export type Ground = (
  x: number,
  z: number,
  refY: number
) => {
  y: number
  surface: Surface
  /** Optional friction multiplier for rain, etc. */
  grip?: number
}

export type ObjectId = number | string

interface Obstacle {
  id: ObjectId
  /** Elevation at the foot of the obstacle, rather than its centre. */
  y: number
  height: number
}

interface Movable {
  x: number
  z: number
  /** Omit mass for an immovable object. */
  mass?: number
  /** Something fixed to the pavement: stands firm against a car slower than
   * this many m/s, and breaks off its mount when hit any faster. */
  snap?: number
  vx?: number
  vz?: number
  spin?: number
}

export type Collider = Obstacle &
  (
    | { kind: 'wall'; x1: number; z1: number; x2: number; z2: number; thickness?: number }
    | (Movable & { kind: 'pole'; radius: number })
    | (Movable & { kind: 'box'; width: number; length: number; heading: number })
  )

/** Return any obstacle intersecting the query disc. IDs must be stable between calls. */
export type Nearby = (x: number, z: number, radius: number) => readonly Collider[]

/** Pedals in [0,1], steering in [-1,1] with positive to the right. */
export type Transmission = 'auto' | 'manual' | 'clutch'
export type Gear = -1 | 0 | 1 | 2 | 3 | 4
export interface DriveInput {
  /** Keys and touch buttons can only request zero or full input. */
  digitalSteer?: boolean
  digitalPedals?: boolean
  /** Clutch pedal travel, 0 up to 1 fully depressed. */
  clutch?: number
  throttle: number
  brake: number
  steer: number
  handbrake: boolean
  /** Request nitrous while accelerating in a forward gear. */
  nitro?: boolean
  /** Prevent the brake pedal from selecting reverse after coming to a stop. */
  brakeOnly?: boolean
}

export interface Impact {
  id: ObjectId
  /** World point of contact, then point relative to the Yugo's axle midpoint. */
  x: number
  y: number
  z: number
  localX: number
  localZ: number
  /** Damage severity [0, 1], normal closing speed (m/s), normal impulse (N s). */
  energy: number
  speed: number
  impulse: number
  /** Resulting motion of the other object. Spin is clockwise in radians per second. */
  vx: number
  vz: number
  spin: number
}

/** Driving cues from the vehicle, computed at the fixed simulation rate. */
export interface Motion {
  /** Vehicle-right velocity in m/s and clockwise yaw rate in rad/s. */
  sideSpeed: number
  yawRate: number
  /** Sprung mass acceleration in g, positive driving forward or cornering right. */
  longitudinalG: number
  lateralG: number
  /** Actual filtered engine demand, including the torque cut during shifts. */
  engineLoad: number
}

/** Live state, updated in place. Wheel arrays are ordered FL, FR, RL, RR. */
export interface VehicleState extends Motion {
  /** Ground-level model origin when the suspension is at rest. */
  x: number
  y: number
  z: number
  /** Radians, 0 faces -Z, positive towards +X. */
  heading: number
  quaternion: Quaternion
  vx: number
  vy: number
  vz: number
  /** Longitudinal velocity in m/s. Negative in reverse. */
  speed: number
  rpm: number
  gear: Gear
  transmission: Transmission
  clutch: number
  shifting: boolean
  stalled: boolean
  /** Live nitrous pressure, from 0 (off) to 1 (full). */
  boost: number
  /** Vertical suspension deflection in metres. Positive is compression. */
  travel: number[]
  /** Per-wheel signed tread speeds in m/s and integrated angles in radians. */
  wheelSpeeds: number[]
  wheelRoll: number[]
  /** Normal forces (N), signed slip ratios and slip angles (rad, +right). */
  wheelLoad: number[]
  slipRatios: number[]
  slipAngles: number[]
  wheelSurfaces: Surface[]
  /** Road condition multipliers from the surface under each tyre. */
  wheelGrip: number[]
  /** Cumulative wheel rotation in radians. */
  roll: number
  /** Front road-wheel angle in radians. */
  steer: number
  braking: boolean
  /** Filtered foot-brake line pressure [0, 1]. The handbrake only sets braking. */
  brake: number
  /** Loudest skid and individual skid intensities [0, 1]. */
  slip: number
  skids: number[]
  grounded: boolean
  surface: Surface
  /** Cleared at each call to step(). */
  impacts: Impact[]
}
