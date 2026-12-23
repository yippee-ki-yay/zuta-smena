/** Generate a continuous subdivision surface with nine articulated poses.
 *  Local dimensions in millimetres. The hand points along -Z with its
 *  anatomical radial side (thumb) at +Y and its dorsum facing +X. */
import { Vector3 as V, Color, CatmullRomCurve3, Euler, Quaternion } from 'three'
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
const PI = Math.PI
const unit = (a, b) => new V().subVectors(b, a).normalize()
const mix = (a, b, t) => a + (b - a) * t
const scalar = (a, k) => a.map(x => x * k)
const combine = (a, b) => a.map((x, i) => x + b[i])
const average = (data, ids) => scalar(ids.map(i => data[i]).reduce(combine), 1 / ids.length)
function refine(data, faces) {
  const edges = new Map(),
    adjacent = data.map(() => ({ fs: [], es: [] }))
  const key = (a, b) => Math.min(a, b) * 1000000 + Math.max(a, b)
  const centroids = faces.map(face => average(data, face))
  const out = [...data.map(p => p.slice()), ...centroids]
  faces.forEach((face, k) => {
    for (let j = 0; j < face.length; j++) {
      const a = face[j],
        b = face[(j + 1) % face.length]
      let edge = edges.get(key(a, b))
      if (!edge) {
        edge = { a, b, id: out.length, centers: [] }
        edges.set(key(a, b), edge)
        out.push(average(data, [a, b]))
      } else assert.ok(edge.a === b && edge.b === a, 'Inconsistent hand face winding')
      adjacent[a].fs.push(k)
      adjacent[a].es.push(edge.id)
      edge.centers.push(k)
    }
  })
  for (let i = 0; i < data.length; i++) {
    const { fs, es } = adjacent[i],
      n = fs.length
    assert.ok(n >= 3, 'Unused or pinched hand vertex')
    const f = average(centroids, fs),
      r = average(out, es)
    out[i] = data[i].map((p, j) => (f[j] + 2 * r[j] + (n - 3) * p) / n)
  }
  for (const e of edges.values()) {
    assert.equal(e.centers.length, 2, 'Hand must form a closed surface')
    out[e.id] = scalar(combine(out[e.id], average(centroids, e.centers)), 0.5)
  }
  const quads = faces.flatMap((f, k) =>
    f.map((a, i) => [
      a,
      edges.get(key(a, f[(i + 1) % f.length])).id,
      data.length + k,
      edges.get(key(a, f[(i + f.length - 1) % f.length])).id,
    ])
  )
  return [out, quads]
}

const skin = 0xc98665,
  palm = 0xd89473,
  knuckle = 0xc88062,
  rose = 0xbe745a,
  back = 0xce8c68
const radius = [8.68, 10.08, 10.55, 10.15, 11.84]
const wheel = [
  [
    [23, -31, 3],
    [9, -33, -17.75],
    [-10.2, -33, -20],
    [-21.25, -32, -10.3],
    [-23.5, -30, 0.3],
  ],
  [
    [29, -11, -3],
    [11, -11, -20.5],
    [-10.8, -12, -21],
    [-22, -11, -8],
    [-21, -9, 8],
  ],
  [
    [30, 9, -5],
    [11, 8.8, -23],
    [-12, 9.4, -22],
    [-23, 10, -7],
    [-20, 11, 9],
  ],
  [
    [27, 32, -1],
    [10, 35, -21.6],
    [-13.9, 35, -24],
    [-24.4, 34, -5.4],
    [-24.8, 32, 6.5],
  ],
  [
    [14, 10, 59],
    [3, 24, 46],
    [-11, 34, 32],
    [-22, 45, 21],
    [-25.7, 57, 11],
  ],
]
const gear = [
  [
    [23, -31, 4],
    [11, -34, -15],
    [-4, -33, -24],
    [-18, -33, -16],
    [-24, -33, -8],
  ],
  [
    [33, -11, -2],
    [22, -11, -28],
    [-3, -11, -38],
    [-22, -12, -34],
    [-35, -12, -22],
  ],
  [
    [34, 10, -4],
    [22, 10, -30],
    [-4, 10, -39],
    [-23, 10, -34],
    [-36, 10, -19],
  ],
  [
    [29, 31, 0],
    [15, 33, -20],
    [-6, 29, -24],
    [-16, 26, -17],
    [-20.5, 27, -6.5],
  ],
  [
    [17, 5, 62],
    [6, 23, 41],
    [-9, 32, 34],
    [-16.5, 30, 22],
    [-21.5, 24, 14.7],
  ],
]
const loose = [
  [
    [19, -30, 7],
    [14, -35, -14],
    [7, -36, -28],
    [0, -35, -39],
    [-7, -34, -46],
  ],
  [
    [23, -11, 0],
    [19, -12, -26],
    [10, -12, -45],
    [2, -11, -58],
    [-9, -10, -68],
  ],
  [
    [24, 10, -3],
    [20, 12, -34],
    [12, 14, -52],
    [4, 15, -67],
    [-7, 16, -75],
  ],
  [
    [22, 30, 0],
    [18, 36, -27],
    [11, 40, -45],
    [4, 42, -58],
    [-5, 42, -66],
  ],
  [
    [14, 9, 65],
    [2, 23, 46],
    [-12, 33, 36],
    [-24, 45, 31],
    [-30, 54, 26],
  ],
]
// Grip a 32 mm diameter volume/tuning knob between thumb and index.
// Allow for the panel 16 mm behind the tip of the dial.
const dial = [
  [
    [18, -31, 4],
    [6, -34, -17],
    [-11, -34, -25],
    [-21, -33, -17],
    [-22, -31, -7],
  ],
  [
    [25, -11, 2],
    [12, -13, -25],
    [-11, -12, -31],
    [-24, -10, -22],
    [-26, -9, -11],
  ],
  [
    [28, 10, 1],
    [20, 9, -27],
    [2, 7, -47],
    [-12, 6, -43],
    [-21, 6, -30],
  ],
  [
    [24, 30, -1],
    [22, 33, -28],
    [10, 39, -50],
    [-3, 43, -62],
    [-16, 44, -64],
  ],
  [
    [12, 9, 51],
    [-3, 33, 22],
    [-14, 60, -10],
    [-20, 78, -38],
    [-20, 86, -57],
  ],
]
// A relaxed open palm for the gesture at the driver's window. This is
// also the reference pose for the dorsal and palm texture coordinates.
const openPalm = [
  [
    [22, -30, 6],
    [22, -35, -16],
    [19, -37, -30],
    [15, -37, -42],
    [12, -36, -49],
  ],
  [
    [26, -11, 0],
    [22, -13, -29],
    [16, -14, -48],
    [12, -14, -61],
    [11, -14, -71],
  ],
  [
    [26, 10, -3],
    [23, 12, -34],
    [17, 14, -53],
    [12, 16, -69],
    [11, 17, -78],
  ],
  [
    [25, 30, 0],
    [22, 36, -29],
    [16, 40, -48],
    [12, 43, -62],
    [11, 44, -71],
  ],
  [
    [16, 12, 59],
    [15, 31, 43],
    [13, 56, 31],
    [12, 68, 18],
    [11, 74, 10],
  ],
]
// Phone gesture. Extend the index and let the other fingers rest curled.
const point = [
  [
    [22, -30.5, 4],
    [10, -35, -12],
    [-6, -36, -17],
    [-17, -35, -8],
    [-20, -34, 5],
  ],
  [
    [23, -11, 3],
    [14, -15, -22],
    [-6, -14, -37],
    [-20, -14, -26],
    [-23, -13, -11],
  ],
  [
    [23, 11, 1],
    [18, 10, -28],
    [3, 9, -45],
    [-13, 9, -38],
    [-20, 10, -23],
  ],
  [
    [22, 31, 0],
    [20, 33, -29],
    [14, 35, -54],
    [10, 36, -72],
    [4, 37, -78.4],
  ],
  [
    [12, 9, 61],
    [0, 23, 40],
    [-15, 36, 25],
    [-24, 48, 4],
    [-24, 57, -11],
  ],
]
// The two supporting fingers keep the cigarette pinched while the two
// smaller fingers fold toward the palm and the thumb relaxes underneath.
const smoke = [
  [
    [20, -31, 5],
    [12, -34, -15],
    [-2, -35, -25],
    [-16, -34, -21],
    [-25, -33, -14],
  ],
  [
    [28, -11, -1],
    [20, -12, -28],
    [-2, -12, -41],
    [-23, -12, -37],
    [-36, -11, -25],
  ],
  ...[2, 3].map(k => loose[k].map((p, i) => p.map((x, j) => mix(x, openPalm[k][i][j], 0.5)))),
  [
    [16, 7, 62],
    [5, 24, 41],
    [-10, 33, 32],
    [-19, 34, 20],
    [-23, 32, 11],
  ],
]
// Depress the sprung centre pad with two fingertips. The longer middle
// finger arches over the index. Keep the ring and little fingers tucked
// into the palm and the thumb relaxed at the side of the hand.
const strike = [
  [
    [21, -30, 5],
    [10, -33, -13],
    [-5, -33, -18],
    [-16, -32, -10],
    [-20, -30, -1],
  ],
  [
    [26, -11, 1],
    [18, -12, -26],
    [-3, -12, -34],
    [-19, -12, -26],
    [-26, -11, -13],
  ],
  [
    [25, 10, -3],
    [26, 11, -34],
    [23, 12, -54],
    [13, 12, -66],
    [3.3, 12, -73],
  ],
  [
    [23, 30, 0],
    [17, 35, -29],
    [7, 35, -49],
    [-4, 34, -64],
    [-13.6, 33.5, -73],
  ],
  [
    [15, 9, 60],
    [3, 24, 42],
    [-12, 36, 29],
    [-21, 48, 16],
    [-23, 53, 4],
  ],
]
// At a spoke the fingers still cup the back of the rim, but the thumb
// rests on top. The spoke can then pass through the gap between them.
const guide = [
  [[23,-31,3],[9,-33,-17.75],[-8,-33,-26],[-21.25,-32,-26],[-31.5,-30,-22]],
  [[29,-11,-3],[11,-11,-20.5],[-8,-12,-29],[-24,-11,-29],[-38,-9,-23]],
  [[30,9,-5],[11,8.8,-23],[-8,9.4,-31],[-24,10,-31],[-41,11,-24]],
  [[27,32,-1],[10,35,-21.6],[-10,35,-31],[-25,34,-31],[-36,32,-25]],
  [[14,10,59],[3,24,46],[-11,34,37],[-23,45,33],[-31,57,30]],
]
const poses = [wheel, loose, gear, dial, openPalm, point, smoke, strike, guide]
const { abs, cos, sin, sqrt, exp } = Math
const clamp = x => Math.max(0, Math.min(1, x))
const smooth = x => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
const bell = (x, s) => exp(-(x * x) / (s * s))
const pigment = hex => new Color(hex).toArray()
const nail = pigment(0xd39380),
  tip = pigment(0xeac2a8),
  cuticle = pigment(0xa85c49)
const plum = pigment(0xb36854),
  highlight = pigment(0xebb28d),
  vein = pigment(0x947f71)
function tint(p, col, amount) {
  for (let i = 0; i < 3; i++) p[3 + i] = mix(p[3 + i], col[i], amount)
}
function shade(p, k) {
  for (let i = 3; i < 6; i++) p[i] *= k
}

// Rounded gear knob, 52 mm across with an 11 mm edge fillet. The same
// grip has to fit six small changes in lever inclination through the H gate.
const gate = [
  [-0.265, 0.21],
  [0.25, 0.21],
  [-0.265, -0.045],
  [0.25, -0.045],
  [0.25, -0.32],
  [0, 0],
]
const knob = gate.map(([x, z]) => {
  const angle = 1.28 - 0.19 * x
  const axis = new V(-sin(z), cos(z) * cos(x), cos(z) * sin(x))
  axis.applyAxisAngle(new V(0, 0, 1), -angle)
  return [axis, 7 * sin(angle), 7 * cos(angle)]
})
function seatOnKnob(p) {
  const n = new V(p[0] + 6.7, p[1] + 2, p[2])
  if (n.length() > 40) return
  let pressure = 0
  for (const [axis, x, y] of knob) {
    const d = new V(p[0] + x, p[1] + y, p[2]),
      u = abs(d.dot(axis))
    const side = sqrt(Math.max(0, d.lengthSq() - u * u)) - 15,
      end = u - 16
    const gap = Math.min(Math.max(side, end), 0) + Math.hypot(Math.max(side, 0), Math.max(end, 0)) - 11
    pressure += exp(-(gap + 1.19) / 0.64)
  }
  n.setLength(0.68 * Math.log1p(pressure))
  p[0] += n.x
  p[1] += n.y
  p[2] += n.z
}

// Hand rake relative to the wheel in Limb.steer. The driver's left
// mesh mirrors both the X coordinate and the yaw.
const rake = new Quaternion().setFromEuler(new Euler(0.062, -0.074, 0))
const unrake = rake.clone().invert()
function seatOnWheel(p) {
  const q = new V(p[0], p[1], p[2]).applyQuaternion(rake)
  const r = Math.hypot(172 + q.x, q.y),
    radial = r - 172
  const d = Math.hypot(radial, q.z),
    lift = Math.max(0, 14.27 - d)
  if (lift > 0) {
    q.x += (((lift * radial) / d) * (172 + q.x)) / r
    q.y += (((lift * radial) / d) * q.y) / r
    q.z += (lift * q.z) / d
    q.applyQuaternion(unrake)
    p[0] = q.x
    p[1] = q.y
    p[2] = q.z
  }
  shade(p, 1 - 0.218 * smooth((18.5 - d) / 4.6))
}

// Local sculpt coordinates travel through both subdivision steps with
// the skin. No duplicated nail meshes, overlaid decals or open edges.
function sculpt(p, shape) {
  const [x, y, z, , , , dorsal, w, f, c, s, ux, uy, uz, bx, by, bz, digit] = p
  let gloss = 0
  if (w > 0.97) {
    const angle = Math.atan2(s, c)
    const top = Math.max(0, cos(angle)),
      pad = Math.max(0, -cos(angle))
    const thumb = digit > 3.5,
      edge = sin(angle)
    const pip = thumb ? 0.51 : 0.329,
      dip = thumb ? 0.733 : 0.673
    // The extensor hood and transverse folds around each bent joint.
    const u = f + 0.014 * edge - 0.009 * edge * edge + 0.006 * sin(7 * angle + digit)
    const main = bell(u - pip, 0.064),
      end = bell(u - dip, 0.047)
    const folds = bell(u - pip + 0.024, 0.014) + 0.82 * bell(u - pip - 0.029, 0.012) + 0.81 * bell(u - dip, 0.013)
    const inside = bell(u - pip, 0.023) + bell(u - dip - 0.025, 0.02)
    let depth = top * (1.14 * main + 0.74 * end - 0.55 * folds)
    depth += pad * (0.97 * inside - 1.03 * bell(f - 0.51, 0.109) - 1.19 * bell(f - 0.876, 0.113))
    const sideways = edge * (0.49 * main + 0.32 * end - 0.48 * pad * inside)
    tint(p, plum, top * (0.43 * main + 0.39 * end) + pad * 0.13)
    shade(p, 1 - top * folds * 0.212 - pad * inside * 0.237)
    // A short, convex nail grows from a recessed cuticle. Its proximal
    // half moon and pale free edge follow the curve of the fingertip.
    const q = abs(angle + 0.023 * cos(digit * 3)) / (thumb ? 0.745 : 0.754)
    const root = (thumb ? 0.745 : 0.767) + 0.009 * cos(1.9 * digit) + 0.042 * q * q,
      free = 0.97 - 0.021 * q * q
    const border = Math.min((f - root) / 0.021, (free - f) / 0.017, (1 - q) / 0.146)
    const plate = smooth(0.5 + 0.64 * border)
    gloss = plate
    const lip = bell(border + 0.68, 0.69) * top
    depth += plate * (0.34 + 0.51 * q * q + 0.55 * smooth((f - 0.915) / 0.055)) - 0.29 * lip
    tint(p, cuticle, 0.54 * lip)
    tint(p, nail, 0.92 * plate)
    tint(p, highlight, plate * 0.35 * bell(f - root, 0.026) * (1 - clamp(q)))
    tint(p, tip, plate * smooth((f - free + 0.03) / 0.024))
    p[0] += ux * depth + bx * sideways
    p[1] += uy * depth + by * sideways
    p[2] += uz * depth + bz * sideways
  } else if (abs(dorsal) > 0.46 && z < 85) {
    const fade = smooth((85 - z) / 24) * smooth((z + 1) / 12) * smooth((abs(dorsal) - 0.45) / 0.48)
    if (dorsal > 0) {
      // Four extensor tendons diverge from the wrist. The knuckle
      // bosses follow the arc of the metacarpal heads.
      for (let i = 0; i < 4; i++) {
        const along = clamp((z - 6) / 81)
        const dy =
          y - mix([-30, -11, 9.5, 30.8][i], [-24, -19, -12, 1][i], along) + 0.86 * sin(0.085 * z + i * 2.43)
        const cord = bell(dy, 2.44) * bell(z - 42, 31) * [0.77, 1, 0.92, 0.81][i]
        const head = bell(dy, 6.9) * bell(z - [13, 7, 6, 10][i], 11)
        const groove = bell(dy + 4, 2.2) * bell(z - 42, 29)
        p[0] += fade * (1.18 * cord + 2.14 * head - 0.5 * groove)
        shade(p, 1 + fade * (0.047 * cord - 0.075 * groove))
        tint(p, plum, 0.262 * fade * head)
      }
      const vessel =
        fade *
        bell(z - 50, 29) *
        (bell(y + 7 - 0.29 * (60 - z) - 1.16 * sin(z * 0.253), 1.6) +
          0.83 * bell(y + 20 + 0.16 * (58 - z) + 1.62 * sin(z * 0.18), 1.55))
      tint(p, vein, 0.197 * vessel)
      p[0] += 0.52 * vessel
    } else {
      const thenar = bell(y - 11, 15) * bell(z - 56, 22)
      const outer = bell(y + 22, 12) * bell(z - 46, 28)
      const line =
        bell(z - 21 - 0.17 * y - 0.006 * y * y, 1.78) +
        0.73 * bell(z - 34 + 0.28 * y - 0.004 * y * y, 1.88) +
        0.72 * bell(y + 0.47 * z - 17, 1.77) * bell(z - 51, 22)
      p[0] -= fade * (1.93 * thenar + 1.25 * outer - 0.88 * line)
      shade(p, 1 - 0.165 * line * fade)
    }
  }
  // The contact pads compress against the 29.4 mm urethane rim.
  if (shape === gear) seatOnKnob(p)
  if (shape === wheel || shape === guide) {
    seatOnWheel(p)
    // Colour is shared by all nine poses. A faint mottled blush and
    // irregular pigment flecks carry the forearm tone over the wrist.
    const flush = smooth((94 - z) / 17) * (0.049 + 0.036 * sin(x * 0.41 + z * 0.197) * cos(y * 0.352 - z * 0.067))
    tint(p, plum, flush)
    const fleck = sin(14.432 * x + 27.079 * y + 19.276 * z) * 15841.143
    const grain = fleck - Math.floor(fleck)
    shade(p, 1 + 0.052 * (grain - 0.5) - (z > 8 && grain > 0.981 ? 0.13 : 0))
    const fold = bell(z - 78 + 0.126 * y + sin(0.23 * y), 1.6)
    shade(p, 1 - fold * 0.075)
  }
  return [...p.slice(0, 6), clamp(dorsal + Math.max(0, c) * w), gloss]
}

function build(shape) {
  const data = [],
    faces = [],
    pinch = []
  const add = (p, col, shade = 1, dorsal = 0, detail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) => {
    const c = new Color(col).multiplyScalar(shade)
    data.push([p.x, p.y, p.z, c.r, c.g, c.b, dorsal, ...detail])
    return data.length - 1
  }
  const join = (a, b, start = -1, end = -1) => {
    assert.equal(a.length, b.length)
    for (let i = 0; i < a.length; i++) {
      if (i >= start && i < end) continue
      faces.push([a[i], b[i], b[(i + 1) % a.length], a[(i + 1) % a.length]])
    }
  }
  const bounds = [-40, -21.3, -0.5, 20.6, 41]
  let previous, base
  const rows = []
  // Keep the first four wrist rings consistent with the forearm.
  for (const [z, mid, dx, w, dy, side, shade] of [
    [116, 15, 23, 26, -19, 0, 0.69],
    [105, 17, 22, 26, -19, 0, 0.86],
    [93, 18, 20.6, 26.2, -19, 0, 0.93],
    [85, 19, 19.1, 26, -18, 0.1, 0.9],
    [78, 20, 19.7, 27, -17, 0.2, 1],
    [69, 21, 20.2, 30.5, -14, 0.38, 0.97],
    [56, 22, 21, 36.3, -9, 0.65, 1],
    [42, 23, 19.3, 39.6, -5, 0.75, 1],
    [29, 24, 16.6, 40.7, -2, 0.7, 1],
    [17, 26, 15.6, 41, 0, 0.46, 1],
    [7, 28, 13.5, 41, 0, 0.12, 1],
  ]) {
    const row = { top: [], under: [], web: [] }
    for (let j = 0; j <= 12; j++) {
      const index = Math.min(3, Math.floor(j / 3)),
        t = j / 3 - index
      const m = mix(bounds[index], bounds[index + 1], t) / 41
      const y = dy + m * w,
        thick = sqrt(Math.max(0.09, 1 - 0.91 * m * m))
      const bone = sin(t * PI) - 0.3
      const x =
        mid -
        (m < 0 ? 5 : 1) * m * m +
        (shape === gear ? 4 : shape === loose ? -3 : shape === dial ? -1 : 0) * side
      const jointZ = z + m * m * 5 * side
      const dorsal = x + thick * dx * 0.86 + side * bone * 2.64 + (z === 7 || z === 17 ? bone * 3.4 : 0)
      const ventral =
        x +
        (shape === gear ? 5.8 * bell(z - 7, 15) : 0) -
        thick * dx * (1 + Math.max(0, m) * 0.35) -
        side * Math.max(0, m + 0.3) * 4
      row.top.push(
        add(
          new V(dorsal, y, jointZ),
          z <= 17 ? knuckle : bone > 0.5 ? back : skin,
          shade * (j % 3 === 0 && z < 18 ? 0.82 : 1),
          1
        )
      )
      row.under.push(add(new V(ventral, y, jointZ), palm, shade * 0.99, -1))
    }
    for (let j = 0; j <= 4; j++)
      if (j === 0 || j === 4 || z === 7) {
        const m = bounds[j] / 41
        row.web[j] = add(
          new V(mid - (m < 0 ? 5 : 1) * m * m, dy + w * m * 1.041, z + (j > 0 && j < 4 ? -3 : 0)),
          skin,
          shade * 0.88
        )
      }
    const loop = [row.web[0], ...row.top, row.web[4], ...row.under.slice().reverse()]
    const cut = rows.length >= 6 && rows.length <= 8
    if (previous) join(previous, loop, cut ? 15 : -1, cut ? 20 : -1)
    else faces.push(loop)
    previous = loop
    base = row
    rows.push(loop)
  }
  // The thumb grows out of a continuous opening in the thenar pad.
  // Its first loop shares all sixteen boundary vertices with the palm.
  const thumbRoot = [
    rows[6][15],
    ...rows[5].slice(15, 21),
    rows[6][20],
    rows[7][20],
    ...rows[8].slice(15, 21).reverse(),
    rows[7][15],
  ]
  const samples = [
    0, 0.115, 0.19, 0.24, 0.286, 0.34, 0.422, 0.49, 0.561, 0.644, 0.695, 0.75, 0.792, 0.841, 0.896, 0.94, 0.97, 1,
  ]
  const profile = [
    0.962, 0.993, 0.99, 0.982, 1.007, 1.036, 0.968, 0.953, 0.928, 0.895, 0.924, 0.865, 0.853, 0.84, 0.832, 0.779,
    0.696, 0.41,
  ]
  for (let finger = 0; finger < 5; finger++) {
    const thumb = finger === 4,
      r = radius[finger]
    const path = shape[finger].map(v => new V(...v))
    if (shape !== wheel && shape !== guide && shape !== dial && shape !== gear) {
      if (finger === 3) {
        path[0].y += 1.3
        path[1].y += 2.14
      }
      if (finger === 2) {
        path[0].y -= 0.68
        path[1].y -= 1.16
      }
    }
    const spline = new CatmullRomCurve3(path)
    let loop = thumb
      ? thumbRoot
      : [
          base.web[finger],
          ...base.top.slice(3 * finger, 3 * finger + 4),
          base.web[finger + 1],
          ...base.under.slice(3 * finger, 3 * finger + 4).reverse(),
        ]
    const segments = loop.length
    for (let k = thumb ? 7 : 0; k < samples.length; k++) {
      const f = samples[k],
        pos = spline.getPoint(f)
      const along = unit(spline.getPoint(Math.max(0, f - 0.009)), spline.getPoint(Math.min(1, f + 0.009)))
      const up = along
        .clone()
        .cross(thumb ? new V(-1, -0.16, 0.08) : new V(0, 1, 0))
        .normalize()
      const across = up.clone().cross(along).normalize()
      const ring = []
      const width = r * profile[k] * (thumb ? 1.066 + 0.097 * bell(f - 0.49, 0.163) : 1)
      for (let i = 0; i < segments; i++) {
        const a = (i * 2 * PI) / segments - PI * 0.5
        const c = cos(a),
          s = sin(a)
        const above = c > 0 ? 1.016 : 0.927
        const pt = pos
          .clone()
          .addScaledVector(up, width * c * above)
          .addScaledVector(across, width * s * (thumb ? 0.995 : 0.968))
        if (k === 17) pt.addScaledVector(along, width * 0.74)
        if ((finger === 2 || finger === 3) && shape !== gear && shape !== dial) {
          // Splay the proximal pair a little and flatten their facing pads.
          const dir = finger === 2 ? -1 : 1
          const pad = smooth((0.74 - dir * s) / 1.57)
          const spread =
            shape === point
              ? 1.32
              : shape === loose
                ? 0.655
                : shape === openPalm
                  ? 0.758
                  : shape === strike
                    ? 0.56
                    : shape === smoke
                      ? 0.7065
                      : 0.846
          pt.y += bell(f - 0.119, 0.142) * pad * (dir * spread - (shape === point ? 2.21 : 2.47) * bell(c, 0.475))
        }
        const col = c < -0.16 ? palm : k === 5 || k === 10 ? rose : k > 14 ? 0xce896f : skin
        const side = 1 - 0.147 * s * s - 0.075 * bell(f, 0.117)
        ring.push(add(pt, col, side, 0, [1, f, c, s, ...up.toArray(), ...across.toArray(), finger]))
      }
      // Preserve both sides of the proximal pinch for animated props.
      if (k === 1 && finger === 2) pinch.push(ring[4], ring[6])
      if (k === 1 && finger === 3) pinch.push(ring[1], ring[9])
      join(loop, ring)
      loop = ring
    }
    faces.push(loop.slice().reverse())
  }
  // Prune controls that were inside the thumb opening before subdividing.
  const used = new Set(faces.flat()),
    ids = []
  const controls = data.filter((p, i) => {
    if (!used.has(i)) return false
    ids.push(i)
    return true
  })
  const remap = new Map(ids.map((id, i) => [id, i]))
  assert.deepEqual(
    pinch.map(i => remap.get(i)),
    [677, 679, 854, 862]
  )
  const shell = faces.map(face => face.map(i => remap.get(i)))
  const [points, quads] = refine(...refine(controls, shell))
  return [points.map(p => sculpt(p, shape)), quads]
}

const models = poses.map(build)
// Keep the four contact samples identical to the transitional pinch.
for (const i of [677, 679, 854, 862]) {
  for (let j = 0; j < 3; j++) models[6][0][i][j] = mix(models[1][0][i][j], models[4][0][i][j], 0.5)
}
const [rest, quads] = models[0]
// Feather out the difference between the grips close to the cigarette,
// so the two fingers maintain their pinch as the spoke goes by.
const guided = models[poses.indexOf(guide)][0]
for (let i = 0; i < rest.length; i++) {
  const a = rest[i], b = guided[i]
  const d = Math.min(...[677, 679, 854, 862].map(id => {
    const q = rest[id]
    return Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2])
  }))
  if (d < 12) for (let j = 0; j < 3; j++) b[j] = mix(a[j], b[j], smooth((d - 2) / 10))
}
assert.ok(rest.length < 65535)
for (const [points, topology] of models) {
  assert.equal(points.length, rest.length)
  assert.deepEqual(topology, quads)
  assert.ok(points.every(p => p.every(Number.isFinite)))
  // src/driver/wrist.ts opens this loop and stitches it to the arm.
  assert.equal(points.filter(p => abs(p[2] - 93.65) < 0.5).length, 112)
}
const file = parts =>
  writeFileSync(
    new URL('../../public/yugo/hands.yg', import.meta.url),
    gzipSync(Buffer.concat(parts.map(data => Buffer.from(data.buffer))), { level: 9 })
  )
const index = new Uint16Array(quads.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]))
const colors = new Uint8Array(rest.flatMap(p => p.slice(3, 6).map(x => Math.round(255 * x))))
const positions = models.map(
  ([points]) => new Int16Array(points.flatMap(p => p.slice(0, 3).map(x => Math.round(100 * x))))
)
// Dorsal skin mask and nail plate gloss follow the morphs.
const detail = new Uint8Array(rest.flatMap(p => p.slice(6, 8).map(x => Math.round(255 * x))))
file([new Uint32Array([rest.length, index.length, positions.length]), index, ...positions, colors, detail])
console.log('Yugo driver', rest.length, 'vertices', index.length / 3, 'triangles', poses.length, 'poses')
