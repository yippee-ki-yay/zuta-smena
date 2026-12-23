import { SpanModel, streetlight } from './model'
import { beam, wall } from './sections'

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
