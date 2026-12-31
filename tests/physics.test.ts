import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createPhysics, type Collider, type DriveInput, type Ground, type Physics } from '../src/physics'

const level: Ground = () => ({ y: 0, surface: 'road' })
const coast: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false }
const accelerate = { ...coast, throttle: 1 }
const stop = { ...coast, brake: 1, brakeOnly: true }

async function car(t: TestContext, ground = level, objects: Collider[] = []) {
  const p = await createPhysics(ground, () => objects)
  t.after(() => p.dispose())
  p.reset(0, 0, 0, 0)
  return p
}

function run(p: Physics, seconds: number, input: Partial<DriveInput> = {}, hz = 60) {
  const controls = { ...coast, ...input }
  for (let i = 0; i < Math.round(seconds * hz); i++) p.step(1 / hz, controls)
  return p.state
}

function close(x: number, target: number, tolerance = 0.01) {
  assert.ok(Math.abs(x - target) < tolerance, x + ' should be within ' + tolerance + ' of ' + target)
}

test('the tuned 903 cc taxi reaches 100 km/h in about 17.5 s and tops out near 148 km/h', async t => {
  const p = await car(t)
  p.reset(9800, 0, -5350, 0)
  const gears = new Set<number>()
  let sprint = 0
  for (let i = 0; i < 60 * 40; i++) {
    const s = p.step(1 / 60, accelerate)
    gears.add(s.gear)
    if (s.speed * 3.6 >= 100 && !sprint) sprint = (i + 1) / 60
    assert.ok(s.rpm > 800 && s.rpm < 6350)
  }
  close(sprint, 17.5, 1)
  assert.deepEqual([...gears], [1, 2, 3, 4])
  const s = run(p, 130, accelerate, 30)
  close(s.speed * 3.6, 148, 2)
  close(s.x, 9800)
  assert.ok(s.z < -10000)
  close(s.y, 0)
})

test('fixed-step steering and gear changes are independent of the render rate', async t => {
  const p = await car(t)
  const samples = [20, 30, 60, 90, 144].map(hz => {
    p.reset(11, 0, -88, 0.4)
    run(p, 7, accelerate, hz)
    run(p, 1, { steer: -0.52, throttle: 0.35 }, hz)
    const s = run(p, 1, coast, hz)
    return [s.x, s.y, s.z, s.speed, s.roll, s.heading, s.rpm]
  })
  for (const sample of samples) sample.forEach((v, i) => close(v, samples[0][i], 0.0001))
})

test('steering turns in the correct direction and transfers load to the outer wheels', async t => {
  const p = await car(t)
  for (const side of [1, -1]) {
    p.reset(0, 0, 0, 0, 11)
    const s = run(p, 1, { steer: side, throttle: 0.5 })
    assert.ok(side * s.x > 1.5 && side * s.heading > 0.4 && side * s.steer > 0)
    assert.ok((s.travel[0] - s.travel[1]) * side > 0.03)
    assert.ok(s.travel.every(distance => Math.abs(distance) < 0.11))
    close(run(p, 1.5).steer, 0, 0.0001)
  }
})

test('footbrake pitches the body forward and needs more distance off-road', async t => {
  const dry = await car(t)
  const grass = await car(t, () => ({ y: 0, surface: 'grass' }))
  for (const p of [dry, grass]) {
    p.reset(0, 0, 0, 0, 18)
    const s = run(p, 0.35, stop)
    assert.ok(s.travel[0] > 0 && s.travel[2] < 0)
    assert.ok(s.braking)
    close(run(p, 5, stop).speed, 0)
  }
  assert.ok(dry.state.z < -16 && dry.state.z > -22)
  assert.ok(grass.state.z < 1.4 * dry.state.z)
})

test('a held brake pauses at a stop before reversing, a fresh press reverses at once, then throttle selects first', async t => {
  const p = await car(t)
  p.reset(0, 0, 0, 0, 7)
  const slowing = run(p, 0.4, { brake: 1 })
  assert.ok(slowing.speed > 0 && slowing.braking && slowing.gear === 1)
  const stopping = () => {
    p.reset(0, 0, 0, 0, 7)
    for (let i = 0; i < 180 && p.state.speed > 0.1; i++) run(p, 1 / 60, { brake: 1 })
    return run(p, 0.8, { brake: 1 })
  }
  const paused = stopping()
  close(paused.speed, 0, 0.01)
  assert.ok(paused.gear === 1 && paused.braking)
  assert.equal(run(p, 0.3, { brake: 1 }).gear, -1)
  assert.equal(stopping().gear, 1)
  run(p, 0.1)
  assert.equal(run(p, 0.1, { brake: 1 }).gear, -1)
  // Held for the driver, as during boarding, the pause starts over afterwards.
  p.reset(0, 0, 0, 0)
  run(p, 3, stop)
  assert.equal(run(p, 0.8, { brake: 1 }).gear, 1)
  const reverse = run(p, 2, { brake: 1 })
  assert.ok(reverse.speed < -1 && reverse.gear === -1 && !reverse.braking)
  const forward = run(p, 2, accelerate)
  assert.ok(forward.speed > 0.8 && forward.gear === 1)
})

test('easing a trigger off within the pause never selects reverse', async t => {
  const p = await car(t)
  p.reset(0, 0, 0, 0, 7)
  run(p, 1.4, { brake: 1 })
  close(p.state.speed, 0, 0.05)
  for (let brake = 1; brake > 0; brake -= 0.03) assert.equal(run(p, 1 / 60, { brake }).gear, 1)
  close(run(p, 1).speed, 0, 0.01)
})

test('the rear handbrake induces a recoverable slide with rear tyre skids', async t => {
  const p = await car(t)
  p.reset(0, 0, 0, 0, 14)
  run(p, 0.35, { steer: 1 })
  const drift = run(p, 0.5, { steer: 1, handbrake: true })
  assert.ok(drift.skids[2] > 0.8 && drift.skids[3] > 0.8 && drift.heading > 0.55)
  const settled = run(p, 4, stop)
  close(settled.speed, 0, 0.03)
  assert.ok(settled.grounded)
})

test('hills follow road grade, resist acceleration and hold a stationary car', async t => {
  const hill: Ground = (x, z) => ({ y: 80 + 0.04 * x - 0.12 * z, surface: 'road' })
  const p = await car(t, hill)
  p.reset(0, 80, 0, 0)
  run(p, 12)
  close(p.state.x, 0)
  close(p.state.z, 0)
  const s = run(p, 5, accelerate)
  assert.ok(s.y > 81 && s.vy > 0.3 && s.speed > 6 && s.speed < 11)
  close(s.y, hill(s.x, s.z, s.y).y, 0.02)
  run(p, 4, stop)
  const z = p.state.z
  close(run(p, 5).z, z)
})

test('one-sided kerb lifts the correct corner without launching the vehicle', async t => {
  const p = await car(t, (x, z) => x > 0 && z < -4
    ? { y: 0.13, surface: 'paving' } : level(x, z, 0))
  p.reset(0, 0, 0, 0, 10)
  let peak = 0
  for (let i = 0; i < 120; i++) {
    const s = p.step(1 / 120, coast)
    peak = Math.max(peak, s.travel[1] - s.travel[0])
    assert.ok(s.grounded && s.y < 0.21)
  }
  assert.ok(peak > 0.07)
})

test('a new bridge height cannot bury the car. A drop preserves real airtime and a hard landing', async t => {
  const p = await car(t, (_, z) => ({ y: z > -8 ? 0 : z > -27 ? 7 : 4, surface: 'road' }))
  p.reset(0, 0, 0, 0, 20)
  let airtime = 0, landings = 0
  for (let i = 0; i < 240; i++) {
    const s = p.step(1 / 60, coast)
    if (s.z < -12 && s.z > -23) close(s.y, 7, 0.05)
    if (!s.grounded) airtime += 1 / 60
    for (const hit of s.impacts) if (hit.id === '@ground' && hit.energy > 0) landings++
  }
  assert.ok(airtime > 0.38 && airtime < 1.2)
  assert.equal(landings, 1)
  close(p.state.y, 4, 0.04)
})

const wall: Collider = { kind: 'wall', id: 8, y: -1, height: 4, x1: -100, z1: -8, x2: 100, z2: -8 }

test('thin walls and poles stop a fast car even at a low frame rate', async t => {
  const pole: Collider = { kind: 'pole', id: 'tree', x: 0, y: 0, z: -8, height: 3, radius: 0.055 }
  for (const object of [wall, pole]) {
    const p = await car(t, level, [object])
    p.reset(0, 0, 0, 0, 37)
    const impacts = []
    for (let i = 0; i < 10; i++) {
      const s = p.step(1 / 15, coast)
      impacts.push(...s.impacts)
      assert.ok(s.z > -6.6)
    }
    assert.equal(impacts.length, 1)
    const hit = impacts[0]
    assert.equal(hit.id, object.id)
    assert.ok(hit.speed > 35 && hit.energy > 0.9 && hit.impulse > 23000)
    close(hit.localZ, -1.763, 0.1)
    close(hit.z, -8, 0.4)
    assert.ok(Math.abs(p.state.speed) < 7)
  }
})

test('a glancing impact keeps tangential speed and does less damage than a head-on collision', async t => {
  const p = await car(t, level, [wall])
  const drive = (angle: number) => {
    p.reset(0, 0, -4, angle, 24)
    for (let i = 0; i < 150; i++) {
      const s = p.step(1 / 60, coast)
      if (s.impacts.length) return s.impacts[0]
    }
    throw new Error('Missed the wall')
  }
  const frontal = drive(0)
  const scrape = drive(1.35)
  assert.ok(frontal.energy > 3 * scrape.energy && scrape.energy > 0.05)
  assert.ok(Math.abs(scrape.localX) > 0.55 && p.state.vx > 15)
})

test('pushing a wall does not repeatedly trigger damage, and reversing frees the car', async t => {
  const p = await car(t, level, [wall])
  // The stronger engine can shove the car back against the wall once after
  // the rebound. That tap is below the damage floor and nothing follows it.
  let hard = 0, soft = 0, last = 0
  for (let i = 0; i < 360; i++) {
    for (const hit of p.step(1 / 60, accelerate).impacts) {
      if (hit.energy > 0.014) hard++
      else soft++
      last = i
    }
  }
  assert.equal(hard, 1)
  assert.ok(soft <= 1 && last < 180)
  close(p.state.z, -6.18, 0.06)
  assert.ok(run(p, 2, { brake: 1 }).z > -4)
})

test('contacts move parked cars, spin offset traffic and yield to much lighter street props', async t => {
  const objects: Collider[] = []
  const p = await car(t, level, objects)
  const hit = (object: Collider) => {
    objects[0] = object
    p.reset(0, 0, 0, 0, 16)
    for (let i = 0; i < 100; i++) {
      const s = p.step(1 / 60, coast)
      if (s.impacts.length) return s.impacts[0]
    }
    throw new Error('No moving-object contact')
  }
  const parked: Collider = {
    kind: 'box', id: 'hatch', x: 0, z: -9, y: 0, height: 1.44,
    width: 1.7, length: 4.3, mass: 1275, heading: 0,
  }
  const push = hit(parked)
  assert.ok(push.vz < -4 && p.state.speed < 7)
  close(1275 * push.vz + 775 * p.state.vz, -16 * 775, 400)
  const headOn = hit({ ...parked, id: 'oncoming', x: 0.88, vz: 10 })
  assert.ok(headOn.speed > 24 && headOn.energy > push.energy && Math.abs(headOn.spin) > 0.08)
  const bin = hit({ kind: 'pole', id: 3, x: 0, z: -7, y: 0, height: 1, radius: 0.18, mass: 30 })
  assert.ok(bin.vz < -10 && bin.energy < push.energy && p.state.speed > 14)
})
