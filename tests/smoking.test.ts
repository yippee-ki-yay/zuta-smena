import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { Smoking } from '../src/driver/smoking'
import { Exhale } from '../src/driver/exhale'

const rates = [15, 20, 24, 30, 40, 60, 120, 144, 240]
const tick = (state: Smoking, dt: number, speed = 0) => state.update(dt, speed, 0, false, false)

test('the idle drag, exhale and single flick repeat at varied intervals in simulation time', () => {
  for (const hz of rates) {
    const s = new Smoking(),
      dt = 1 / hz
    let inhale = -1,
      breath = -1
    const starts: number[] = [],
      puffs: number[] = [],
      tosses: number[] = []
    for (let i = 0; i < 120 * hz; i++) {
      const idle = !s.active,
        t = (i + 1) * dt
      tick(s, dt)
      if (s.active && idle) starts.push(t)
      if (s.inhale > 0.97 && inhale < 0) {
        inhale = t
        puffs.push(t)
      }
      if (s.breath > 0.15 && breath < 0) {
        assert.ok(t - inhale > 1 && t - inhale < 1.6)
        breath = t
      }
      if (s.shed) {
        assert.ok(s.window === 1 && s.snap === 1 && s.flick === 1 && s.inhale === 0)
        assert.ok(t - breath > 0.7 && t - breath < 1.1)
        tosses.push(t)
      }
      if (s.flick > 0.16) assert.ok(s.window > 0.999)
      if (!s.active) {
        inhale = breath = -1
        assert.equal(s.draw + s.flick + s.glance + s.inhale + s.breath, 0)
      }
      assert.ok(s.draw >= 0 && s.flick >= 0 && s.draw + s.flick < 1.00001)
    }
    assert.equal(starts.length, 3)
    assert.equal(tosses.length, starts.length)
    assert.equal(puffs.length, starts.length)
    assert.ok(Math.abs(starts[0] - 6.6) < dt * 1.1)
    assert.ok(starts[1] - starts[0] > 40 && starts[2] - starts[1] > 55)
    assert.equal(s.window, 0)
  }
})

test('interrupts put the hand back on the rim before closing the window and cancel unshed ash', () => {
  for (const hz of [20, 60, 120]) {
    const dt = 1 / hz
    for (let n = 1; n <= 43; n++) {
      const s = new Smoking()
      while (!s.active) tick(s, dt)
      for (let i = 1; i < n * 0.1 * hz; i++) tick(s, dt)
      let start = s.draw + s.flick
      let duration = 0
      for (let i = 0; i < 2 * hz; i++) {
        // Hard steering, an unexpected stop and operating the controls.
        s.update(dt, n % 3 === 1 ? 6 : 0, n % 3 === 2 ? 0.21 : 0, n % 3 === 0, false)
        if (s.active) duration += dt
        assert.ok(!s.shed)
        assert.ok(s.draw + s.flick <= start + 0.000001)
        if (s.flick > 0.2) assert.equal(s.window, 1)
        start = s.draw + s.flick
      }
      assert.ok(duration < 0.35 && !s.active && !s.away)
      assert.equal(s.window, 0)
    }
  }
})

test('busy driving defers the gesture, cruising keeps the camera on the road and pause freezes it', () => {
  const s = new Smoking()
  for (let i = 0; i < 1200; i++) {
    s.update(1 / 60, i < 600 ? 21 : 8, 0, false, i >= 600)
    assert.ok(!s.active)
  }
  let tosses = 0,
    drew = false
  for (let i = 0; i < 600; i++) {
    tick(s, 1 / 60, 8)
    assert.equal(s.glance, 0)
    if (s.shed) tosses++
    if (s.inhale > 0.9 && !drew) {
      const before = { ...s }
      for (let j = 0; j < 500; j++) s.update(0, 8, 0, true, false)
      assert.deepEqual({ ...s }, before)
      drew = true
    }
  }
  assert.ok(drew)
  assert.equal(tosses, 1)
  s.reset()
  assert.ok(!s.active && !s.away && !s.shed && !s.window)
  for (let i = 0; i < 6 * 60; i++) tick(s, 1 / 60)
  assert.ok(!s.active)
})

test('breath dissipates and tossed ash drops with gravity outside the car', () => {
  const car = new T.Group()
  const fx = new Exhale(car)
  const cloud = car.getObjectByName('Exhaled smoke') as T.Mesh
  const flakes = car.getObjectByName('Flicked ash') as T.Mesh
  assert.ok(cloud && flakes && !cloud.visible && !flakes.visible)
  const dt = 1 / 60,
    lips = new T.Vector3(-0.347, 1.047, 0.021),
    tip = new T.Vector3(-0.763, 1.034, -0.021)
  const advance = (power = 0, toss = false) => fx.update(dt, 9, true, true, power, lips, tip, toss)
  for (let i = 0; i < 36; i++) advance(1)
  assert.ok(cloud.visible && !flakes.visible)
  advance(0.7, true)
  assert.ok(flakes.visible)
  const p = flakes.geometry.getAttribute('position')
  assert.ok(Array.from(p.array).every(Number.isFinite))
  for (let i = 0; i < p.count; i++) assert.ok(p.getX(i) < -0.74)
  for (let i = 0; i < 18; i++) advance()
  for (let i = 0; i < p.count; i++) {
    assert.ok(p.getX(i) < tip.x)
    assert.ok(p.getY(i) < tip.y)
    assert.ok(p.getZ(i) > tip.z)
  }
  for (let i = 0; i < 120; i++) advance()
  assert.ok(!flakes.visible && !cloud.visible)
  advance(0.8, true)
  fx.reset()
  assert.ok(!flakes.visible && !cloud.visible)
  fx.dispose()
  assert.equal(car.children.length, 0)
})
