import assert from 'node:assert/strict'
import { test } from 'node:test'
import { roads, raw } from './roads'
import type { Collider } from '../src/physics'
import { d2Seg } from '../src/geo'
import { Builder } from '../src/mesh'
import { TramNetwork, type TramData } from '../src/trams/network'
import { buildIsland, signUV } from '../src/trams/platform'
import { jgwBoxes, jgwParking } from '../src/landmarks/jgw.sites'
import { jgsBoxes, jgsParking } from '../src/landmarks/jgs.sites'
import { taxiParkingReserved } from '../src/taxi/stops'

const data: TramData = raw('trams/network')
const network = new TramNetwork(roads, data)
test('the Blok 45 tram reservation has no scheduled trains, with both tracks present at Belvil', () => {
  const [ways, services] = data
  const physical = ways.filter(w => w[1] & 8)
  assert.equal(physical.length, 13)
  for (const route of services) for (const i of route[3]) assert.equal(ways[Math.abs(i) - 1][1] & 8, 0)
  assert.equal(network.loops.length, 6)
  const ids = new Set(Array.from(network.edges.within(-3950, 646, 14)).map(e => e.id))
  assert.deepEqual(ids, new Set([390699794, 669457598]))
})

test('all platform signs fit the shared atlas and the 22 Blok 45 line platforms clear moving traffic', () => {
  const codes = new Set<string>(),
    names = new Set<string>(),
    bounds = new Set<string>()
  let shelters = 0
  const placed: Collider[] = []
  const block = { addWall: (w: Collider) => placed.push(w) }
  for (const [index, p] of network.stops.entries()) {
    const uv = signUV(index, network.stops.length)
    assert.ok(uv.every(k => k > 0 && k < 1) && uv[0] < uv[2] && uv[1] < uv[3])
    assert.ok(!bounds.has(uv.join()))
    bounds.add(uv.join())
    if (!p.island) continue
    assert.ok(!codes.has(p.code))
    codes.add(p.code)
    names.add(p.label)
    assert.ok(network.onIsland(p.x, p.z))
    const [, angle, length, depth] = p.island
    const c = Math.cos(angle),
      s = Math.sin(angle)
    for (let i = 0; i <= Math.ceil(length); i++)
      for (const v of [-depth / 2, 0, depth / 2]) {
        const u = length * (i / Math.ceil(length) - 0.5)
        const x = p.x + c * u - s * v,
          z = p.z + s * u + c * v
        assert.ok(!network.near(x, z, 1.19), p.label + ' intrudes on rail')
        for (const r of roads.grid.at(x, z)) {
          if (!r.elevated)
            assert.ok(d2Seg(r, x, z) > (r.road.width / 2 + 0.19) ** 2, p.label + ' overlaps ' + r.road.id)
        }
      }
    const deck = new Builder(),
      metal = new Builder(),
      boards = new Builder(),
      glass = new Builder()
    buildIsland(block, roads, p, p.island, uv, deck, metal, boards, glass)
    assert.ok(boards.size >= 8 && deck.size && metal.size)
    if (glass.size) shelters++
    for (const b of [deck, metal, boards, glass]) {
      const geometry = b.finish()
      assert.ok(geometry.pos.every(Number.isFinite))
      assert.ok(geometry.index.every(i => i < geometry.pos.length / 3))
    }
  }
  assert.equal(codes.size, 22)
  assert.equal(names.size, 11)
  assert.equal(shelters, 19)
  assert.equal(placed.filter(w => String(w.id).endsWith(':flag')).length, 22)
})

test('station, pump islands and parking spaces have finite dimensions and leave the taxi curb clear', () => {
  for (const group of [jgsBoxes, jgwBoxes]) {
    for (const [x, z, yaw, w, d, h] of group) {
      assert.ok(Number.isFinite(x + z + yaw + w + d + h) && w > 0 && d > 0 && h > 0)
      assert.ok(!taxiParkingReserved(x, z))
    }
  }
  assert.equal(jgwParking.length, 64)
  assert.equal(jgsParking.length, 52)
  for (const [x, z, angle] of [...jgwParking, ...jgsParking]) {
    assert.ok(Number.isFinite(x + z + angle))
    assert.ok(!network.near(x, z, 3))
    assert.ok(!taxiParkingReserved(x, z))
  }
})
