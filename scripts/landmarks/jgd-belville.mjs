// Belville, Blok 67. The six slabs change bearing individually as they fan
// out to the north of Jedro. Each slab is a pair of addressed OSM outlines.
import { pi, cos, sin } from './kit.mjs'
import {
  around,
  footprint,
  edge,
  grade,
  sheet,
  shop,
  glow,
  white,
  pale,
  grey,
  slate,
  black,
  nickel,
  cream,
  boxPlant,
} from './jgd-kit.mjs'

const concrete = 0xd8d4c9,
  facing = 0xe7e4dd,
  lining = 0x9fa6aa,
  shadow = 0x636b70
const signs = [
  [0x493533, 0xffe3ac],
  [0x684959, white],
  [0x364e5b, 0xa0d8e4],
  [0x253238, white],
  [0x984538, white],
  [0x385852, cream],
  [0x8b8367, white],
  [0x342f36, 0xefbd8f],
]

function storeStyle([, , k, name, trade]) {
  const [panel, letters] = signs[Array.from(name).reduce((v, t) => v + t.charCodeAt(0), 0) % signs.length]
  if (trade === 'pharmacy') return [name, 0x25724e, white, 'clinic']
  if (trade === 'dentist' || trade === 'clinic' || trade === 'hearing_aids')
    return [name, 0x336881, white, 'clinic']
  if (trade === 'bakery' || k === 5) return [name, panel, cream, 'cafe']
  if (name === 'Moj kiosk') return [name, 0xd82330, white]
  if (name === 'Meridianbet') return [name, 0x254982, 0xffc145]
  if (name === 'Intesa') return [name, 0x36675b, white]
  return [name, panel, letters]
}

// All storefronts use their tagged edge and relative order. Bay boundaries
// are snapped to the new facade rather than running across a shared corner.
function arcade(m, x, w, entries, top) {
  const shops = entries.sort((a, b) => b[1] - a[1])
  const n = shops.length || 1
  let start = 0
  for (let i = 0; i < n; i++) {
    const end =
      i === n - 1 ? w : w * (((i + 1) / n) * 0.41 + (1 - (shops[i + 1][1] + shops[i][1]) / 2000) * 0.59)
    const u = x - w / 2 + (start + end) / 2,
      size = end - start - 0.24
    const h = top - grade(m, u)
    if (shops[i]) shop(m, u, size, storeStyle(shops[i]), h - 0.16, 0.053)
    else {
      sheet(m, 0x354856, u, top - 1.92, 0.087, size, 3.39)
      if (m.near) {
        m.wall(black, u, top - 2.46, 0.109, 1.81, 2.84)
        glow(m, cream, u, top - 0.94, 0.117, 1.87, 0.068)
        for (let j = 1; j < Math.floor(size / 2.4); j++)
          m.wall(nickel, u + size * (j / Math.floor(size / 2.4) - 0.5), top - 2, 0.123, 0.07, 3.79)
      }
    }
    if (m.near) m.box(lining, u - size / 2 - 0.113, top - 2.17, 0.159, 0.28, 4.34, 0.34, 'btd')
    start = end
  }
}

function emblem(m, x, y, c) {
  m.wall(c, x, y, 0.344, 2.38, 2.38)
  if (!m.near) return
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3
    const p = (r, d) => [x + cos(a) * r - sin(a) * d, y + sin(a) * r + cos(a) * d, 0.374]
    m.face(white, p(0.169, 0), p(0.652, -0.253), p(0.933, 0), p(0.652, 0.253))
  }
  m.wall(white, x, y, 0.38, 0.19, 0.19)
}

// Capped ribs at the blind corners and a dark inset stair running up the
// middle are visible end-on above the 14m, 14k, 14đ and 14v shop roofs.
function end(m, w, y, n, step, c) {
  const h = n * step
  m.wall(lining, 0, y + h * 0.5, 0.031, w - 0.04, h)
  m.wall(shadow, 0, y + h * 0.5, 0.062, 3.33, h)
  for (const s of [-1, 1]) {
    const x = (w / 2 - 1.598) * s
    if (m.near) m.box(0xb8bfc3, x, y + h * 0.5, 0.102, 3.21, h, 0.315, 'b')
    if (m.near) {
      for (const j of [-1, 0, 1]) m.wall(grey, x + j * 0.859, y + h * 0.5, 0.278, 0.027, h)
      for (let i = 1; i < n; i++) m.wall(grey, x, y + i * step, 0.284, 3.19, i % 3 === 0 ? 0.18 : 0.041)
      m.wall(facing, 1.67 * s, y + h * 0.5, 0.096, 0.187, h)
    }
    if (s < 0) emblem(m, x, y + 3.62, c)
    for (let i = 0; i < n; i++) {
      const v = y + (i + 0.53) * step
      sheet(m, m.shade(0x586a75, 0.16), s * 2.735, v, 0.118, 1.522, 1.53)
      if (m.near) {
        m.wall(nickel, s * 2.735, v, 0.139, 0.075, 1.54)
        m.wall(facing, s * 2.735, v - 0.819, 0.139, 1.631, 0.131)
      }
    }
  }
  for (let i = 0; i < n; i++) {
    const v = y + (i + 0.43) * step
    sheet(m, 0x344654, 0, v, 0.12, 2.85, step - 0.75)
    if (m.near) m.wall(nickel, 0, v - 0.49, 0.159, 2.85, 0.045)
  }
  if (m.near) for (const s of [-1, 1]) m.box(slate, s * 0.749, y + h * 0.5, 0.157, 0.078, h, 0.183, 'btd')
}

function longSide(m, w, y, n, step, c) {
  const h = n * step,
    d = (w - 7.06) / 14
  const walk = i => i === 0 || i === n - 3 || i === n - 1
  // Porcelain box ends, thin vertical service windows and condenser racks.
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 1.788)
    if (m.near) m.box(0xb2babe, x, y + h * 0.5, 0.091, 3.57, h, 0.344, 'b')
    else m.wall(lining, x, y + h * 0.5, 0.11, 3.57, h)
    if (m.near) {
      m.wall(grey, x, y + h * 0.5, 0.283, 0.035, h)
      for (let i = 0; i < n; i++) {
        const v = y + i * step
        m.wall(grey, x, v + 0.068, 0.285, 3.567, i % 3 === 0 ? 0.145 : 0.045)
        m.wall(m.shade(0x475b68), x, v + 1.65, 0.294, 1.75, 0.764)
        if (m.random() < 0.52) {
          m.box(pale, x + 0.394, v + 0.59, 0.448, 0.873, 0.569, 0.368, 'b')
          m.wall(grey, x + 0.498, v + 0.59, 0.644, 0.509, 0.396)
        }
      }
      m.wall(facing, s * (w / 2 - 3.671), y + h * 0.5, 0.293, 0.262, h)
    }
    if (s === 1) emblem(m, x, y + 3.62, c)
  }
  for (let j = 0; j < 14; j++) {
    const x = d * (j - 6.5),
      stair = j === 3 || j === 10,
      loggia = j === 1 || j === 5 || j === 8 || j === 12
    if (stair) m.wall(0x868c90, x, y + h * 0.5, 0.05, d - 0.28, h)
    if (loggia) m.wall(0x838687, x, y + h * 0.5, 0.047, d - 0.36, h)
    if (m.near && loggia)
      for (const s of [-1, 1]) m.box(facing, x + s * (d / 2 - 0.28), y + h * 0.5, 0.296, 0.201, h, 0.636, 'btd')
    for (let i = 0; i < n; i++) {
      const v = y + i * step,
        t = walk(i) || i === n - 2
      const height = t || stair || loggia ? step - 0.744 : 1.55
      const glass = t || loggia ? d - 0.66 : stair ? d - 1.03 : d - 1.5
      const k = v + step * (height > 1.6 ? 0.51 : 0.544)
      sheet(m, m.shade(stair ? 0x485860 : 0x607281, 0.147), x, k, 0.111, glass, height)
      if (!m.near) continue
      m.wall(stair ? grey : pale, x - 0.218, k, 0.138, 0.089, height)
      if (loggia && !t) {
        m.wall(m.shade(0x879da7, 0.05), x, v + 0.673, 0.588, d - 0.63, 0.824)
        m.wall(pale, x, v + 1.135, 0.606, d - 0.61, 0.064)
        m.box(concrete, x, v + 0.091, 0.286, d - 0.267, 0.303, 0.752, 'b')
      } else if (!t && !stair) {
        m.wall(nickel, x, k - height / 2 - 0.065, 0.159, glass + 0.17, 0.15)
        if (m.random() < 0.176) m.wall(0xbbbab3, x, k + height * 0.312, 0.173, glass, 0.583)
      }
    }
  }
  for (let i = 0; i < n; i++) {
    if (!walk(i) && i !== n - 2) continue
    const v = y + step * i
    if (!m.near) {
      m.wall(facing, 0, v + 0.125, 0.244, w - 6.975, 0.65)
      continue
    }
    m.box(facing, 0, v + 0.125, 0.53, w - 6.975, 0.62, 1.13, 'b')
    m.wall(0x94a3a8, 0, v + 0.707, 1.074, w - 7.07, 0.61)
    if (m.near) {
      for (let j = 0; j < 29; j++) m.wall(white, ((j - 14) * d) / 2, v + 0.743, 1.112, 0.056, 0.791)
      m.wall(pale, 0, v + 1.058, 1.122, w - 7.053, 0.073)
    }
  }
  if (m.near) for (let i = 1; i < n; i++) if (!walk(i)) m.wall(lining, 0, y + i * step, 0.178, w - 7.127, 0.077)
}

export function slab(m, id1, id2, long, c) {
  const a = footprint(m, id1),
    b = footprint(m, id2)
  const p = long === 0 ? [a.p[0], b.p[1], b.p[2], a.p[3]] : [a.p[0], a.p[1], b.p[2], b.p[3]]
  const first = long === 0 ? [b, b, a, a] : [a, b, b, a],
    second = long === 0 ? [a, null, b, null] : [null, a, null, b]
  const lo = Math.min(a.lo, b.lo) - 0.67,
    y = (a.level + b.level) / 2 + 4.073,
    h = y + a.height - 4.073
  const n = a.floors - 1,
    step = (h - y - 0.31) / n
  m.plan(slate, p, lo, y, slate)
  m.plan(concrete, p, y, h, grey)
  for (let i = 0; i < 4; i++)
    edge(m, { p }, i, w => {
      if (i % 2 === long) longSide(m, w, y, n, step, c)
      else end(m, w, y, n, step, c)
      const u = first[i],
        v = second[i],
        q = v ? Math.hypot(u.p[i][0] - u.p[(i + 1) % 4][0], u.p[i][1] - u.p[(i + 1) % 4][1]) : w
      arcade(
        m,
        (q - w) / 2,
        q,
        u.shops.filter(t => t[0] === i),
        y
      )
      if (v)
        arcade(
          m,
          q / 2,
          w - q,
          v.shops.filter(t => t[0] === i),
          y
        )
      if (!m.near) {
        m.wall(pale, 0, y - 0.054, 0.292, w, 0.327)
        return
      }
      m.box(pale, 0, y - 0.054, 0.355, w + 0.094, 0.317, 0.892, 'b')
      m.box(facing, 0, h - 0.18, 0.158, w + 0.16, 0.427, 0.527, 'b')
      m.box(grey, 0, h + 0.083, 0.07, w + 0.19, 0.121, 0.65, 'b')
      if (i === long)
        for (const s of [-1, 1]) {
          const x = w * 0.193 * s
          m.box(lining, x, h + 0.887, -6.13, 5.64, 1.941, 3.94, 'd')
          m.box(grey, x, h + 1.86, -6.13, 5.84, 0.178, 4.2, 'd')
          if (m.near) boxPlant(m, x + s * 5.585, h, -5.411)
        }
    })
}

const fan = [
  [94596483, 727606294, 1, 0x6b9c51],
  [590548794, 727606293, 1, 0xe4aa38],
  [590548793, 727606292, 1, 0xe2c25e],
  [727606291, 590548790, 0, 0x88558e],
  [727606290, 590548787, 0, 0xc59c36],
  [727606289, 590548786, 0, 0xe5803a],
]
export default function belville(m) {
  around(m, -4059, 505, () => {
    for (const item of fan) slab(m, ...item)
    for (const id of [590548792, 590548791, 590548788, 590548789]) {
      const b = footprint(m, id),
        top = b.level + b.height
      m.plan(lining, b.p, b.lo - 0.49, top, grey)
      const f = b.shops[0][0]
      for (const i of [f, (f + 2) % 4])
        edge(m, b, i, w => {
          arcade(
            m,
            0,
            w,
            b.shops.filter(t => t[0] === i),
            top
          )
          m.box(facing, 0, top, 0.359, w, 0.349, 0.842, 'b')
          m.box(nickel, 0, top + 0.237, 0.241, w, 0.13, 0.587, 'b')
        })
    }
  })
}
