// Exercise the same decompression and mesh reconstruction as City in the browser.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { landmarks } from '../../src/landmarks.ts'

const names = new Set(), ids = new Set(), removed = new Map()
let total = 0, requests = 0, trianglesNear = 0, trianglesFar = 0
const fetch = globalThis.fetch
globalThis.fetch = async url => {
  assert.match(url, /^\.\/landmarks\/[\w-]+\.lm$/)
  const data = await readFile(new URL('../../public/' + url, import.meta.url))
  total += data.byteLength
  requests++
  return new Response(data)
}
try {
  for (const site of landmarks) {
    const {id, name, x, z} = site
    assert.ok(id && name && Number.isFinite(x + z), id)
    assert.ok(!names.has(name) && !ids.has(id), 'Duplicate ' + name)
    names.add(name)
    ids.add(id)
    for (const way of site.remove) {
      assert.ok(Number.isInteger(way) && way, id)
      assert.ok(!removed.has(way), id + ' and ' + removed.get(way) + ' both replace ' + way)
      removed.set(way, id)
    }
    const [obj, same] = await Promise.all([site.build(), site.build()])
    assert.ok(obj === same, 'Redundant fetch for ' + id)
    assert.equal(obj.name, id)
    assert.equal(obj.levels.length, 2)
    assert.ok(obj.levels[0].distance === 0 && obj.levels[1].distance > 0, id)
    const bounds = []
    const counts = obj.levels.map(({object}, i) => {
      let triangles = 0
      const box = new Box3()
      object.traverse(mesh => {
        if (!mesh.isMesh || mesh.material.isShaderMaterial) return
        const g = mesh.geometry, {position:p, normal:n, color:c, uv} = g.attributes
        assert.ok(p.count && n.count === p.count, id)
        // The moving fountain surface is a uniform-colour material on a generated disc.
        if (mesh.material.name === 'Fountain pool') assert.equal(id, 'slavija')
        else assert.ok(c?.count === p.count, id + ' missing vertex colours')
        assert.ok(!uv || uv.count === p.count && uv.array.every(Number.isFinite), id)
        assert.ok(g.index.count && g.index.count % 3 === 0, id)
        for (const k of g.index.array) assert.ok(k < p.count, id)
        for (let k=0; k<n.count; k++) {
          const len2 = n.getX(k)**2 + n.getY(k)**2 + n.getZ(k)**2
          assert.ok(len2 > .98 && len2 < 1.02, id + ' has a bad normal')
        }
        assert.ok(p.array.every(Number.isFinite), id)
        g.computeBoundingBox()
        box.union(g.boundingBox)
        triangles += g.index.count / 3
      })
      assert.ok(triangles > 0 && box.max.y > 0 && box.min.y <= 0, id + ' has no foundation')
      bounds.push(box)
      return triangles
    })
    assert.ok(bounds[0].intersectsBox(bounds[1]), id + ' shifted in far view')
    trianglesNear += counts[0]
    trianglesFar += counts[1]
    console.log(id, counts.join('/'), 'triangles,', bounds[0].max.y.toFixed(2), 'm')
  }
  assert.equal(requests, landmarks.length)
  console.log('Validated', names.size, 'sites,', removed.size, 'OSM IDs,',
    (total/1048576).toFixed(2), 'MiB,', trianglesNear + '/' + trianglesFar, 'triangles')
} finally {
  globalThis.fetch = fetch
}
