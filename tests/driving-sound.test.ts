import assert from 'node:assert/strict'
import test from 'node:test'
import { createPhysics } from '../src/physics'
import { tyreSound } from '../src/audio/tyres'

type Tyres = Parameters<typeof tyreSound>[0]
const axles = (front: number, rear = front) => [front, front, rear, rear]

function sound(change: Partial<Tyres> = {}) {
  const s: Tyres = {
    speed: 16, grounded: true, wheelSpeeds: axles(16), wheelLoad: axles(2280, 1520),
    wheelSurfaces: ['road', 'road', 'road', 'road'], wheelGrip: axles(1),
    slipRatios: axles(0), slipAngles: axles(0), skids: axles(0),
    ...change,
  }
  return tyreSound(s, Math.abs(s.speed))
}

test('a loaded tyre scrubs before peak grip, then squeals progressively', () => {
  const turn = (angle: number) => sound({ slipAngles: axles(angle, 0) })
  assert.equal(turn(0.04).scrubLevel, 0)
  assert.equal(turn(0.04).frontLevel, 0)
  const onset = turn(0.08), peak = turn(0.14), slide = turn(0.36)
  assert.ok(onset.scrubLevel > onset.frontLevel && onset.frontLevel > 0)
  assert.ok(onset.scrubLevel < peak.scrubLevel)
  assert.ok(onset.frontLevel < peak.frontLevel && peak.frontLevel < slide.frontLevel * 0.2)
  assert.equal(slide.rearLevel, 0)
  assert.deepEqual(turn(-0.36), slide)
  const combined = sound({ slipRatios: axles(0.05, 0), slipAngles: axles(0.07, 0) })
  assert.ok(combined.scrubLevel > onset.scrubLevel)
})

test('front push, rear breakaway and outside-wheel load give different position and tone', () => {
  const front = sound({ slipAngles: axles(0.34, 0), wheelLoad: [3800, 760, 1520, 1520] })
  const right = sound({ slipAngles: axles(-0.34, 0), wheelLoad: [760, 3800, 1520, 1520] })
  const rear = sound({ slipAngles: axles(0, -0.34), wheelLoad: [2280, 2280, 500, 2540] })
  assert.ok(front.frontPan < -0.1 && front.frontPan === -right.frontPan)
  assert.equal(front.frontLevel, right.frontLevel)
  assert.ok(rear.rearPan > 0.1 && rear.rearLevel > 0 && rear.frontLevel === 0)
  assert.ok(front.frontRate > rear.rearRate && front.scrubHz > rear.scrubHz)
  const lifted = sound({ slipAngles: [0.56, 0, 0, 0], wheelLoad: [0, 4560, 1520, 1520] })
  assert.equal(lifted.frontLevel, 0)
  assert.equal(lifted.scrubLevel, 0)
})

test('a creeping or stationary car only squeals if a wheel is actually spinning', () => {
  const parked = { speed: 0, wheelSpeeds: axles(0), slipRatios: axles(1, 0), skids: axles(1, 0) }
  const crawl = sound({ ...parked, speed: 1, wheelSpeeds: axles(1) })
  assert.equal(crawl.frontLevel + crawl.scrubLevel, 0)
  const spin = sound({ ...parked, wheelSpeeds: axles(10, 0) })
  assert.ok(spin.frontLevel > 0.2 && spin.rearLevel === 0)
  assert.equal(sound({ ...parked, wheelSpeeds: axles(18, 0), skids: axles(0), slipRatios: axles(0) }).frontLevel, 0)
  const reverse = sound({ ...parked, wheelSpeeds: axles(-10, 0), slipRatios: axles(-1, 0) })
  assert.deepEqual(spin, reverse)
  const hill = { ...parked, wheelSpeeds: axles(10, 0) }
  assert.equal(sound({ ...hill, speed: -0.1 }).frontRate, sound({ ...hill, speed: 0.1 }).frontRate)
  assert.ok(sound({ ...parked, wheelSpeeds: axles(20, 0) }).frontRate > spin.frontRate)
  assert.equal(sound(parked).frontLevel, 0)
})

test('brake lock trades rolling sound for lower sliding noise, also in reverse', () => {
  const lock = { slipRatios: axles(-1), wheelSpeeds: axles(0), skids: axles(1) }
  const stoppedWheels = sound(lock)
  const reverse = sound({ ...lock, speed: -16, slipRatios: axles(1) })
  const slide = sound({ slipAngles: axles(0.38), skids: axles(1) })
  assert.deepEqual(stoppedWheels, reverse)
  assert.equal(stoppedWheels.tread, 0)
  assert.ok(stoppedWheels.rolling < slide.rolling)
  assert.ok(stoppedWheels.scrubHz < slide.scrubHz && stoppedWheels.scrubLevel > slide.scrubLevel)
  assert.ok(stoppedWheels.frontRate < slide.frontRate && stoppedWheels.rearRate < slide.rearRate)
})

test('each wheel samples its own road condition and cuts out airborne', () => {
  const slipping = { skids: axles(1), slipAngles: axles(0.38) }
  const dry = sound(slipping)
  const wet = sound({ ...slipping, wheelGrip: axles(0.72) })
  const mixed = sound({ ...slipping, wheelSurfaces: ['grass', 'paving', 'water', 'grass'] })
  assert.ok(mixed.frontPan > 0 && mixed.rearLevel === 0 && mixed.roughness > dry.roughness)
  assert.ok(wet.frontLevel < dry.frontLevel && wet.rearLevel < dry.rearLevel)
  assert.ok(sound({ slipAngles: axles(0.05), wheelGrip: axles(0.72) }).scrubLevel > 0)
  for (const muted of [sound({ ...slipping, grounded: false }), sound({ ...slipping, wheelLoad: axles(0) })]) {
    assert.equal(muted.frontLevel + muted.rearLevel + muted.scrubLevel + muted.rolling, 0)
    assert.ok(Object.values(muted).every(Number.isFinite))
  }
})

test('combined axle power stays inside the single-skid budget after a landing', () => {
  for (const load of [0, 250, 1900, 4500, 11400]) {
    for (const speed of [-12, 0, 3, 12, 50]) {
      const out = sound({ speed, skids: axles(1), slipAngles: axles(1), wheelLoad: axles(load) })
      assert.ok(Math.hypot(out.frontLevel, out.rearLevel) <= 0.253)
      assert.ok(out.scrubLevel <= 0.22 && out.rolling <= 1)
      assert.ok(Object.values(out).every(Number.isFinite))
    }
  }
})

test('a straight handbrake pull sounds at the rear across frame rates and clears on reset', async t => {
  const car = await createPhysics(() => ({ y: 0, surface: 'road' }), () => [])
  t.after(() => car.dispose())
  const read = () => tyreSound(car.state, Math.hypot(car.state.vx, car.state.vz))
  const levels = [24, 60, 144].map(hz => {
    car.reset(0, 0, 0, 0, 14)
    for (let i = 0; i < hz / 2; i++) {
      car.step(1 / hz, { brake: 0, throttle: 0, steer: 0, handbrake: true })
      assert.ok(read().frontLevel < 0.01)
    }
    const level = read().rearLevel
    assert.ok(level > 0.08)
    car.reset(0, 0, 0, 0)
    const reset = read()
    assert.equal(reset.frontLevel + reset.rearLevel + reset.scrubLevel + reset.rolling, 0)
    return level
  })
  assert.ok(Math.max(...levels) - Math.min(...levels) < 0.001)
})
