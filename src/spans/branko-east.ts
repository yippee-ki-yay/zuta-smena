import { colorScale, type Builder, type P } from '../mesh'
import { random } from '../geo'
import type { SpanModel } from './model'

// OSM 824633146 is the old stone anchorage, not a four-storey building
// above the carriageway. The two outer towers project over the pavements.
// Past the end of the deck a masonry parapet carries on from the blue railing
// until the bank beside it is gentle: on the south as far as the corner house.
// Panoramax, 9 July 2023 and 2 September 2025. Height and course are estimates.
export const landing: [number, number][][] = [
  [[656.7, 13.5], [660, 12.9], [667, 13.1], [671.5, 14], [674.8, 15]],
  [[657.7, -13.2], [660.5, -12.9], [668, -13.2], [676, -15], [682, -17.5]],
]
// The bank narrows to a wedge between the abutment and the corner house, where
// a car from Crnogorska used to jam. This low wall across its foot is invented.
const bank: [number, number][] = [[661, 15], [671.8, 20]]
function parapets(m: SpanModel) {
  const at = (d: number, r: number): P => {
    const a = m.point(d, r, 0)
    a[1] = m.roads.land.at(a[0], a[2])
    return a
  }
  for (const line of [...landing, bank])
    for (let i = 1; i < line.length; i++) {
      const [d0, r0] = line[i - 1], [d1, r1] = line[i]
      const n = Math.ceil(Math.hypot(d1 - d0, r1 - r0) / 2.5)
      for (let j = 0; j < n; j++) {
        const on = (t: number): [number, number] => [d0 + (d1 - d0) * t, r0 + (r1 - r0) * t]
        const p = on(j / n), q = on((j + 1) / n), a = at(...p), b = at(...q)
        const l = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(b[0] - a[0], a[2] - b[2])
        // The pavement, not the bank that falls away behind the wall.
        const inner = Math.sign(p[1])
        const y = Math.max(a[1], b[1], at(p[0], p[1] - inner * 0.7)[1], at(q[0], q[1] - inner * 0.7)[1])
        const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, foot = Math.min(a[1], b[1]) - 1.2
        m.body.box(x, (foot + y + 1.02) / 2, z, 0.42, y + 1.02 - foot, l + 0.06, 0x9f9382, yaw, 3)
        m.body.box(x, y + 1.08, z, 0.56, 0.12, l + 0.08, 0xc4b79f, yaw, 3)
        m.solidFace(p[0], p[1], q[0], q[1], foot, y + 1.14, 0.42)
      }
    }
}
export function savamalaPylon(m: SpanModel) {
  const { body: b, detail: f, lamps, point: p } = m
  const stone = 0x918575,
    pale = 0xccbd9f,
    shadow = 0x564e44
  const rng = random(824633146)
  const at = (d: number, r: number, y: number): P => {
    const a = p(d, r, 0)
    a[1] = y
    return a
  }
  const box = (
    g: Builder,
    d: number,
    r: number,
    bottom: number,
    top: number,
    l: number,
    w: number,
    c: number,
    k = 3
  ) => {
    g.box(...at(d, r, (top + bottom) / 2), w, top - bottom, l, c, m.angle, k)
  }
  // Local right, height, relief above the wall plane. The different
  // orientations share the same stone courses and spring lines.
  function facade(d: number, r: number, front: boolean, sign: number) {
    function q(u: number, y: number, h: number): P {
      return front ? at(d + u, r + sign * h, y) : at(d + sign * h, r + u, y)
    }
    function slab(u: number, y: number, h: number, w: number, height: number, t: number, c: number, k = 3) {
      f.box(...q(u, y, h), front ? t : w, height, front ? w : t, c, m.angle, k)
    }
    function ring(
      u: number,
      y: number,
      radius: number,
      width: number,
      lift: number,
      n: number,
      col: number,
      full = false
    ) {
      const on = (a: number, r: number, s: number) => q(u + Math.cos(a) * r, y + Math.sin(a) * r, s)
      for (let i = 0; i < n; i++) {
        const step = ((full ? 2 : 1) * Math.PI) / n
        const a = i * step + 0.004,
          e = (i + 1) * step - 0.004
        const h = lift + (i === n >> 1 ? 0.055 : 0)
        const shade = colorScale(col, 0.91 + rng() * 0.17)
        f.quad(on(a, radius, h), on(a, radius + width, h), on(e, radius + width, h), on(e, radius, h), shade, 3)
        for (const rad of [radius, radius + width])
          f.quad(
            on(a, rad, h),
            on(e, rad, h),
            on(e, rad, lift - 0.24),
            on(a, rad, lift - 0.24),
            colorScale(shade, 0.76)
          )
      }
    }
    function arch(u: number, y: number, rad: number, base: number, relief: number, c: number) {
      slab(u, (y + base) / 2, relief - 0.25, rad * 2, y - base, 0.05, c, 0)
      for (let j = 0; j < 16; j++) {
        const point = (n: number) =>
          q(u + rad * Math.cos((Math.PI * n) / 16), y + rad * Math.sin((Math.PI * n) / 16), relief - 0.223)
        f.tri(q(u, y, relief - 0.223), point(j), point(j + 1), c)
      }
      ring(u, y, rad, 0.27, relief, 13, pale)
      for (const k of [-1, 1]) {
        slab(u + k * (rad + 0.115), (base + y) / 2, relief - 0.11, 0.24, y - base, 0.27, stone)
        slab(u + k * (rad + 0.16), y - 0.06, relief - 0.07, 0.43, 0.2, 0.43, pale)
        slab(u + k * (rad + 0.16), base + 0.35, relief - 0.09, 0.44, 0.7, 0.43, shadow)
      }
      for (let i = -3; i <= 3; i++)
        slab(
          u + i * rad * 0.235,
          (base + y + 0.26) / 2,
          relief - 0.194,
          0.034,
          y - base + 0.26,
          0.047,
          0x34302a,
          0
        )
    }
    function course(a: number, z: number, y: number, rows: number) {
      for (let i = 0; i < rows; i++) {
        let u = a
        while (u < z - 0.03) {
          let size = Math.min(z - u, 1.1 + rng() * 0.6)
          if (z - u - size < 0.5) size = z - u
          slab(
            u + size / 2,
            y + i * 0.606,
            0.055 + rng() * 0.048,
            size - 0.029,
            0.58,
            0.11,
            colorScale(stone, 0.87 + rng() * 0.24)
          )
          u += size
        }
      }
    }
    if (front) {
      course(-7.74, 7.74, 77.05, 20)
      // The pale semicircular tympanum surrounds three small arcades.
      slab(0, 80.03, 0.226, 9.68, 5.96, 0.127, pale)
      for (let i = 0; i < 36; i++) {
        const pt = (n: number) =>
          q(4.84 * Math.cos((Math.PI * n) / 36), 83 + 4.84 * Math.sin((Math.PI * n) / 36), 0.29)
        f.tri(q(0, 83, 0.29), pt(i), pt(i + 1), pale)
      }
      ring(0, 83, 4.81, 0.4, 0.414, 25, stone)
      ring(0, 83, 5.19, 0.18, 0.38, 29, shadow)
      for (const k of [-1, 0, 1]) arch(k * 2.87, 81.13, 1.115, 76.97, 0.58, 0x28231e)
      for (const k of [-1, 1]) {
        slab(k * 6.85, 82.43, 0.235, 1.66, 11.98, 0.49, stone)
        for (let i = 0; i < 19; i++)
          slab(k * 6.85, 77.03 + i * 0.61, 0.57, 1.83, 0.578, 0.24, colorScale(stone, 0.94 + rng() * 0.17))
        slab(k * 6.85, 77.52, 0.71, 2.12, 0.7, 0.39, shadow)
        slab(k * 6.85, 87.18, 0.728, 2.05, 0.38, 0.31, pale)
      }
      ring(0, 85.18, 0.56, 0.16, 0.51, 18, stone, true)
      f.tube(q(0, 85.18, 0.292), q(0, 85.18, 0.365), 0.56, shadow, 18)
      for (let i = -5; i <= 5; i++) {
        slab(i * 1.08, 88.23, 0.25, 0.49, 0.55, 0.37, shadow)
        slab(i * 1.08, 88.45, 0.31, 0.68, 0.23, 0.37, stone)
      }
    } else {
      for (let i = -2; i <= 2; i++) arch(i * 5.08, 80.52, 1.63, 76.4, 0.372, 0x312e2a)
      for (const k of [-1, 1]) {
        const u = k * 16.18
        course(u - 3.05, u + 3.05, 77.03, 20)
        slab(u, 82.35, 0.18, 1.79, 9.45, 0.135, 0xb1a38c)
        slab(u, 82.43, 0.22, 0.81, 8.72, 0.139, stone)
        for (let i = -1; i <= 1; i++) slab(u + 0.78 * i, 86.72, 0.28, 0.47, 0.39, 0.22, shadow)
      }
    }
  }
  const d = 600.84,
    r = -1.34
  box(b, d, r, 74.35, 85.33, 15.65, 39.75, shadow)
  for (const k of [-1, 1]) {
    const end = r + 19.875 * k
    const edge = d + 7.825 * k
    // The uphill wing is kept outside the mapped one-way turn.
    box(b, d, end - k * 2.94, 83.8, 88.96, 15.65, 5.88, shadow)
    box(b, d, end - k * 2.98, 88.86, 89.35, 16.1, 6.12, stone)
    box(f, d, end - k * 2.98, 88.63, 88.83, 16.3, 6.32, pale)
    box(f, d, end - k * 2.98, 89.25, 89.45, 16.36, 6.38, shadow)
    box(f, d, end - k * 3, 76.02, 77.15, 16.15, 6.4, 0x635b50)
    // The south tower reaches into the walkway of the bridge.
    if (k > 0) {
      const face = end - 6.04
      m.solidFace(d - 7.95, face, d + 7.95, face, 84.5, 89.4)
      for (const e of [-7.95, 7.95]) m.solidFace(d + e, face, d + e, end, 84.5, 89.4)
    }
    facade(d, end, true, k)
    facade(edge, r, false, k)
    m.solidFace(d - 7.77, end + k * 0.32, d + 7.77, end + k * 0.32, 74, 89.3, 0.67)
    m.solidFace(edge + k * 0.1, r - 20.05, edge + k * 0.1, r + 20.05, 74, 85.27, 0.36)
  }

  // The exposed abutment behind the uphill branch sits below both traffic
  // lanes. Return walls hold the short embankment on either side of it.
  box(b, 644.5, 0, 76, 85.14, 14.6, 28.7, stone)
  m.solidFace(637.21, -14.27, 637.21, 14.27, 76, 85.16)
  for (let i = 0; i < 12; i++) {
    const y = 78.1 + i * 0.566
    for (let j = 0; j < 13; j++) {
      box(f, 637.16, (j - 6) * 2.2, y, y + 0.543, 0.21, 2.18, colorScale(stone, 0.86 + rng() * 0.21))
    }
  }
  for (const k of [-1, 1]) {
    box(b, 652.5, 14.69 * k, 76.2, 86.64, 30.65, 1.14, 0x9f9382)
    box(b, 652.5, 14.69 * k, 86.61, 86.84, 30.85, 1.38, 0xc4b79f)
    m.solidFace(637.23, 14.72 * k, 667.82, 14.72 * k, 76.4, 86.84, 1.14)
    for (let j = 0; j < 8; j++) {
      box(f, 637.31 + 4.25 * j, 15.29 * k, 77.3, 86.57, 0.72, 0.38, stone)
    }
  }
  parapets(m)
  // Stiffeners and warm light fittings over the two roads.
  for (const [start, end] of [
    [565, 593],
    [608, 637],
  ]) {
    for (let a = start; a < end; a += 4.5) {
      m.box(f, a, 0, -2.34, 23.45, 0.27, 0.22, 0x46545b)
      for (const k of [-1, 1]) m.box(f, a, 11.53 * k, -1.19, 0.2, 1.86, 0.19, 0x4b5354)
    }
    for (const a of [start + 6, end - 5])
      for (const side of [-7.5, 7.5]) {
        m.box(f, a, side, -2.46, 2.05, 0.21, 0.54, 0x33393d)
        m.box(lamps, a, side, -2.577, 1.87, 0.041, 0.38, 0xffdead)
        m.bulbs.push(p(a, side, -2.72))
      }
  }
}
