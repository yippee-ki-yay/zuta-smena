import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import * as T from 'three'
import { City, type Block } from '../src/city'
import { Builder, vertexArrays } from '../src/mesh'
import { packTrim, partitionCity, trimSlice, type CityCell } from '../src/render/city-cells'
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
  packTrim(batch, cells)
  assert.deepEqual(cells, [])
  assert.equal(batch.index, index)
  assert.equal(addBuildings(new T.Group(), batch, cells, new T.MeshStandardMaterial()).length, 1)
})

test('packed trim uploads each cell independently with identical ordered triangle corners', () => {
  const builder = new Builder()
  for (let x = 0; x < 55; x++) for (let z = 0; z < 55; z++) {
    builder.box(9*x, 2, 9*z, 6, 4, 5, 0x4579A3, x/4, z, true, .85)
  }
  // This face crosses two boundaries and shares vertices on opposite sides.
  builder.quad([5, 1, 5], [5, 8, 5], [490, 8, 490], [490, 1, 490], 0x918035, 8)
  const batch = builder.finish(), cells = partitionCity(batch, 0, 0, 512)
  const old = { ...batch, index: batch.index.slice() }
  packTrim(batch, cells)
  assert.ok(old.index instanceof Uint32Array && batch.index instanceof Uint16Array)
  assert.ok(batch.kind.length > old.kind.length)
  const meshes = addBuildings(new T.Group(), batch, cells, new T.MeshBasicMaterial())
  assert.equal(meshes.length, cells.length)
  assert.equal(new Set(meshes.map(m => m.geometry.index)).size, cells.length)
  for (const [k, mesh] of meshes.entries()) {
    const { start, count } = cells[k], g = mesh.geometry
    assert.deepEqual(g.drawRange, { start: 0, count })
    assert.equal(g.index!.count, count)
    assert.equal(g.index!.array.buffer, batch.index.buffer)
    for (const [attr, field] of [['position','pos'],['normal','norm'],['color','color'],['uv','uv'],['kind','kind']] as const) {
      const { array, itemSize } = g.getAttribute(attr)
      assert.equal(array.buffer, batch[field].buffer)
      for (let j = 0; j < count; j++) {
        const before: number = old.index[start + j] * itemSize
        const after: number = g.index!.getX(j) * itemSize
        for (let i = 0; i < itemSize; i++) assert.equal(array[after + i], old[field][before + i])
      }
    }
  }
})

test('a trim cell with 65,536 vertices keeps the last index clear of WebGL primitive restart', () => {
  const n = 65536
  const batch = { ...vertexArrays(n), index: new Uint32Array(n + 5) }
  for (let i = 0; i < n; i++) {
    batch.index[i] = i
    batch.pos[i * 3] = i
  }
  batch.index.set([0, 1, n - 1, 0, 1], n)
  const cells: CityCell[] = [
    { start: 0, count: n + 2, min: [0, 0, 0], max: [n - 1, 0, 0] },
    { start: n + 2, count: 3, min: [0, 0, 0], max: [n - 1, 0, 0] }
  ]
  packTrim(batch, cells)
  const large = trimSlice(batch, cells[0]), small = trimSlice(batch, cells[1])
  assert.ok(large.index instanceof Uint32Array)
  assert.deepEqual([...large.index.slice(-3)], [n - 1, 0, 1])
  assert.equal(large.pos[(n - 1) * 3], n - 1)
  assert.deepEqual([...small.index], [0, 1, 2])
  assert.deepEqual([...small.pos], [n - 1, 0, 0, 0, 0, 0, 1, 0, 0])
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
