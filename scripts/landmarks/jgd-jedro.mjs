// Jedro · Jurija Gagarina 14. The front clinics and bank have straight,
// low wings. A higher curved office facade overhangs the service court.
import { ink } from './inscriptions.mjs'
import {
  around,
  grade,
  footprint,
  edge,
  line,
  sheet,
  glow,
  planter,
  shop,
  boxPlant,
  white,
  pale,
  nickel,
  grey,
  slate,
  black,
  red,
  cream,
} from './jgd-kit.mjs'

const metal = 0xc2c8ca,
  rim = 0x8e949d,
  deep = 0x35404c,
  teal = 0x137b8a,
  cyan = 0x288895,
  blue = 0x627b8b

function ribbon(m, w, index, base, top, colour, front = false) {
  const panelH = 1.428,
    glassH = top - base - panelH
  m.wall(deep, 0, (top + base) / 2, 0.021, w, top - base)
  m.wall(metal, 0, top - panelH * 0.5, 0.079, w, panelH - 0.07)
  sheet(m, colour, 0, base + glassH * 0.5, 0.081, w, glassH - 0.067)
  m.wall(rim, 0, base, 0.151, w, 0.124)
  m.wall(white, 0, top - panelH + 0.075, 0.173, w, 0.132)
  if (front) m.box(metal, 0, top - panelH - 0.221, 0.352, w, 0.083, 0.676, 'blr')
  if (!m.near) return
  const n = Math.max(1, Math.round(w / 1.88))
  for (let i = 0; i < n; i++) {
    const u = ((i - n * 0.5) * w) / n
    m.wall(0x969da1, u, top - panelH * 0.5, 0.13, 0.038, panelH)
    m.wall(nickel, u, base + glassH * 0.5, 0.146, 0.07, glassH)
    m.wall(0xe2e9ed, u - 0.018, base + glassH * 0.5, 0.169, 0.021, glassH)
    if (front && i % 2 === 0) m.box(slate, u, top - panelH - 0.223, 0.407, 0.052, 0.153, 0.821, 'b')
  }
  m.wall(rim, 0, top - 0.723, 0.129, w, 0.049)
  m.wall(nickel, 0, base + glassH * 0.79, 0.137, w, 0.053)
  if (colour === teal) {
    m.wall(0x3e989e, 0, base + 0.49, 0.152, w, 0.115)
    m.wall(0x83b9b5, 0, base + 0.694, 0.152, w, 0.054)
  }
  if (front && index === 1) glow(m, 0xa69e8a, 0, base - 0.072, 0.183, w, 0.043)
}

function hospital(m, x, y, z, w) {
  m.box(0xdbdfdd, x, y, z, w, 1.312, 0.127, 'b')
  const a = x - w * 0.373
  ink(m, 'M', a, y - 0.046, z + 0.109, w * 0.124, 0.767, teal, { stretch: true })
  m.lit(() => m.wall(teal, a, y + 0.465, z + 0.119, 0.146, 0.139))
  ink(m, 'MEDIGROUP', x + w * 0.067, y + 0.153, z + 0.135, w * 0.684, 0.468, slate, {
    space: 0.138,
    stretch: true,
    lit: false,
  })
  ink(m, 'DOM ZDRAVLJA  JEDRO', x + w * 0.059, y - 0.284, z + 0.138, w * 0.676, 0.188, slate, {
    space: 0.121,
    lit: false,
  })
  glow(m, red, x + w * 0.343, y - 0.278, z + 0.15, 0.164, 0.053)
  glow(m, red, x + w * 0.343, y - 0.278, z + 0.152, 0.053, 0.164)
}

function clinic(m, w, bank) {
  const l = -w * 0.5
  m.wall(deep, 0, 1.658, 0.017, w, 4.889)
  const n = Math.round(w / 4.365)
  const pitch = w / n
  for (let i = 0; i < n; i++) {
    const u = l + pitch * (i + 0.5)
    if (bank) {
      if (i === 6) shop(m, u, pitch, ['Intesa', 0x147357, white, 'clinic'], 3.883)
      else sheet(m, 0x3e535a, u, 1.725, 0.086, pitch - 0.125, 4.207)
    } else {
      sheet(m, 0x798f8f, u, 1.691, 0.086, pitch - 0.114, 4.371)
      if (i !== 6 && i !== 7 && m.near) {
        m.wall(0xbac7c4, u, 1.419, 0.154, pitch - 0.152, 1.741)
        for (let j = 0; j < 3; j++) {
          const a = u + (j - 1) * pitch * 0.26,
            b = 1.255 + 0.592 * m.random()
          m.wall(0x68a2a6, a, b, 0.173, 0.374, 0.132)
          m.wall(0x68a2a6, a, b, 0.177, 0.133, 0.374)
        }
      }
    }
    m.box(pale, u - pitch * 0.5, 1.626, 0.178, 0.285, 4.631, 0.352, 'bd')
    if (!m.near) continue
    m.wall(metal, u, 2.978, 0.197, pitch - 0.22, 0.072)
    m.wall(nickel, u, 1.703, 0.189, 0.063, 4.005)
    if (!bank && (i === 6 || i === 7)) {
      m.box(0xbecacb, u, 1.741, 0.852, pitch, 0.081, 1.229, 'b')
      for (const s of [-1, 1]) {
        m.box(0xb2b7b9, u + s * 1.841, 1.629, 0.436, 0.133, 4.381, 0.461, 'bd')
        sheet(m, 0x344a50, u + s * 0.85, 1.524, 0.655, 1.639, 2.942)
      }
      glow(m, cream, u, 2.921, 0.715, 3.593, 0.077)
    }
  }
  m.box(metal, 0, 3.915, 0.283, w, 0.443, 0.736, 'blrd')
  ribbon(m, w, 1, 4.124, 7.909, bank ? blue : teal, true)
  m.box(slate, 0, 7.928, 0.171, w, 0.147, 0.474, 'blr')
  if (bank) {
    m.box(0x216447, 0, 3.604, 0.633, 16.16, 0.928, 0.419, 'b')
    ink(m, 'BANCA INTESA', 0.784, 3.594, 0.901, 12.41, 0.548, white, { space: 0.098, stretch: true, far: true })
    if (m.near) {
      m.wall(0xdf9d58, -6.629, 3.567, 0.902, 1.348, 0.587)
      for (let i = -1; i <= 1; i++)
        m.archFill(0x205640, -6.629 + i * 0.417, 3.487, 0.951, 0.163, 0.216, 7, 0.205)
    }
  } else {
    const x = l + 7 * pitch
    if (m.near) hospital(m, x, 3.964, 0.726, 9.466)
    else m.wall(cyan, x, 3.926, 0.551, 9.17, 0.89)
    m.box(nickel, x, 3.386, 1.015, 10.619, 0.175, 2.518, 'b')
    m.lit(() => m.box(cream, x, 3.301, 2.088, 8.662, 0.074, 0.181, 'bt'))
    if (m.near)
      for (let i = 0; i < 3; i++) {
        const u = x - 8.497,
          z = 5.479 + i * 3.094,
          y = grade(m, u, z)
        m.drum(grey, u, y + 3.348, z, 0.076, 6.922, 6)
        m.box(i % 2 ? 0xe7e5e2 : 0x368190, u + 0.731, y + 4.524, z, 1.387, 4.254, 0.056)
        glow(m, i % 2 ? cyan : pale, u + 0.733, y + 5.732, z + 0.047, 0.829, 0.261)
        glow(m, i % 2 ? cyan : pale, u + 0.733, y + 5.732, z + 0.05, 0.261, 0.829)
      }
  }
  if (m.near) {
    for (let j = 0; j < 4; j++) {
      const k = j % 2 === 0 ? 1 : -1
      const x = k * (17.12 + Math.floor(j * 0.5) * 6.951)
      planter(m, x, 3.786, 4.687, 1.254)
    }
    m.at(bank ? 11.82 : 2.451, 0, 0, 0, () => {
      for (let i = -2; i <= 2; i++) {
        const x = i * 1.85
        const y = grade(m, x, 3.201)
        m.drum(slate, x, y + 0.38, 3.201, 0.096, 0.885, 6)
        m.drum(nickel, x, y + 0.71, 3.201, 0.107, 0.081, 6)
      }
    })
  }
}

function atrium(m, w) {
  shop(m, 0, w, ['Capriolo', 0x993226, white], 3.951, 0.255)
  for (let i = 1; i < 4; i++) ribbon(m, w, i, 4.1 + (i - 1) * 3.752, 4.1 + i * 3.752, blue, true)
  for (const side of [-1, 1]) {
    const x = (w * 0.5 - 0.287) * side
    m.box(pale, x, 7.63, 0.191, 0.55, 15.647, 0.535, 'bd')
  }
}
function upper(m, b) {
  const p = b.p
  const arc = [...p.slice(3, 26), p[30], p[31]]
  // The middle headhouse begins almost eight metres behind the clinic ribbon.
  const upperLeft = [p[3], p[4], ...p.slice(5, 13), p[13], p[14], p[31]]
  const upperRight = [p[15], p[16], p[17], ...p.slice(18, 26), p[30]]
  const storey = 3.756
  m.plan(grey, arc, 3.977, 11.311, 0x888686)
  for (const part of [upperLeft, upperRight]) m.plan(metal, part, 11.288, 15.319, grey)
  for (let i = 4; i <= 23; i++)
    edge(m, b, i, w => {
      const wing = i <= 11 || i >= 17
      if (!wing && i === 15) shop(m, 0, w, ['Maxi Go', red, white], 3.949)
      for (let j = 1; j <= 3; j++) {
        if (!wing && j === 3) break
        ribbon(m, w, j, 4.013 + (j - 1) * storey, 4.013 + j * storey, blue)
      }
      m.wall(rim, 0, 3.9, 0.115, w, 0.292)
      if (m.near && i % 2 === 0 && wing) {
        m.drum(pale, 0, 1.961, -0.725, 0.233, 4.719, 8)
        m.box(0x788089, 0, 3.892, -1.898, w, 0.251, 4.085, 'blrt')
      }
    })
  for (const [a, c] of [
    [p[3], p[31]],
    [p[30], p[25]],
  ])
    line(m, a, c, w => {
      for (let j = 2; j <= 3; j++) ribbon(m, w, j, 4.013 + (j - 1) * storey, 4.013 + j * storey, blue, true)
      m.wall(rim, 0, 15.341, 0.179, w, 0.119)
    })
  for (const i of [0, 27])
    edge(m, b, i, w => {
      if (m.near) shop(m, 0, w, [i ? 'Banca Intesa' : 'prostor', i ? 0x146149 : slate, white], 3.884)
      ribbon(m, w, 1, 4.098, 7.884, blue, true)
      if (i === 0) hospital(m, 0, 5.98, 0.386, w * 0.939)
    })
  for (const i of [1, 2, 25, 26, 29, 31])
    edge(m, b, i, w => {
      ribbon(m, w, 1, 4.098, 7.884, blue, true)
      if (i === 2 || i === 25)
        for (const j of [2, 3]) ribbon(m, w, j, 4.013 + (j - 1) * storey, 4.013 + j * storey, blue, true)
    })
}
export default function jedro(m) {
  around(m, -4062, 574, () => {
    const b = footprint(m, 830759241),
      p = b.p
    m.plan(
      grey,
      [p[0], p[1], p[2], p[3], p[13], p[16], p[25], p[26], p[27], ...p.slice(28)],
      b.lo - 0.681,
      7.882,
      0x878781
    )
    upper(m, b)
    edge(m, b, 32, w => clinic(m, w, false))
    edge(m, b, 28, w => clinic(m, w, true))
    edge(m, b, 30, w => atrium(m, w))
    // The freestanding JEDRO roof letters sit above the clinic wing.
    m.at(-4101.62, 15.371, 571.85, 0.132, () => {
      m.box(slate, 0, 0.611, 0, 11.42, 0.127, 0.238, 'd')
      ink(m, 'JEDRO', -1.037, 1.589, 0.146, 8.674, 1.531, white, { far: true, stretch: true, space: 0.061 })
      m.box(red, 4.441, 1.629, 0.129, 1.866, 1.796, 0.243, 'b')
      glow(m, white, 4.441, 1.629, 0.273, 1.247, 0.416)
      glow(m, white, 4.441, 1.629, 0.279, 0.416, 1.209)
      if (m.near)
        for (let i = 0; i <= 6; i++) {
          const x = -5.163 + i * 1.728
          m.box(slate, x, 0.969, -0.087, 0.127, 2.188, 0.139, 'd')
          m.rod(grey, [x, 1.352, -0.152], [x, -0.083, -1.524], 0.053, 4)
        }
    })
    m.at(-4062.1, 0, 568.671, 0.059, () => {
      m.box(metal, 0, 13.014, 0, 21.653, 4.744, 18.154, 'd')
      m.box(rim, 0, 15.416, 0, 22.02, 0.22, 18.534, 'd')
      m.box(metal, 9.511, 16.121, -0.973, 22.273, 1.234, 6.785, 'd')
      for (let i = -2; i <= 2; i++) boxPlant(m, i * 8.111, 15.411, -0.457)
    })
  })
}
