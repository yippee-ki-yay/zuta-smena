import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createPhysics, type DriveInput, type Ground, type VehicleState } from '../src/physics'
import { DT, FRONT_WEIGHT, GRAVITY, HALF_BASE, HALF_TRACK, MASS, RADIUS } from '../src/physics/powertrain'
import { Tyre } from '../src/physics/tyre'

const deg = 180 / Math.PI
const flat: Ground = () => ({ y: 0, surface: 'road' })
const wet: Ground = () => ({ y: 0, surface: 'road', grip: 0.72 })
const keys = { digitalSteer: true, digitalPedals: true }
const coast = { steer: 0, throttle: 0, brake: 0, handbrake: false, brakeOnly: true }
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const close = (actual: number, expected: number, delta: number) =>
  assert.ok(Math.abs(actual - expected) <= delta, actual + ' differs from ' + expected + ' by more than ' + delta)

async function car(t: TestContext, ground: Ground = flat) {
  const p = await createPhysics(ground, () => [])
  t.after(() => p.dispose())
  p.setTransmission('manual')
  const s = p.state
  const reset = (kmh = 0) => p.reset(0, 0, 0, 0, kmh / 3.6)
  const drive = (seconds: number, controls: Partial<DriveInput> = {}, hz = 120) => {
    const input = { ...coast, ...controls }
    for (let i = 0; i < Math.round(seconds * hz); i++) p.step(1 / hz, input)
    return s
  }
  reset()
  return { p, s, drive, reset }
}

function beta(s: VehicleState) {
  return Math.atan2(s.sideSpeed, Math.max(0.8, Math.abs(s.speed))) * deg
}

test('the tread solve conserves angular impulse and shares grip between axes', () => {
  const wheel = new Tyre()
  for (const v of [-19, -0.3, 0, 0.3, 19]) {
    for (const load of [0, 160, 2100, 8500]) {
      for (const side of [-3, 0, 0.4]) {
        for (const force of [-4600, -780, 0, 600, 4400]) {
          wheel.reset(v)
          wheel.prepare(true, v, side, 0.92, load, 2100, 0, 0, 0, false)
          const predicted = wheel.predict(force)
          wheel.predict(-force)
          assert.equal(wheel.tread, v)
          wheel.finish(force)
          assert.equal(wheel.tread, predicted)
          const impulse = (force - wheel.fx) * DT
          close(((wheel.tread - v) * 0.455) / (RADIUS * RADIUS), impulse, 0.0001)
          assert.ok(Math.hypot(wheel.fx, wheel.fy) <= load * 0.92 * 1.081)
          assert.ok(wheel.fy * side <= 0)
          assert.ok(wheel.fx * (wheel.tread - v) >= 0)
        }
      }
    }
  }
  function lateral(torque: number) {
    wheel.reset(14)
    wheel.prepare(true, 14, 2, 0.92, 2100, 2100, 0, 0, 0, false)
    wheel.finish(torque)
    return Math.abs(wheel.fy)
  }
  assert.ok(lateral(0) > 1.4 * lateral(4500))
})

test('a stationary brake holds in both directions and never drives a wheel backwards', () => {
  const wheel = new Tyre()
  for (const direction of [-1, 1]) {
    const v = 14 * direction
    wheel.reset(v)
    let last = 14
    for (let i = 0; i < 60; i++) {
      wheel.prepare(false, v, 0, 0.92, 1500, 1500, 0.014, 0, 1, false)
      wheel.finish(0)
      assert.ok(wheel.tread * direction >= 0 && wheel.tread * direction <= last)
      last = Math.abs(wheel.tread)
    }
    assert.equal(wheel.tread, 0)
    assert.equal(wheel.slipRatio, -direction)
    assert.ok(wheel.skid > 0.95)
  }
})

test('the parking circle and wheel speeds follow the front-steered geometry', async t => {
  const { reset, drive, s } = await car(t)
  reset(4)
  // Open the clutch so that the engine cannot pull the car out of the test.
  drive(0.52, { steer: 1, clutch: 1 })
  assert.ok(s.wheelSpeeds[0] > s.wheelSpeeds[1] && s.wheelSpeeds[2] > s.wheelSpeeds[3])
  assert.ok(s.wheelSpeeds[0] > s.wheelSpeeds[2])
  assert.ok(s.wheelRoll[0] > s.wheelRoll[1])
  const radius = (2 * HALF_BASE) / Math.tan(s.steer)
  const outerDiameter = 2 * Math.hypot(radius + HALF_TRACK, 2 * HALF_BASE) + 0.145
  close(outerDiameter, 10, 0.38)
  drive(0.7, { clutch: 1 })
  close(s.steer, 0, 1e-4)
  close(s.yawRate, 0, 0.005)
})

test('the taxi keeps its full turning circle at a crawl in both directions', async t => {
  const { reset, drive, s } = await car(t)
  for (const speed of [-11, -4, 4, 11]) {
    for (const steer of [-1, 1]) {
      reset(speed)
      drive(98 * DT, { ...keys, steer, clutch: 1 })
      // Use the driven path, including the effect of slip, to estimate
      // the outside edge of the front tyre at maximum steering lock.
      const radius = (steer * s.speed) / s.yawRate
      close(2 * Math.hypot(radius + HALF_TRACK, 2 * HALF_BASE) + 0.145, 10, 0.32)
      assert.ok(s.slip < 0.01)
    }
  }
})

test('short steering taps trim a lane and a held input can still take a tight turn', async t => {
  const { reset, drive, s } = await car(t)
  for (const v of [30, 50, 90]) {
    for (const steer of [-1, 1]) {
      // A tenth of a second is a nudge within the lane. Half as long again
      // moves the car over by about a third of its width.
      for (const [tap, least, most] of [[0.1, 0.15, 0.36], [0.15, 0.42, 0.78]]) {
        reset(v)
        drive(tap, { ...keys, steer, throttle: 0.32 })
        drive(1.5 - tap, { ...keys, throttle: 0.32 })
        assert.ok(s.x * steer > least && s.x * steer < most, tap + ' s at ' + v + ' km/h moved ' + s.x)
        close(s.steer, 0, 1e-5)
        close(s.yawRate, 0, 0.003)
      }
    }
  }
  reset(30)
  drive(1, { ...keys, steer: 1 })
  assert.ok(s.heading > 0.62 && s.lateralG > 0.6)
})

test('a held key turns the nose in within a quarter of a second at any road speed', async t => {
  const { reset, drive, s } = await car(t)
  // Yaw rate in rad/s a quarter of a second after the key goes down, and
  // the share of the eventual peak it has reached by then.
  for (const [v, early] of [[30, 0.42], [50, 0.26], [90, 0.155]]) {
    for (const steer of [-1, 1]) {
      reset(v)
      drive(0.25, { ...keys, steer, throttle: 0.32 })
      const quick = s.yawRate * steer
      assert.ok(quick > early, v + ' km/h reached ' + quick)
      let peak = quick
      for (let i = 0; i < 150; i++) peak = Math.max(peak, drive(DT, { ...keys, steer, throttle: 0.32 }).yawRate * steer)
      assert.ok(quick > 0.4 * peak && s.slip < 0.5)
      // Letting go straightens the wheels almost at once.
      drive(0.2, { ...keys, throttle: 0.32 })
      close(s.steer, 0, 0.01)
    }
  }
  // Town corners use the grip that is there. At 20 km/h the taxi turns
  // inside a 5.2 m radius without scrubbing the front tyres.
  reset(20)
  for (let i = 0; i < 240; i++) drive(DT, { ...keys, steer: 1, throttle: clamp01(0.2 + (20 / 3.6 - s.speed) * 0.9) })
  assert.ok(s.speed / s.yawRate < 5.2 && s.speed / s.yawRate > 4.5)
  assert.ok(s.skids[0] < 0.05 && s.skids[1] < 0.05)
})

test('a fast two-key lane change settles without a second slide', async t => {
  const { drive, reset, s } = await car(t)
  for (const v of [50, 90]) {
    reset(v)
    drive(60 * DT, { ...keys, steer: 1, throttle: 0.23 })
    drive(64 * DT, { ...keys, steer: -1, throttle: 0.23 })
    drive(2.5, { ...keys, throttle: 0.23 })
    assert.ok(s.x > 2.3 && s.x < 3.5)
    assert.ok(Math.abs(s.heading * deg) < 4)
    assert.ok(Math.abs(s.sideSpeed) < 0.08 && Math.abs(s.yawRate) < 0.01)
  }
})

test('braking while turning transfers load, scrubs the inside front and keeps the rear planted', async t => {
  const { drive, reset, s } = await car(t)
  for (const sign of [-1, 1]) {
    reset(70)
    let maxSlip = 0,
      locked = 0
    for (let i = 0; i < 560; i++) {
      drive(DT, { steer: i < 210 ? sign * 0.55 : 0, brake: i < 36 ? 0 : 0.51 })
      maxSlip = Math.max(maxSlip, Math.abs(beta(s)))
      locked = Math.min(locked, s.slipRatios[sign === 1 ? 1 : 0])
      if (i === 70) {
        assert.ok(s.longitudinalG < -0.36 && s.lateralG * sign > 0.3)
        assert.ok(s.wheelLoad[0] + s.wheelLoad[1] > MASS * GRAVITY * (FRONT_WEIGHT + 0.05))
        assert.ok((s.wheelLoad[0] - s.wheelLoad[1]) * sign > 900)
      }
    }
    assert.ok(locked < -0.65)
    assert.ok(maxSlip < 8)
    assert.ok(s.heading * deg * sign > 20 && s.heading * deg * sign < 48)
    close(s.speed, 0, 0.02)
  }
})

test('a binary brake can be held on a split surface without spinning around', async t => {
  const { drive, reset, s } = await car(t, x => ({ y: 0, surface: x < 0 ? 'grass' : 'road' }))
  reset(60)
  assert.deepEqual(s.wheelSurfaces, ['grass', 'road', 'grass', 'road'])
  let peak = 0
  for (let i = 0; i < 540; i++) {
    drive(DT, { ...keys, brake: 1 })
    peak = Math.max(peak, Math.abs(beta(s)))
  }
  close(s.speed, 0, 0.01)
  assert.ok(peak < 9 && Math.abs(s.heading) < 0.4)
  assert.ok(s.x > 0.2 && s.x < 2)
})

test('braking distances grow in rain, with lock-up at full trigger pressure', async t => {
  for (const kmh of [50, 100]) {
    const distance: number[] = []
    for (const surface of [flat, wet]) {
      const { reset, drive, s } = await car(t, surface)
      reset(kmh)
      drive(6, { ...keys, brake: 1 })
      close(s.speed, 0, 0.01)
      distance.push(-s.z)
    }
    const [dry, rain] = distance
    assert.ok(dry > (kmh === 50 ? 11 : 43) && dry < (kmh === 50 ? 16 : 54))
    assert.ok(rain > dry * 1.2 && rain < dry * 1.5)
  }
  const { reset, drive, s } = await car(t, wet)
  reset(80)
  drive(0.55, { brake: 1 })
  assert.ok(s.speed > 12 && s.wheelSpeeds[0] < 1 && s.slipRatios[0] < -0.9)
  drive(0.6)
  assert.ok(s.wheelSpeeds[0] > 10 && s.slipRatios[0] > -0.12)
})

test('wet grass spins the lightly loaded front wheel, and the gearbox follows the differential carrier', async t => {
  const { drive, s } = await car(t, x => (x < 0 ? { y: 0, surface: 'grass', grip: 0.78 } : flat(0, 0, 0)))
  drive(4, { throttle: 1 })
  const [left, right, backLeft, backRight] = s.wheelSpeeds
  assert.ok(left > right + 2)
  assert.ok(s.wheelRoll[0] > s.wheelRoll[1] + 0.8)
  assert.ok(s.slipRatios[0] > 0.2 && s.slipRatios[1] < 0.08)
  assert.ok(Math.abs(backLeft - backRight) < 0.2)
  const shaft = ((left + right) * 0.5 * (43 / 12) * (64 / 17) * 30) / (Math.PI * RADIUS)
  close(s.rpm, shaft, 0.5)
  assert.ok(s.rpm > 3200 && s.skids[0] > 0.75)
  assert.deepEqual(s.wheelGrip, [0.78, 1, 0.78, 1])
})

test('the handbrake locks the rear pair, opposite lock and throttle can catch the slide', async t => {
  const { drive, reset, s } = await car(t)
  function slide(counter: number, hold: number) {
    reset(50)
    drive(0.35, { steer: 1 })
    drive(hold, { steer: 1, handbrake: true })
    assert.ok(s.wheelSpeeds[0] > 6 && s.wheelSpeeds[1] > 6)
    assert.ok(s.wheelSpeeds[2] < 0.05 && s.wheelSpeeds[3] < 0.05)
    assert.ok(s.slipRatios[2] < -0.95 && s.slipRatios[3] < -0.95)
    assert.ok(s.yawRate > 1 && beta(s) < -10)
    drive(0.04, { steer: counter })
    drive(0.36, { steer: counter, throttle: 0.58 })
    drive(2.75, { throttle: 0.58 })
    return s.heading * deg
  }
  const caught = slide(-0.6, 0.5)
  assert.ok(caught > 42 && caught < 80)
  assert.ok(Math.abs(beta(s)) < 1 && Math.abs(s.yawRate) < 0.05)
  assert.ok(s.speed > 9 && s.skids.every(k => k < 0.01))
  const released = slide(0, 0.5)
  assert.ok(released > caught + 18)
  assert.ok(slide(-0.6, 0.7) > 120)
})

test('a held handbrake drifts at the angle steered instead of spinning, and releases into line', async t => {
  const { p, drive, reset, s } = await car(t)
  p.setTransmission('auto')
  const lever = { ...keys, handbrake: true, drift: true }
  for (const kmh of [40, 60, 90]) for (const throttle of [0, 1]) for (const side of [1, -1]) {
    const name = [kmh, throttle, side].join(' ')
    reset(kmh)
    drive(0.25, { ...keys, steer: side, throttle })
    let least = 90, most = 0
    for (let i = 0; i < 180; i++) {
      drive(DT, { ...lever, steer: side, throttle })
      const slide = -side * beta(s)
      most = Math.max(most, slide)
      if (i > 72) least = Math.min(least, slide)
    }
    assert.ok(least > 14 && most < 42, name + ': ' + least + ' to ' + most)
    assert.ok(s.heading * side * deg > 35 && s.skids[2] > 0.8 && s.skids[3] > 0.8, name)
    drive(1.5, { ...keys, throttle: 1 })
    assert.ok(Math.abs(beta(s)) < 2 && Math.abs(s.yawRate) < 0.05, name)
  }
  // Without steering the lever still locks the rear axle and stops the car in line.
  reset(60)
  drive(0.6, lever)
  assert.ok(s.wheelSpeeds[2] < 0.05 && s.wheelSpeeds[3] < 0.05 && Math.abs(s.heading) < 0.01)
  // The footbrake on top leaves the lever to the player, who can spin it around.
  reset(50)
  drive(0.25, { ...keys, steer: 1 })
  drive(1.5, { ...lever, steer: 1, brake: 1 })
  assert.ok(s.heading * deg > 70, 'turned ' + s.heading * deg)
})

test('light throttle creeps, a short key tap nudges forward and an uphill launch has minimal rollback', async t => {
  const { reset, drive, s } = await car(t)
  drive(2, { throttle: 0.15 })
  assert.ok(-s.z > 0.1 && -s.z < 1 && s.speed < 0.9)
  reset()
  drive(0.2, { throttle: 1, ...keys })
  assert.ok(s.speed > 0.12)
  drive(3)
  close(s.speed, 0, 0.012)
  assert.ok(-s.z > 0.04 && -s.z < 0.4)
  const hill = await car(t, (_, z) => ({ y: -0.11 * z, surface: 'road' }))
  let rollback = 0
  for (let i = 0; i < 180; i++) {
    const current = hill.drive(DT, { throttle: 1, ...keys })
    rollback = Math.max(rollback, current.z)
  }
  assert.ok(rollback < 0.055 && hill.s.speed > 1)
})

test('the stock four-speed manual accelerates through the gears and lifts for shifts', async t => {
  const { drive, s, p } = await car(t)
  let elapsed = 0
  const changes: number[] = []
  let peak = 0,
    lift = false
  for (let i = 0; i < 26 * 120; i++) {
    if (s.rpm >= 5780 && !s.shifting && s.gear > 0 && s.gear < 4) {
      changes.push(s.speed * 3.6)
      assert.equal(p.shift(s.gear === 1 ? 2 : s.gear === 2 ? 3 : 4), '')
    }
    drive(DT, { throttle: 1 })
    if (s.shifting && s.engineLoad < 0.04 && s.clutch > 0.8) lift = true
    if (!elapsed && s.speed * 3.6 > 100) elapsed = (i + 1) * DT
    peak = Math.max(peak, s.longitudinalG)
  }
  close(elapsed, 17.55, 0.65)
  assert.ok(lift && s.gear === 4 && changes.length === 3)
  assert.ok(peak < 0.36 && peak > 0.18)
})

test('a rider compresses the springs, changes acceleration and unloads without a persistent pull', async t => {
  const { p, reset, drive, s } = await car(t)
  drive(0.6, { brake: 1 })
  const base = s.y
  const stop = () => {
    reset(80)
    drive(6, { ...keys, brake: 1 })
    return -s.z
  }
  const lightStop = stop()
  reset()
  drive(4, { ...keys, throttle: 1 })
  const lightSpeed = s.speed
  reset()
  for (let j = 0; j < 3; j++) {
    let peak = 0
    for (let i = 1; i <= 72; i++) {
      p.setPassenger(i / 72)
      drive(DT, { brake: 1 })
      peak = Math.max(peak, s.travel[3] - s.travel[2])
      assert.equal(s.impacts.length, 0)
    }
    drive(1.3, { brake: 1 })
    assert.equal(p.mass, MASS + 70)
    assert.ok(peak > 0.002 && s.y < base - 0.007 && s.y > base - 0.015)
    close(
      s.wheelLoad.reduce((sum, load) => sum + load, 0),
      p.mass * GRAVITY,
      2
    )
    close(s.travel[0], s.travel[1], 0.0001)
    assert.ok(s.travel[3] > s.travel[0])
    drive(4, { ...keys, throttle: 1 })
    assert.ok(s.speed < lightSpeed * 0.96 && s.speed > lightSpeed * 0.88)
    const loadedStop = stop()
    assert.ok(loadedStop > lightStop && loadedStop < lightStop * 1.1)
    reset()
    p.setTransmission('auto')
    drive(17, { ...keys, throttle: 1 })
    assert.ok(-s.z > 180 && Math.abs(s.x) < 0.15)
    p.setTransmission('manual')
    reset()
    for (let i = 71; i >= 0; i--) {
      p.setPassenger(i / 72)
      drive(DT, { brake: 1 })
    }
    drive(1.3, { brake: 1 })
    assert.equal(p.mass, MASS)
    close(s.y, base, 0.0002)
    close(
      s.wheelLoad.reduce((sum, load) => sum + load, 0),
      MASS * GRAVITY,
      2
    )
  }
})

test('assisted downshifts blip the throttle and full clutch mode leaves it to the driver', async t => {
  const { s, reset, drive, p } = await car(t)
  reset(58)
  assert.equal(s.gear, 3)
  const start = s.rpm
  assert.equal(p.shift(2), '')
  drive(0.16)
  assert.ok(s.engineLoad > 0.5 && s.rpm > start + 210)
  drive(0.65)
  assert.ok(s.rpm > start + 650 && !s.shifting)
  p.setTransmission('clutch')
  reset(58)
  assert.equal(p.shift(2, 1), '')
  drive(0.16, { clutch: 1 })
  assert.ok(s.engineLoad === 0 && s.rpm < start)
})

test('a quick dip unloads the wheel before the hub follows the road, and rebound settles', async t => {
  const { reset, drive, s } = await car(t, (x, z) => ({
    y: x > 0 && -z > 4 && -z < 4.55 ? -0.052 : 0,
    surface: 'road',
  }))
  reset(43.2)
  let unloaded = false,
    lowest = 0,
    peak = 0
  for (let i = 0; i < 250; i++) {
    drive(DT)
    if (s.wheelLoad[1] === 0) {
      unloaded = true
      assert.equal(s.skids[1], 0)
      assert.ok(s.wheelLoad[0] > 0 && s.grounded)
    }
    lowest = Math.min(lowest, s.travel[1])
    peak = Math.max(peak, s.wheelLoad[1])
  }
  assert.ok(unloaded && lowest < -0.015 && lowest > -0.049)
  assert.ok(peak > 3000 && peak < 7000)
  assert.ok(Math.abs(s.vy) < 0.01 && Math.abs(s.yawRate) < 0.01)
})

test('airborne wheels freewheel while driven fronts rev, and resetting clears all the wheel memory', async t => {
  const { s, p, drive, reset } = await car(t)
  p.reset(0, 5, 0, 0, 6)
  drive(0.46, { throttle: 1 })
  assert.ok(!s.grounded)
  assert.deepEqual(s.wheelLoad, [0, 0, 0, 0])
  assert.ok(s.wheelSpeeds[0] > s.speed + 1 && s.wheelSpeeds[1] > s.speed + 1)
  close(s.wheelSpeeds[2], 6, 1e-5)
  assert.ok(s.skids.every(n => !n))
  drive(0.3, { handbrake: true, steer: 1 })
  reset(36)
  for (const list of [s.wheelRoll, s.slipAngles, s.slipRatios, s.skids, s.travel]) {
    assert.deepEqual(list, [0, 0, 0, 0])
  }
  assert.deepEqual(s.wheelSpeeds, [10, 10, 10, 10])
  close(
    s.wheelLoad.reduce((a, b) => a + b),
    MASS * GRAVITY,
    0.02
  )
  for (const n of [s.steer, s.yawRate, s.sideSpeed, s.engineLoad, s.longitudinalG, s.lateralG]) close(n, 0, 1e-5)
  assert.equal(s.impacts.length, 0)
  drive(0.2)
  assert.ok(!s.braking && s.wheelSpeeds.every(w => w > 9))
})

test('wheel rotation, brake modulation and suspension replay identically with slow and fast frames', async t => {
  const { s, reset, drive } = await car(t, wet)
  function replay(hz: number) {
    reset(52)
    drive(0.5, { ...keys, throttle: 1, steer: -1 }, hz)
    drive(0.5, { ...keys, steer: 1, brake: 1 }, hz)
    drive(0.5, { ...keys, throttle: 1, handbrake: true }, hz)
    drive(1, { ...keys, throttle: 1 }, hz)
    return [
      s.x,
      s.z,
      s.speed,
      s.rpm,
      s.steer,
      s.yawRate,
      s.lateralG,
      s.longitudinalG,
      ...s.wheelSpeeds,
      ...s.wheelRoll,
      ...s.wheelLoad,
      ...s.travel,
      ...s.skids,
    ]
  }
  const reference = replay(120)
  for (const hz of [4, 20, 24, 30, 60, 90, 144]) {
    replay(hz).forEach((value, index) => close(value, reference[index], 1e-5))
  }
})
