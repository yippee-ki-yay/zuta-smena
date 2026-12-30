import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import * as T from 'three'
import { City, type Block } from '../src/city'
import { Builder } from '../src/mesh'
import { partitionCity } from '../src/render/city-cells'
import { addBuildings, destroy } from '../src/materials'

test('the horizon builds at the view boundary and comes back after a detailed tile leaves', async t => {
  const data = [
    [1, 95, [10, 10, 20, 10, 20, 20]],
    [2, 83, [4100, 10, 4110, 10, 4110, 20]]
  ]
  t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(gzipSync(JSON.stringify(data)))))
  // Only exercise the horizon. No workers or network are needed.
  const city = Object.assign(Object.create(City.prototype), {
    scene: new T.Scene(), roads: { land: { at: () => 81 } }, palette: { solid: new T.MeshBasicMaterial() },
    lastX: 0, lastZ: 0, horizon: new Map(), tiles: new Map(), exclude: new Set()
  }) as City
  await city.skyline()
  const first = city['horizon'].get('0_0')!, second = city['horizon'].get('8_0')!
  const original = first.mesh!
  assert.deepEqual(city.scene.children, [original])
  assert.equal(second.mesh, undefined)
  city['updateHorizon'](4096 - 1500, 0, 1500)
  assert.equal(second.mesh, undefined)
  city['updateHorizon'](4096 - 1500 + .1, 0, 1500)
  assert.deepEqual(city.scene.children, [second.mesh])
  city.tiles.set('0_0', {} as Block)
  city['updateHorizon'](0, 0, 2400)
  assert.equal(city.scene.children.length, 0)
  city.tiles.clear()
  city['updateHorizon'](0, 0, 2400)
  assert.deepEqual(city.scene.children, [original])
  assert.equal(first.mesh, original)
})

test('small city meshes use the original draw and index buffer', () => {
  const builder = new Builder()
  builder.box(0, 10, 0, 4, 10, 6, 0xffffff)
  const batch = builder.finish(),
    index = batch.index
  const cells = partitionCity(batch, 0, 0, 512)
  assert.deepEqual(cells, [])
  assert.equal(batch.index, index)
  assert.equal(addBuildings(new T.Group(), batch, cells, new T.MeshStandardMaterial()).length, 1)
})

test('every facade triangle survives culling with correct attributes, winding and overhang bounds', () => {
  for (const n of [32, 59]) {
    const builder = new Builder()
    for (let i = 0; i < n * n; i++) {
      const x = ((i % n) * 528) / n - 524,
        z = (Math.floor(i / n) * 530) / n + 506
      builder.box(x, 10, z, i % 23 ? 5 : 96, 22 + (i % 16), 5, 0xffffff, i / 13)
    }
    const batch = builder.finish(),
      index = batch.index
    const cells = partitionCity(batch, -512, 512, 512)
    const root = new T.Group()
    const mat = new T.MeshBasicMaterial()
    const meshes = addBuildings(root, batch, cells, mat)
    assert.equal(meshes.length, n === 32 ? 4 : 16)
    assert.equal(batch.index.constructor, index.constructor)
    const faces = new Set<string>()
    const key = (a: typeof index, i: number) => a[i] + ',' + a[i + 1] + ',' + a[i + 2]
    for (let i = 0; i < index.length; i += 3) faces.add(key(index, i))
    const p = new T.Vector3()
    let start = 0
    for (const mesh of meshes) {
      const g = mesh.geometry,
        { count } = g.drawRange
      assert.ok(mesh.castShadow && mesh.receiveShadow)
      assert.equal(g.index, meshes[0].geometry.index)
      assert.equal(g.drawRange.start, start)
      for (const attr in g.attributes) assert.equal(g.attributes[attr], meshes[0].geometry.attributes[attr])
      for (let i = start; i < start + count; i++) {
        if (i % 3 === 0) assert.ok(faces.delete(key(batch.index, i)))
        p.fromArray(batch.pos, batch.index[i] * 3)
        assert.ok(g.boundingBox!.containsPoint(p))
        assert.ok(g.boundingSphere!.distanceToPoint(p) < 1e-7)
      }
      start += count
    }
    assert.equal(start, index.length)
    assert.equal(faces.size, 0)
    let disposed = 0
    for (const mesh of meshes) mesh.geometry.addEventListener('dispose', () => disposed++)
    destroy(root, [mat])
    assert.equal(disposed, meshes.length)
  }
})
