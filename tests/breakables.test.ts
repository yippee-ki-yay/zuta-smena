import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import * as T from 'three'
import { createPhysics, type Collider, type Impact } from '../src/physics'
import { Breakables, Piece, extract, type Fixture } from '../src/breakables'
import { Buckets } from '../src/geo'
import { Builder } from '../src/mesh'
import { durability, ShiftBook } from '../src/taxi/ledger'

const coast = { throttle: 0, brake: 0, steer: 0, handbrake: false }
type Post = Fixture['wall']
const post = (more: Partial<Post> = {}): Post =>
  ({ kind: 'pole', id: 'sign', x: 0.2, y: 0, z: -8, height: 3, radius: 0.042, mass: 28, snap: 3, ...more }) as Post

/** Coast into the obstacle, which is gone once it has been knocked loose. */
async function strike(t: TestContext, obstacle: Collider, speed: number) {
  let there = true
  const p = await createPhysics(() => ({ y: 0, surface: 'road' }), () => there ? [obstacle] : [])
  t.after(() => p.dispose())
  p.reset(0, 0, -5, 0, speed)
  const hits: Impact[] = []
  let back = 0
  for (let i = 0; i < 90; i++) {
    const s = p.step(1 / 60, coast)
    hits.push(...s.impacts)
    back = Math.max(back, s.vz)
    if (s.impacts.some(h => h.vx || h.vz)) there = false
  }
  return { hits, back, z: p.state.z, speed: p.state.speed }
}

test('a signpost gives way and the taxi drives on, with some damage', async t => {
  let last = 0
  for (const speed of [6, 14, 30]) {
    const clear = await strike(t, post({ x: 40 }), speed)
    const run = await strike(t, post(), speed)
    assert.equal(run.back, 0, 'thrown back')
    assert.ok(run.z < -9, 'stopped at the sign')
    assert.ok(run.speed > clear.speed * 0.86 && run.speed < clear.speed * 0.99, `${clear.speed} became ${run.speed}`)
    const book = new ShiftBook(), lost = book.impact(run.hits)
    assert.ok(lost > last && lost > 20 && lost < durability * 0.09, `${speed} m/s cost ${lost}`)
    last = lost
  }
})

test('the same post stands firm against a parking nudge, and a lamp post always does', async t => {
  const nudge = await strike(t, post(), 1.6)
  assert.ok(nudge.z > -7 && nudge.hits.every(h => !h.vx && !h.vz))
  const lamp = await strike(t, post({ mass: undefined, snap: undefined, radius: 0.128 }), 14)
  assert.ok(lamp.back > 1 && lamp.z > -7.5)
})

test('heavier street furniture costs more speed than a sign but never stops the car', async t => {
  const sign = await strike(t, post(), 14)
  const cabinet = await strike(t, post({ kind: 'box', width: 0.61, length: 0.41, height: 1.32, heading: 0, mass: 110 } as Partial<Post>), 14)
  assert.ok(cabinet.speed < sign.speed && cabinet.speed > 9)
  assert.equal(cabinet.back, 0)
})

function street() {
  const solid = new Builder(), walls = new Buckets<Collider>(28), root = new T.Group()
  const fixtures: Fixture[] = []
  for (const x of [0, 10]) {
    const from = solid.indices.length
    solid.box(x, 1.5, 0, 0.08, 3, 0.08, 0xffffff)
    solid.box(x, 2.7, 0, 1.2, 0.4, 0.04, 0xffffff)
    const wall = post({ id: 'sign' + x, x, z: 0 })
    walls.insert(wall, x, 0)
    fixtures.push({ wall, parts: [[from, solid.indices.length - from]] })
  }
  const b = solid.finish(), g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(b.pos, 3))
  g.setAttribute('normal', new T.BufferAttribute(b.norm, 3, true))
  g.setIndex(new T.BufferAttribute(b.index, 1))
  const material = new T.MeshBasicMaterial(), mesh = new T.Mesh(g, material)
  const block = { walls, addWall: (w: Collider) => { if (w.kind !== 'wall') walls.insert(w, w.x, w.z) } }
  return { g, walls, root, breakables: new Breakables(root, block, fixtures, [{ mesh, material }]) }
}
const hit = (id: string, x = 0): Impact =>
  ({ id, x, y: 0.5, z: 0, localX: 0, localZ: -1.7, energy: 0.1, speed: 14, impulse: 500, vx: 0, vz: -16, spin: 0 })
const parked = (x: number, z: number) => ({ x, y: 0, z, heading: 0, vx: 0, vz: 0 })
const flat = () => ({ y: 0 })

test('a broken sign leaves the street mesh, falls and lies on the pavement', () => {
  const { g, walls, root, breakables } = street()
  const before = g.index!.array.slice(), half = before.length / 2
  assert.equal(breakables.hit(hit('elsewhere')), false)
  assert.equal(breakables.hit(hit('sign0')), true)
  assert.equal(breakables.hit(hit('sign0')), false, 'broken twice')
  assert.deepEqual(g.index!.array.slice(half), before.slice(half), 'the other sign changed')
  assert.equal(new Set(g.index!.array.slice(0, half)).size, 1)
  assert.deepEqual([...walls.within(5, 0, 20)].map(w => w.id), ['sign10'])
  const piece = root.children[0]
  const box = new T.Box3().setFromObject(piece)
  assert.ok(Math.abs(box.min.y) < 0.01 && Math.abs(box.max.y - 3) < 0.01, 'starts where it stood')
  for (let i = 0; i < 600; i++) breakables.update(1 / 60, parked(0, 60), flat)
  box.setFromObject(piece, true)
  assert.ok(box.min.y > -0.06 && box.max.y < 1.35, `lies between ${box.min.y} and ${box.max.y}`)
  assert.ok(piece.position.z < -4 && piece.position.z > -40, 'thrown ' + piece.position.z)
  // Out of sight it is put back, exactly as it was.
  breakables.update(1 / 60, parked(0, 400), flat)
  assert.deepEqual(g.index!.array, before)
  assert.equal(root.children.length, 0)
  assert.equal(walls.within(5, 0, 20).size, 2)
  assert.equal(breakables.hit(hit('sign0')), true)
})

test('pieces of any shape come to rest at any frame rate', () => {
  for (const half of [[0.6, 1.5, 0.05], [0.08, 0.42, 0.08], [0.9, 0.43, 0.3], [0.35, 0.6, 1]]) for (const dt of [1 / 144, 1 / 30, 0.1]) {
    const size = new T.Vector3(...half)
    const piece = new Piece(new T.Vector3(0, half[1], 0), size, { ...hit('x'), vx: 9, spin: 2 })
    let t = 0
    for (; t < 12 && !piece.resting; t += dt) piece.step(dt, flat)
    const { position: p, quaternion: q } = piece.root
    assert.ok(piece.resting && Number.isFinite(p.x + p.y + p.z + q.w), `${half} still moving after ${t} s`)
    assert.ok(p.y > 0 && p.y <= size.length())
    if (half[1] > 1) assert.ok(p.y < 0.75, 'a sign was left standing at ' + p.y)
  }
})

test('an extracted range keeps its own vertices and normals', () => {
  const { g } = street(), n = g.index!.count / 2
  const part = extract(g, [n, n], new T.Vector3(10, 1.5, 0))
  part.computeBoundingBox()
  assert.ok(part.boundingBox!.min.distanceTo(new T.Vector3(-0.6, -1.5, -0.04)) < 0.001)
  assert.equal(part.attributes.position.count, g.attributes.position.count / 2)
  assert.ok(part.attributes.normal.array instanceof Int8Array)
})

test('a piece slides over or ahead of the taxi and never through the cabin', async t => {
  const shapes: [Partial<Post>, number[]][] = [
    [{ height: 2.88, radius: 0.04, mass: 28 }, [1.12, 1.46, 0.06]],
    [{ height: 0.84, radius: 0.08, mass: 38 }, [0.09, 0.45, 0.09]],
    [{ height: 2.46, radius: 0.2, mass: 65 }, [0.26, 1.25, 0.2]],
    [{ height: 1.05, radius: 0.4, mass: 22 }, [0.95, 0.55, 0.3]],
  ]
  for (const [shape, size] of shapes) for (const speed of [4, 14, 30]) for (const x of [0, 0.5]) {
    const half = new T.Vector3(...size), sign = post({ ...shape, x })
    let piece: Piece | undefined
    const p = await createPhysics(() => ({ y: 0, surface: 'road' }), () => piece ? [] : [sign])
    t.after(() => p.dispose())
    p.reset(0, 0, -5, 0, speed)
    for (let i = 0; i < 150; i++) {
      const s = p.step(1 / 60, coast), h = s.impacts.find(h => h.vx || h.vz)
      if (h) piece ??= new Piece(new T.Vector3(x, half.y, -8), half, h)
      if (!piece) continue
      piece.step(1 / 60, flat, s)
      const v = new T.Vector3()
      for (let a = -1; a <= 1; a += 0.125) for (const b of [-1, 0, 1]) {
        v.set(b * half.x, a * half.y, 0).applyQuaternion(piece.root.quaternion).add(piece.root.position)
        v.x -= s.x; v.z -= s.z
        v.applyAxisAngle(new T.Vector3(0, 1, 0), s.heading)
        assert.ok(!(Math.abs(v.x) < 0.5 && v.z > -0.2 && v.z < 1.2 && v.y > 0.5 && v.y < 1.2), `${size} in the cabin at ${speed} m/s`)
      }
    }
    assert.ok(piece)
  }
})
