import { test } from 'node:test'
import assert from 'node:assert/strict'
import { onSeg } from '../src/geo'
import { brankoRoof } from '../src/spans/profiles'
import { roads } from './roads'

// Brankov most, the quay and the two streets near the abutments use the
// same x,z grid. Probe both heights independently, including the lane edges.
test('Karađorđeva, Sajmište and the bridge keep separate tyre contacts and rain cover', () => {
  for (const [id, x, z, upper] of [
    [1343598466, -725, -556, 1360181826],
    [711298921, -774, -554, 1360181826],
    [824575279, -1341.4, -513, 23650408],
    [551970209, -1336.4, -514, 23650408],
  ]) {
    const road = roads.byId.get(id)!
    const s = road.segments.reduce((prev, cur) => {
      const dist = (q: typeof prev) => Math.hypot((q.a.x + q.b.x) / 2 - x, (q.a.z + q.b.z) / 2 - z)
      return dist(prev) < dist(cur) ? prev : cur
    })
    const t = ((x - s.a.x) * s.dx + (z - s.a.z) * s.dz) / s.length
    assert.ok(t >= 0 && t <= 1, id + ' expected a point on the road')
    const base = onSeg(s, t)
    const y = roads.land.at(base.x, base.z)
    for (const off of [-0.45, 0, 0.45]) {
      const p = onSeg(s, t, off * road.width)
      const h = roads.land.at(p.x, p.z)
      assert.ok(Math.abs(h - y) <= Math.abs(off) * road.width * 0.043 + 0.001)
      assert.equal(roads.ground(p.x, p.z, h).y, h)
      assert.equal(brankoRoof({ ...p, y: h }), 1)
    }
    const deck = roads.byId.get(upper)!
    const piece = deck.segments.find(s => s.a.x <= x && s.b.x >= x)!
    const fraction = (x - piece.a.x) / (piece.b.x - piece.a.x)
    const top = { ...onSeg(piece, fraction), y: roads.height(piece, fraction) }
    assert.ok(top.y - y > 7.03)
    assert.ok(Math.abs(roads.ground(top.x, top.z, top.y).y - top.y) < 0.02)
    assert.equal(brankoRoof(top), 0)
  }
  assert.equal(brankoRoof({ x: -735, y: 78, z: -602 }), 0)
})

test('both Brankova carriageways meet the bridge with no lip across the lane width', () => {
  for (const [id, first] of [
    [822320893, true],
    [705363890, false],
  ] as const) {
    const road = roads.byId.get(id)!
    const s = first ? road.segments[0] : road.segments.at(-1)!
    const t = first ? 0 : 1
    for (const lateral of [-4.7, -3, 0, 3, 4.7]) {
      const { x, z } = onSeg(s, t, lateral)
      assert.ok(Math.abs(roads.height(s, t) - roads.land.at(x, z)) < 0.02)
    }
  }
})
