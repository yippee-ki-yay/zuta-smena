import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createPhysics, type Collider, type Impact, type Nearby, type Physics } from '../src/physics'
import { MASS } from '../src/physics/powertrain'

const coast = { throttle: 0, brake: 0, steer: 0, handbrake: false }
const wall = (id: number, x1: number, x2: number, z = -8) =>
  ({ kind: 'wall', id, x1, x2, z1: z, z2: z, y: -1, height: 4 } as const)

async function car(t: TestContext, nearby: Nearby) {
  const p = await createPhysics(() => ({ y: 0, surface: 'road' }), nearby)
  t.after(() => p.dispose())
  return p
}

function drive(p: Physics, hz: number, speed: number, heading = 0, z = 0, x = 0) {
  p.reset(x, 0, z, heading, speed)
  const hits: Impact[] = []
  for (let i = 0; i < hz; i++) hits.push(...p.step(1 / hz, coast).impacts)
  return { hits, speed: p.state.speed, heading: p.state.heading, z: p.state.z }
}

test('a segmented, streamed barrier gives the same glancing slide as an uninterrupted wall', async t => {
  const pieces = Array.from({ length: 240 }, (_, i) => {
    const x = i * 0.5 - 60
    return i % 2 ? wall(i, x, x + 0.5) : wall(i, x + 0.5, x)
  }).reverse()
  const streamed = await car(t, (x, _, r) =>
    pieces.filter(w => x + r >= Math.min(w.x1, w.x2) && x - r <= Math.max(w.x1, w.x2)))
  const solid = await car(t, () => [wall(-1, -60, 60)])
  for (const angle of [1, 1.3, 1.48]) {
    const reference = drive(solid, 120, 25, angle, -6)
    assert.ok(reference.speed > 13 && reference.hits.length > 0)
    for (const hz of [10, 30, 60, 144]) {
      const run = drive(streamed, hz, 25, angle, -6)
      assert.ok(Math.abs(run.speed - reference.speed) < 0.2)
      assert.ok(Math.abs(run.heading - reference.heading) < 0.035)
      assert.equal(run.hits.length, reference.hits.length)
      run.hits.forEach((h, i) => {
        assert.ok(Math.abs(h.energy - reference.hits[i].energy) < 0.02)
        const piece = pieces.find(w => w.id === h.id)!
        assert.ok(h.x >= Math.min(piece.x1, piece.x2) && h.x <= Math.max(piece.x1, piece.x2))
      })
    }
  }
})

test('a solid strike bounces the cab clear while parking taps and high-speed rebounds stay limited', async t => {
  const p = await car(t, () => [wall(1, -12, 12)])
  for (const [speed, min, max] of [[1, 0, 0.2], [10, 2, 3], [37, 4, 7]]) {
    p.reset(0, 0, -5.8, 0, speed)
    let rebound = 0, strikes = 0
    for (let i = 0; i < 120; i++) {
      const s = p.step(1 / 120, coast)
      rebound = Math.max(rebound, s.vz)
      strikes += s.impacts.length
    }
    assert.equal(strikes, 1)
    assert.ok(rebound >= min && rebound < max, `${speed} m/s rebounded at ${rebound} m/s`)
    if (speed >= 10) assert.ok(p.state.z > -5)
  }
})

test('one head-on strike at a seam has one damage report and no artificial yaw', async t => {
  const x = 8356, z = -5250
  const parts = [wall(7, x - 12, x, z - 8), wall(8, x + 12, x, z - 8)]
  const p = await car(t, () => parts)
  for (const offset of [0, -0.31, 0.31]) {
    const run = drive(p, 20, 16, 0, z, x + offset)
    assert.equal(run.hits.length, 1)
    const h = run.hits[0]
    assert.ok(h.energy > 0.55 && h.energy < 0.95)
    assert.ok(Math.abs(run.heading) < 0.04 && Math.abs(h.localX) < 0.12)
    if (offset !== 0) assert.equal(h.id, offset > 0 ? 8 : 7)
    assert.ok(Math.abs(h.x - x - offset) < 0.12)
  }
})

test('joining wall sections keeps doorways, overhead beams, corners and thin barriers intact', async t => {
  const sections: Collider[] = [wall(1, -18, -4), wall(2, -4, -1.2), wall(3, 1.2, 14),
    { ...wall(4, -1.2, 1.2), y: 2.6 },
    { ...wall(5, 1.2, 1.2), z2: -23 },
    { ...wall(6, -1.2, 1.2, -20), thickness: 0.04 }]
  const p = await car(t, () => sections)
  const through = drive(p, 10, 37)
  assert.deepEqual(through.hits.map(h => h.id), [6])
  assert.ok(through.z > -18.6 && through.hits[0].impulse > 30 * MASS)
  const corner = drive(p, 60, 8, Math.PI / 2, -12, -3)
  assert.equal(corner.hits[0].id, 5)
})

test('an oblique hit reports its solver impulse once, even with many physics ticks in a frame', async t => {
  const p = await car(t, () => [wall(1, -100, 100)])
  const reference = drive(p, 120, 20, 0.02, -4)
  const hit = reference.hits[0]
  assert.ok(hit.impulse > 18 * MASS && hit.impulse < 25 * MASS)
  for (const hz of [10, 15, 30, 60, 144]) {
    const run = drive(p, hz, 20, 0.02, -4)
    assert.equal(run.hits.length, 1)
    assert.ok(Math.abs(run.hits[0].impulse - hit.impulse) < 1)
    assert.ok(Math.abs(run.hits[0].energy - hit.energy) < 1e-4)
  }
})

test('a long frame preserves separate front and rear strikes as the car rotates', async t => {
  const p = await car(t, () => [wall(1, -100, 100)])
  const normal = drive(p, 120, 24, 1, -6).hits
  const stalled = drive(p, 4, 24, 1, -6).hits
  assert.ok(normal.length >= 2 && normal[0].localZ < -1 && normal[1].localZ > 1)
  assert.equal(stalled.length, normal.length)
  stalled.forEach((hit, i) => {
    assert.ok(Math.abs(hit.energy - normal[i].energy) < 0.001)
    assert.ok(Math.abs(hit.localZ - normal[i].localZ) < 0.01)
  })
})

test('glancing impacts at either front corner preserve rotation and the separate rear strike', async t => {
  const p = await car(t, () => [wall(1, -100, 100)])
  for (const side of [1, -1]) for (const speed of [16, 23, 24, 25, 26, 29, 36]) {
    for (const hz of [4, 60, 144]) {
      const run = drive(p, hz, speed, side, -6)
      const description = `${speed} m/s, ${hz} Hz, heading ${side}`
      assert.equal(run.hits.length, 2, description)
      const [front, rear] = run.hits
      assert.ok(front.localZ < -1.5 && rear.localZ > 1.4, description)
      assert.ok(front.energy > rear.energy && rear.energy > 0.025, description)
      assert.ok(side * run.heading > 1.42 && side * run.heading < 1.78, description)
      assert.ok(run.speed > 0.62 * speed && run.speed < 0.75 * speed, description)
    }
  }
})

test('the continuous face of a long barrier follows the car and stops at the real endpoint', async t => {
  const p = await car(t, () => [wall(1, -260, 238)])
  for (const hz of [4, 60, 144]) {
    const beside = drive(p, hz, 36, 1.48, -6, 194)
    assert.equal(beside.hits.length, 1)
    assert.ok(beside.hits[0].x > 203 && beside.hits[0].x < 211)
    assert.ok(beside.speed > 31)
    const beyond = drive(p, hz, 36, 1.48, -6, 234)
    assert.equal(beyond.hits.length, 0)
    assert.ok(beyond.z < -8)
  }
})

test('traffic receives the reported impulse, without counting old contacts as fresh transfers', async t => {
  const target = { kind: 'box' as const, id: 555, x: 0, y: 0.11, z: -9, width: 1.7, height: 1.27,
    length: 4.3, mass: 1275, heading: 0, vx: 0, vz: 0, spin: 0 }
  const p = await car(t, () => [target])
  for (const [v, incoming, offset] of [[7, 0, 0], [15, 15, 0], [26, 10, 0.55]]) {
    for (const hz of [12, 30, 60, 120, 144]) {
      Object.assign(target, { x: offset, z: -9, heading: 0, vx: 0, vz: incoming, spin: 0 })
      p.reset(0, 0, 0, 0, v)
      let impulse = 0, strikes = 0
      for (let i = 0; i < hz; i++) {
        for (const h of p.step(1 / hz, coast).impacts) {
          if (h.energy > 0) strikes++
          impulse += h.impulse
          target.vx = h.vx
          target.vz = h.vz
          target.spin = h.spin
        }
        target.x += target.vx / hz
        target.z += target.vz / hz
        target.heading += target.spin / hz
      }
      const momentum = target.mass * Math.hypot(target.vx, target.vz - incoming)
      assert.equal(strikes, 1)
      assert.ok(momentum > 2000)
      // A small tangential component is expected for an offset hit.
      assert.ok(Math.abs(impulse - momentum) < 0.04 * momentum, `${hz} Hz: ${impulse} vs ${momentum}`)
      if (offset) assert.ok(Math.abs(target.spin) > 0.05)
    }
  }
})

test('a tipping bin keeps its ID but its fallen rim extends further into the lane', async t => {
  const bin = { kind: 'pole' as const, id: 'bin', x: 1.08, y: 0, z: -5, mass: 26, height: 0.91, radius: 0.263 }
  const p = await car(t, () => [bin])
  assert.equal(drive(p, 60, 9).hits.length, 0)
  p.reset(0, 0, 0, 0, 9)
  p.step(1 / 60, coast)
  bin.height = 0.53
  bin.radius = 0.41
  const hits: Impact[] = []
  for (let i = 0; i < 36; i++) hits.push(...p.step(1 / 60, coast).impacts)
  assert.equal(hits[0]?.id, bin.id)
  assert.ok(hits[0].localX > 0.55 && hits[0].energy > 0 && hits[0].energy < 0.1)
})
