import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { createPhysics } from '../src/physics'
import { DT } from '../src/physics/powertrain'

const ground = () => ({ y: 0, surface: 'road' as const })
const coast = { throttle: 0, brake: 0, steer: 0, handbrake: false, clutch: 1 }

test('display motion is smooth across refresh rates, long frames and origin changes', async t => {
  const p = await createPhysics(ground, () => [])
  t.after(() => p.dispose())
  for (const hz of [45, 60, 75, 90, 120, 144, 165, 240]) {
    p.reset(810, 0, 935, 0, 29)
    p.step(DT, coast)
    let z = p.renderState.z,
      wheel = p.renderState.wheelRoll[0]
    let resets = 0,
      last = p.state.z
    for (let i = 0; i < hz * 5; i++) {
      const dt = i % 17 === 0 ? 0.038 : 1 / hz
      const state = p.step(dt, coast)
      const v = state.speed
      const pose = p.renderState
      if (last === state.z) resets++
      last = state.z
      assert.ok(Math.abs((z - pose.z) / dt - v) < 0.045, String(hz))
      assert.ok(pose.z >= state.z - 0.00001 && pose.z < state.z + 29 * DT + 0.001)
      assert.notEqual(pose.wheelRoll, state.wheelRoll)
      assert.notEqual(pose.travel, state.travel)
      assert.notEqual(pose.quaternion, state.quaternion)
      assert.ok(pose.wheelRoll[0] > wheel)
      z = pose.z
      wheel = pose.wheelRoll[0]
    }
    assert.ok(z < 800)
    if (hz > 120) assert.ok(resets > 1)
  }
})

test('the camera follows the shortest rotation across the compass seam and snaps on recovery', async t => {
  const p = await createPhysics(ground, () => [])
  t.after(() => p.dispose())
  p.reset(0, 0, 0, Math.PI - 0.12, 10)
  let last = p.renderState.heading
  for (let i = 0; i < 180; i++) {
    p.step(1 / 165, { ...coast, steer: 0.6 })
    const pose = p.renderState
    const f = new Vector3(0, 0, -1).applyQuaternion(pose.quaternion)
    assert.ok(Math.abs(Math.atan2(f.x, -f.z) - pose.heading) < 1e-9)
    assert.ok(Math.sin(pose.heading - last) >= -0.0001)
    assert.ok(Math.cos(pose.heading - last) > 0.998)
    last = pose.heading
  }
  assert.ok(last < -2)
  p.reset(4000, 0, 1300, 1.3)
  const reset = p.renderState
  assert.equal(reset.x, 4000)
  assert.equal(reset.z, 1300)
  assert.equal(reset.roll, 0)
  assert.equal(reset.steer, 0)
  assert.ok(Math.abs(reset.heading - 1.3) < 0.0001)
})
