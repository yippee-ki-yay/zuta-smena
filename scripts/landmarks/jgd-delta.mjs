// Delta City · Jurija Gagarina 16. Plan stationing follows the OSM ring.
// The cinema, glass atrium and parking decks have different roof levels.
import { cos, sin, pi, tint, lerp } from './kit.mjs'
import { ink } from './inscriptions.mjs'
import {
  around,
  footprint,
  edge,
  sheet,
  glow,
  tile,
  planter,
  lamp,
  boxPlant,
  nameplate,
  white,
  nickel,
  slate,
  black,
  sand,
  grey,
  cream,
  pale,
  red,
} from './jgd-kit.mjs'

const blue = 0x153f84,
  blueDark = 0x162f5d,
  metal = 0x9ba2a7,
  offWhite = 0xd9d9d3
const darkGlass = 0x365269,
  skyGlass = 0x66899f,
  shell = 0xcab69a
const clockAngle = 0.055
const retailers = [
  ['CINEPLEXX', 0xe1dfd4, 0xb52236],
  ['MAXI', 0xb62934, white],
  ['DEICHMANN', 0x26644c, white],
  ['ZARA', null, black],
  ['BPM', 0x19212b, white],
  ['Umbrella', 0x191d27, pale],
  ['KOTON', null, 0x2a2a2f],
  ['Laguna', null, 0xbf252a],
  ['SAMSUNG', 0x22252e, pale],
]
function logo(m, x, y, z, w, c) {
  // The walking shopper and flying dots are silhouettes in relief, not decals.
  m.at(x, y, z, 0, () => {
    const pt = ([a, b]) => [w * a, w * b, 0]
    const ribbon = (a, b, width, end = width) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy)
      const side = ([u, v], k) => pt([u + (dy * k) / d, v - (dx * k) / d])
      m.face(c, side(a, width), side(b, end), side(b, -end), side(a, -width))
    }
    m.lit(() => {
      ribbon([-0.027, -0.014], [-0.233, -0.192], 0.037, 0.013)
      ribbon([0.023, -0.02], [0.118, -0.161], 0.029, 0.023)
      ribbon([-0.087, -0.011], [-0.046, 0.075], 0.041, 0.018)
      ribbon([-0.023, 0.061], [0.239, 0.116], 0.023, 0.008)
      ribbon([-0.036, 0.053], [-0.339, 0.138], 0.021, 0.008)
      m.face(c, pt([0.237, 0.046]), pt([0.421, 0.132]), pt([0.351, 0.234]), pt([0.188, 0.17]))
      for (const [a, b, r] of [
        [-0.349, 0.209, 0.037],
        [-0.24, 0.23, 0.031],
        [-0.136, 0.183, 0.03],
        [-0.113, 0.292, 0.038],
        [0.007, 0.18, 0.057],
        [0.119, 0.26, 0.039],
        [0.228, 0.291, 0.026],
        [0.355, 0.261, 0.031],
        [-0.358, 0.013, 0.029],
      ]) {
        const p = i => pt([a + r * cos((pi * i) / 5), b + r * sin((pi * i) / 5)])
        for (let i = 0; i < 10; i++) m.tri(c, pt([a, b]), p(i), p(i + 1))
      }
    })
    ink(m, 'DeltaCity', 0, -w * 0.339, 0.042, w, w * 0.161, c, { space: 0.009, far: true, stretch: true })
  })
}
function tower(m) {
  // Blue double-height mast sits behind a narrower tenant directory.
  m.at(-4365.78, 0, 570.52, 0.081, () => {
    m.box(blueDark, 0, 16.17, -3.9, 7.42, 34.98, 7.76, 'd')
    for (let side = 0; side < 4; side++) {
      const w = side % 2 ? 7.76 : 7.42
      m.at(0, 0, -3.9, (side * pi) / 2, () =>
        m.at(0, 0, side % 2 ? 3.74 : 3.91, 0, () => {
          m.wall(blue, 0, 16.729, 0, w, 33.516)
          if (m.near) {
            tile(m, blue, 0, 16.64, 0.017, w, 33.371, 1.42)
            for (let j = 0; j < 23; j++) m.wall(blueDark, 0, 1.436 * j + 0.331, 0.029, w, 0.036)
            m.wall(0x7297c1, -w * 0.5 + 0.071, 16.658, 0.045, 0.121, 33.37)
            m.wall(blueDark, 0, 33.475, 0.063, w, 0.173)
          }
          logo(m, 0, 30.718, 0.113, 5.198, white)
        })
      )
    }
    m.box(slate, 2.61, 12.813, 0.611, 6.875, 27.431, 1.945, 'd')
    m.box(0xbabdc2, 2.61, 12.762, 1.277, 6.858, 27.212, 1.253, 'bd')
    if (m.near) {
      tile(m, 0xb6babe, 2.61, 13.165, 1.933, 6.86, 26.339, 1.73)
      for (let j = 1; j < 20; j++) m.wall(0x90959b, 2.61, j * 1.334, 1.959, 6.798, 0.031)
    }
    for (let i = 0; i < retailers.length; i++) {
      const [name, panel, c] = retailers[i]
      const w = [5.1, 4.31, 4.82, 4.51, 3.6, 4.84, 4.64, 4.5, 4.67][i],
        y = 24.128 - i * 2.48
      if (panel) m.box(panel, 2.61, y, 2.034, w, 1.24, 0.164, 'b')
      if (m.near)
        ink(
          m,
          name,
          2.61,
          y,
          2.205,
          w * 0.924,
          name === 'ZARA' ? 1.163 : name === 'Laguna' ? 0.927 : 0.668,
          c,
          {
            lit: c !== black && i !== 6,
            space: name === 'ZARA' ? -0.041 : 0.03,
            font: name === 'ZARA' ? 'serif' : 'bold',
            stretch: true,
          }
        )
    }
    m.box(0x8c9399, 2.61, 0.35, 2.003, 6.819, 0.706, 0.208, 'bd')
    if (m.near)
      for (const u of [-3.26, -2.78, -2.3]) {
        m.drum(slate, u, 0.606, 0.667, 0.082, 1.573, 6)
        glow(m, cream, u, 1.312, 0.751, 0.117, 0.064)
      }
  })
}
// Swept nosing over the double-curved glass corner. Share each joint in plan
// so the soffit wraps continuously through the nine small facets of the arc.
function cornice(m, points, y) {
  const normals = points.slice(1).map(([x, z], i) => {
    const [x0, z0] = points[i],
      l = Math.hypot(x - x0, z - z0)
    return [(z0 - z) / l, (x - x0) / l]
  })
  const at = (i, [d, t]) => {
    const [x, z] = points[i],
      a = normals[Math.max(0, i - 1)],
      b = normals[Math.min(normals.length - 1, i)]
    const k = d / (1 + a[0] * b[0] + a[1] * b[1])
    return [x + k * (a[0] + b[0]), y + t, z + k * (a[1] + b[1])]
  }
  const profile = m.near
    ? [
        [0.036, -1.12],
        [1.123, -1.1],
        [1.878, -0.969],
        [2.514, -0.642],
        [2.931, -0.206],
        [3.117, 0.355],
        [3.17, 1.016],
        [-0.47, 1.016],
      ]
    : [
        [0.01, -1.109],
        [2.84, -0.581],
        [3.156, 1.016],
        [-0.47, 1.016],
      ]
  for (let i = 1; i < points.length; i++)
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1],
        b = profile[j]
      m.face(tint(metal, 0.804 + 0.039 * j), at(i - 1, a), at(i, a), at(i, b), at(i - 1, b))
      if (m.near && j > 2) {
        const dot = (k, q) => at(k, [q[0] + 0.025, q[1]])
        const p = dot(i - 1, a),
          r = dot(i, a)
        const n = Math.max(1, Math.round(Math.hypot(r[0] - p[0], r[2] - p[2]) / 2.12))
        for (let u = 0; u < n; u++) {
          const mix = (q, t) => dot(i - 1, q).map((v, k) => lerp(v, dot(i, q)[k], t / n))
          m.face(grey, mix(a, u), mix(a, u + 0.016), mix(b, u + 0.016), mix(b, u))
        }
      }
    }
}
function atrium(m, w, terrace) {
  sheet(m, darkGlass, 0, 8.91, 0.051, w, 18.154)
  if (!m.near) {
    for (let i = 1; i < 4; i++) m.wall(metal, 0, 4.05 * i, 0.136, w, 0.19)
    if (terrace) m.box(slate, 0, 4.125, 1.538, w, 0.318, 3.111, 'blrd')
    return
  }
  const n = Math.max(1, Math.round(w / 2.418)),
    dx = w / n
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n * 0.5) * dx
    for (let f = 0; f < 6; f++)
      sheet(m, m.shade(skyGlass, 0.068), x, f * 2.82 + 1.571, 0.104, dx - 0.058, 2.716)
    m.box(0x8ea4ae, x - dx * 0.5, 8.426, 0.167, 0.103, 17.275, 0.178, 'btd')
    m.wall(0xc9dde3, x - dx * 0.5 - 0.025, 8.426, 0.261, 0.033, 17.275)
  }
  for (let i = 1; i <= 8; i++) {
    m.wall(i % 2 ? slate : nickel, 0, i * 2.088, 0.197, w, i % 2 ? 0.072 : 0.191)
    if (i % 2 === 0) glow(m, 0x9b9991, 0, i * 2.088 + 0.132, 0.219, w * 0.983, 0.03)
  }
  if (!terrace) return
  // Enclosed cafe following the radius, with a shallow perimeter canopy,
  // dark base, sun blinds and table lights visible through the outer panels.
  const leaf = Math.max(1, Math.round(w / 2.831))
  m.box(0x686b70, 0, 4.192, 1.699, w, 0.349, 3.553, 'blrd')
  m.wall(pale, 0, 4.251, 3.512, w, 0.107)
  m.wall(black, 0, 3.912, 3.451, w, 0.215)
  for (let i = 0; i < leaf; i++) {
    const d = w / leaf,
      u = (i + 0.5 - leaf / 2) * d
    m.box(slate, u - d * 0.5, 1.859, 3.146, 0.16, 4.448, 0.223, 'bd')
    sheet(m, 0x343c3d, u, 1.947, 3.136, d - 0.114, 3.67)
    m.wall(slate, u, 1.164, 3.236, d, 0.093)
    const shade = m.random()
    if (shade < 0.375) {
      const len = 1.235 + shade * 3
      m.wall(0xc9c0a4, u, 3.614 - len * 0.5, 3.228, d - 0.119, len)
      m.wall(0x605952, u, 3.61 - len, 3.243, d - 0.119, 0.072)
    } else {
      m.wall(0x291e19, u, 2.941, 3.195, 0.054, 1.4)
      m.wall(0x80543b, u, 2.365, 3.217, 0.419, 0.327)
      glow(m, cream, u, 2.241, 3.23, 0.347, 0.108)
      m.wall(0x655046, u, 0.852, 3.214, d * 0.57, 0.103)
    }
    m.wall(0x3e4443, u, 0.183, 3.209, d, 0.673)
  }
}
function entrance(m, w) {
  const l = w / 2
  atrium(m, w, false)
  m.box(shell, -l + 3.874, 9.341, 0.262, 7.952, 20.47, 1.042, 'bd')
  sheet(m, skyGlass, -l + 3.874, 7.192, 0.854, 5.901, 14.363)
  for (let i = 0; i < 3; i++) m.wall(pale, -l + 2.41 + i * 1.468, 7.214, 0.916, 0.097, 14.417)
  m.box(black, -l + 3.893, 19.438, 2.521, 8.575, 6.257, 4.431, 'b')
  sheet(m, 0x22303f, -l + 3.893, 19.438, 4.788, 8.271, 5.965)
  logo(m, -l + 3.893, 19.455, 4.842, 5.711, 0xe2ccc0)
  const x = 3.864
  m.box(metal, x, 4.995, 2.359, 10.231, 0.217, 4.455, 'b')
  m.box(white, x, 5.041, 4.572, 10.297, 0.305, 0.131, 'b')
  m.box(white, x, 1.629, 0.55, 8.247, 3.949, 1.097, 'bd')
  for (let i = -2; i <= 2; i++) {
    const u = x + i * 1.574
    sheet(m, i ? darkGlass : 0x2a343c, u, 1.479, 1.119, 1.451, 2.959)
    if (m.near) {
      m.wall(white, u, 1.507, 1.18, 0.051, 2.952)
      m.wall(nickel, u, 1.288, 1.183, 1.382, 0.088)
      glow(m, cream, u, 2.858, 1.191, 1.367, 0.119)
    }
  }
  if (!m.near) return
  for (let i = 1; i <= 8; i++) m.wall(pale, -l + 3.874, i * 1.716, 0.941, 5.95, 0.061)
  for (const s of [-1, 1]) {
    m.drum(metal, x + 4.665 * s, 2.31, 3.607, 0.082, 5.548, 8)
    m.rod(slate, [x + 4.272 * s, 6.939, 0], [x + 4.272 * s, 5.087, 4.394], 0.055, 6)
  }
  for (let i = -4; i <= 4; i++) {
    m.rod(slate, [x + i * 1.127, 4.855, 4.454], [x + i * 1.127, 4.842, 0.17], 0.056, 5)
    m.lit(() => m.box(cream, x + i * 1.12, 4.805, 3.99, 0.84, 0.074, 0.321))
  }
}

// Original artwork for the four backlit ad frames along the tram tracks.
// Overlaid blocks, a cinema clapperboard and a scarf use vector geometry.
function advertising(m, x, y, w, h, ad) {
  const [name, colour, inkCol] = [
    ['Laguna', 0x97302a, white],
    ['ZARA', 0xd0af8e, 0x271d20],
    ['CINEPLEXX', 0x3a233c, white],
    ['KOTON', 0xa49c93, 0x281a1c],
    ['BENU', 0x1a7767, white],
    ['McDonald’s', 0x534336, 0xffc635],
    ['Deichmann', 0x126352, white],
  ][ad]
  m.at(x, y, 0.37, 0, () => {
    m.box(0x585b5c, 0, 0, 0, w, h, 0.66, 'b')
    m.wall(offWhite, 0, 0, 0.367, w - 0.12, h - 0.13)
    glow(m, tint(colour, 0.883), 0, 0, 0.401, w - 0.36, h - 0.33)
    if (!m.near) return
    const frame = (c, x, y, z, w0, h0) => glow(m, c, x * w, y * h, z, w0 * w, h0 * h)
    if (ad === 2) {
      frame(0x191922, -0.241, 0.009, 0.442, 0.237, 0.321)
      for (let i = 0; i < 5; i++) {
        const u = (i - 2) * 0.043 - 0.25
        m.lit(() =>
          m.face(
            white,
            [u * w, 0.11 * h, 0.486],
            [(u + 0.028) * w, 0.11 * h, 0.486],
            [(u + 0.044) * w, 0.181 * h, 0.486],
            [(u + 0.014) * w, 0.181 * h, 0.486]
          )
        )
      }
      frame(0xa6a1ad, -0.241, -0.017, 0.459, 0.203, 0.014)
      frame(0x77717a, -0.241, -0.071, 0.459, 0.203, 0.011)
    } else if (ad === 0) {
      for (let j = 0; j < 4; j++) {
        const qty = j % 2 ? 1 : -1
        frame(j % 2 ? 0xb5a587 : 0xd1c3ac, -0.237 + 0.018 * qty, -0.21 + 0.115 * j, 0.481, 0.22, 0.102)
        frame(j % 2 ? 0x865039 : 0x33373d, -0.237 + 0.018 * qty, -0.208 + 0.115 * j, 0.499, 0.172, 0.041)
      }
    } else if (ad === 4) {
      frame(white, -0.235, -0.014, 0.459, 0.286, 0.111)
      frame(white, -0.235, -0.015, 0.469, 0.13, 0.249)
      frame(0x92dcaa, -0.235, -0.015, 0.494, 0.197, 0.052)
      frame(0x92dcaa, -0.235, -0.015, 0.509, 0.059, 0.173)
    } else if (ad !== 5) {
      const k = ad % 2 === 0 ? 0.174 : 0.232
      const point = (a, b) => [w * (-0.238 + a * k), h * b, 0.46]
      m.lit(() => {
        const fabric = ad === 6 ? 0x9cc3a5 : 0x39353a
        m.face(fabric, point(-0.39, -0.314), point(0.469, -0.315), point(0.284, 0.138), point(-0.237, 0.136))
        m.face(fabric, point(0.22, 0.101), point(0.631, -0.216), point(0.764, -0.163), point(0.174, 0.252))
        m.face(fabric, point(-0.42, -0.204), point(-0.194, 0.081), point(-0.145, 0.255), point(-0.565, -0.143))
        m.face(fabric, point(-0.26, 0.128), point(0.284, 0.127), point(0.156, 0.263), point(-0.132, 0.263))
        m.face(0xa69683, point(-0.215, 0.183), point(0.024, 0.01), point(0.063, 0.19), point(-0.131, 0.257))
      })
      frame(0x85776c, -0.238, -0.023, 0.475, 0.013, 0.483)
    }
    const landscape = w > h * 1.2
    ink(
      m,
      name,
      ad === 5 ? 0 : w * 0.141,
      landscape ? 0.074 * h : 0.317 * h,
      0.544,
      ad === 5 ? w * 0.825 : w * 0.514,
      Math.min(w * 0.096, landscape ? h * 0.199 : h * 0.089),
      inkCol,
      { font: ad === 1 ? 'serif' : 'bold', stretch: true, space: 0.031 }
    )
    if (landscape && ad !== 5)
      ink(m, 'DELTA CITY', w * 0.141, -h * 0.154, 0.538, w * 0.279, h * 0.052, inkCol, { space: 0.197 })
    for (const s of [-1, 1]) m.wall(0x51555a, s * (w / 2 - 0.11), 0, 0.461, 0.049, h - 0.111)
  })
}
function brochure(m, w) {
  const l = -w / 2
  // Two stepped parapets. The high floor is a long blue clerestory.
  m.wall(0x877563, 0, 7.17, 0.038, w, 15.885)
  if (m.near) tile(m, shell, 0, 7.038, 0.084, w, 15.681, 2.85)
  else m.wall(shell, 0, 7.038, 0.084, w, 15.681)
  m.box(0xb7aaa0, 0, 0.584, 0.185, w, 1.63, 0.318, 'blrd')
  m.box(metal, 0, 14.819, 0.277, w, 0.391, 0.618, 'blr')
  m.box(0x7d8188, 0, 17.728, 0.196, w, 0.317, 0.746, 'blr')
  sheet(m, skyGlass, 0, 16.257, 0.156, w, 2.649)
  if (m.near) {
    for (let i = 1; i < 13; i++) m.wall(0xa79884, 0, 1.101 * i, 0.109, w, 0.043)
    for (let i = 1; i < 53; i++) m.wall(metal, l + (i * w) / 53, 16.241, 0.216, 0.074, 2.6)
  }
  for (const [a, q, b, h] of [
    [15.4, 3, 24.1, 8.2],
    [38.08, 1, 8.8, 11.44],
    [56.4, 0, 17.713, 7.68],
    [78.1, 2, 20.832, 8.3],
    [98.84, 4, 8.93, 12.97],
  ]) {
    advertising(m, l + a, q === 4 ? 9.768 : 9.03, b, h, q)
  }
  for (const a of [31.14, 66.388, 91.641]) {
    m.box(0xbfb29d, l + a, 8.89, 0.232, 1.512, 12.007, 0.719, 'b')
    if (m.near) glow(m, cream, l + a, 14.585, 0.639, 1.254, 0.08)
  }
  if (m.near) {
    for (let j = 0; j < 5; j++) {
      const x = l + 6.5 + j * 22
      m.wall(grey, x, 1.252, 0.374, 1.12, 2.522)
      m.wall(0x44444a, x, 1.203, 0.406, 0.915, 2.437)
      glow(m, 0x94b488, x, 2.606, 0.453, 0.451, 0.241)
    }
  }
}
function eastWall(m, b) {
  // The silver blade is canted outward at the top, beyond the cladding.
  edge(m, b, 9, w => {
    const a = w * 0.5
    const p = (x, y) => [x + 0.113 * y, y, 0.056 + 0.106 * y]
    m.face(0xbec0bc, p(-a, -0.69), p(a, -0.69), p(a, 18.53), p(-a, 18.53))
    if (m.near) {
      for (let i = 1; i < 13; i++)
        m.face(0xa2a5a4, p(-a, i * 1.49), p(a, i * 1.49), p(a, i * 1.49 + 0.042), p(-a, i * 1.49 + 0.042))
      for (let i = 1; i < 9; i++) {
        const l = (i * w) / 9 - a
        m.face(grey, p(l, -0.3), p(l + 0.029, -0.3), p(l + 0.029, 18.51), p(l, 18.51))
      }
    }
    // Rotate the badge with the sloping panel to keep the relief consistent.
    const badge = m.buckets.map(bucket => bucket.length)
    logo(m, 0.31, 9.362, 0.149, 11.93, 0xc12842)
    const cx = m.c,
      s = m.s
    m.buckets.forEach((bucket, k) => {
      for (const tri of bucket.slice(badge[k]))
        for (let n = 1; n <= 3; n++) {
          const y = tri[n][1]
          tri[n][0] += y * (0.113 * cx - 0.106 * s)
          tri[n][2] += y * (0.113 * s + 0.106 * cx)
        }
    })
  })
  // The narrow edge carrying the cinema logos follows the step in the
  // footprint. Continue the end panel through the step without crossing
  // the external parking lane that turns behind the service deck.
  edge(m, b, 8, w => {
    const v = (x, y) => [x - 0.113 * y, y, 0.11 + 0.115 * y]
    m.face(0xc4c7c6, v(-w * 0.5, -0.59), v(w * 0.56, -0.59), v(w * 0.56, 18.49), v(-w * 0.5, 18.49))
    const labels = [
      ['H&M', red],
      ['CINEPLEXX', red],
      ['BENU', blue],
      ['SEPHORA', black],
      ['Dexy Co', red],
    ]
    for (let i = 0; i < labels.length; i++) {
      const [name, c] = labels[i],
        y = 15.875 - i * 2.645
      nameplate(m, name, -0.098 * y, y, 0.346 + 0.115 * y, w * 0.874, i ? 1.682 : 2.11, offWhite, c, {
        slant: i === 1 ? 0.22 : 0,
        lit: i !== 3,
      })
    }
    const a = v(w * 0.56, -0.59),
      b0 = v(w * 0.56, 18.49)
    m.face(slate, a, b0, [w * 0.54, 18.49, -2.57], [w * 0.54, -0.59, -2.57])
  })
  edge(m, b, 6, w => {
    m.wall(shell, 0, 7.372, 0.138, w, 15.632)
    if (m.near) for (let i = 1; i <= 13; i++) m.wall(0xa49280, 0, i * 1.037, 0.158, w, 0.031)
    advertising(m, -0.777, 8.881, 10.645, 8.461, 1)
    nameplate(m, 'MAXI', -4.691, 14.002, 0.385, 4.698, 1.504, red, white)
  })
}
function westWall(m, w) {
  m.wall(sand, 0, 8.33, 0.04, w, 18.01)
  sheet(m, darkGlass, 0, 16.22, 0.102, w, 2.512)
  m.box(nickel, 0, 17.836, 0.183, w, 0.417, 0.625, 'bl')
  m.box(metal, 0, 14.865, 0.131, w, 0.31, 0.523, 'bl')
  if (m.near) {
    for (let i = 1; i < 43; i++) m.wall(0xaf9e88, -w * 0.5 + (i * w) / 43, 7.289, 0.086, 0.037, 14.612)
    for (let j = 1; j <= 11; j++) m.wall(0xb5a592, 0, j * 1.221, 0.085, w, 0.037)
  }
  for (let i = 0; i < 4; i++) {
    const l = -w * 0.5 + 14 + i * 20.2
    advertising(m, l, 9.761, i % 2 ? 10.64 : 17.28, 8.14, [0, 6, 1, 3][i])
  }
  const x = w * 0.5 - 11.41
  ink(m, 'McDonald’s', x, 11.38, 0.22, 16.72, 1.984, 0x99422c, { far: true, space: 0.024 })
  for (let i = 0; i < 5; i++) {
    const u = x + (i - 2) * 3.796
    sheet(m, 0x3b4b55, u, 2.416, 0.127, 3.54, 5.185)
    m.wall(nickel, u, 3.716, 0.208, 3.622, 0.081)
    if (m.near) glow(m, cream, u, 4.459, 0.214, 3.242, 0.073)
  }
  m.box(slate, x, 5.09, 0.87, 20.56, 0.305, 2.068, 'b')
}
function garage(m, w) {
  m.box(0x746f68, 0, 7.245, 0, w, 15.937, 0.203, 'bd')
  for (let i = 0; i < 5; i++) {
    const y = 0.644 + 2.967 * i
    m.wall(0x363d3f, 0, y + 1.33, 0.145, w, 1.661)
    m.box(0xaaa496, 0, y, 0.181, w, 0.978, 0.543, 'blr')
    if (m.near) {
      for (let j = 0; j < Math.floor(w / 7.96); j++)
        glow(m, 0xbfae91, -w * 0.5 + 4.06 + j * 7.96, y + 2.015, 0.212, 1.984, 0.057)
      m.wall(0x5e6467, 0, y + 1.239, 0.188, w, 0.082)
    }
  }
  for (let i = 1; i < Math.round(w / 7.96); i++)
    m.box(0xa09a91, (i / Math.round(w / 7.96) - 0.5) * w, 7.192, 0.214, 0.611, 16.001, 0.611, 'bd')
  m.box(metal, 0, 15.278, 0.111, w, 0.511, 0.605, 'b')
}
function roof(m) {
  // The glass pyramidal skylight and high cinema volume show over the west curve.
  m.at(-4378.12, 0, 537.874, 0.062, () => {
    m.box(0xb9bfbe, 0, 16.148, 0, 48.21, 2.342, 43.74, 'd')
    m.box(slate, 0, 17.315, 0, 22.643, 0.421, 22.643, 'd')
    for (let j = 0; j < 4; j++)
      m.at(0, 17.406, 0, (j * pi) / 2, () => {
        m.reflect(() => m.tri(skyGlass, [-11, 0, 11], [11, 0, 11], [0, 7.213, 0]))
        if (m.near) for (let i = -5; i < 5; i++) m.rod(metal, [i * 2.2, 0, 11.09], [0, 7.282, 0], 0.052, 4)
      })
  })
  m.at(-4394.47, 0, 478.684, 0.065, () => {
    m.box(0xbfc0bb, 0, 18.278, 0, 48.997, 6.458, 51.152, 'd')
    m.box(metal, 0, 21.571, 0, 49.444, 0.26, 51.473, 'd')
    if (m.near) {
      for (let k = -5; k < 6; k++) m.wall(0x999da1, k * 4.124, 18.412, 25.612, 0.086, 6.117)
      for (let k = 0; k < 4; k++) boxPlant(m, k * 8.541 - 15, 21.655, -4, 6.85, 4.16)
    }
  })
  m.at(-4306, 0, 545, 0.058, () => {
    m.box(0xb1aca4, 0, 16.334, 0, 119.101, 2.437, 29.694, 'd')
    for (let i = 0; i < 5; i++) boxPlant(m, (i - 2) * 19.41, 17.487, -3.011, 6.628, 3.113)
  })
}
export default function delta(m) {
  around(m, -4321, 513, () => {
    const b = footprint(m, 94659322)
    m.dressed(() => m.plan(shell, b.p, b.lo - 0.841, 15.182, 0x767976), 9)
    edge(m, b, 26, w => westWall(m, w))
    for (let i = 17; i < 26; i++) edge(m, b, i, w => atrium(m, w, true))
    for (const i of [16, 14]) edge(m, b, i, w => atrium(m, w, false))
    edge(m, b, 15, w => entrance(m, w))
    cornice(m, [[b.p[15][0] + 1.92, b.p[15][1] + 0.103], ...b.p.slice(17), b.p[0]].reverse(), 18.047)
    tower(m)
    edge(m, b, 11, w => brochure(m, w))
    eastWall(m, b)
    edge(m, b, 5, w => garage(m, w))
    edge(m, b, 0, w => garage(m, w))
    for (const i of [1, 2, 3, 4, 7, 10, 12, 13]) edge(m, b, i, w => m.wall(nickel, 0, 7.198, 0.045, w, 15.912))
    roof(m)
    if (m.near) {
      // Small terrace lamps and planting are between the entrance and the
      // taxi access, outside both public carriageways and mapped turn lanes.
      for (const [x, z] of [
        [-4408, 575],
        [-4382, 578],
        [-4370, 580],
        [-4422, 554],
      ])
        lamp(m, x, z)
      m.at(-4401, 0, 574.628, clockAngle, () => {
        for (const x of [-3.512, 1.388, 6.28]) planter(m, x, 0, 4.541, 0.928)
      })
      for (const x of [-4344, -4326, -4305, -4284, -4260]) {
        const z = 568.481 + (x + 4362) * 0.053
        planter(m, x, z, 3.77, 0.95)
      }
    }
  })
}
