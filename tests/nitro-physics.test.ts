import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createPhysics, type DriveInput, type Physics } from '../src/physics'
import { DT } from '../src/physics/powertrain'

const gas: DriveInput = { throttle: 1, brake: 0, handbrake: false, steer: 0, digitalPedals: true }
const spray = { ...gas, nitro: true }

async function rig(t: TestContext, grip = 1) {
  const car = await createPhysics(() => ({ y: 0, surface: 'road', grip }), () => [])
  t.after(() => car.dispose())
  car.reset(0, 0, 0, 0)
  return car
}

function close(a: number, b: number, epsilon = 1e-8) {
  assert.ok(Math.abs(a - b) < epsilon, `${a} should be within ${epsilon} of ${b}`)
}

function run(car: Physics, seconds: number, input: DriveInput, remaining: number, hz = 120) {
  for (let i = 0; i < Math.round(seconds * hz); i++) {
    const state = car.step(1 / hz, input, remaining)
    assert.ok(car.nitroUsed >= 0 && car.nitroUsed <= remaining)
    assert.ok(state.boost >= 0 && state.boost <= 1)
    remaining -= car.nitroUsed
  }
  return remaining
}

test('a six-second charge cuts the 0–60 km/h sprint through the front tyres, with less grip in rain', async t => {
  const dry = await rig(t)
  const wet = await rig(t, 0.72)
  function sprint(car: Physics, input: DriveInput) {
    car.reset(0, 0, 0, 0)
    let remaining = 6, slip = 0, shifts = 0
    for (let tick = 1; tick < 1200; tick++) {
      const s = car.step(DT, input, remaining)
      remaining -= car.nitroUsed
      slip = Math.max(slip, s.slipRatios[0])
      if (s.shifting) {
        shifts++
        assert.equal(car.nitroUsed, 0)
        assert.equal(s.boost, 0)
      }
      if (s.speed * 3.6 >= 60) return { elapsed: tick * DT, slip, shifts, remaining }
    }
    throw Error('Did not reach 60 km/h')
  }
  const stock = sprint(dry, gas)
  const quick = sprint(dry, spray)
  const rain = sprint(wet, spray)
  assert.equal(stock.remaining, 6)
  assert.ok(quick.elapsed < stock.elapsed * 0.7 && quick.elapsed > 4.5)
  assert.ok(quick.shifts && quick.remaining > 6 - quick.elapsed + 0.3 && quick.remaining < 2)
  assert.ok(rain.elapsed > quick.elapsed && rain.elapsed < stock.elapsed)
  assert.ok(stock.slip < quick.slip && quick.slip < rain.slip && rain.slip < 0.18)
})

test('rolling boost gives a passing advantage and pushes past stock terminal speed', async t => {
  const car = await rig(t)
  // The 30% larger shot is worth 21 km/h in three seconds of third gear,
  // up from 16. Air resistance takes a share of it flat out in top.
  for (const [start, seconds, gain] of [[60, 3, 19.5], [135, 6, 23]]) {
    car.reset(0, 0, 0, 0, start / 3.6)
    run(car, seconds, gas, 6)
    const stock = car.state.speed * 3.6
    car.reset(0, 0, 0, 0, start / 3.6)
    close(run(car, seconds, spray, 6), 6 - seconds)
    assert.ok(car.state.speed * 3.6 > stock + gain)
    assert.ok(car.state.rpm < 6750)
    assert.equal(car.renderState.boost, car.state.boost)
    run(car, 1, spray, 0)
    assert.equal(car.state.boost, 0)
  }
})

test('the manual gearbox still needs shifting and cuts boost between gears', async t => {
  const car = await rig(t)
  car.setTransmission('manual')
  run(car, 5.5, spray, 6)
  assert.equal(car.state.gear, 1)
  assert.ok(car.state.speed * 3.6 > 49 && car.state.speed * 3.6 < 53)
  assert.ok(car.state.rpm > 6300 && car.state.rpm < 6750)
  assert.equal(car.shift(2), '')
  assert.equal(car.state.boost, 0)
  assert.equal(run(car, 0.35, spray, 0.5), 0.5)
  assert.ok(run(car, 0.7, spray, 0.5) < 0.3)
  assert.ok(car.state.boost > 0.95 && car.state.rpm < 5600)
})

test('no charge is spent at idle, braking, airborne, in neutral or reverse, with clutch down or stalled', async t => {
  const car = await rig(t)
  const blocked = (override: Partial<DriveInput>, seconds = 0.25) => {
    assert.equal(run(car, seconds, { ...spray, ...override }, 6), 6)
    assert.equal(car.state.boost, 0)
  }
  blocked({ throttle: 0 })
  car.reset(0, 8, 0, 0, 15)
  blocked({})
  assert.equal(car.state.grounded, false)
  for (const controls of [{ brake: 1 }, { handbrake: true }, { throttle: 0 }]) {
    car.reset(0, 0, 0, 0, 15)
    run(car, 0.3, spray, 6)
    assert.ok(car.state.boost > 0.9)
    blocked(controls)
  }
  car.reset(0, 0, 0, 0)
  car.setTransmission('manual')
  assert.equal(car.shift(0), '')
  blocked({}, 1)
  assert.equal(car.shift(-1), '')
  blocked({}, 1)
  assert.ok(car.state.speed < 0)
  car.reset(0, 0, 0, 0)
  car.setTransmission('clutch')
  assert.equal(car.shift(1, 1), '')
  blocked({ clutch: 1, throttle: 0 }, 0.2)
  blocked({ throttle: 0 }, 1)
  assert.ok(car.state.stalled)
  blocked({})
  car.reset(0, 0, 0, 0, 13)
  blocked({ clutch: 1 })
})

test('brief pulses open and close smoothly and never deliver more pressure than paid for', async t => {
  const car = await rig(t)
  car.reset(0, 0, 0, 0, 18)
  let available = 0.103, pressure = 0, prior = 0
  for (let i = 0; i < 180; i++) {
    const s = car.step(DT, i % 3 === 0 ? spray : gas, available)
    if (i % 3 !== 0) assert.equal(car.nitroUsed, 0)
    assert.ok(Math.abs(s.boost - prior) < 0.11)
    prior = s.boost
    available -= car.nitroUsed
    pressure += s.boost * DT
  }
  assert.equal(available, 0)
  assert.equal(car.state.boost, 0)
  close(pressure, 0.103, 0.00002)
})

test('fixed ticks debit a fractional last dose once, including fast displays and long frames', async t => {
  const car = await rig(t)
  const samples = [20, 24, 30, 60, 120, 144, 165].map(hz => {
    car.reset(0, 0, 0, 0, 13)
    const left = run(car, 3, spray, 1.23456, hz)
    assert.equal(left, 0)
    const s = car.state
    return [s.speed, s.z, s.rpm, s.roll]
  })
  for (const row of samples) row.forEach((x, i) => close(x, samples[0][i], 0.0001))
  car.reset(0, 0, 0, 0, 18)
  car.step(2, spray, 6)
  close(car.nitroUsed, 0.25)
  car.step(0, spray, 6)
  assert.equal(car.nitroUsed, 0)
  car.step(DT / 2, spray, 6)
  assert.equal(car.nitroUsed, 0)
  car.step(DT / 2, spray, 6)
  close(car.nitroUsed, DT)
  car.reset(0, 0, 0, 0)
  assert.equal(car.nitroUsed, 0)
  assert.equal(car.state.boost, 0)
})

test('an empty or invalid bottle cannot alter stock acceleration', async t => {
  const car = await rig(t)
  function sample(input: DriveInput, budget?: number) {
    car.reset(0, 0, 0, 0)
    for (let i = 0; i < 360; i++) {
      car.step(1 / 60, input, budget)
      assert.equal(car.nitroUsed, 0)
    }
    return [car.state.speed, car.state.z, car.state.rpm, car.state.boost]
  }
  const stock = sample(gas, 6)
  for (const budget of [undefined, 0, -1, Number.NaN, Infinity]) assert.deepEqual(sample(spray, budget), stock)
})
