import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { createPhysics, type DriveInput } from '../src/physics'
import { tyreMark } from '../src/tyre-marks'

type Wheels = Parameters<typeof tyreMark>[0]
const axles = (front: number, rear = front) => [front, front, rear, rear]
const KEYS = { digitalPedals: true, digitalSteer: true, brakeOnly: true }
const FEET = { throttle: 0, brake: 0, steer: 0, handbrake: false, brakeOnly: true }

function marks(change: Partial<Wheels> = {}) {
  const s: Wheels = {
    vx: 0, vz: -16, brake: 0, grounded: true, wheelSpeeds: axles(16), wheelLoad: axles(2290, 1530),
    wheelSurfaces: ['road', 'road', 'road', 'road'], wheelGrip: axles(1),
    slipRatios: axles(0), slipAngles: axles(0), skids: axles(0),
    ...change,
  }
  return [0, 1, 2, 3].map(wheel => tyreMark(s, wheel))
}

/** Drive the real car on a flat road and sample every tyre at 120 Hz.
 * It starts at speed in the gear that suits it, or from rest it runs up
 * through the gears on the keys the way a player gets there. */
async function drive(t: TestContext, kmh: number, input: Partial<DriveInput>, seconds: number, grip = 1, fromRest = false) {
  const car = await createPhysics(() => ({ y: 0, surface: 'road', grip }), () => [])
  t.after(() => car.dispose())
  car.reset(0, 0, 0, 0, fromRest ? 0 : kmh / 3.6)
  for (let i = 0; fromRest && Math.hypot(car.state.vx, car.state.vz) < kmh / 3.6; i++) {
    assert.ok(i < 40 * 120)
    car.step(1 / 120, { ...FEET, digitalPedals: true, throttle: 1 })
  }
  const rows: { speed: number; travelled: number; mark: number[] }[] = []
  let travelled = 0
  for (let i = 0; i < seconds * 120; i++) {
    car.step(1 / 120, { ...FEET, ...input })
    const s = car.state, speed = Math.hypot(s.vx, s.vz)
    travelled += speed / 120
    rows.push({ speed, travelled, mark: [0, 1, 2, 3].map(wheel => tyreMark(s, wheel)) })
  }
  return rows
}

test('a hard stop on the keys lays a pair of front stripes from the first metres to a walking pace', async t => {
  const rows = await drive(t, 80, { ...KEYS, brake: 1 }, 5)
  const start = rows.findIndex(r => Math.min(r.mark[0], r.mark[1]) > 0.3)
  assert.ok(start >= 0 && rows[start].travelled < 6)
  const stripe = rows.slice(start).filter(r => r.speed > 7)
  assert.ok(stripe.length > 150)
  for (const r of stripe) {
    assert.ok(Math.min(r.mark[0], r.mark[1]) > 0.2)
    assert.ok(Math.abs(r.mark[0] - r.mark[1]) < 0.05)
  }
  assert.ok(stripe.filter(r => r.mark[0] > 0.45).length > stripe.length * 0.7)
  // The assist keeps the wheels turning, so the rubber is lighter than a lock-up.
  assert.ok(stripe.filter(r => Math.max(r.mark[0], r.mark[1]) < 0.8).length > stripe.length * 0.8)
  assert.ok(rows.every(r => Math.max(r.mark[2], r.mark[3]) < 0.08))
  const last = rows.at(-1)!
  assert.ok(last.speed < 0.3)
  assert.deepEqual(last.mark, [0, 0, 0, 0])
})

test('a hard stop from town speed in a low gear lays the same stripes as one from the open road', async t => {
  const mean = (rows: Awaited<ReturnType<typeof drive>>) => rows.reduce((sum, r) => sum + r.mark[0] + r.mark[1], 0) / (2 * rows.length)
  const fast = (await drive(t, 80, { ...KEYS, brake: 1 }, 2)).filter(r => r.travelled > 6 && r.speed > 9)
  // The gearbox is still in first at 30 and 40 km/h and in second at 60.
  for (const kmh of [30, 40, 60]) {
    const rows = await drive(t, kmh, { ...KEYS, brake: 1 }, 4, 1, true)
    const start = rows.findIndex(r => Math.min(r.mark[0], r.mark[1]) > 0.4)
    assert.ok(start >= 0 && rows[start].travelled < 5)
    const stripe = rows.slice(start).filter(r => r.speed > 4.4)
    assert.ok(stripe.length > 40)
    for (const r of stripe) assert.ok(Math.min(r.mark[0], r.mark[1]) > 0.4 && Math.max(r.mark[0], r.mark[1]) < 0.8)
    assert.ok(Math.abs(mean(stripe.filter(r => r.speed > 5.5)) - mean(fast)) < 0.08)
    assert.ok(rows.every(r => Math.max(r.mark[2], r.mark[3]) < 0.08))
    const last = rows.at(-1)!
    assert.ok(last.speed < 0.3)
    assert.deepEqual(last.mark, [0, 0, 0, 0])
  }
})

test('a pedal on the floor prints from the lower slip a low gear holds the weighted tyres at', () => {
  const stop = (brake: number, front: number, rear = front * 0.7) =>
    marks({ brake, slipRatios: axles(front, rear), wheelLoad: axles(2810, 935) })
  const low = stop(1, -0.066, -0.048), high = stop(1, -0.1, -0.046)
  assert.ok(low[0] > 0.5 && low[0] > high[0] * 0.9 && high[0] < 0.8)
  // The rear tyres have had their weight thrown forward.
  assert.ok(low[2] < 0.02 && high[2] < 0.02)
  // The same slip under a lighter foot is firm braking and leaves nothing.
  assert.ok(stop(0, -0.066)[0] < 0.02 && stop(0.6, -0.066)[0] < 0.02)
  const firm = stop(0.8, -0.062)[0]
  assert.ok(firm > 0.1 && firm < low[0] * 0.8)
  assert.deepEqual(stop(0.6, -0.045), [0, 0, 0, 0])
  assert.deepEqual(stop(0.3, -0.025), [0, 0, 0, 0])
  // The pedal alone prints nothing: the tyre still has to be slipping.
  assert.deepEqual(stop(1, 0), [0, 0, 0, 0])
  assert.deepEqual(stop(1, -0.02), [0, 0, 0, 0])
})

test('a trigger that locks the fronts lays darker stripes than the threshold stop', async t => {
  const rows = await drive(t, 80, { brake: 1 }, 2)
  // The wheels take half a second to stop turning.
  const locked = rows.filter(r => r.travelled > 13 && r.speed > 7)
  assert.ok(locked.length > 60)
  assert.ok(locked.every(r => Math.min(r.mark[0], r.mark[1]) > 0.9))
})

test('gentle braking and a steady cruise leave the road clean', async t => {
  const braking = await drive(t, 80, { brake: 0.3 }, 3)
  assert.ok(braking.at(-1)!.speed < 60 / 3.6)
  const cruise = await drive(t, 60, { throttle: 0.4 }, 3)
  for (const r of [...braking, ...cruise]) assert.ok(Math.max(...r.mark) < 0.02)
})

test('the handbrake lays rear stripes only', async t => {
  const rows = (await drive(t, 60, { handbrake: true }, 2.5)).slice(60)
  for (const r of rows) {
    assert.ok(Math.min(r.mark[2], r.mark[3]) > 0.5)
    assert.ok(Math.max(r.mark[0], r.mark[1]) < 0.02)
  }
})

test('a wet road takes much less rubber from the same stop', async t => {
  const strength = (rows: Awaited<ReturnType<typeof drive>>) => {
    const fast = rows.filter(r => r.travelled > 8 && r.speed > 9)
    return fast.reduce((sum, r) => sum + r.mark[0] + r.mark[1], 0) / (2 * fast.length)
  }
  const dry = strength(await drive(t, 80, { ...KEYS, brake: 1 }, 2))
  const wet = strength(await drive(t, 80, { ...KEYS, brake: 1 }, 2, 0.72))
  assert.ok(wet > 0.04 && wet < dry * 0.4)
})

test('load, surface and speed decide what a sliding tyre leaves behind', () => {
  const sliding = { skids: axles(1), slipAngles: axles(0.38) }
  assert.deepEqual(marks(sliding), [1, 1, 1, 1])
  assert.deepEqual(marks({ ...sliding, grounded: false }), [0, 0, 0, 0])
  const lifted = marks({ ...sliding, wheelLoad: [0, 4560, 1530, -40] })
  assert.ok(lifted[0] === 0 && lifted[3] === 0 && lifted[1] === 1 && lifted[2] === 1)
  const mixed = marks({ ...sliding, wheelSurfaces: ['road', 'grass', 'water', 'paving'] })
  assert.ok(mixed[1] > 0.2 && mixed[1] < 0.6 && mixed[2] === 0 && mixed[3] === 1)
  const damp = marks({ ...sliding, wheelGrip: axles(0.86) }), soaked = marks({ ...sliding, wheelGrip: axles(0.72) })
  assert.ok(soaked[0] > 0.1 && soaked[0] < damp[0] && damp[0] < 0.6)
  // A locked wheel at a crawl has nothing to drag. A spinning one does.
  const crawl = { vz: -1, wheelSpeeds: axles(0), skids: axles(1), slipRatios: axles(-1) }
  assert.deepEqual(marks(crawl), [0, 0, 0, 0])
  const spin = marks({ ...crawl, vz: 0, wheelSpeeds: axles(9, 0), slipRatios: axles(1, 0), skids: axles(1, 0) })
  assert.ok(spin[0] === 1 && spin[2] === 0)
  for (const out of [lifted, mixed, soaked, spin]) assert.ok(out.every(v => v >= 0 && v <= 1))
})

test('the loaded outside tyres scuff in a bend at the limit, and an ordinary bend leaves nothing', () => {
  const lean = [3800, 760, 2400, 650]
  const limit = marks({ slipAngles: [-0.13, -0.14, -0.09, -0.09], skids: [0.05, 0.18, 0.01, 0.03], wheelLoad: lean })
  assert.ok(limit[0] > 0.3 && limit[0] < 0.6)
  assert.ok(limit[1] < 0.08 && limit[3] < 0.08 && limit[2] < limit[0])
  assert.deepEqual(marks({ slipAngles: axles(-0.05, -0.03), wheelLoad: [2900, 1650, 1900, 1150] }), [0, 0, 0, 0])
  // Braking drags more rubber off than cornering at the same share of grip.
  const stop = marks({ slipRatios: axles(-0.13, 0), wheelLoad: axles(3000, 800) })
  const bend = marks({ slipAngles: axles(0.14, 0), wheelLoad: axles(3000, 800) })
  assert.ok(stop[0] > bend[0] && bend[0] > 0.3 && stop[0] < 0.8)
})

test('a junction taken on the keys leaves the road clean, and a fast bend scuffs under the outside tyres', async t => {
  // Run up through the gears, then turn right, which leans on the left tyres.
  const bend = (kmh: number, input: Partial<DriveInput>, seconds = 2.5) =>
    drive(t, kmh, { throttle: 0.3, steer: 1, ...input }, seconds, 1, true)
  for (const kmh of [20, 25, 30, 35, 40]) {
    const rows = await bend(kmh, KEYS)
    assert.ok(rows.every(r => Math.max(r.mark[0], r.mark[2], r.mark[3]) < 0.08))
    // The light inside tyre may chirp once, on a gear change, and no more.
    assert.ok(rows.every(r => r.mark[1] < 0.25))
    assert.ok(rows.filter(r => r.mark[1] >= 0.08).length < rows.length * 0.15)
  }
  for (const [kmh, input] of [[30, KEYS], [30, { ...KEYS, throttle: 0 }], [40, { ...KEYS, throttle: 0 }]] as const) {
    for (const r of await bend(kmh, input)) assert.ok(Math.max(...r.mark) < 0.08)
  }
  // Tapping the key to change lane is no bend at all.
  for (const kmh of [30, 60]) {
    const tap = [...await bend(kmh, KEYS, 0.35), ...await bend(kmh, { ...KEYS, steer: -1 }, 0.35)]
    assert.ok(tap.every(r => Math.max(...r.mark) < 0.08))
  }
  for (const kmh of [60, 70]) {
    const rows = (await bend(kmh, { ...KEYS, throttle: 0.5 })).slice(84)
    assert.ok(rows.filter(r => r.mark[0] > 0.3).length > rows.length * 0.8)
    // Lighter than the stripes of a hard stop, and nothing from the inside.
    assert.ok(rows.every(r => r.mark[0] < 0.5 && r.mark[1] < 0.08 && r.mark[2] < r.mark[0] + 0.02 && r.mark[3] < 0.08))
  }
  // A firm bend on a stick, short of the limit, is ordinary driving.
  for (const steer of [0.5, 0.7]) {
    for (const r of await bend(60, { steer, throttle: 0.5 })) assert.ok(Math.max(...r.mark) < 0.02)
  }
})

test('a sliding tyre has to cover ground to leave rubber', () => {
  // The solver counts a skid from well short of peak grip.
  assert.deepEqual(marks({ skids: axles(0.24), slipAngles: axles(0.12), vz: -8, wheelSpeeds: axles(8) }), [0, 0, 0, 0])
  // The inside front as the wheel goes hard over at 20 km/h.
  const twitch = marks({
    skids: [0.22, 0.97, 0, 0], slipRatios: [0.016, 0.1, 0, 0], slipAngles: [-0.154, -0.222, -0.038, -0.045],
    vz: -5.6, wheelSpeeds: axles(5.6), wheelLoad: [3890, 1000, 2300, 560],
  })
  assert.ok(twitch[1] < 0.08 && twitch[0] === 0 && twitch[2] + twitch[3] === 0)
  // The same light tyre spun up under power lays a faint stripe.
  const peel = marks({ skids: [0, 1, 0, 0], slipRatios: [0.02, 0.6, 0, 0], wheelSpeeds: [8, 20, 8, 8], vz: -8, wheelLoad: [3300, 1000, 2300, 960] })
  assert.ok(peel[1] > 0.15 && peel[1] < 0.4 && peel[0] === 0)
  const sideways = marks({ skids: axles(1), slipAngles: axles(0.6), vz: -8, wheelSpeeds: axles(8) })
  const locked = marks({ skids: axles(1), slipRatios: axles(-1), vz: -6, wheelSpeeds: axles(0) })
  assert.deepEqual(sideways, [1, 1, 1, 1])
  assert.deepEqual(locked, [1, 1, 1, 1])
})

