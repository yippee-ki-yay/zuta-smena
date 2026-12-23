import { keyed, onSeg, type Road, type Roads, type RoadNode } from '../geo'
import { SpanModel, streetlight } from './model'
import { beam, wall } from './sections'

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
    points.push({ x, z, key, routable: s.a.routable, signal: 0, direction: 0, links: [] })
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

/** Carry the boulevard up behind the west abutment. No supports are
 * placed between the abutment and the existing first pier over Sajmište. */
export function westApproach(m: SpanModel): void {
  const ramp = new SpanModel(
    m.roads,
    -1488.3,
    -502.95,
    -1346,
    -513,
    [705363889, 973137675],
    'Pupina',
    undefined,
    [973137676]
  )
  ramp.body = m.body
  ramp.detail = m.detail
  ramp.lamps = m.lamps
  ramp.bulbs = m.bulbs
  const end = ramp.length,
    p = ramp.point
  ramp.slab(15, end, 12.33, 1.63, 0x698b94)
  for (let d = end - 25.8; d > 5; d -= 31.8) streetlight(ramp, d, 0, [-1, 1], 'y')
  // Recessed masonry panels, broad coping and expansion joints.
  const face = end - 2.4
  ramp.pier(face - 1.35, 25.02, 2.7, -1.47, 0xada797)
  for (let r = -11.7; r <= 12; r += 2.34) {
    ramp.box(m.detail, face + 0.046, r, -4.74, 0.086, 6.12, 0.114, 0x706d64, 3)
  }
  for (const k of [-1, 1]) {
    const r = k * 12.45
    for (let d = 18; d < face; d += 5) {
      const e = Math.min(face, d + 5)
      wall(m.body, p, r, -8, -1.26, d, e, d % 15 === 3 ? 0xb2ae9f : 0xbab4a6, 3, 0, 0.35)
      wall(m.body, p, r + k * 0.11, -1.94, -1.24, d, e, 0x89877e, 3)
      wall(m.detail, p, r + k * 0.02, -7.7, -1.68, d, d + 0.056, 0x797467)
      const [x, top, z] = p(e, r, -0.83)
      if (top > m.roads.land.at(x, z) + 0.1) ramp.solidFace(d, r, e, r, 74, top)
    }
  }
  // Steel stringers and recessed work lights across both lower lanes.
  for (const r of [-10, -5, 0, 5, 10]) {
    for (let d = 0; d < 42; d += 6) {
      const start = d === 0 ? face - end - 0.2 : d
      beam(m.body, m.point, r, 0.13, -2.04, -1.6, start, d + 6, 0x485761)
      beam(m.body, m.point, r, 0.41, -2.09, -2.03, start, d + 6, 0x536873)
    }
  }
  for (const d of [2, 12])
    for (const r of [-7.5, 2.5, 7.5]) {
      m.box(m.detail, d, r, -1.77, 0.28, 0.2, 1.56, 0x56636a)
      m.box(m.lamps, d, r, -1.89, 0.2, 0.045, 1.39, 0xffe3b4)
      m.bulbs.push(m.point(d, r, -1.99))
    }
}
