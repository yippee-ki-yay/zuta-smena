import * as T from 'three'

// A168WA. Draw in millimetres, +X across the dial, +Z towards six.
// In arm space twelve points to +X, three towards the hand at +Z.
type P = [number, number, number]
const { cos, sin, PI, hypot } = Math
const steel = 0xc1c5cb,
  polished = 0xeff1f3,
  silver = 0xd8dbdf,
  shade = 0x636872
const point = ([x, y, z]: P) => [-z * 0.001, y * 0.001, x * 0.001]

class Metal {
  private xyz: number[] = []
  private rgb: number[] = []
  private index: number[] = []
  private shade = new T.Color()
  quad(a: P, b: P, c: P, d: P, color: number) {
    const i = this.xyz.length / 3
    this.shade.setHex(color)
    for (const p of d === a ? [a, b, c] : [a, b, c, d]) {
      this.xyz.push(...point(p))
      this.rgb.push(this.shade.r, this.shade.g, this.shade.b)
    }
    this.index.push(i, i + 1, i + 2)
    if (d !== a) this.index.push(i, i + 2, i + 3)
  }
  band(a: P[], b: P[], color: number) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      this.quad(a[i], b[i], b[j], a[j], color)
    }
  }
  mesh() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setIndex(this.index)
    g.computeVertexNormals()
    return g
  }
}

function outline(w: number, h: number, y: number): P[] {
  const corner = [
    [0.59, -1],
    [0.675, -0.994],
    [0.73, -0.962],
    [0.775, -0.909],
    [0.9, -0.691],
    [0.963, -0.536],
    [0.985, -0.441],
    [1, -0.251],
  ]
  const right = corner.concat([...corner].reverse().map(([u, v]) => [u, -v]))
  return right.concat([...right].reverse().map(([u, v]) => [-u, v])).map(([u, v]) => [u * w, y, v * h])
}

export function faceGeometry() {
  const edge = outline(14.77, 12.82, 9.59)
  const g = new T.BufferGeometry(),
    index: number[] = [],
    uv: number[] = [],
    p: number[] = []
  for (const [x, y, z] of [[0, 9.59, 0], ...edge]) {
    p.push(...point([x, y, z]))
    uv.push(0.5 + x / 29.54, 0.5 - z / 25.64)
  }
  for (let i = 0; i < edge.length; i++) index.push(0, ((i + 1) % edge.length) + 1, i + 1)
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Turned pushers and recessed lug pins. The profile runs from the case
// outward, including a dark washer and narrow polished shoulder.
function button(m: Metal, side: number, y: number, z: number, profile: number[][]) {
  let prev: P[] = []
  for (const [x, r, col] of profile) {
    const ring = Array.from({ length: 16 }, (_, i): P => {
      const a = (-side * i * PI) / 8
      return [side * x, y + r * cos(a), z + r * sin(a)]
    })
    if (prev.length) m.band(prev, ring, col)
    prev = ring
  }
}

export function caseGeometry() {
  const m = new Metal()
  let lower = outline(12.46, 11.64, 0.02)
  // The pressed backplate sits against the skin under the movement.
  for (let i = 0; i < lower.length / 2 - 1; i++) {
    m.quad(lower[i], lower[i + 1], lower[lower.length - 2 - i], lower[lower.length - i - 1], steel)
  }
  for (const [w, h, y, c] of [
    [13.47, 12.03, 0.49, steel],
    [13.72, 12.46, 0.73, shade],
    [15.56, 13.33, 0.85, 0xafb5bd],
    [16.44, 13.92, 1.43, steel],
    [16.94, 14.24, 2.23, polished],
    [16.94, 14.24, 6.87, 0xc9cbd0],
    [15.9, 13.68, 8.86, polished],
    [15.66, 13.42, 9.17, steel],
    [15.08, 13.04, 9.27, 0xf6f7f7],
    [14.88, 12.96, 9.42, 0x24262a],
    [14.71, 12.76, 9.6, 0x161c24],
  ]) {
    const upper = outline(w, h, y)
    m.band(lower, upper, c)
    lower = upper
  }
  // Tapered shoulders falling away from the glass into the first link.
  for (const s of [-1, 1]) {
    const path = [
      [12, 11.85, 7.56, 0.98, steel],
      [13.7, 11.27, 8.76, 0.58, silver],
      [14.88, 11.13, 6.96, 0.37, 0xeff2f6],
      [15.14, 11.08, 6.86, 0.33, shade],
      [18.55, 10.17, 4.24, 0.18, steel],
      [19.3, 10, 3.46, 0.57, polished],
    ]
    let prev: P[] = []
    for (const [z, w, y, bottom, col] of path) {
      const next: P[] = [
        [-s * w, bottom + 0.24, s * z],
        [-s * (w - 0.22), bottom, s * z],
        [s * (w - 0.22), bottom, s * z],
        [s * w, bottom + 0.24, s * z],
        [s * w, y - 0.34, s * z],
        [s * (w - 0.34), y, s * z],
        [-s * (w - 0.34), y, s * z],
        [-s * w, y - 0.34, s * z],
      ]
      if (prev.length)
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8
          m.quad(prev[i], prev[j], next[j], next[i], i === 5 ? col : i === 4 || i === 6 ? polished : steel)
        }
      prev = next
    }
    m.quad(prev[0], prev[3], prev[4], prev[7], shade)
    for (const t of [-1, 1])
      button(m, t, 2.17, s * 17.58, [
        [10, 0.85],
        [10.59, 0.73, steel],
        [10.61, 0.55, 0x474d56],
        [10.67, 0.02, shade],
      ])
    for (const t of [-1, 1]) {
      const active = t < 0 || s > 0
      button(m, t, 4.38, 5.94 * s, [
        [15.27, 2.53],
        [16.65, 2.35, steel],
        [17.09, 2, polished],
        [17.15, 1.74, steel],
        ...(active
          ? [
              [17.18, 1.39, 0x373c45],
              [17.21, 1.12, 0x16181c],
              [18.55, 1.12, silver],
              [18.83, 1, polished],
              [18.83, 0.02, steel],
            ]
          : [[17.2, 0.02, silver]]),
      ])
    }
  }
  return m.mesh()
}

// Elliptical section at the wrist. A tangent run connects each lug to
// the wrapped links, avoiding both a floating band and a kink at the lug.
const rz = 37.35,
  ry = 34.24,
  anchor = 18.46,
  raise = 34.84
const arc = Math.atan2(anchor / rz, raise / ry) + Math.acos(1 / hypot(anchor / rz, raise / ry))
const tangent = hypot(rz * sin(arc) - anchor, ry * cos(arc) - raise)
const length = tangent + (PI - arc) * (rz + ry) * 0.5
function path(distance: number) {
  const d = Math.min(distance, 2 * length - distance)
  const side = distance > length ? -1 : 1
  if (d < tangent) {
    const t = d / tangent
    return { z: side * (anchor + t * (rz * sin(arc) - anchor)), y: raise + t * (ry * cos(arc) - raise) - 33 }
  }
  const a = arc + ((d - tangent) / (length - tangent)) * (PI - arc)
  return { z: side * rz * sin(a), y: ry * cos(a) - 33 }
}

function link(m: Metal, at: number, l: number, x: number, w: number, color: number, clasp = false) {
  const { z, y } = path(at)
  const a = path(at - l * 0.5),
    b = path(at + l * 0.5)
  const n = hypot(b.z - a.z, b.y - a.y),
    c = (b.z - a.z) / n,
    s = (b.y - a.y) / n
  const p = (u: number, t: number, h: number): P => [x + u, y + s * t + c * h, z + c * t - s * h]
  const half = l * 0.5,
    r = w * 0.5,
    lip = clasp ? 1.9 : 0.98
  // Chamfered, slightly crowned folds. Adjacent rows are offset by half a link.
  const sections = [
    [-half, 0.34],
    [-half + 0.48, lip - 0.13],
    [0, lip],
    [half - 0.48, lip - 0.13],
    [half, 0.34],
  ]
  const rings = sections.map(([t, h]) => [
    p(-r, t, h - 0.16),
    p(-r + 0.15, t, h),
    p(r - 0.15, t, h),
    p(r, t, h - 0.16),
  ])
  for (let i = 1; i < rings.length; i++) {
    const prev = rings[i - 1],
      next = rings[i]
    for (let j = 0; j < 3; j++) {
      m.quad(
        prev[j],
        next[j],
        next[j + 1],
        prev[j + 1],
        j !== 1 ? polished : i === 1 || i === 4 ? 0xe2e5ea : color
      )
    }
  }
  const u = p(-r, -half, -1.06),
    v = p(r, -half, -1.06),
    e = p(-r, half, -1.06),
    f = p(r, half, -1.06)
  m.quad(u, v, f, e, 0x9ea4af)
  m.quad(v, u, p(-r, -half, 0.34), p(r, -half, 0.34), shade)
  m.quad(e, f, p(r, half, 0.34), p(-r, half, 0.34), shade)
  // Folded metal sides share the curved edge of the crown.
  const [first, a0, middle, b0, last] = rings
  for (const j of [0, 3]) {
    const left = j === 0
    const side = (a: P, b: P, c: P, d: P) => (left ? m.quad(a, b, c, d, steel) : m.quad(d, c, b, a, steel))
    side(left ? u : v, left ? e : f, last[j], first[j])
    side(first[j], last[j], b0[j], a0[j])
    side(a0[j], b0[j], middle[j], a0[j])
  }
}

export function strapGeometry() {
  const m = new Metal(),
    count = 16
  const pitch = (length - 10.25) / count
  for (const side of [-1, 1]) {
    const d = (u: number) => (side === 1 ? u : 2 * length - u)
    for (let i = 0; i < count; i++) {
      const dist = pitch * (i + 0.5)
      const w = 10.23 - 2.06 * Math.min(1, dist / 51)
      for (const j of [-1, 1]) {
        link(m, d(dist), pitch - 0.145, j * (w + 3.53) * 0.5, w - 3.53, i % 3 === 1 ? 0xccd0d6 : silver)
      }
      const end = i === count - 1
      link(
        m,
        d((i + (end ? 0.75 : 1)) * pitch),
        pitch * (end ? 0.5 : 1) - 0.155,
        0,
        6.78,
        i % 2 ? steel : 0xcacfd4
      )
    }
    link(m, d(pitch * 0.23), pitch * 0.52, 0, 6.78, polished)
    // Tube over the spring bar where the first three folds meet the lug.
    button(m, 1, 0.93, side * 18.97, [
      [-9.94, 0.04],
      [-9.94, 1.02, shade],
      [9.94, 1.02, steel],
      [9.94, 0.04, shade],
    ])
    // A rolled end and steel pin at the adjustable clasp.
    button(m, 1, -66.11, side * 10.47, [
      [-8.09, 0.04],
      [-8.09, 1.18, shade],
      [8.09, 1.18, silver],
      [8.09, 0.04, shade],
    ])
  }
  link(m, length, 20.31, 0, 16.41, silver, true)
  // Raised release tab and the grooves in the folded clasp.
  for (const side of [-1, 1]) {
    const x = side * 6.72
    m.quad(
      [x - 0.13, -69.16, -7.62],
      [x + 0.13, -69.16, -7.62],
      [x + 0.13, -69.16, 7.62],
      [x - 0.13, -69.16, 7.62],
      steel
    )
  }
  m.quad([-5, -69.19, 5.65], [5, -69.19, 5.65], [5, -69.72, 8.29], [-5, -69.72, 8.29], polished)
  m.quad([-5, -69.72, 8.29], [5, -69.72, 8.29], [5, -69, 9.25], [-5, -69, 9.25], shade)
  return m.mesh()
}
