import { CURB, type Roads } from '../geo'
import type { Block } from '../city'
import { Builder, UP, type P, type UV } from '../mesh'
import type { Island, Platform } from './network'

export const signRows = (n: number) => Math.max(16, Math.ceil(n / 8))
export function signUV(i: number, n: number): UV {
  const rows = signRows(n),
    u = (i % 8) / 8,
    v = 1 - (i >> 3) / rows
  return [u + 0.001, v - 0.989 / rows, u + 0.124, v - 0.007 / rows]
}

// The origin is the centre of the surveyed platform, with u along the
// rails and positive v toward the carriageway. Keep every upright inside
// the clipped footprint, even at the narrowest island by the station.
export function buildIsland(
  block: Pick<Block, 'addWall'>,
  roads: Roads,
  p: Platform,
  spec: Island,
  uv: UV,
  deck: Builder,
  metal: Builder,
  boards: Builder,
  glass: Builder
) {
  const [, yaw, length, depth] = spec,
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  const half = length * 0.5,
    w = depth * 0.5
  const level = (u: number) => roads.land.at(p.x + c * u, p.z + s * u) + CURB + 0.068
  const point = (u: number, h: number, v: number, y = level(u)): P => [
    p.x + c * u - s * v,
    y + h,
    p.z + s * u + c * v,
  ]
  const box = (
    u: number,
    h: number,
    v: number,
    l: number,
    b: number,
    d: number,
    col: number,
    k = 0,
    y = level(u)
  ) => metal.box(...point(u, h, v, y), l, b, d, col, yaw, k)
  const wall = (key: string, u: number, v: number, width: number, d: number, h: number) => {
    const [x, y, z] = point(u, -0.08, v)
    block.addWall({
      kind: 'box',
      id: 'jg-stop:' + p.code + ':' + key,
      x,
      z,
      y,
      width,
      length: d,
      height: h,
      heading: yaw,
    })
  }
  const frame = 0x404d51,
    rim = 0x97a4a4,
    paint = 0xad282b
  const intervals = Math.ceil(length / 2.7)
  for (let i = 0; i < intervals; i++) {
    const a = -half + (length * i) / intervals,
      b = -half + (length * (i + 1)) / intervals
    const band = (v1: number, v2: number, h: number, col: number, k: number) => {
      deck.quad(
        point(a, h, v1),
        point(a, h, v2),
        point(b, h, v2),
        point(b, h, v1),
        col,
        k,
        [a / 1.45, 0, b / 1.45, v2 - v1],
        1,
        UP
      )
    }
    band(-w, w, 0, i % 4 === 1 ? 0x9b9992 : 0x989890, 16)
    band(-w, -w + 0.112, 0.006, 0xe6e2d5, 2)
    band(w - 0.11, w, 0.006, 0xb7b6ae, 2)
    if (depth > 0.55) band(-w + 0.18, -w + 0.344, 0.008, 0xdeaf4a, 2)
    for (const side of [-1, 1]) {
      const va = w * side,
        aa = side === 1 ? a : b,
        bb = side === 1 ? b : a
      deck.quad(
        point(aa, 0, va),
        point(aa, -0.23, va),
        point(bb, -0.23, va),
        point(bb, 0, va),
        0x928e83,
        2,
        [0, 0, (b - a) / 1.35, 0.23],
        0.67
      )
    }
  }
  for (const u of [-half, half]) {
    const v = u > 0 ? -w : w
    deck.quad(point(u, 0, v), point(u, -0.23, v), point(u, -0.23, -v), point(u, 0, -v), 0xaba697, 2)
  }
  // Galvanised pedestrian guard rail with short gaps at each zebra.
  const posts = Math.floor((length - 5) / 2.6)
  if (posts >= 2 && depth > 0.65) {
    const v = w - 0.112
    for (let j = 0; j <= posts; j++) {
      const a = (j / posts - 0.5) * (length - 5)
      box(a, 0.515, v, 0.052, 1.083, 0.06, frame, 14)
      if (j % 3 === 0) box(a, 0.83, v, 0.061, 0.117, 0.067, 0xcc4337)
      if (j === posts) continue
      const b = a + (length - 5) / posts
      for (const h of [0.464, 1.026]) {
        metal.tube(point(a, h, v), point(b, h, v), h > 0.5 ? 0.034 : 0.022, rim, 5)
      }
    }
    wall('rail', 0, v, length - 5, 0.084, 1.14)
  }

  // On the thin returns the stop flag is parallel to the street. A wider
  // island takes a projecting double-sided plate and a printed timetable.
  const towardStreet = depth < 1.52,
    u = Math.min(half - 1.4, 9.3),
    v = towardStreet ? 0 : w - 0.81
  const at = level(u)
  metal.tube(point(u, -0.13, v, at), point(u, 3.09, v, at), 0.053, frame, 7)
  const board = (a: number, h: number, b: number, l: number, across: boolean, y: number) => {
    box(a, h, b, across ? 0.08 : l + 0.05, l * 0.5 + 0.05, across ? l + 0.05 : 0.08, frame, 0, y)
    for (const side of [1, -1]) {
      const pt = (along: number, up: number) =>
        across
          ? point(a + side * 0.045, h + up, b - along * side, y)
          : point(a + side * along, h + up, b + side * 0.045, y)
      boards.quad(pt(-l / 2, -l / 4), pt(-l / 2, l / 4), pt(l / 2, l / 4), pt(l / 2, -l / 4), 0xffffff, 0, uv)
    }
  }
  board(u, 2.87, v, 1.31, !towardStreet, at)
  box(u, 1.68, v, 0.41, 0.59, 0.09, rim)
  box(u, 1.68, v, 0.38, 0.552, 0.096, 0xe3e0d8)
  for (let j = 0; j < 7; j++)
    box(u, 1.51 + 0.063 * j, v, 0.32, j === 6 ? 0.044 : 0.011, 0.102, j === 6 ? paint : frame)
  wall('flag', u, v, 0.13, 0.13, 3.2)
  if (depth < 1.25 || length < 12) return

  const y = level(0),
    back = w - 0.24,
    roof = Math.min(depth - 0.16, 2.27),
    front = back - roof + 0.3
  const mid = (back + front) / 2
  // Four bays of lightly tinted glass and a thin folded metal roof.
  for (let i = -2; i <= 2; i++) {
    const a = i * 1.46
    box(a, 1.216, back, 0.068, 2.57, 0.08, frame, 0, y)
    box(a, 2.402, mid, 0.062, 0.089, roof, rim, 14, y)
    if (i === 2) continue
    glass.quad(
      point(a, 0.165, back, y),
      point(a, 2.33, back, y),
      point(a + 1.46, 2.33, back, y),
      point(a + 1.46, 0.165, back, y),
      0xffffff
    )
    for (const h of [0.932, 1.336]) box(a + 0.73, h, back, 1.39, 0.027, 0.018, 0xd1d8d6, 0, y)
  }
  for (const h of [0.18, 2.3]) box(0, h, back, 5.91, 0.063, 0.074, frame, 0, y)
  box(0, 2.49, mid, 6.19, 0.121, roof, rim, 14, y)
  box(0, 2.558, mid, 6.09, 0.023, roof - 0.08, 0x344248, 0, y)
  for (const side of [-1, 1]) {
    box(0, 2.405, mid + side * (roof * 0.5 - 0.028), 6.19, 0.094, 0.064, paint, 0, y)
    box(1.64 * side, 2.35, mid, 2.04, 0.035, 0.129, 0xffecd8, 12, y)
    if (depth < 1.86) continue
    const a = 2.92 * side
    box(a, 1.183, front, 0.069, 2.449, 0.08, frame, 0, y)
    glass.quad(
      point(a, 0.16, front, y),
      point(a, 2.32, front, y),
      point(a, 2.32, back, y),
      point(a, 0.16, back, y),
      0xffffff
    )
    box(a, 1.04, mid, 0.058, 0.052, back - front, rim, 0, y)
    wall('end' + side, a, mid, 0.076, back - front, 2.52)
  }
  wall('back', 0, back, 5.9, 0.09, 2.51)
  board(0, 1.965, back - 0.067, 1.3, false, y)
  if (depth < 1.52) return
  // Painted steel seat supports and individually spaced timber slats.
  for (const a of [-1.24, 0, 1.24]) {
    box(a, 0.198, back - 0.34, 0.087, 0.462, 0.357, frame, 0, y)
    box(a, 0.6, back - 0.11, 0.06, 0.582, 0.068, frame, 0, y)
  }
  for (let j = 0; j < 4; j++) box(0, 0.464, back - 0.174 - 0.109 * j, 3.24, 0.06, 0.093, 0x955732, 0, y)
  for (let j = 0; j < 3; j++) box(0, 0.62 + j * 0.107, back - 0.157, 3.24, 0.088, 0.045, 0xb27249, 0, y)
  wall('bench', 0, back - 0.32, 3.25, 0.48, 0.93)
}
