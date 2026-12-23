import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cabinGain, DriverInertia } from '../src/driver/inertia'
import { createPhysics } from '../src/physics'

const road = { speed: 14, sideSpeed: 0, yawRate: 0, longitudinalG: 0, lateralG: 0,
  grounded: true, travel: [0, 0, 0, 0], impacts: [] }
const bend = { ...road, yawRate: .35, lateralG: .5, longitudinalG: -.6 }
const hit = { id: 'barrier', localX: 0, localZ: -1.6, energy: .85 }
const pose = (m: DriverInertia) => [m.x, m.y, m.z, m.look, m.slip, m.fov]

test('loads from the simulated Yugo move the driver left on a right bend and forward under braking', async t => {
  const car = await createPhysics(() => ({ y: 0, surface: 'road' }), () => [])
  t.after(() => car.dispose())
  const m = new DriverInertia()
  for (const hz of [30, 120]) {
    for (const braking of [false, true]) {
      car.reset(0, 0, 0, 0, 14)
      m.reset()
      const input = { throttle: 0, brake: braking ? 1 : 0, steer: braking ? 0 : .5, handbrake: false }
      for (let i = 0; i < hz/2; i++) m.step(1/hz, car.step(1/hz, input))
      if (braking) assert.ok(m.z < -.006)
      else assert.ok(m.x < -.002 && m.look > .003)
    }
  }
})

test('driver lags the measured acceleration and previews the actual bend', () => {
  const right = new DriverInertia().step(1, bend)
  const left = new DriverInertia().step(1, { ...bend, lateralG: -.5, yawRate: -.35, longitudinalG: .6 })
  assert.ok(right.x < 0 && right.z < 0 && right.look > 0 && right.slip === 0)
  assert.ok(left.x === -right.x && left.z === -right.z && left.look === -right.look)
  const locked = { ...road, steer: .6 }
  const straight = new DriverInertia().step(1, locked)
  assert.deepEqual([straight.x, straight.z, straight.look], [0, 0, 0])
  const stopped = new DriverInertia().step(1, { ...bend, speed: 0 })
  assert.deepEqual(pose(stopped), [0, 0, 0, 0, 0, 0])
})

test('a slide favours the line of travel, with no automatic look while reversing, in flight or looking manually', () => {
  const slide = { ...bend, sideSpeed: -8 }
  const m = new DriverInertia().step(1, slide)
  assert.ok(m.look < 0 && m.look >= -.051 && m.slip < 0 && m.slip >= -.21)
  m.step(1/60, slide, false)
  assert.ok(m.look < 0 && m.slip < 0, 'ease out of the preview')
  m.step(2, slide, false)
  assert.ok(Math.abs(m.look)+Math.abs(m.slip) < 1e-6)
  for (const sample of [{ ...slide, speed: -7 }, { ...slide, grounded: false }]) {
    const other = new DriverInertia().step(1, sample)
    assert.equal(other.look, 0)
    assert.equal(other.slip, 0)
  }
})

test('suspension movement is transient, static loads and airborne droop do not bob the head', () => {
  const kerb = { ...road, travel: [.08, .01, 0, 0] }
  const m = new DriverInertia().step(0, kerb)
  assert.equal(m.y, 0)
  m.step(.06, road)
  assert.ok(m.y > 0)
  m.step(2, road).step(.06, kerb)
  assert.ok(m.y < 0)
  m.step(3, kerb)
  assert.ok(Math.abs(m.y) < 1e-8)
  m.reset()
  m.step(.016, road).step(.08, { ...road, travel: [-.11,-.11,-.11,-.11], grounded: false })
  assert.equal(m.y, 0)
})

test('contact and landing impulses are directional, bounded and only applied once', () => {
  const crash = { ...road, impacts: [hit] }
  const m = new DriverInertia().step(.05, crash, true, hit.energy)
  assert.deepEqual(pose(m), pose(new DriverInertia().step(.05, crash)), 'do not double the impact signal')
  assert.ok(m.z < -.02 && m.y < 0 && m.x === 0)
  const initial = pose(m)
  m.step(0, crash)
  assert.deepEqual(pose(m), initial)
  m.step(.8, road)
  assert.ok(Math.abs(m.y)+Math.abs(m.z) < 1e-6)
  const side = { ...hit, localX: .8, localZ: 0 }
  for (let i = 0; i < 30; i++) {
    m.step(1/60, { ...road, impacts: [side, hit] })
    assert.ok(m.x > 0 && m.x <= .024 && m.y >= -.017 && m.z >= -.027)
  }
  m.reset()
  m.step(.04, { ...road, impacts: [{ ...hit, id: '@ground' }] })
  assert.ok(m.y < -.013 && m.x === 0 && m.z === 0)
})

test('step loads, contact kick and release are independent of render rate', () => {
  function run(hz: number) {
    const m = new DriverInertia().step(0, road)
    const turn = { ...bend, speed: 24, sideSpeed: 6, travel: [.05, .01, -.02, -.03] }
    const result: number[] = []
    for (let i = 0; i < hz; i++) {
      m.step(1/hz, !i ? { ...turn, impacts: [hit] } : i < hz/2 ? turn : road)
      if (i+1 === hz/2 || i+1 === hz) result.push(...pose(m))
    }
    return result
  }
  const reference = run(60)
  for (const hz of [20,30,90,120,144]) {
    run(hz).forEach((v,i) => assert.ok(Math.abs(v-reference[i]) < 1e-10, hz+' Hz at '+i))
  }
})

test('changing views or enabling reduced motion clears the previous load and impact history', () => {
  const m = new DriverInertia().step(.05, { ...bend, speed: 60, impacts: [hit] })
  assert.ok(m.fov <= 3.1)
  m.reset()
  assert.deepEqual(pose(m), [0,0,0,0,0,0])
  m.step(.05, bend).step(.05, { ...bend, impacts: [hit] }, true, 1, true)
  assert.deepEqual(pose(m), [0,0,0,0,0,0])
  const steady = { ...road, travel: [.07,.05,-.06,-.07] }
  assert.deepEqual(pose(m.step(.02, steady)), pose(new DriverInertia().step(.02, steady)))
  assert.ok(cabinGain(1.515, 900) < cabinGain(16/9, 900))
  assert.ok(cabinGain(16/9, 610) < cabinGain(16/9, 900))
})
