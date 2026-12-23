// Geometry shared by the north side of Jurija Gagarina. Use mapped vertices
// verbatim for street-level walls. Local facade +z always faces the pavement.
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { ground } from './ground.mjs'
import { ink } from './inscriptions.mjs'
import { pi } from './kit.mjs'

export const white = 0xf3efdf,
  nickel = 0xb1b6ba,
  slate = 0x4d535a,
  black = 0x242936,
  sand = 0xc7b79f
export const pale = 0xe2e0d7,
  grey = 0x81858a,
  cream = 0xffdda3,
  red = 0xce2541
const data = new Map()
for (const i of [-10, -9, -8])
  for (const j of [0, 1]) {
    const raw = JSON.parse(
      gunzipSync(readFileSync(new URL(`../../public/map/b/${i}_${j}.bg`, import.meta.url)))
    )
    for (const [id, floors, h, , , p, number, shops] of raw) {
      if (Array.isArray(p[0])) continue
      const points = Array.from({ length: p.length / 2 }, (_, n) => [
        i * 512 + p[n * 2] / 10,
        j * 512 + p[n * 2 + 1] / 10,
      ])
      data.set(id, { id, p: points, number, floors, shops: shops || [], height: h / 10 })
    }
  }
export function around(m, x, z, build) {
  m.ref = [x, ground(x, z) + 0.115, z]
  m.at(-x, 0, -z, 0, build)
}
export function grade(m, x = 0, z = 0) {
  const [u, y, v] = m.here([x, 0, z]),
    [cx, cy, cz] = m.ref
  return ground(u + cx, v + cz) - cy - y + 0.05
}
export function footprint(m, id) {
  const b = data.get(id)
  if (!b) throw Error('Unknown north frontage ' + id)
  const h = b.p.map(([x, z]) => grade(m, x, z)),
    lo = Math.min(...h),
    hi = Math.max(...h)
  return { ...b, lo, hi, level: (lo + hi) / 2 }
}
export function line(m, [x, z], [u, v], fn) {
  const w = Math.hypot(u - x, v - z)
  m.at((x + u) / 2, 0, (z + v) / 2, Math.atan2(v - z, u - x), () => fn(w))
}
export function edge(m, b, i, fn) {
  line(m, b.p[(i + 1) % b.p.length], b.p[i], fn)
}
export function sheet(m, c, x, y, z, w, h) {
  m.reflect(() => m.wall(c, x, y, z, w, h))
}
export function glow(m, c, x, y, z, w, h) {
  m.lit(() => m.wall(c, x, y, z, w, h))
}
export function tile(m, c, x, y, z, w, h, r) {
  const n = Math.max(1, Math.round(w / r))
  for (let i = 0; i < n; i++) {
    const x0 = x + ((i + 0.5) / n - 0.5) * w
    m.wall(m.shade(c, 0.036), x0, y, z, w / n - 0.034, h)
  }
}
export function nameplate(m, name, x, y, z, w, h, c = slate, letter = white, opts = {}) {
  if (c) m.box(c, x, y, z, w, h, 0.11, 'b')
  if (!name || (!m.near && !opts.far)) return
  ink(m, name, x, y, z + (c ? 0.082 : 0.035), w * 0.907, h * 0.627, letter, { lit: true, ...opts })
}
export function planter(m, x, z, w, d = 0.74) {
  const y = grade(m, x, z)
  m.box(0xaca99e, x, y + 0.187, z, w, 0.585, d, 'd')
  const n = Math.max(3, Math.floor(w / 0.53))
  for (let i = 0; i < n; i++) {
    const k = m.random()
    m.ball(
      m.shade(0x526035, 0.21),
      x + ((i + 0.5 - n / 2) * w) / n,
      y + 0.624,
      z,
      d * 0.598,
      0.25 + k * 0.25,
      d * 0.47,
      5,
      3
    )
  }
}
export function lamp(m, x, z) {
  const y = grade(m, x, z)
  m.drum(slate, x, y + 3.17, z, 0.086, 6.6, 6, 0.052)
  m.drum(grey, x, y + 0.394, z, 0.173, 1.09, 8, 0.133)
  m.at(x, y + 6.35, z, 0, () => {
    for (let j = 0; j < 3; j++)
      m.at(0, 0, 0, (j * pi * 2) / 3, () => {
        m.rod(slate, [0, -0.49, 0], [0, 0.021, 0.76], 0.038, 4)
        m.box(black, 0, 0.048, 0.685, 0.32, 0.136, 0.53)
        m.lit(() => m.box(cream, 0, -0.025, 0.685, 0.273, 0.051, 0.482, 't'))
      })
    for (let i = 0; i < 12; i++) {
      const p = k => [0.858 * Math.cos((k * pi) / 6), -0.16, 0.858 * Math.sin((k * pi) / 6)]
      m.rod(slate, p(i), p(i + 1), 0.033, 4)
    }
  })
}
export function boxPlant(m, x, h, z, w = 3.55, d = 2.18) {
  m.box(slate, x, h + 0.104, z, w + 0.12, 0.207, d + 0.12, 'd')
  m.box(0xa9adad, x, h + 0.727, z, w, 1.342, d, 'd')
  if (!m.near) return
  m.box(0x525e62, x, h + 0.78, z + d * 0.5, w * 0.81, 0.78, 0.07, 'b')
  for (let i = 0; i < 5; i++) m.wall(nickel, x, h + 0.46 + 0.153 * i, z + d * 0.5 + 0.061, w * 0.76, 0.023)
  for (const f of [-0.25, 0.25]) m.drum(0x505358, x + w * f, h + 1.411, z, 0.24 * Math.min(w, d), 0.143, 10)
}
// Store bays have their own sill levels, so the entrances follow the grade
// without steps across the threshold. A repeated display is grouped in glass.
export function shop(m, x, w, style, top = 3.93, depth = 0.13) {
  const [name, panel = black, letters = white, kind = 'store'] = style
  m.at(x, grade(m, x, depth), depth, 0, () => {
    const h = top - 0.89
    m.wall(0x292b2c, 0, h * 0.48, 0, w, h * 1.12)
    const n = Math.max(2, Math.round(w / 2.46)),
      d = w / n
    if (!m.near) {
      sheet(m, 0x3b4b52, 0, h * 0.5, 0.064, w - 0.25, h - 0.1)
      m.wall(panel, 0, top - 0.396, 0.16, w - 0.14, 0.742)
      return
    }
    const home = /Room|Salotti|Mlily|Mix Markt|Geberit|Feydom|Tarkett|Tahirović/.test(name)
    const tickets = /Fudeks|Tours|Trans jug|prevoz|Speed|Travel|bet|Bet|Markt|MAXI|export/.test(name)
    const pharmacy = name === 'dm' || name === 'Benu' || name === 'Maelia'
    const door = Math.floor(n * 0.3)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - n / 2) * d
      sheet(m, i === door ? 0x2a393f : m.shade(0x45535c, 0.18), u, h * 0.5, 0.068, d - 0.09, h - 0.169)
      m.box(slate, u - d / 2, h * 0.5, 0.102, 0.102, h, 0.225, 'btd')
      m.wall(grey, u, h * 0.828, 0.158, d - 0.078, 0.056)
      glow(m, cream, u, h * 0.903, 0.129, d - 0.31, 0.051)
      if (i === door) {
        m.wall(nickel, u, h * 0.408, 0.181, 0.065, h * 0.813)
        for (const s of [-1, 1]) m.wall(white, u + s * 0.113, 1.227, 0.22, 0.031, 0.637)
      } else {
        if (pharmacy) {
          const c = i % 2 ? 0xd8b9aa : 0xb2cfd0
          m.wall(0xced6d1, u, 1.21, 0.11, d - 0.131, 1.75)
          for (let j = 0; j < 3; j++) {
            m.wall(0x696d6c, u, 0.419 + 0.526 * j, 0.165, d - 0.105, 0.081)
            m.wall(c, u, 0.616 + 0.526 * j, 0.147, d * 0.615, 0.37)
            m.wall(0x688d99, u + d * 0.254, 0.631 + 0.526 * j, 0.153, d * 0.112, 0.39)
          }
          glow(m, white, u, 2.13, 0.163, d - 0.24, 0.063)
        } else if (home && i % 2 === 0) {
          const c = m.shade(i % 3 === 0 ? 0x92998a : 0xac8a77, 0.163)
          m.wall(0x383636, u, 0.346, 0.141, d - 0.171, 0.524)
          m.wall(c, u, 0.801, 0.148, d - 0.338, 0.851)
          m.box(0xbdb4a3, u, 0.51, 0.214, d - 0.461, 0.237, 0.153, 'b')
          for (const s of [-1, 1]) m.box(c, u + s * (d / 2 - 0.273), 0.698, 0.214, 0.273, 0.441, 0.146, 'b')
          m.wall(0xd5c6b6, u + d * 0.181, 0.903, 0.181, 0.435, 0.438)
        } else if (tickets || home) {
          const c = i % 2 ? 0x53738c : 0xb08971
          m.wall(0xa9afa8, u, 1.473, 0.136, d - 0.171, 0.176)
          m.wall(0xe3e1d9, u - 0.11, 1.546, 0.154, d * 0.516, 1.274)
          m.wall(c, u - 0.109, 1.651, 0.173, d * 0.446, 0.845)
          for (let j = 0; j < 2; j++)
            m.wall(grey, u - 0.155, 1.107 - 0.076 * j, 0.173, d * (0.39 - 0.08 * j), 0.024)
        } else if (kind === 'clinic') {
          m.wall(0xc6dcde, u, 1.346, 0.147, d - 0.105, 1.269)
          for (let j = 0; j < 3; j++) m.wall(white, u, 0.648 - j * 0.081, 0.161, d - 0.112, 0.037)
        } else if (kind === 'cafe') {
          m.box(0x82563e, u, 0.893, 0.18, d - 0.284, 0.147, 0.32, 'b')
          m.wall(black, u, 2.219, 0.114, 0.045, 0.706)
          m.drum(0xd29b55, u, 1.962, 0.208, 0.212, 0.24, 7, 0.078)
          glow(m, cream, u, 1.86, 0.421, 0.294, 0.037)
        } else {
          m.wall(0x6c645e, u, 0.269, 0.135, d - 0.217, 0.419)
          const c = [0xc1a480, 0x9f4831, 0x7894a2, 0xe2daca]
          for (let j = -1; j < 2; j++) {
            const h = 0.316 + m.random() * 0.617
            m.wall(c[Math.floor(m.random() * 4)], u + j * d * 0.244, 0.477 + h * 0.5, 0.146, d * 0.183, h)
          }
        }
      }
    }
    m.box(slate, w / 2, h * 0.5, 0.09, 0.137, h, 0.217, 'btd')
    m.box(0x373d42, 0, top - 0.421, 0.133, w - 0.1, 0.884, 0.396, 'b')
    nameplate(m, name, 0, top - 0.391, 0.356, w - 0.251, 0.768, panel, letters, { space: 0.061 })
    m.wall(grey, 0, 0.061, 0.188, w - 0.074, 0.109)
    if (kind === 'cafe') {
      const v = h - 0.112,
        p = w * 0.47
      m.face(panel, [-p, v, 0.289], [-p, v - 0.431, 1.334], [p, v - 0.431, 1.334], [p, v, 0.289])
      m.box(panel, 0, v - 0.534, 1.341, p * 2, 0.237, 0.072)
      glow(m, 0xdcaf86, 0, v - 0.649, 1.389, p * 2, 0.021)
    }
    if ((pharmacy || kind === 'clinic') && w > 5.94) {
      const x = w * 0.398,
        y = h - 0.361
      m.box(slate, x, y, 0.657, 0.136, 0.727, 0.971)
      for (const side of [-1, 1])
        m.at(x, y, 0.811, (side * pi) / 2, () => {
          glow(m, pharmacy ? 0x70d290 : 0x91c6c1, 0, 0, 0.079, 0.543, 0.19)
          glow(m, pharmacy ? 0x70d290 : 0x91c6c1, 0, 0, 0.083, 0.19, 0.543)
        })
    }
  })
}
