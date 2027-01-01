import {inService} from '../area'
import { keyed, onSeg, type Road, type Roads, type RoadNode } from '../geo'

const toe = -1487.9,
  base = 76.1785,
  grade = 0.058
const easing = (grade - 0.005) * 15
const shoulder = base + grade * (-1346 - toe) - easing

/** Pupina's western approach must already clear Sajmište at the first bridge
 * node. Ease from the boulevard's ground slope into a common vertical curve. */
export function westHeight(x: number): number {
  const d = x - toe
  if (d < 0) return base + d * 0.002308
  if (d < 30) return base + 0.005 * d + ((grade - 0.005) * d * d) / 60
  if (x < -1346) return base + grade * d - easing
  if (x >= -984) return 92.1
  const t = (x + 1346) / 362
  return shoulder + (92.1 - shoulder) * t * t * (3 - 2 * t) + grade * 362 * t * (1 - t) * (1 - t)
}

// The two long OSM lines here each have only their endpoints. Give the
// crest short stations so barriers follow the grade. Retain the original
// endpoints, signals and turn rules. The flare must be clear of lamp poles.
function stations(roads: Roads, r: Road) {
  if (r.segments.length !== 1 || r.length < 20) return
  const s = r.segments[0],
    n = Math.ceil(r.length / 6.5),
    length = r.length / n
  const points: RoadNode[] = [s.a]
  for (let i = 1; i < n; i++) {
    const { x, z } = onSeg(s, i / n),
      key = keyed(x, z)
    if (roads.nodes.has(key)) return
    points.push({ x, z, key, zoned: s.a.zoned, service: inService(x, z, 20), signal: 0, direction: 0, links: [] })
  }
  points.push(s.b)
  const { grid } = roads,
    margin = r.width * 0.5 + 4.1
  const lo = (u: number, v: number) => Math.floor((Math.min(u, v) - margin) / grid.size)
  const hi = (u: number, v: number) => Math.floor((Math.max(u, v) + margin) / grid.size)
  for (let i = lo(s.a.x, s.b.x); i <= hi(s.a.x, s.b.x); i++) {
    for (let j = lo(s.a.z, s.b.z); j <= hi(s.a.z, s.b.z); j++) {
      const cell = grid.at((i + 0.5) * grid.size, (j + 0.5) * grid.size),
        k = cell.indexOf(s)
      if (k >= 0) cell.splice(k, 1)
    }
  }
  r.points = points
  r.segments = []
  for (let i = 0; i < n; i++) {
    const a = points[i],
      b = points[i + 1],
      q = { ...s, a, b, i, along: i * length, length }
    if (i) roads.nodes.set(a.key, a)
    for (const node of [a, b]) {
      const k = node.links.indexOf(s)
      if (k < 0) node.links.push(q)
      else node.links[k] = q
    }
    grid.insert(q, a.x, a.z, b.x, b.z, margin)
    r.segments.push(q)
  }
}

export function prepareWest(roads: Roads): void {
  for (const id of [705363889, 973137675, 973137676]) {
    const r = roads.byId.get(id)
    if (!r) continue
    stations(roads, r)
    r.bridge = true
    r.bits |= 2
    const flare = id === 973137676 ? r.length - 13 : Infinity
    for (const s of r.segments) {
      // End the western parapet a bus length before the 3→4-lane flare.
      if (s.along >= flare) continue
      s.elevated = true
      s.ya = id === 705363889 ? roads.land.at(s.a.x, s.a.z) : westHeight(s.a.x)
      s.yb = s.along + s.length >= flare ? roads.land.at(s.b.x, s.b.z) : westHeight(s.b.x)
    }
  }
}
