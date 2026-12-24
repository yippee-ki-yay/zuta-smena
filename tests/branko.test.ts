import { test } from 'node:test'
import assert from 'node:assert/strict'
import { closestT, d2Seg, onSeg } from '../src/geo'
import { Builder } from '../src/mesh'
import type { Collider } from '../src/physics'
import { brankovaWall } from '../src/spans/brankova-wall'
import { level } from '../src/spans/decks'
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

const upper = [41235874, 41235876].map((id) => roads.byId.get(id)!)
const approach = [114682422, 41235875, 41235877, 675220727].map((id) => roads.byId.get(id)!)
const lower = [1557327133, 23789236, 41235879, 23649742].map((id) => roads.byId.get(id)!)

// OSM ways 41235874 and 41235876 carry Brankova over the slip road from
// Zeleni venac. Both levels once lay on the same smoothed ground, with the
// slip road, its kerbs and its lane lines drawn across the way to the bridge.
test('Brankova passes over the Zeleni venac slip road with headroom for a bus', () => {
  let crossings = 0
  for (const road of lower)
    for (const s of road.segments)
      for (let d = 0; d <= s.length; d += 1)
        for (const side of [-0.47, 0, 0.47]) {
          const p = onSeg(s, d / s.length, side * road.width)
          const y = roads.land.at(p.x, p.z)
          assert.ok(Math.abs(roads.ground(p.x, p.z, y).y - y) < 0.02, `${road.id} lost its own level`)
          for (const deck of upper)
            for (const q of deck.segments) {
              const t = closestT(q, p.x, p.z)
              if (d2Seg(q, p.x, p.z, t) > (deck.width / 2 + 1.3) ** 2) continue
              crossings++
              const top = roads.height(q, t)
              assert.ok(top - 1.09 - y > 4.1, `${deck.id} over ${road.id} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
              const above = roads.ground(p.x, p.z, top)
              if (t > 0 && t < 1 && d2Seg(q, p.x, p.z, t) < (deck.width / 2 - 0.1) ** 2) assert.ok(Math.abs(above.y - top) < 0.06, `${deck.id} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}: ${above.y} for ${top}`)
            }
        }
  assert.ok(crossings > 100)
})

test('the lanes from Brankova to the bridge stay level across their width and at both ends of the overpass', () => {
  for (const road of approach)
    for (const s of road.segments)
      for (let d = 0; d <= s.length; d += 1) {
        const middle = roads.height(s, d / s.length)
        for (const side of [-0.5, 0.5]) {
          const p = onSeg(s, d / s.length, side * road.width)
          assert.ok(Math.abs(roads.land.at(p.x, p.z) - middle) < 0.09 * (road.width / 2), `${road.id} tips at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
        }
      }
  for (const deck of upper)
    for (const [s, t] of [[deck.segments[0], 0], [deck.segments.at(-1)!, 1]] as const)
      for (const side of [-0.45, 0, 0.45]) {
        const p = onSeg(s, t, side * deck.width)
        assert.ok(Math.abs(roads.land.at(p.x, p.z) - roads.height(s, t)) < 0.03, `${deck.id} has a lip at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
      }
  // Pavement is drawn on the ground below a deck, so it has to stay under the slab.
  for (const deck of upper)
    for (const s of deck.segments)
      for (let d = 0; d <= s.length; d += 0.5)
        for (const side of [-0.45, 0, 0.45]) {
          const p = onSeg(s, d / s.length, side * deck.width)
          if (Math.min(s.along + d, deck.length - s.along - d) < 1.2) continue
          assert.ok(roads.height(s, d / s.length) - roads.land.at(p.x, p.z) > 0.3, `ground shows through ${deck.id} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
        }
  // Every street that joins the sunken lanes climbs away from them gently.
  for (const id of [1557327133, 23712907, 803660286, 23789236, 41235879, 1097857650, 23649742, 23649754, 679279277])
    for (const s of roads.byId.get(id)!.segments)
      for (const side of [-0.3, 0, 0.3])
        for (let d = 0; d + 2 <= s.length; d += 1) {
          const [p, q] = [d, d + 2].map((v) => onSeg(s, v / s.length, side * s.road.width))
          assert.ok(Math.abs(roads.land.at(p.x, p.z) - roads.land.at(q.x, q.z)) < 0.24, `${id} too steep at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
        }
})

test('rails line the edges of the overpass and nothing stands in a lane', () => {
  const walls: Collider[] = []
  const add = (w: Collider) => walls.push(w)
  const mesh = () => new Builder()
  for (const deck of upper) for (const s of deck.segments) level(s, roads, mesh(), mesh(), mesh(), mesh(), add)
  for (const deck of upper) for (const s of deck.segments) assert.ok(walls.some((w) => w.id === `deck${deck.id}_${s.i}_1`), `${deck.id} open at ${s.i}`)
  for (const ox of [-1024, -512]) brankovaWall(roads, ox, -1024, mesh(), mesh(), add)
  assert.ok(walls.filter((w) => String(w.id).startsWith('brankova')).length > 60)
  for (const w of walls) {
    if (w.kind !== 'wall') continue
    for (const t of [0, 0.5, 1]) {
      const x = w.x1 + (w.x2 - w.x1) * t, z = w.z1 + (w.z2 - w.z1) * t
      for (const s of roads.grid.at(x, z)) {
        const u = closestT(s, x, z), y = roads.height(s, u)
        if (d2Seg(s, x, z, u) >= (s.road.width / 2 - 0.05) ** 2) continue
        assert.ok(w.y > y + 3.5 || w.y + w.height < y - 0.2, `${w.id} blocks ${s.road.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`)
      }
    }
  }
})
