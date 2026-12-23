import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Builder } from '../src/mesh'
import { partitionCity } from '../src/render/city-cells'
import { addBuildings, destroy } from '../src/materials'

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
