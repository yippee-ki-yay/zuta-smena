import { test } from 'node:test'
import assert from 'node:assert/strict'
import beds from '../src/median-beds.json'
import { d2Seg } from '../src/geo'
import { roads } from './roads'

test('the rebuilt grass and raised kerbs stay between carriageways after tile clipping', () => {
  let checked = 0,
    tesla = 0
  for (const [tile, [tops, edges]] of Object.entries(beds)) {
    const [tx, tz] = tile.split('_').map(Number)
    for (const points of [...tops, ...edges]) {
      assert.ok(points.length >= 4 && points.length % 2 === 0)
      // Check the interiors of edges too. The final 10 cm vertex grid can
      // round away up to 7.1 cm of the original 26.5 cm gap to a lane.
      for (let j = 0; j < points.length; j += 2) {
        const x0 = points[j],
          z0 = points[j + 1]
        const k = (j + 2) % points.length
        const dx = points[k] - x0,
          dz = points[k + 1] - z0
        assert.ok(x0 >= 0 && x0 <= 5120 && z0 >= 0 && z0 <= 5120)
        const intervals = k === 0 && !tops.includes(points) ? 1 : Math.max(1, Math.ceil(Math.hypot(dx, dz) / 5))
        for (let n = 0; n < intervals; n++) {
          const x = tx * 512 + (x0 + (dx * n) / intervals) / 10,
            z = tz * 512 + (z0 + (dz * n) / intervals) / 10
          for (const s of roads.grid.at(x, z)) {
            const gap = Math.sqrt(d2Seg(s, x, z)) - s.road.width * 0.5
            if (gap < 0.14) assert.fail(`${tile} at ${x},${z} leaves ${gap} m to ${s.road.name}`)
            if (gap < 3 && /Nikole Tesle|Николе Тесле/i.test(s.road.name)) tesla++
          }
          checked++
        }
      }
    }
  }
  assert.ok(checked > 10000)
  assert.ok(tesla > 40, 'missing the planted divider on Bulevar Nikole Tesle')
})
