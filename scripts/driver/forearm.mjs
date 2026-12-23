// Bake a pair of original skin maps in forearm coordinates. Each tile
// wraps at the underside of the arm. Surface relief comes from the wrist
// mesh and the common vehicle texture array. No runtime image processing.
import sharp from 'sharp'
import { statSync } from 'node:fs'

const w = 1024,
  h = 1536
const { PI, sin, cos, max, min, sqrt, exp, floor, abs } = Math
const clamp = (u, a = 0, b = 1) => min(b, max(a, u))
const mix = (x, y, t) => x + (y - x) * t
const hermite = x => x * x * (3 - 2 * x)
const smooth = (x, a, b) => hermite(clamp((x - a) / (b - a)))
const bell = (x, r) => exp(-(x * x) / (r * r))
let seed = 0x15142e
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
function noise(n) {
  const m = floor(n * 1.5)
  const grid = Float32Array.from({ length: n * (m + 2) }, () => rand() - 0.5)
  return (u, v) => {
    const x = u * n,
      y = v * m,
      i = floor(x),
      j = floor(y),
      s = hermite(x - i),
      t = hermite(y - j)
    const k = i + n * j,
      l = k + 1 - (i === n - 1 ? n : 0)
    return mix(mix(grid[k], grid[l], s), mix(grid[k + n], grid[l + n], s), t)
  }
}
function paint(sign) {
  const d = new Float32Array(w * h * 3)
  const [blotch, warm, grain, fine, pores] = [8, 17, 56, 136, 325].map(noise)
  const outside = (u, t) =>
    0.5 + 0.5 * cos(u * PI * 2 - (sign < 0 ? 0.32 : 0.68) * 2 * PI - 0.47 * sin(t * 5) * sign)
  const section = y => (y < 0.685 ? 2 - y / 0.685 : ((0.685 - y) / 0.315) * 1.09 + 1)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h,
        t = section(v),
        k = (y * w + x) * 3
      const b = blotch(u, v),
        m = warm(u, v),
        g = grain(u, v),
        f = fine(u, v),
        r = pores(u, v)
      const a = outside(u, t),
        pressure = bell(t - 0.98, 0.044) * (0.5 + 0.5 * cos(2 * PI * (u - 0.48)))
      const value = 247.4 + 5 * b + 7 * g + 8 * f + 14 * r + 9 * (rand() - 0.5) - 12 * pressure
      const colour = 9 * m - 4 * b + 7 * g + 8 * pressure + 5 * a + 5 * bell(t - 1, 0.06)
      d[k] = value + 0.22 * colour
      d[k + 1] = value - colour * 0.64
      d[k + 2] = value - 0.56 * colour + 4 * b
    }
  function dab(cx, cy, rx, ry, alpha, ink) {
    for (let y = max(0, floor(cy - ry)); y <= min(h - 1, cy + ry); y++)
      for (let x = floor(cx - rx); x <= cx + rx; x++) {
        const q = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2
        if (q <= 0) continue
        const k = 3 * (y * w + ((x + w) % w))
        const a = alpha * hermite(q)
        d[k] = mix(d[k], ink[0], a)
        d[k + 1] = mix(d[k + 1], ink[1], a)
        d[k + 2] = mix(d[k + 2], ink[2], a)
      }
  }
  const freckle = [90, 49, 40],
    root = [107, 68, 58],
    shaft = [29, 18, 16],
    edge = [255, 239, 225],
    vein = [136, 221, 227]
  // Discontinuous, slightly branching veins below the skin. Vary the
  // intensity down each line. They fade into the wrist and elbow.
  for (let a = 0; a < 4; a++) {
    const phase = rand() * 18,
      q = rand() * 7
    let pos = (a * 0.117 + 0.24 + rand() * 0.065) * w
    for (let j = 0; j < 355; j++) {
      const t = j / 355
      const y = mix(19, 935, t)
      const x = pos + 23 * sin(phase + t * 5) + 10.5 * sin(q + t * 13) + 2.8 * sin(t * 45) + t * (a - 2) * 50
      const strength = 0.022 * sin(t * PI) ** 0.66 * (1 + 0.54 * sin(18 * t + phase))
      dab(x, y, 15 + 3 * cos(t * 6), 12, strength, vein)
      dab(x - 2, y, 5.6, 7, strength * 0.87, vein)
      if (t > 0.34 && t < 0.7) dab(x + sign * (t - 0.34) * 148, y, 7, 8, 0.009 * bell(t - 0.52, 0.13), vein)
    }
  }
  // Pigment is clustered in sun-exposed areas. Most follicles are
  // sub-pixel in the cockpit. A few larger marks survive the mip levels.
  for (let n = 0; n < 9700; n++) {
    const x = rand() * w,
      y = rand() * h
    const t = section(y / h),
      sun = outside(x / w, t)
    const size = 0.66 + rand() ** 3 * 2.7 + rand() ** 133 * 5
    const tone = (0.025 + 0.372 * rand() ** 4) * (0.2 + 0.71 * sun) * smooth(2 - t, 0.002, 0.045)
    dab(x, y, size * 1.68, size * 1.42, tone * 0.28, root)
    dab(x, y, size, size * (0.66 + rand() * 0.39), tone, freckle)
    if (size > 4) dab(x + 0.27 * size, y - 0.26 * size, size * 0.43, size * 0.56, tone * 0.55, freckle)
  }
  // Compression lines at the inside elbow and wrist.
  for (const [where, breadth] of [
    [0.986, 0.28],
    [1.924, 0.16],
    [1.947, 0.19],
    [1.982, 0.22],
  ]) {
    const mid = where < 1 ? 0.49 : sign < 0 ? 0.762 : 0.24
    const base = where < 1 ? 0.685 + (0.315 * (1 - where)) / 1.09 : (2 - where) * 0.685
    for (let j = -180; j <= 180; j++) {
      const q = j / 180,
        x = (mid + 0.5 * breadth * q) * w
      const y = base * h + 3.4 * sin(q * 4 + 2) + 1.16 * cos(q * 12 + 4) + sin(q * 64) * 0.4 + q * 8
      dab(x, y, 1.7, 1.9, 0.15 * (1 - q * q), freckle)
      dab(x, y + 2.1, 1.6, 1.5, 0.47 * (1 - q * q), edge)
    }
  }
  // Curved fibres follow a slowly changing field. Each has a darker
  // follicle, a soft offset shadow, a thick base and a tapering tip.
  for (let i = 0; i < 11700; i++) {
    const u = rand(),
      v = rand(),
      t = section(v),
      outer = outside(u, t)
    const exposure = clamp(0.06 + 0.94 * outer ** 1.23)
    const coverage = smooth(t, 0.61, 1.2) * (1 - smooth(t, 1.76, 1.966))
    if (rand() > (0.14 + 0.86 * coverage) * (0.21 + 0.79 * exposure)) continue
    const x = u * w,
      y = v * h
    const flow = 0.544 * sin(u * PI * 4 + 0.6 * t + sign) + 0.159 * sin(t * 10 + u * 26) - 0.192 * sign
    const angle = flow + (rand() + rand() - 1) * 0.56 + rand() ** 8 * sign * 0.43
    const curl = (rand() - 0.5) * 1.02 + 0.12 * sin(23 * u + t * 7)
    const length = (25 + rand() * 52) * (0.34 + 0.66 * coverage) * (0.47 + 0.53 * exposure)
    const width = 0.41 + rand() * 0.342
    const pigment = (0.17 + rand() * 0.28) * (0.37 + 0.63 * exposure) * (0.4 + 0.6 * coverage)
    dab(x, y, width * 2.3, width * 2.3, pigment * 0.33, root)
    let px = x,
      py = y
    for (let j = 0; j < length; j++) {
      const f = j / length
      const a = angle + curl * f + 0.118 * sin(f * 5 + 23 * u)
      const rad = width * (1 - 0.43 * f * f)
      const opacity = pigment * (1 - smooth(f, 0.68, 1))
      dab(px + 0.63, py + 0.96, rad + 1.13, rad + 0.95, 0.058 * opacity, freckle)
      dab(px, py, rad + 0.25, rad + 0.25, 0.81 * opacity, shaft)
      px += 0.76 * sin(a)
      py -= 0.76 * cos(a)
    }
  }
  // Match the hand albedo and avoid an accidental cuff at the shared loop.
  const bytes = Buffer.alloc(d.length)
  for (let k = 0; k < d.length; k++) {
    const fade = smooth(floor(k / (3 * w)), 0, 42)
    bytes[k] = clamp(Math.round(mix(255, d[k], fade)), 0, 255)
  }
  return bytes
}
// The hand tile is parameterised in millimetres on the open-hand pose.
// Preserve shading across all six morphs, including the fully closed fist.
function backOfHand(sign) {
  const d = Buffer.alloc(w * 512 * 3, 255)
  const [blush, grain, spots, pores] = [8, 24, 54, 208].map(noise)
  const speck = [83, 46, 33],
    light = [255, 255, 250],
    vein = [126, 215, 214],
    red = [176, 89, 61]
  const location = (z, y) => [5 * (100 - z), 3.36 * (90 - y)]
  function mark(x, y, s, t, a, ink) {
    for (let j = max(0, floor(y - t)); j <= min(511, y + t); j++)
      for (let i = max(0, floor(x - s)); i <= min(w - 1, x + s); i++) {
        const q = 1 - ((i - x) / s) ** 2 - ((j - y) / t) ** 2
        if (q <= 0) continue
        const k = 3 * (j * w + i)
        for (let c = 0; c < 3; c++) d[k + c] = Math.round(mix(d[k + c], ink[c], hermite(q) * a))
      }
  }
  for (let j = 0; j < 512; j++)
    for (let i = 0; i < w; i++) {
      const u = i / w,
        v = j / 512,
        k = 3 * (j * w + i),
        z = 100 - i / 5,
        y = 90 - j / 3.36
      const b = blush(u, v),
        f = grain(u, v),
        s = spots(u, v),
        p = pores(u, v)
      const fleck = 10 * f + 11 * s + 15 * p + 16 * (rand() - 0.5)
      const warm = 11 * b + 8 * s + 6 * bell(z - 12, 12) + 4 * bell(y - 26, 21)
      const base = 249 + fleck
      d[k] = clamp(base + 0.25 * warm, 0, 255)
      d[k + 1] = clamp(base - warm * 0.68, 0, 255)
      d[k + 2] = clamp(base - warm * 0.76 + 3 * b, 0, 255)
    }
  // A few fine tributaries wind between the extensor tendons.
  for (const [i, dir] of [
    [0, 1],
    [1, -1],
    [2, -1],
  ]) {
    const phase = rand() * 8
    for (let j = 0; j < 124; j++) {
      const t = j / 124,
        z = 87 - t * 73
      const y =
        mix(-19 + i * 6, -23 + i * 21, t) +
        dir * 3 * sin(phase + t * 4.1) +
        1.64 * sin(phase + 12 * t) +
        0.49 * sin(t * 32)
      const [px, py] = location(z, y)
      const tone = 0.039 * bell(t - 0.54, 0.36) * (0.72 + 0.31 * sin(phase + 12 * t))
      mark(px, py, 11, 10, tone, vein)
      mark(px, py, 5, 4.1, tone, vein)
      mark(px, py - 3, 4, 3.1, 0.14, light)
    }
  }
  for (let n = 0; n < 3300; n++) {
    const [px, py] = location(90 - 172 * rand(), rand() * 140 - 54)
    const r = 0.57 + rand() ** 3 * 2 + rand() ** 60 * 3.5
    mark(px, py, r * 1.21, r, 0.12 + rand() ** 3 * 0.26, speck)
  }
  // Shorter, much finer hair past the watch. Leave the fingertips clear.
  for (let n = 0; n < 1230; n++) {
    const z = 91 - rand() * 108,
      y = -54 + rand() * 104
    const amount = clamp(0.74 + 0.35 * sin(y * 0.093) - 0.6 * (y / 60) ** 2) * smooth(z, -18, 51)
    if (rand() > amount) continue
    let [px, py] = location(z, y)
    const a = 0.33 * sin(z * 0.075 + y * 0.056 + sign) + 0.12 * sign + (rand() - 0.5) * 0.61
    const curl = 0.47 * sin(y * 0.22) + (rand() - 0.5) * 0.5
    const length = (14 + rand() * 35) * amount
    for (let i = 0; i < length; i++) {
      const t = i / length,
        ang = a + curl * t
      mark(px, py, 1.05, 0.83, 0.235 * amount * (1 - smooth(t, 0.47, 1)), speck)
      px += 0.79 * cos(ang)
      py += 0.52 * sin(ang)
    }
  }
  // Slightly irregular transverse skin folds at the first two finger
  // joints. Smooth, arced bands avoid hard rings around the fingers.
  for (const [y, z, bend] of [
    [-35, -14, 1],
    [-37, -32, 0],
    [-13, -25, 1],
    [-14, -51, 0],
    [12, -28, 1],
    [16, -55, 0],
    [39, -24, 1],
    [43, -51, 0],
  ]) {
    for (const [off, amount] of [
      [0, 0.19],
      [1.52, 0.11],
      [-1.24, 0.088],
    ]) {
      const phase = rand() * PI * 2
      for (let j = -25; j <= 25; j++) {
        const t = j / 25,
          fade = (1 - t * t) ** 1.24
        const [x, v] = location(
          z + off + 0.74 * t * t + 0.31 * sin(t * 3 + phase) + 0.091 * cos(t * 15 + phase),
          y + t * (bend ? 8.7 : 7)
        )
        mark(x + 1.64, v, 1.67, 1.36, fade * 0.38, light)
        mark(x, v, 2.14, 1.58, amount * fade, red)
      }
    }
  }
  for (let i = 0; i < 100; i++)
    for (let j = 0; j < 512; j++) {
      const alpha = smooth(i, 34, 97)
      for (let c = 0; c < 3; c++) {
        const k = 3 * (j * w + i) + c
        d[k] = mix(255, d[k], alpha)
      }
    }
  return d
}
const out = 'public/yugo/forearms.webp',
  buffer = Buffer.alloc(2 * w * (h + 512) * 3)
for (const sign of [-1, 1]) {
  const map = paint(sign)
  const hand = backOfHand(sign)
  for (const [image, start, count] of [
    [map, 0, h],
    [hand, h, 512],
  ])
    for (let y = 0; y < count; y++)
      image.copy(buffer, (2 * (start + y) + (sign > 0 ? 1 : 0)) * w * 3, y * w * 3, (y + 1) * w * 3)
}
await sharp(buffer, { raw: { width: w * 2, height: h + 512, channels: 3 } })
  .webp({ quality: 90, effort: 6, smartSubsample: true })
  .toFile(out)
console.log(out, statSync(out).size, 'bytes')
