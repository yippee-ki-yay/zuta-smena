import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Arm, decodeHandModel, DriverLight } from '../src/driver/anatomy'
import { ConsoleLamp } from '../src/driver/interior'
import { Limb } from '../src/driver'
import { carpus, rimCount } from '../src/driver/wrist'
import { ArmJoint, upperArm, forearm } from '../src/driver/arm-ik'
import { HistoryTransform } from '../src/render/motion'
import { Sidestream } from '../src/driver/smoke'
import { caseGeometry, faceGeometry, strapGeometry } from '../src/driver/watch-shell'

const hands = decodeHandModel(readFileSync(new URL('../public/yugo/hands.yg', import.meta.url)))

test('every grip uses one continuous skin with a single open wrist loop', () => {
  const edges = new Map<number, number>()
  const index = hands.index!,
    coord = hands.getAttribute('uv'),
    detail = hands.getAttribute('handDetail')
  assert.equal(hands.morphAttributes.position!.length, 8)
  assert.equal(hands.morphAttributes.normal!.length, 8)
  for (let i = 0; i < index.count; i++) {
    const a = index.getX(i),
      b = index.getX(i % 3 === 2 ? i - 2 : i + 1)
    assert.ok(coord.getX(a) > 0 && coord.getX(a) < 0.5)
    assert.ok(coord.getY(a) > 0 && coord.getY(a) < 0.25)
    const k = Math.min(a, b) * 65536 + Math.max(a, b)
    edges.set(k, (edges.get(k) ?? 0) + 1)
  }
  const boundary = [...edges].filter(([, count]) => count !== 2)
  assert.equal(boundary.length, rimCount)
  const rim = new Set<number>(hands.userData.rim)
  for (const [key, count] of boundary) {
    assert.equal(count, 1)
    assert.ok(rim.has(Math.floor(key / 65536)) && rim.has(key % 65536))
  }
  assert.ok(
    Array.from(new Set(index.array)).filter(i => detail.getY(i) > 0.89).length > 450,
    'missing nail plates'
  )
})

test('both forearms follow the fingers and keep the seam shut when switching views', () => {
  const texture = new T.Texture(),
    light = new DriverLight(new ConsoleLamp())
  for (const sign of [-1, 1]) {
    const hand = new T.Mesh(hands, new T.MeshBasicMaterial())
    hand.scale.x = sign
    hand.position.set(-0.344 + sign * 0.153, 0.803, -0.337)
    hand.rotation.set(-0.49, -sign * 0.074, 0.47 * sign)
    const arm = new Arm(sign, hand, texture, light)
    const watch = sign < 0 ? new T.Group() : undefined
    const wrist = new T.Vector3(),
      point = new T.Vector3(),
      other = new T.Vector3()
    const position = arm.mesh.geometry.attributes.position as T.BufferAttribute
    const weights = hand.morphTargetInfluences!
    const update = (inside = true) => arm.update(wrist, inside, hand.quaternion, watch)
    update()
    const version = position.version
    update()
    assert.equal(position.version, version, 'a stationary arm should reuse the vertex buffer')
    update(false)
    assert.ok(position.version > version)
    for (let pose = 0; pose < weights.length; pose++) {
      for (const f of [0, 0.5, 1]) {
        weights.fill(0)
        weights[pose] = f
        update()
        for (let j = 0; j < rimCount; j++) {
          const id = hands.userData.rim[sign < 0 ? j : (rimCount - j) % rimCount]
          hand.getVertexPosition(id, point)
          point.multiply(hand.scale).applyQuaternion(hand.quaternion).add(hand.position)
          other.fromBufferAttribute(position, position.count - rimCount - 1 + j)
          assert.ok(point.distanceTo(other) < 1e-6)
        }
        if (watch) {
          assert.ok(watch.position.distanceTo(wrist) < 0.101)
          assert.ok(Math.abs(watch.quaternion.length() - 1) < 1e-6)
        }
      }
    }
    arm.mesh.material.dispose()
    arm.mesh.geometry.dispose()
    hand.material.dispose()
  }
  texture.dispose()
})

test('the watch has a dial, separate metal case and a bracelet wrapping the wrist', () => {
  const pieces = [caseGeometry(), strapGeometry(), faceGeometry()]
  for (const g of pieces) {
    g.computeBoundingBox()
    const box = g.boundingBox!
    assert.ok(Number.isFinite(box.min.x + box.min.y + box.min.z + box.max.x + box.max.y + box.max.z))
  }
  const size = pieces[0].boundingBox!.getSize(new T.Vector3())
  assert.ok(size.x > 0.032 && size.x < 0.044 && size.z > 0.032 && size.z < 0.044)
  const band = pieces[1].boundingBox!
  assert.ok(band.min.y < -0.061 && band.max.y > -0.009)
  assert.ok(band.min.x < -0.033 && band.max.x > 0.033)
  assert.ok(pieces[2].boundingBox!.min.y > 0.004)
  for (const g of pieces) g.dispose()
})

test('smoke rises in cabin space, disperses during a fast gesture and resets outside', () => {
  const smoke = new Sidestream(),
    tip = new T.Vector3(-0.553, 0.869, -0.354)
  const { position, color } = smoke.mesh.geometry.attributes
  const peak = () => {
    let a = 0
    for (let i = 0; i < color.count; i++) a = Math.max(a, color.getW(i))
    return a
  }
  for (const hz of [20, 30, 60, 120]) {
    for (let i = 0; i < 2 * hz; i++) smoke.update(tip, 1 / hz, 6, true, true)
    assert.ok(smoke.mesh.visible)
    const steady = peak()
    assert.ok(steady > 0.065 && steady < 0.19)
    assert.ok(position.getY(position.count - 1) > tip.y + 0.117)
    assert.ok(position.array.every(Number.isFinite))
    // Move 8 cm over the same tenth of a second at every render rate.
    for (let i = 0; i < hz / 10; i++) {
      tip.x += 0.8 / hz
      smoke.update(tip, 1 / hz, 0, true, true)
    }
    assert.ok(peak() < steady * 0.3)
    smoke.update(tip, 1 / hz, 0, false, true)
    assert.ok(!smoke.mesh.visible)
    tip.x -= 0.08
    smoke.update(tip, 0, 0, true, false)
    assert.ok(peak() < 0.008)
  }
  smoke.dispose()
})

test('the elbow stays on two fixed-length bones during steering, parking and radio reaches', () => {
  const joint = new ArmJoint()
  const shoulder = new T.Vector3(),
    elbow = shoulder.clone(),
    wrist = shoulder.clone()
  const q = new T.Quaternion(),
    previous = elbow.clone()
  const rest = new T.Vector3(-0.16, 0.819, -0.243)
  for (const destination of [
    new T.Vector3(0.022, 0.586, 0.13),
    new T.Vector3(0.12, 0.462, -0.225),
    new T.Vector3(-0.03, 0.71, -0.323),
  ]) {
    joint.reset()
    for (let i = 0; i <= 144; i++) {
      const t = (1 - Math.cos((i * Math.PI) / 72)) / 2
      wrist.lerpVectors(rest, destination, t)
      q.setFromEuler(new T.Euler(0.08, 0.18, 0.48 + 1.1 * t))
      joint.solve(1, wrist, q, shoulder, elbow, 1 / 120)
      assert.ok(Math.abs(elbow.distanceTo(shoulder) - upperArm) < 1e-6)
      assert.ok(Math.abs(wrist.distanceTo(elbow) - forearm) < 1e-6)
      if (i) assert.ok(previous.distanceTo(elbow) < 0.02, 'elbow flipped during a downward reach')
      previous.copy(elbow)
    }
  }
})

test('the wristwatch stays registered to the same patch of skin through a horn press', () => {
  const limb = new Limb(
    -1,
    new T.Group(),
    { geometry: hands, forearms: new T.Texture(), portrait: new T.Texture() },
    new T.MeshStandardMaterial(),
    new DriverLight(new ConsoleLamp())
  )
  const { hand, arm } = limb
  const watch = new T.Group(),
    wrist = new T.Vector3(),
    p = new T.Vector3(),
    q = new T.Vector3()
  const arr = arm.mesh.geometry.attributes.position
  let id = -1,
    offset = 0
  // Exercise the real lift, reach, contact and release, including the finger curl.
  for (let i = 0; i <= 90; i++) {
    const t = Math.min(1, i / 30, (90 - i) / 40)
    limb.steer(1 / 120, 0, 0, t > 0, false, false)
    limb.press(t)
    limb.pose(1 / 120, true, watch)
    if (t === 1) {
      const basis = new T.Quaternion()
      carpus(hand, wrist, basis)
      const forward = new T.Vector3(0, 0, -1).applyQuaternion(basis)
      const pad = new T.Vector3(-0.344, 0.735, -0.299).sub(wrist)
      assert.ok(forward.angleTo(pad) < Math.PI / 8, 'the fingers must reach towards the pad')
      assert.equal(hand.morphTargetInfluences![6], 1)
    }
    watch.updateMatrix()
    const inverse = watch.matrix.clone().invert()
    if (id < 0) {
      let dist = Infinity
      // Locate the skin vertex directly under the centre of the dial.
      for (let j = 0; j < arr.count; j++) {
        const d = p.fromBufferAttribute(arr, j).applyMatrix4(inverse).length()
        if (d < dist) {
          dist = d
          id = j
        }
      }
      q.fromBufferAttribute(arr, id).applyMatrix4(inverse)
    }
    offset = Math.max(offset, p.fromBufferAttribute(arr, id).applyMatrix4(inverse).distanceTo(q))
  }
  assert.ok(offset < 0.00025, 'a rigid bracelet slid over the wrist')
  arm.mesh.material.map?.dispose()
  arm.mesh.geometry.dispose()
  arm.mesh.material.dispose()
  hand.material.dispose()
})

test('velocity history preserves the phone, cigarette, horn and guiding grips without doubling their weight', () => {
  const hand = new T.Mesh(hands.clone(), new T.MeshBasicMaterial())
  const history = new HistoryTransform(hand)
  const mix = hand.morphTargetInfluences!
  mix[4] = 0.25
  mix[5] = 0.375
  mix[6] = 0.25
  mix[7] = 0.0625
  history.record(new T.Matrix4())
  const stored = hand.geometry.getAttribute('lastShape')
  assert.deepEqual([stored.getX(0), stored.getY(0), stored.getZ(0), stored.getW(0)], [0.25, 0.375, 0.25, 0.0625])
  hand.geometry.dispose()
  hand.material.dispose()
})
