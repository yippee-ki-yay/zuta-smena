import assert from 'node:assert/strict'
import test from 'node:test'
import { createPhysics } from '../src/physics'
import { tyreSound } from '../src/audio/tyres'
import { brakeSound } from '../src/audio/brakes'

type Tyres = Parameters<typeof tyreSound>[0]
const axles = (front: number, rear = front) => [front, front, rear, rear]

function sound(change: Partial<Tyres> = {}) {
  const s: Tyres = {
    speed: 16, brake: 0, grounded: true, wheelSpeeds: axles(16), wheelLoad: axles(2280, 1520),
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

test('tyres held at the braking threshold howl below a lock-up, and little in the wet or at a crawl', () => {
  const stop = (ratio: number, change: Partial<Tyres> = {}) =>
    sound({ slipRatios: axles(ratio, ratio / 2), wheelLoad: axles(3000, 810), ...change })
  const gentle = stop(-0.03), firm = stop(-0.08), threshold = stop(-0.1)
  const locked = stop(-1, { wheelSpeeds: axles(0, 16), skids: axles(1, 0) })
  assert.equal(gentle.frontLevel, 0)
  assert.ok(firm.frontLevel > 0.03 && firm.frontLevel < threshold.frontLevel)
  assert.ok(threshold.frontLevel > 0.1 && threshold.frontLevel < locked.frontLevel * 0.8)
  assert.ok(threshold.frontRate > 0.71 && threshold.rearLevel < 0.01 && threshold.frontPan === 0)
  assert.deepEqual(stop(0.1, { speed: -16, wheelSpeeds: axles(-16) }), threshold)
  const wet = stop(-0.1, { wheelGrip: axles(0.72) })
  assert.ok(wet.frontLevel > 0 && wet.frontLevel < threshold.frontLevel * 0.45)
  const town = stop(-0.1, { speed: 8, wheelSpeeds: axles(7.2) })
  const crawl = stop(-0.1, { speed: 2.6, wheelSpeeds: axles(2.3) })
  assert.ok(town.frontLevel > threshold.frontLevel * 0.9 && crawl.frontLevel < threshold.frontLevel * 0.2)
  // Driving the wheels at the same slip is traction, and stays a scrub.
  assert.ok(stop(0.1).frontLevel < threshold.frontLevel * 0.4)
})

test('a pedal on the floor howls from the lower slip a low gear holds the weighted tyres at', () => {
  const stop = (brake: number, ratio: number, change: Partial<Tyres> = {}) =>
    sound({ brake, slipRatios: axles(ratio, -0.048), wheelLoad: axles(2810, 935), ...change })
  const low = stop(1, -0.066), high = stop(1, -0.1)
  assert.ok(low.frontLevel > 0.1 && low.frontLevel > high.frontLevel * 0.8 && high.frontLevel < 0.2)
  // The rear tyres have had their weight thrown forward.
  assert.ok(low.rearLevel < 0.01 && high.rearLevel < 0.01)
  // The same slip under a lighter foot is firm braking, and stays a scrub.
  assert.ok(stop(0, -0.066).frontLevel < low.frontLevel * 0.2 && stop(0.6, -0.066).frontLevel < low.frontLevel * 0.2)
  const firm = stop(0.8, -0.062)
  assert.ok(firm.frontLevel > 0.03 && firm.frontLevel < low.frontLevel * 0.8)
  assert.equal(stop(0.3, -0.025).frontLevel, 0)
  // The pedal alone makes no sound: the tyre still has to be slipping.
  assert.equal(stop(1, -0.015).frontLevel, 0)
  assert.deepEqual(stop(1, 0.066, { speed: -16, wheelSpeeds: axles(-16), slipRatios: axles(0.066, 0.048) }), low)
  // Slip the other way is the engine winning against the brakes.
  assert.ok(stop(1, 0.066).frontLevel < low.frontLevel * 0.2)
  const wet = stop(1, -0.056, { wheelGrip: axles(0.72) })
  assert.ok(wet.frontLevel > 0 && wet.frontLevel < low.frontLevel * 0.45)
})

test('the loaded outside tyre sings in a bend at the limit, short of a slide', () => {
  const bend = { slipAngles: [-0.13, -0.14, -0.08, -0.09], skids: [0.05, 0.16, 0, 0.01] }
  const flat = sound(bend)
  const leaning = sound({ ...bend, wheelLoad: [3800, 760, 2400, 650] })
  assert.ok(leaning.frontLevel > flat.frontLevel * 1.3 && leaning.frontLevel > 0.06)
  assert.ok(leaning.frontPan < -0.2 && leaning.rearLevel < leaning.frontLevel)
  const slide = sound({ slipAngles: axles(-0.36, -0.1), skids: axles(1, 0), wheelLoad: [3800, 760, 2400, 650] })
  assert.ok(leaning.frontLevel < slide.frontLevel * 0.5)
  const ordinary = sound({ slipAngles: axles(-0.06, -0.04), wheelLoad: [3000, 1560, 1950, 1090] })
  assert.ok(ordinary.frontLevel < 0.005 && ordinary.rearLevel === 0)
})

test('pads rush with pedal pressure and wheel speed, and old shoes squeal over the last metres', () => {
  const brake = (pedal: number, front: number, rear = front) => brakeSound({ brake: pedal, wheelSpeeds: axles(front, rear) })
  for (const quiet of [brake(0, 20), brake(1, 0), brake(0, 0)]) assert.equal(quiet.rushLevel + quiet.squealLevel, 0)
  const light = brake(0.3, 20), firm = brake(0.6, 20), full = brake(1, 20)
  assert.ok(light.rushLevel > 0 && light.rushLevel < full.rushLevel * 0.2)
  assert.ok(light.rushLevel < firm.rushLevel && firm.rushLevel < full.rushLevel)
  assert.ok(brake(1, 8).rushLevel < full.rushLevel && brake(1, 8).rushHz < full.rushHz)
  assert.deepEqual(brake(1, -20), full)
  // Locked fronts carry their pads round with nothing to rub.
  assert.ok(brake(1, 0, 20).rushLevel < full.rushLevel * 0.6)
  assert.equal(full.squealLevel, 0)
  assert.equal(brake(1, 6).squealLevel, 0)
  const last = brake(1, 1.5), feathered = brake(0.3, 1.5)
  assert.ok(last.squealLevel > 0.04 && feathered.squealLevel > 0 && feathered.squealLevel < last.squealLevel * 0.4)
  assert.ok(brake(1, 0, 1.5).squealLevel === last.squealLevel && brake(1, 1.5, 0).squealLevel === 0)
  assert.ok(brake(1, 0.5).squealHz < brake(1, 4).squealHz)
  for (const pedal of [0, 0.5, 1, 3]) {
    for (const speed of [-40, 0, 0.2, 3, 60]) {
      const out = brake(pedal, speed)
      assert.ok(out.rushLevel <= 0.5 && out.squealLevel <= 0.06)
      assert.ok(Object.values(out).every(v => Number.isFinite(v) && v >= 0))
    }
  }
})

test('a hard stop on the keys is heard from the first metres to a walking pace, then squeaks to rest', async t => {
  let grip = 1
  const car = await createPhysics(() => ({ y: 0, surface: 'road', grip }), () => [])
  t.after(() => car.dispose())
  const stop = (input: { brake: number, digitalPedals?: boolean, handbrake?: boolean }) => {
    car.reset(0, 0, 0, 0, 80 / 3.6)
    const rows: { speed: number, travelled: number, tyres: number, rear: number, rush: number, squeal: number }[] = []
    let travelled = 0
    for (let i = 0; i < 600; i++) {
      car.step(1 / 120, { throttle: 0, steer: 0, handbrake: false, brakeOnly: true, ...input })
      const speed = Math.hypot(car.state.vx, car.state.vz)
      const tyres = tyreSound(car.state, speed), brakes = brakeSound(car.state)
      travelled += speed / 120
      rows.push({ speed, travelled, tyres: tyres.frontLevel, rear: tyres.rearLevel, rush: brakes.rushLevel, squeal: brakes.squealLevel })
    }
    return rows
  }
  const mean = (rows: ReturnType<typeof stop>, key: 'tyres' | 'rush') => {
    const fast = rows.filter(r => r.travelled > 8 && r.speed > 9)
    return fast.reduce((sum, r) => sum + r[key], 0) / fast.length
  }
  const keys = stop({ brake: 1, digitalPedals: true })
  const loud = keys.findIndex(r => r.tyres > 0.08)
  assert.ok(loud >= 0 && keys[loud].travelled < 6)
  for (const r of keys.slice(loud)) {
    if (r.speed > 7) assert.ok(r.tyres > 0.06 && r.tyres < 0.22 && r.rush > 0.15 && r.squeal === 0)
    if (r.speed < 2.2) assert.ok(r.tyres < 0.02)
  }
  assert.ok(keys.some(r => r.speed < 4 && r.squeal > 0.04))
  const rest = keys.at(-1)!
  assert.ok(rest.speed < 0.3 && rest.tyres + rest.rush + rest.squeal + rest.rear === 0)

  const gentle = stop({ brake: 0.3 })
  assert.ok(gentle.every(r => r.tyres < 0.005 && r.rush < 0.09))
  assert.ok(mean(gentle, 'rush') > 0.02 && mean(gentle, 'rush') < mean(keys, 'rush') * 0.3)
  const cable = stop({ brake: 0, handbrake: true })
  assert.ok(cable.every(r => r.rush + r.squeal === 0) && cable[90].rear > 0.08)
  grip = 0.72
  const rain = stop({ brake: 1, digitalPedals: true })
  assert.ok(mean(rain, 'tyres') > 0.01 && mean(rain, 'tyres') < mean(keys, 'tyres') * 0.5)
})

test('a hard stop from town speed in a low gear is heard like one from the open road', async t => {
  const car = await createPhysics(() => ({ y: 0, surface: 'road' }), () => [])
  t.after(() => car.dispose())
  const feet = { throttle: 0, brake: 0, steer: 0, handbrake: false, digitalPedals: true, brakeOnly: true }
  // Run up through the gears on the keys the way a player gets there:
  // the gearbox is still in first at 30 and 40 km/h and in second at 60.
  for (const kmh of [30, 40, 60]) {
    car.reset(0, 0, 0, 0)
    for (let i = 0; Math.hypot(car.state.vx, car.state.vz) < kmh / 3.6; i++) {
      assert.ok(i < 40 * 120)
      car.step(1 / 120, { ...feet, throttle: 1 })
    }
    let travelled = 0, heard = -1, loud = 0
    for (let i = 0; i < 480; i++) {
      car.step(1 / 120, { ...feet, brake: 1 })
      const speed = Math.hypot(car.state.vx, car.state.vz)
      const tyres = tyreSound(car.state, speed), brakes = brakeSound(car.state)
      travelled += speed / 120
      if (heard < 0 && tyres.frontLevel > 0.08) heard = travelled
      if (heard >= 0 && speed > 4.4) {
        assert.ok(tyres.frontLevel > 0.06 && tyres.frontLevel < 0.22 && tyres.rearLevel < 0.01 && brakes.rushLevel > 0.1)
        loud = Math.max(loud, tyres.frontLevel)
      }
      if (speed < 2.2) assert.ok(tyres.frontLevel < 0.02)
    }
    assert.ok(heard >= 0 && heard < 5 && loud > 0.1)
    const rest = tyreSound(car.state, 0), brakes = brakeSound(car.state)
    assert.equal(rest.frontLevel + rest.rearLevel + brakes.rushLevel + brakes.squealLevel, 0)
  }
})
