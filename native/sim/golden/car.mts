// Drives the real Physics class of the web game through a set of manoeuvres
// and writes down what happened, for native/sim/tests/car.rs to repeat.
//   node --import tsx native/sim/golden/car.mts
// Every scenario carries its own inputs, so that they are written only once.
// The grounds are the same few formulas in both languages.
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { Quaternion, Vector3 } from 'three'
import { createPhysics, type Collider, type DriveInput, type Ground, type Setup, type Transmission } from '../../../src/physics'
import { chassisOf, measure, cab, perch, rear, shapeOf, top } from '../../../src/cars/shape'
import { stock } from '../../../src/physics/types'
import type { Contacts } from '../../../src/physics/contacts'
import { Tyre } from '../../../src/physics/tyre'

const hole = { size: 0.8, depth: 0.07, long: 0.9 }
const grounds: Record<string, Ground> = {
  flat: () => ({ y: 0, surface: 'road' }),
  wet: () => ({ y: 0, surface: 'road', grip: 0.72 }),
  slope: (x, z) => ({ y: 80 + 0.04 * x - 0.12 * z, surface: 'road' }),
  kerb: (x, z) => x > 0 && z < -4 ? { y: 0.13, surface: 'paving' } : { y: 0, surface: 'road' },
  bump: (x, z) => {
    const u = (-z - 14) / 2
    return { y: Math.abs(u) < 1 ? 0.08 * (1 - u * u) * (1 - u * u) : 0, surface: 'road' }
  },
  jump: (x, z) => {
    const t = (-z - 20) / 12
    return { y: t > 0 && t < 1 ? 1.3 * t * t : 0, surface: 'road' }
  },
  // A bank under the right wheels, steep enough to turn the car over.
  bank: (x, z) => {
    const t = Math.min(1, Math.max(0, (-z - 10) / 9))
    return { y: x > 0 ? 1.9 * t * t : 0, surface: 'road' }
  },
  split: x => x < 0 ? { y: 0, surface: 'grass', grip: 0.78 } : { y: 0, surface: 'road' },
  hole: (x, z) => {
    const u = (-z - 15) / hole.long, v = (x - 0.66) / 0.5, r = u * u + v * v
    const dip = r < 1 ? hole.depth * (1 - r) : 0
    return dip ? { y: -dip, surface: 'road', pothole: hole, dip } : { y: 0, surface: 'road' }
  },
}

interface Scenario {
  name: string
  car?: string
  setup?: Partial<Setup>
  ground?: string
  objects?: Collider[]
  /** Move the loose objects the way the game does, from the impacts. */
  follow?: boolean
  /** Only offer what lies within the query disc, as the city does. */
  stream?: boolean
  mode?: Transmission
  passenger?: number
  start?: number[]
  hz?: number
  seconds: number
  /** Nitrous in the bottle, in seconds. */
  bottle?: number
  /** Inputs, each from a time onwards. */
  drive: [number, Partial<DriveInput>][]
  /** Something done to the car before a step at a time. */
  events?: [number, string, number?, number?, number?][]
  /** Frames between two rows. */
  every?: number
}

const gas = { throttle: 1 }, stop = { brake: 1, brakeOnly: true }, keys = { digitalSteer: true, digitalPedals: true }
const setups: Record<string, Partial<Setup>> = {
  yugo: {},
  octavia: { gears: 5, torque: 1.35, grip: 1.05, gearing: 0.97, brakes: 1.1 },
  cactus: { gears: 5, torque: 1.3, grip: 1.04, rough: 0.35, wet: 0.8 },
  p408: { gears: 8, torque: 1.7, grip: 1.12, traction: 1, brakes: 1.2, antiRoll: 1.3 },
  rav4: { gears: 6, torque: 1.75, grip: 1.08, rough: 0.6, spring: 1.15, drag: 1.2, wet: 0.7 },
  giulia: { gears: 8, torque: 2.3, grip: 1.25, steer: 1.12, shift: 0.5, downforce: 0.4, traction: 1, brakes: 1.35 },
  a6: { gears: 7, torque: 2.1, grip: 1.2, traction: 1, shift: 0.6, wet: 0.6, brakes: 1.3, drag: 0.9 },
  eclass: { gears: 9, torque: 2, grip: 1.18, traction: 1, shift: 0.7, rolling: 0.9, gearing: 1.05 },
}
const slalom = (v: number, input: Partial<DriveInput> = {}): Scenario['drive'] => {
  const list: Scenario['drive'] = [[0, { throttle: v, ...input }]]
  for (let i = 0; i < 12; i++) list.push([1 + i * 1.3, { throttle: v, steer: (i % 2 ? -1 : 1) * (0.4 + 0.05 * i), ...input }])
  list.push([17, { throttle: v, ...input }])
  return list
}
const three = ['yugo', 'a6', 'rav4']
const scenarios: Scenario[] = []
const add = (s: Scenario) => scenarios.push(s)

for (const car of Object.keys(setups)) add({ name: `launch ${car}`, car, setup: setups[car], seconds: 20, drive: [[0, gas]] })
for (const car of three) {
  const setup = setups[car]
  add({ name: `brake ${car}`, car, setup, seconds: 8, every: 6, start: [40, 0, 20, 0.3, 27], drive: [[0, {}], [0.5, { ...stop, ...keys }], [5, { ...gas, ...keys }]] })
  add({ name: `lock up ${car}`, car, setup, seconds: 6, every: 6, start: [0, 0, 0, 1.2, 24], drive: [[0, { ...stop, steer: 0.3 }], [0.7, {}], [2, stop]] })
  add({ name: `slalom ${car}`, car, setup, seconds: 20, start: [0, 0, 0, 0, 13], drive: slalom(0.45) })
  add({ name: `slalom by keys ${car}`, car, setup, seconds: 20, hz: 144, start: [0, 0, 0, 0, 16], drive: slalom(0.5, keys) })
  add({ name: `wet slalom ${car}`, car, setup, ground: 'wet', seconds: 20, start: [0, 0, 0, 2, 15], drive: slalom(0.5) })
  add({ name: `handbrake turn ${car}`, car, setup, seconds: 8, every: 6, start: [0, 0, 0, 0, 14],
    drive: [[0, { steer: 1 }], [0.35, { steer: 1, handbrake: true }], [0.95, { steer: -0.6, throttle: 0.58 }], [1.6, { throttle: 0.6 }]] })
  add({ name: `reverse ${car}`, car, setup, seconds: 12, start: [0, 0, 0, 0, 7],
    drive: [[0, { brake: 1 }], [4, { brake: 1, steer: 0.7 }], [6, { ...gas, steer: -0.3 }], [10, stop]] })
  add({ name: `slope ${car}`, car, setup, ground: 'slope', seconds: 16, start: [0, 80, 0, 0.4, 0], drive: [[0, {}], [2, gas], [8, { throttle: 0.6, steer: 0.4 }], [11, stop]] })
  add({ name: `kerb ${car}`, car, setup, ground: 'kerb', seconds: 6, every: 6, start: [0, 0, 0, 0, 10], drive: [[0, {}], [2, { throttle: 0.5, steer: -0.4 }]] })
  add({ name: `bump ${car}`, car, setup, ground: 'bump', seconds: 5, every: 6, start: [0, 0, 0, 0, 17], drive: [[0, { throttle: 0.3 }]] })
  add({ name: `jump ${car}`, car, setup, ground: 'jump', seconds: 6, every: 6, start: [0, 0, 0, 0, 19], drive: [[0, gas]] })
  add({ name: `pothole ${car}`, car, setup, ground: 'hole', seconds: 3, every: 3, start: [0, 0, 0, 0, 14], drive: [[0, { throttle: 0.3 }]] })
}
for (const car of three) add({ name: `roll over ${car}`, car, setup: setups[car], ground: 'bank', seconds: 6, every: 6, start: [0, 0, 0, 0, 21], drive: [[0, {}], [3, { throttle: 0.5, steer: 0.5 }]] })
// The handbrake held in a corner, which the game's own driver keeps from spinning.
for (const car of three) for (const kmh of [15, 40, 60, 90]) for (const by of ['keys', 'stick']) for (const throttle of [0, 1]) {
  const steer = (by === 'keys' ? 1 : 0.45) * (throttle ? -1 : 1), input = { throttle, steer, ...(by === 'keys' ? keys : {}) }
  add({ name: `drift ${kmh} by ${by}${throttle ? ' with gas' : ''} ${car}`, car, setup: setups[car], seconds: 6, every: 6, start: [0, 0, 0, 0, kmh / 3.6],
    drive: [[0, input], [0.25, { ...input, handbrake: true, drift: true }], [2.5, { ...input, steer: 0, throttle: 1 }], [4, { ...input, steer: 0, handbrake: true, drift: true }]] })
}
const lever = { handbrake: true, drift: true }
add({ name: 'drift from side to side', seconds: 9, every: 6, start: [0, 0, 0, 0, 25],
  drive: [[0, gas], [0.4, { ...gas, ...lever, steer: 0.7 }], [1.8, { ...gas, ...lever, steer: -0.7 }], [3.2, { ...gas, ...lever, steer: 0.15 }], [4.4, { ...gas, ...lever, steer: 1 }], [5.6, gas]] })
add({ name: 'drift in the wet', ground: 'wet', seconds: 6, every: 6, start: [0, 0, 0, 0, 17], drive: [[0, { ...keys, steer: 1 }], [0.3, { ...keys, ...lever, steer: 1 }], [3, { ...gas, ...keys }]] })
add({ name: 'spin with both brakes', seconds: 5, every: 6, start: [0, 0, 0, 0, 14],
  drive: [[0, { ...keys, steer: 1 }], [0.25, { ...keys, ...lever, steer: 1, brake: 1 }], [1.5, { ...keys, ...lever, steer: 1, brake: 0.04 }], [2, { ...keys, ...lever, steer: 1 }]] })
// A brake held to a stop, let go for a moment, with the handbrake, and resting slightly off zero.
for (const car of three) add({ name: `pause before reverse ${car}`, car, setup: setups[car], seconds: 16, every: 6, start: [0, 0, 0, 0, 7],
  drive: [[0, { brake: 1, ...keys }], [4, { ...gas, ...keys }], [6.5, { brake: 1 }], [8, {}], [8.1, { brake: 1 }], [9, gas], [11, { ...stop }], [13, { brake: 1, handbrake: true }], [13.5, { brake: 0.5 }], [15, { brake: 0.03 }], [15.3, { brake: 0.06 }]] })
add({ name: 'pause before reverse in manual', mode: 'manual', seconds: 8, every: 6, start: [0, 0, 0, 0, 5], drive: [[0, { brake: 1 }], [5, gas]], events: [[3.5, 'shift', -1]] })
add({ name: 'steering wheel', seconds: 16, start: [0, 0, 0, 0, 12], drive: slalom(0.4, { directSteer: true }) })
// Let go just above the road on a side, on the roof or on the nose, and left there to be set back on its wheels.
const lying: [string, string, number][] = [['right side', 'roll', -Math.PI / 2], ['left side', 'roll', Math.PI / 2], ['roof', 'roll', Math.PI], ['edge of the roof', 'roll', Math.PI - 0.4], ['roof end over end', 'pitch', 2.6], ['nose', 'pitch', -Math.PI / 2]]
for (const car of three) for (const [on, turn, angle] of lying)
  add({ name: `lying on its ${on} ${car}`, car, setup: setups[car], seconds: 11, every: 6, drive: [[0, {}], [8, gas]], events: [[0, turn, angle, 1.5]] })
add({ name: 'lying on a hill', ground: 'slope', seconds: 9, every: 6, start: [0, 80, 0, 0, 0], drive: [[0, {}]], events: [[0, 'roll', Math.PI, 1.5]] })
add({ name: 'sliding on its side', seconds: 11, every: 6, drive: [[0, {}]], events: [[0, 'roll', Math.PI / 2, 1.5, -22]] })
add({ name: 'lying as a wreck', seconds: 6, every: 6, drive: [[0, {}]], events: [[0, 'roll', Math.PI / 2, 1.5], [2, 'kill']] })
add({ name: 'split brake', ground: 'split', seconds: 6, start: [0, 0, 0, 0, 17], drive: [[0, { ...stop, ...keys }], [4, gas]] })
add({ name: 'passenger', passenger: 1, seconds: 20, drive: slalom(0.8) })
add({ name: 'passenger getting in', seconds: 4, every: 6, drive: [[0, stop], [2, gas]],
  events: Array.from({ length: 11 }, (_, i) => [0.2 + i * 0.1, 'passenger', i / 10] as [number, string, number]) })
const ladder = (at: number[], clutch?: number): Scenario['events'] => at.map((t, i) => [t, 'shift', i + 1, clutch ?? 0])
add({ name: 'manual', mode: 'manual', seconds: 20, drive: [[0, gas], [13, { throttle: 0 }], [15, { throttle: 0.2 }]],
  events: [...ladder([0, 3.2, 7.5, 12])!, [14, 'shift', 3], [15, 'shift', 1], [16, 'shift', 2], [17, 'shift', -1], [18, 'shift', 7]] })
add({ name: 'manual giulia', car: 'giulia', setup: setups.giulia, mode: 'manual', seconds: 20, drive: [[0, gas], [16, stop]], events: ladder([0, 1.9, 3.6, 5.5, 8, 11, 14]) })
add({ name: 'clutch', mode: 'clutch', seconds: 20,
  drive: [[0, { clutch: 1 }], [0.6, { clutch: 0.55, throttle: 0.5 }], [1.4, { throttle: 0.8 }], [4, { clutch: 1, throttle: 0.2 }], [4.5, { throttle: 0.9 }],
    [9, { clutch: 1 }], [9.4, { throttle: 1 }], [15, stop]],
  events: [[0.3, 'shift', 1, 1], [2, 'shift', 2, 0], [4.2, 'shift', 2, 1], [9.2, 'shift', 3, 1]] })
add({ name: 'stall and restart', mode: 'clutch', seconds: 12, every: 6,
  drive: [[0, { clutch: 1 }], [0.6, {}], [3, { clutch: 1 }], [5, { clutch: 0.5, throttle: 0.6 }], [6, { throttle: 0.8 }], [8, stop]],
  events: [[0.3, 'shift', 1, 1], [2.5, 'start', 0], [3.5, 'start', 1]] })
add({ name: 'nitro', seconds: 20, bottle: 4, drive: [[0, gas], [2, { ...gas, nitro: true }], [4, gas], [6, { ...gas, nitro: true }], [16, stop]] })
add({ name: 'nitro a6', car: 'a6', setup: setups.a6, seconds: 14, bottle: 3, drive: [[0, { ...gas, nitro: true }]] })
add({ name: 'nitro in the wet', ground: 'wet', mode: 'manual', seconds: 10, bottle: 9, drive: [[0, { ...gas, nitro: true }]], events: ladder([0, 4]) })
add({ name: 'empty tank', seconds: 12, start: [0, 0, 0, 0, 20], drive: [[0, gas]], events: [[2, 'cut'], [9, 'start', 1]] })
add({ name: 'dead engine', mode: 'manual', seconds: 9, start: [0, 0, 0, 0, 14], drive: [[0, gas], [6, { clutch: 1, throttle: 1 }]], events: [[2, 'kill'], [7, 'start', 1]] })
add({ name: 'far from the origin', seconds: 20, start: [9800, 110, -5350, 2.4, 9], ground: 'flat110', drive: slalom(0.9) })
grounds.flat110 = () => ({ y: 110, surface: 'road' })
for (const hz of [17, 90]) add({ name: `slalom at ${hz} Hz`, hz, every: hz === 17 ? 4 : 30, seconds: 20, start: [0, 0, 0, 0, 13], drive: slalom(0.45) })

// Everything from here on hits something.
const wall = (id: number, x1: number, z1: number, x2: number, z2: number, thickness?: number): Collider =>
  ({ kind: 'wall', id, x1, z1, x2, z2, y: -1, height: 4, ...(thickness ? { thickness } : {}) })
const straight = [wall(8, -200, -8, 200, -8)]
for (const car of three) {
  const base = { car, setup: setups[car], every: 3, seconds: 3, drive: [[0, {}]] as Scenario['drive'] }
  for (const v of [2, 5, 10, 16, 25, 37]) add({ ...base, name: `crash wall 0.00 ${v} ${car}`, objects: straight, start: [0, 0, 0, 0, v] })
  for (const angle of [0.02, 0.3, 0.8, 1.2, 1.48]) for (const v of [9, 24])
    add({ ...base, name: `crash wall ${angle} ${v} ${car}`, objects: straight, start: [0, 0, -4, angle, v] })
  for (const x of [0, 0.5, -0.74]) for (const v of [6, 20])
    add({ ...base, name: `crash pole ${x} ${v} ${car}`, objects: [{ kind: 'pole', id: 3, x, y: 0, z: -9, height: 3, radius: 0.11 }], start: [0, 0, 0, 0, v] })
  for (const v of [3, 15]) add({ ...base, name: `crash signpost ${v} ${car}`, follow: true,
    objects: [{ kind: 'pole', id: 4, x: 0.3, y: 0, z: -9, height: 2.6, radius: 0.05, mass: 18, snap: 5, bounce: 0.05 }], start: [0, 0, 0, 0, v] })
  for (const [x, heading, vz] of [[0, 0, 0], [0.9, 0.2, 9], [-0.4, 1.4, 0]])
    add({ ...base, name: `crash car ${x} ${vz} ${car}`, follow: true, hz: 120, every: 6,
      objects: [{ kind: 'box', id: 555, x, y: 0.11, z: -9, width: 1.7, height: 1.27, length: 4.3, mass: 1275, heading, vx: 0, vz, spin: 0 }], start: [0, 0, 0, 0, 15] })
  add({ ...base, name: `crash fixed box ${car}`, objects: [{ kind: 'box', id: 9, x: 0.6, y: 0, z: -10, width: 1.2, height: 1.1, length: 2, heading: 0.5 }], start: [0, 0, 0, 0, 13] })
  add({ ...base, name: `crash bin ${car}`, follow: true, objects: [{ kind: 'pole', id: 7, x: 0.2, y: 0, z: -7, height: 1, radius: 0.18, mass: 30 }], start: [0, 0, 0, 0, 16] })
}
add({ name: 'crash fence in pieces', seconds: 5, every: 3, drive: [[0, { throttle: 0.6 }]], start: [0, 0, -4, 1.3, 25],
  objects: Array.from({ length: 80 }, (_, i) => i % 2 ? wall(i, i * 2 - 20, -8, i * 2 - 18, -8) : wall(i, i * 2 - 18, -8, i * 2 - 20, -8)) })
for (const hz of [10, 60]) add({ ...scenarios.at(-1)!, name: `crash streamed fence at ${hz} Hz`, hz, stream: true, seconds: 7 })
add({ name: 'crash with a passenger', passenger: 1, seconds: 3, every: 3, drive: [[0, {}]], start: [0, 0, -4, 0.3, 14], objects: straight })
add({ name: 'crash streamed street', car: 'p408', setup: setups.p408, stream: true, follow: true, seconds: 14, start: [0, 0, 0, 0, 14], drive: slalom(0.7),
  objects: Array.from({ length: 60 }, (_, i): Collider => i % 4 === 0 ? wall(i, -7, -i * 5, -7, -i * 5 - 20) : i % 4 === 1 ? wall(i, 7, -i * 5 - 20, 7, -i * 5)
    : i % 4 === 2 ? { kind: 'pole', id: i, x: 3.5 - (i * 7) % 8, y: 0, z: -i * 5, height: 1, radius: 0.2, mass: 25 }
    : { kind: 'box', id: i, x: 5.6 - (i * 5) % 11, y: 0.1, z: -i * 5, width: 1.7, height: 1.3, length: 4.2, mass: 1200, heading: 0.1 * (i % 3) }) })
add({ name: 'crash corner', seconds: 5, every: 3, drive: [[0, gas]], start: [0, 0, 0, 0.6, 12], objects: [wall(1, -20, -9, 9, -9), wall(2, 9, -9, 9, 20), wall(3, 9.4, -30, 9.4, -9.4, 0.4)] })
// Walls at every bearing, because the solver's rounding depends on it.
for (const [i, bearing] of [0.35, 0.9, Math.PI / 2, 2.1, 2.8].entries()) for (const car of three) {
  const c = Math.cos(bearing), k = Math.sin(bearing)
  add({ name: `crash wall at bearing ${bearing.toFixed(2)} ${car}`, car, setup: setups[car], seconds: 3, every: 3, drive: [[0, {}]],
    start: [0, 0, 0, 0.1 * i, 11 + 4 * i], objects: [wall(1, -90 * c + 9 * Math.sin(0.1 * i), -90 * k - 9, 90 * c + 9 * Math.sin(0.1 * i), 90 * k - 9)] })
}
for (const [i, xs] of [[1.1], [-1.1], [1.4, -1.4]].entries()) for (const angle of [Math.PI / 2, -Math.PI / 2, Math.PI - 0.3])
  add({ name: `crash lying beside ${['a wall', 'the other wall', 'two walls'][i]} ${angle.toFixed(2)}`, seconds: 9, every: 6, drive: [[0, {}]],
    objects: xs.map((x, k) => wall(k + 1, x, -20, x, 20, 0.2)), events: [[0, 'roll', angle, 1.5]] })
add({ name: 'crash after a push', seconds: 8, every: 3, drive: [[0, gas], [6, { brake: 1 }]], objects: straight })
add({ name: 'crash off the ramp', ground: 'jump', seconds: 5, every: 3, drive: [[0, gas]], start: [0, 0, 0, 0, 22], objects: [wall(8, -20, -44, 20, -44)] })
add({ name: 'crash bend', seconds: 8, every: 3, drive: [[0, { throttle: 0.7 }]], start: [2, 0, 0, 0, 18],
  objects: Array.from({ length: 24 }, (_, i) => { const at = (k: number) => [40 - 38 * Math.cos(k * 0.06), -38 * Math.sin(k * 0.06)]
    const [x1, z1] = at(i), [x2, z2] = at(i + 1); return wall(i, x1, z1, x2, z2) }) })

const columns = ['x', 'y', 'z', 'heading', 'vx', 'vy', 'vz', 'speed', 'sideSpeed', 'yawRate', 'rpm', 'gear', 'clutch', 'stalled', 'boost', 'steer', 'brake',
  'roll', 'longitudinalG', 'lateralG', 'engineLoad', 'slip', 'grounded', 'overturned', 'travel', 'wheelLoad', 'wheelSpeeds', 'slipRatios', 'slipAngles', 'skids'] as const
const coast = { throttle: 0, brake: 0, steer: 0, handbrake: false }
const out = []
for (const s of scenarios) {
  const hz = s.hz ?? 60, every = s.every ?? Math.round(hz / 4), ground = grounds[s.ground ?? 'flat']
  const objects = (s.objects ?? []).map(o => ({ ...o }))
  const p = await createPhysics(ground, s.stream ? (x, z, r) => objects.filter(o => {
    const [x1, z1, x2, z2] = o.kind === 'wall' ? [o.x1, o.z1, o.x2, o.z2] : [o.x, o.z, o.x, o.z]
    return x + r >= Math.min(x1, x2) && x - r <= Math.max(x1, x2) && z + r >= Math.min(z1, z2) && z - r <= Math.max(z1, z2)
  }) : () => objects)
  if (s.car) p.fit(chassisOf(shapeOf(s.car)))
  if (s.setup) p.tune({ ...stock, ...s.setup })
  if (s.mode) p.setTransmission(s.mode)
  if (s.passenger) p.setPassenger(s.passenger)
  const [x, y, z, heading, speed] = s.start ?? [0, 0, 0, 0, 0]
  p.reset(x, y, z, heading, speed)
  const rows: number[][] = [], hits: number[][] = [], replies: string[] = [], jolts: number[][] = []
  const row = (i: number) => rows.push([i, ...columns.flatMap(k => p.state[k] as number | number[])].map(Number))
  row(0)
  let bottle = s.bottle ?? 0, e = 0, d = 0
  const frames = Math.round(s.seconds * hz)
  for (let i = 1; i <= frames; i++) {
    const t = (i - 1) / hz
    for (; e < (s.events?.length ?? 0) && s.events![e][0] <= t + 1e-9; e++) {
      const [, what, a = 0, b = 0, c = 0] = s.events![e]
      if (what === 'shift') replies.push(p.shift(a as 1, b))
      else if (what === 'start') replies.push(p.start(a))
      else if (what === 'cut') p.cut()
      else if (what === 'kill') p.killEngine()
      else if (what === 'passenger') p.setPassenger(a)
      else if (what === 'roll' || what === 'pitch') {
        // Turned about an axis, this high above the road, at a speed to the south.
        const { body } = (p as unknown as { contacts: Contacts }).contacts
        body.setTranslation({ x: 0, y: b, z: 0 }, true)
        body.setRotation(new Quaternion().setFromAxisAngle(what === 'roll' ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0), a), true)
        body.setLinvel({ x: 0, y: 0, z: c }, true)
      }
    }
    while (d + 1 < s.drive.length && s.drive[d + 1][0] <= t + 1e-9) d++
    p.step(1 / hz, { ...coast, ...s.drive[d][1] }, bottle)
    bottle -= p.nitroUsed
    for (const h of p.state.impacts) {
      hits.push([i, h.id === '@ground' ? -1 : h.id as number, h.x, h.y, h.z, h.localX, h.localZ, h.energy, h.speed, h.impulse, h.vx, h.vz, h.spin, Number(h.wheel ?? false)])
      const o = objects.find(o => o.id === h.id)
      if (s.follow && o && o.kind !== 'wall') Object.assign(o, { vx: h.vx, vz: h.vz, spin: h.spin })
    }
    if (p.state.pothole) jolts.push([i, p.state.pothole.size, p.state.pothole.side])
    if (s.follow) for (const o of objects) if (o.kind !== 'wall') {
      o.x += (o.vx ?? 0) / hz
      o.z += (o.vz ?? 0) / hz
      if (o.kind === 'box') o.heading += (o.spin ?? 0) / hz
    }
    if (i % every === 0 || i === frames) row(i)
  }
  const pose = p.renderState
  out.push({ ...s, hz, every, start: [x, y, z, heading, speed], rows, hits, jolts, replies, bottleLeft: bottle,
    pose: [pose.x, pose.y, pose.z, pose.heading, pose.steer, pose.roll, pose.quaternion.w] })
  p.dispose()
}

// The parts that need no solver, compared to the last few bits.
const tyres = []
for (const v of [-19, -0.3, 0, 0.3, 19]) for (const load of [0, 160, 2100, 8500]) for (const side of [-3, 0, 0.4]) for (const force of [-4600, -780, 0, 600, 4400]) {
  const w = new Tyre()
  w.reset(v)
  const got: number[] = []
  for (let i = 0; i < 6; i++) {
    w.prepare(load < 1000, v, side, 0.92 - 0.1 * i, load, 2100, 0.014, i === 2 ? 900 : 0, [0, 0, 0, 1, 0.08, 0.02][i], v > 1)
    w.finish(force)
    got.push(w.tread, w.fx, w.fy, w.slipRatio, w.skid)
  }
  tyres.push([v, load, side, force, ...got])
}
const shapes = Object.keys(setups).map(id => {
  const s = shapeOf(id)
  measure(s)
  return { id, chassis: chassisOf(s), cab: { ...cab },
    fitted: s.tail.length ? [top(s, 0, 0), top(s, 0.5, 0.9), top(s, -0.6, 1.4), rear(s, 0.2, 0.9), rear(s, -0.55, 0.7), perch(s).z, perch(s).y, Number(perch(s).lid)] : [] }
})
// Ten digits show a difference of a micrometre anywhere on the map.
const short = (list: number[][]) => list.map(r => r.map(v => Number(v.toPrecision(10))))
for (const s of out) { s.rows = short(s.rows); s.hits = short(s.hits) }
const json = JSON.stringify({ columns, scenarios: out, tyres, shapes })
const file = new URL('car.json.gz', import.meta.url)
const packed = gzipSync(json, { level: 9 })
writeFileSync(file, packed)
console.log(`${out.length} scenarios, ${out.reduce((n, s) => n + s.hits.length, 0)} impacts, ${(json.length / 1e6).toFixed(1)} MB, ${(packed.length / 1e6).toFixed(2)} MB packed`)
