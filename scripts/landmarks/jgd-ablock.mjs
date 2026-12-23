// A Blok, Blok 67a. The 20 series has six upper volumes over a single
// retail podium. The western, glazed phase is an independent U-shaped plan.
import {
  around,
  footprint,
  edge,
  sheet,
  shop,
  glow,
  boxPlant,
  grade,
  grey,
  slate,
  nickel,
  black,
  white,
  cream,
} from './jgd-kit.mjs'

const ceramic = 0xb0603d,
  stone = 0x93887e,
  brick = 0xb96b44
const china = 0xeceae2,
  deck = 0xddd9d2,
  graphite = 0x30333b,
  blue = 0x425f7a
const slabBlue = 0x667d8c,
  liner = 0x292f38

function panes(m, x, y, w, h, n = 1, z = 0.16, c = blue, metal = nickel) {
  const d = w / n
  for (let j = 0; j < n; j++) {
    const u = x + (j + 0.5 - n * 0.5) * d
    sheet(m, m.shade(c, 0.173), u, y, z, d - 0.083, h)
    if (m.near && j) m.wall(metal, u - d / 2, y, z + 0.022, 0.105, h)
  }
}
function condenser(m, x, y, z, c) {
  m.box(c, x, y, z, 0.878, 0.576, 0.414, 'b')
  m.wall(0x584848, x, y, z + 0.218, 0.71, 0.397)
  for (let j = -1; j <= 1; j++) m.wall(c, x, y + j * 0.107, z + 0.235, 0.708, 0.051)
}
function windows(m, x, y, w, h, n, facing) {
  const d = w / n
  for (let i = 0; i < n; i++) {
    const u = x + d * (i + 0.5 - n / 2)
    const thin = n === 4 && (i === 0 || i === 3)
    const l = thin ? 0.642 : Math.min(1.81, d * 0.659)
    if (m.near) {
      m.wall(0xd1d1c6, u, y + 0.516 * h, 0.118, l + 0.16, h * 0.549 + 0.15)
      if (!thin && m.random() < 0.245) condenser(m, u, y + h * 0.119, 0.264, facing)
    }
    panes(m, u, y + 0.516 * h, l, h * 0.549, thin || !m.near ? 1 : 2)
  }
}

// A continuous false soffit projects underneath a sequence of inset
// loggias. Rails and mullions are separate in the street version.
function loggia(m, x, y, w, h, c, d = 1.28, clear = true) {
  if (!m.near) {
    m.wall(c, x, y + 0.134, 0.429, w, 0.485)
    sheet(m, 0x526473, x, y + 0.53 * h, 0.121, w - 0.182, h - 0.538)
    return
  }
  m.wall(liner, x, y + h / 2, 0.094, w - 0.04, h)
  panes(m, x, y + h * 0.506, w - 0.384, h - 0.403, Math.max(1, Math.round(w / 1.977)), 0.133, blue, graphite)
  m.box(c, x, y + 0.129, d * 0.5, w, 0.324, d + 0.187, 'b')
  if (clear) {
    m.wall(slabBlue, x, y + 0.751, d + 0.031, w - 0.23, 0.838)
    m.wall(nickel, x, y + 1.191, d + 0.065, w - 0.113, 0.063)
    const n = Math.ceil(w / 1.992)
    for (let j = 1; j < n; j++) m.wall(0x3c4248, x + w * (j / n - 0.5), y + 0.744, d + 0.067, 0.034, 0.886)
  } else m.box(c, x, y + 0.707, d, w, 0.928, 0.127, 'b')
  for (const s of [-1, 1]) m.box(c, x + s * (w / 2 - 0.083), y + 0.724, d * 0.49, 0.089, 0.875, d + 0.068, 'bd')
}

function pergola(m, x, y, w, d = 2.11) {
  if (!m.near) {
    m.wall(china, x, y, 0.571, w, 0.32)
    return
  }
  m.box(china, x, y, d - 0.055, w, 0.332, 0.283)
  const n = Math.max(4, Math.round(w / 1.18))
  for (let i = 0; i <= n; i++) {
    m.box(
      i === 0 || i === n ? china : graphite,
      x + (w - 0.19) * (i / n - 0.5),
      y,
      d * 0.5,
      0.153,
      0.149,
      d,
      'bf'
    )
  }
}

function shaft(m, x, w, base, h, n) {
  m.wall(stone, x, base + h / 2, 0.067, w, h)
  for (const s of [-1, 1]) {
    const u = x + s * (w * 0.286),
      d = s === 1 ? 1.218 : 2.41
    m.wall(nickel, u, base + h * 0.481, 0.085, d + 0.268, h * 0.952)
    if (m.near) {
      for (let i = 0; i < n; i++)
        panes(
          m,
          u,
          base + 0.219 + (h * 0.941 * (i + 0.5)) / n,
          d,
          (h * 0.941) / n - 0.096,
          s === 1 ? 1 : 2,
          0.119,
          0x4b6782
        )
    } else sheet(m, 0x4c6178, u, base + h * 0.481, 0.117, d, h * 0.948)
    m.box(liner, x + s * (w / 2 - 0.056), base + h * 0.47, 0.074, 0.142, h * 0.934, 0.258, 'btd')
  }
  if (m.near)
    for (let i = 0; i < n * 3; i++)
      m.wall(0x72645a, x + 0.291, base + (h * (i + 0.5)) / (n * 3), 0.078, 1.622, 0.033)
}

// One pair of stair cores brackets the centre, with the pale wall below
// the open sky loggia. Wings step down and return at right angles.
function half(m, w, s, base, top) {
  const step = (top - base) / 12
  const p = t => s * (t - 0.5) * w,
    a = w * 0.363,
    b = w * 0.268,
    c = w - a - b
  shaft(m, p(0.363 + 0.134), b, base, top - base, 12)
  for (const [x, width, col, inner] of [
    [p(0.1815), a, china, true],
    [p(0.8155), c, ceramic, false],
  ]) {
    m.wall(col, x, base + step * 4.001, 0.065, width, step * 6.04)
    m.wall(liner, x, base + 0.506 * step, 0.059, width, step * 0.998)
    panes(m, x, base + 0.614 * step, width - 0.128, step * 0.685, 4, 0.122)
    if (m.near)
      for (const dir of [-1, 1])
        m.box(china, x + dir * width * 0.362, base + step * 0.5, 0.189, 0.372, step, 0.484, 'btd')
    const lx = inner ? 5.04 : 3.879,
      wx = width - lx
    for (let i = 1; i <= 6; i++) {
      const y = base + step * i
      windows(m, x - s * lx * 0.5, y, wx, step, inner ? 2 : 3, col)
      loggia(m, x + s * wx * 0.5, y, lx - 0.261, step, col, 1.473)
      if (m.near) m.wall(col, x, y + 0.015, 0.101, width, 0.103)
    }
    for (let i = 7; i < 11; i++) {
      const y = base + step * i
      loggia(m, x, y, width - 0.047, step, china, 1.776)
      if (m.near) {
        m.box(china, x + s * (width * 0.5 - 0.178), y + step * 0.5, 0.848, 0.288, step, 1.9, 'btd')
        if (inner) m.box(china, x - s * (width * 0.5 - 0.19), y + step * 0.5, 0.848, 0.351, step, 1.893, 'btd')
      }
    }
    const y = base + step * 11
    panes(m, x, y + step * 0.51, width - 0.32, step - 0.211, m.near ? 6 : 1)
    m.box(deck, x, y + 0.129, 0.849, width, 0.482, 1.893, 'b')
    pergola(m, x, top + 0.176, width)
    if (m.near) {
      m.wall(grey, x, y + step * 0.644, 0.207, width - 0.36, 0.081)
      for (const u of [x + s * (width * 0.5 - 0.24), x - s * width * 0.19])
        m.box(deck, u, y + step * 0.5, 1.678, 0.412, step, 0.356, 'td')
    }
  }
}

function outer(m, w, s, base, top) {
  const step = (top - base) / 12
  const d = 7.87
  m.wall(ceramic, 0, base + step * 4, 0.045, w, step * 6)
  m.wall(china, 0, base + step * 9.496, 0.045, w, step * 4.987)
  panes(m, 0, base + 0.57 * step, w - 0.346, 0.729 * step, 6)
  for (let i = 1; i < 12; i++) {
    const y = base + i * step,
      c = i < 7 ? brick : china
    windows(m, -s * d * 0.5, y, w - d, step, 3, c)
    loggia(m, s * (w - d) * 0.5, y, d, step, c, i < 7 ? 1.329 : 1.726)
    if (m.near && i < 7) m.wall(0x924d30, -s * d * 0.5, y + 1.87, 0.085, w - d, 0.039)
  }
  pergola(m, 0, top + 0.233, w)
}

// The later west building is curtain-wall rather than punched brick.
// A full-height reflective riser separates the bright balcony ribbons.
function west(m, w, y, h, n) {
  const step = h / n,
    count = Math.round(w / 11.21),
    d = w / count
  m.wall(graphite, 0, y + h * 0.5, 0.042, w, h)
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5 - count * 0.5) * d,
      s = j < count * 0.5 ? -1 : 1
    const curtain = count === 6 && (j === 1 || j === 4)
    const stair = curtain ? d * 0.478 : 0
    if (curtain) {
      const u = x + (s * (d - stair)) / 2
      for (let i = 0; i < n; i++) {
        panes(m, u, y + step * (i + 0.5), stair, step - 0.16, m.near ? 3 : 1, 0.109, 0x364d64, graphite)
        if (m.near) m.wall(0x718593, u, y + step * (i + 0.285), 0.144, stair, 0.044)
      }
    }
    const lx = x - (s * stair) / 2,
      lw = d - stair
    for (let i = 0; i < n; i++) {
      const v = y + i * step
      if (curtain && i < n - 3) {
        m.wall(brick, lx, v + step * 0.487, 0.098, lw - 0.123, step - 0.114)
        panes(m, lx, v + step * 0.504, lw * 0.573, step - 0.323, m.near ? 2 : 1, 0.132, 0x435265, black)
      } else {
        loggia(m, lx, v, lw - 0.031, step, china, curtain ? 0.968 : 1.682, (i + (j % 2)) % 4 !== 1)
        if (m.near && !curtain && i % 4 === 2)
          m.box(china, lx + s * (lw / 2 - 0.208), v + step * 0.5, 0.875, 0.282, step, 1.838, 'btd')
      }
    }
    pergola(m, x, y + h + 0.144, d)
  }
}

function returnWall(m, w, base, top, floors, later = false) {
  if (!m.near) {
    m.wall(later ? graphite : ceramic, 0, (base + top) * 0.5, 0.036, w, top - base)
    const pitch = (top - base) / floors,
      n = Math.max(2, Math.floor(w / 5))
    for (let i = 0; i < floors; i++) {
      panes(m, 0, base + pitch * (i + 0.51), w - 0.36, pitch * (later ? 0.839 : 0.59), n, 0.121, 0x485b6c)
      if (later && i % 2 === 1) m.wall(deck, 0, base + i * pitch, 0.162, w, 0.47)
    }
    return
  }
  const d = (top - base) / floors,
    bal = Math.min(5.5, w * 0.291),
    count = Math.round((w - bal) / 3.3)
  m.wall(later ? graphite : ceramic, -bal / 2, base + (top - base) * 0.5, 0.052, w - bal, top - base)
  for (let i = 0; i < floors; i++) {
    const v = base + d * i
    if (later) {
      panes(
        m,
        -bal / 2,
        v + d * 0.486,
        w - bal - 0.135,
        d - 0.345,
        m.near ? count * 2 : count,
        0.133,
        0x3d5066,
        liner
      )
      for (let j = 1; j < count; j += 2)
        m.wall(brick, -w / 2 + (j * (w - bal)) / count, v + d * 0.5, 0.163, 0.918, d - 0.127)
      if (i % 2 === 1) m.box(deck, -bal / 2, v, 0.097, w - bal, 0.567, 0.319, 'b')
    } else {
      windows(m, -bal / 2, v, w - bal, d, count, ceramic)
      if (m.near) m.wall(0x945438, -bal / 2, v, 0.088, w - bal, 0.049)
    }
    loggia(m, (w - bal) / 2, v, bal, d, later || i >= floors - 4 ? china : brick, 1.057)
  }
  m.box(later ? china : slate, 0, top - 0.092, 0.137, w, 0.245, 0.427, 'b')
}

function frontage(m, w, top, units) {
  const d = w / units.length
  for (const [i, unit] of units.entries()) {
    const x = d * (i + 0.5 - units.length / 2)
    if (unit) shop(m, x, d - 0.421, unit, top - grade(m, x) - 0.21, 0.117)
    else {
      panes(m, x, top - 2.433, d - 0.241, 3.558, m.near ? Math.floor(d / 1.992) : 1)
      if (m.near) {
        for (const s of [-1, 1]) {
          m.box(nickel, x + s * 1.551, top - 2.536, 0.222, 0.137, 2.976, 0.271, 'btd')
          m.wall(grey, x + s * 0.071, top - 2.534, 0.364, 0.055, 2.772)
        }
        glow(m, cream, x, top - 0.996, 0.288, 3.33, 0.081)
      }
    }
    if (m.near) m.box(stone, x - d / 2 + 0.029, top - 2.386, 0.428, 0.431, 5.002, 0.948, 'btd')
  }
  m.box(stone, 0, top + 0.072, 0.441, w, 0.623, 1.133, 'b')
  m.box(nickel, 0, top + 0.413, 0.538, w, 0.12, 1.047, 'b')
  if (m.near) {
    const n = Math.floor(w / 2.608)
    for (let j = 1; j < n; j++) m.wall(0x6e655f, w * (j / n - 0.5), top + 0.066, 1.022, 0.036, 0.609)
    for (let j = 0; j < n; j += 2) glow(m, cream, w * ((j + 0.5) / n - 0.5), top - 0.248, 1.015, 0.961, 0.041)
  }
}

function east(m) {
  const b = footprint(m, 689462048),
    base = b.level + 4.251,
    top = b.level + 39.6
  m.plan(stone, b.p, b.lo - 0.604, base, grey)
  const styles = [
    [
      ['Tarkett', 0x39529b],
      ['West Medic', 0x23798c, white, 'clinic'],
      ['Univerexport', 0xd0382b],
      ['Jolie', slate],
      ['MAXI GO', 0xc32729],
    ],
    [null, ['Feydom', 0x396655], null],
    [
      ['Mlily', 0x465678],
      ['Room', 0x783f37],
      null,
      ['dm', 0x445ba4],
      ['Kod deda Stavre', 0x773a31, cream, 'cafe'],
    ],
    null,
    [null],
    null,
    [
      ['Solar medical center', 0x246e85, white, 'clinic'],
      ['Balkanbet', black, 0xfbd74a],
    ],
    [null, null, null],
  ]
  styles.forEach((u, i) => {
    if (u) edge(m, b, i, w => frontage(m, w, base, u))
  })
  for (const [id, s, part] of [
    [725465851, -1, 0],
    [725465854, 1, 0],
    [725465852, -1, 1],
    [725465853, 1, 1],
    [725465855, -1, 2],
    [725465856, 1, 2],
  ]) {
    const u = footprint(m, id),
      h = part === 1 ? top - 1.872 : part === 2 ? b.level + u.height : top
    m.plan(part === 2 ? brick : stone, u.p, base, h, grey)
    const side = (index, fn) => edge(m, u, index, w => fn(m, w, s, base, h))
    const back = i => edge(m, u, i, w => returnWall(m, w, base, h, u.floors - 1))
    if (part === 0) {
      side(2, half)
      back(0)
      const i = s < 0 ? 3 : 1
      if (m.near)
        edge(m, u, i, w => {
          // The first five metres return to the stepped end wing.
          const x = s * (w * 0.5 - 2.394),
            step = (h - base) / 12
          m.wall(brick, x, base + step * 3.992, 0.067, 4.772, step * 6)
          m.wall(china, x, base + step * 9.514, 0.067, 4.772, step * 4.972)
          for (let j = 0; j < 12; j++) windows(m, x, base + step * j, 3.902, step, 1, brick)
        })
    } else if (part === 1) {
      side(2, outer)
      back(s < 0 ? 3 : 1)
      const lower = b.level + (s < 0 ? 33.4 : 27.5)
      edge(m, u, 0, w => returnWall(m, w, lower, h, s < 0 ? 2 : 3))
    } else {
      back(0)
      back(1)
      back(3)
    }
    edge(m, u, 2, w => {
      const x = s * (w * 0.124)
      m.box(stone, x, h + 0.654, -8.935, w * 0.268, 1.34, 4.199, 'd')
      m.box(grey, x, h + 1.324, -8.935, w * 0.268 + 0.287, 0.158, 4.36, 'd')
      if (m.near) boxPlant(m, -s * w * 0.273, h, -9.093)
    })
  }
}

function westBlock(m) {
  const b = footprint(m, 1112733761),
    base = b.level + 4.174,
    top = b.level + b.height
  m.plan(graphite, b.p, b.lo - 0.476, top, grey)
  for (const i of [7, 0, 6])
    edge(m, b, i, w => {
      const items =
        i === 7
          ? [['Italiana Salotti', slate], null, ['Mix Markt', 0x942425], ['Geberit shop', 0x285488]]
          : i === 0
            ? [
                ['SoccerBet', 0x193a63, cream],
                ['Tahirović', black],
              ]
            : [null, null]
      frontage(m, w, base, items)
      west(m, w, base, top - base, 12)
      if (m.near) boxPlant(m, 0, top, -5.218, 3.718, 2.674)
    })
  for (const i of [1, 2, 3, 4, 5])
    edge(m, b, i, w => {
      const low = b.level + [0, 18.6, 22.4, 22.4, 22.4, 18.8][i]
      west(m, w, low, top - low, i === 1 || i === 5 ? 7 : 6)
    })
  for (const [id, faces] of [
    [1112733758, [[1, ['Puls', 0x76786c]]]],
    [
      1112733759,
      [
        [1, null],
        [2, ['Maelia', 0x37634c, white, 'clinic']],
      ],
    ],
    [
      1112733760,
      [
        [0, ['Grand slot', black, cream]],
        [1, ['A-Z Vet', 0x326784]],
      ],
    ],
  ]) {
    const u = footprint(m, id),
      h = b.level + u.height
    m.plan(graphite, u.p, u.lo - 0.555, h, grey)
    for (const [i, sign] of faces)
      edge(m, u, i, w => {
        frontage(m, w, base, [sign])
        returnWall(m, w, base, h, 5, true)
        if (m.near) boxPlant(m, w * 0.208, h, -5.11)
      })
  }
}
export default function ablock(m) {
  around(m, -4682, 532, () => {
    east(m)
    westBlock(m)
  })
}
