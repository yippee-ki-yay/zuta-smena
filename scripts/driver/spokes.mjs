/** Swept wheel spokes, millimetres. Run from repo root with node --import tsx.
 * node --import tsx scripts/driver/spokes.mjs .cache/wrist/fit/driver/frames.json --tips --mm=2 --strict
 * Records should include frame.angle (signed column radians), or use the original -18.3*frame.steer.
 * Positive depth = skin vertex inside the spoke's YZ cross section. Excludes rim and hub.
 * Add --tips to include the moulded flare at the outer rim. --mm=2 controls soft pad tolerance.
 * Use --strict for exit 1 on hits. --tests=lock,horn-turn selects tests. --all includes clean rows.
 * This is an interpolated profile check, not an exact distance to the triangulated surface.
 */
import * as T from 'three'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const { min, max, abs } = Math
const radius = process.argv.includes('--tips') ? 186 : 157
// scripts/yugo.py steering.grid() row x, centre y, upper/lower widths and axial centre.
const rows = [
  [44, 0, 34, 41, 4],
  [63, -11, 30, 30, 2],
  [77, -26, 27, 25, 1],
  [116, -53, 26, 27, 1],
  [132, -61, 29, 31, 2],
  [142, -68, 40, 40, 1],
  [146, -73, 46, 43, -1],
]
const profile = [
  [-1, -9],
  [-1, 5],
  [-0.97, 13],
  [-0.88, 17],
  [0, 19],
  [0.88, 17],
  [0.97, 13],
  [1, 6],
  [1, -9],
  [0.87, -16],
  [-0.87, -16],
]
const table = Array.from({ length: 841 }, (_, i) => {
  const x = 62 + i * 0.1,
    k = rows.findIndex((r) => x <= r[0]),
    l = rows[k - 1],
    r = rows[k],
    u = (x - l[0]) / (r[0] - l[0])
  const [, y, t, w, z] = r.map((v, i) => l[i] * (1 - u) + v * u)
  const yz = profile.map(([j, d]) => [y + j * (j > 0 ? t : w), z + d])
  return yz.map(([a, b], i) => {
    const [p, q] = yz[(i + 1) % yz.length],
      k = 1 / Math.hypot(p - a, q - b)
    return [a, b, (q - b) * k, (a - p) * k]
  })
})
export function depth(x, y, z) {
  x = abs(x)
  if (x <= 62 || x >= 146 || y < -117 || y > 35 || z < -17 || z > 25 || x * x + y * y > radius * radius)
    return 0
  let low = min(x - 62, 146 - x)
  for (const line of table[Math.round((x - 62) * 10)]) {
    low = min(low, (y - line[0]) * line[2] + (z - line[1]) * line[3])
    if (low <= 0) return 0
  }
  return low
}
export async function model(root = '.', raw = root) {
  const { decodeHandModel } = await import(path.resolve(root, 'src/driver/anatomy.ts'))
  return new T.Mesh(decodeHandModel(fs.readFileSync(path.resolve(raw, 'public/yugo/hands.yg'))))
}
const rake = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.488)
const centre = new T.Vector3(-0.344, 0.735, -0.299),
  z = new T.Vector3(0, 0, 1),
  p = new T.Vector3()
export function inspect(mesh, frames, side, tolerance = 2) {
  const indices = Array.from(new Set(mesh.geometry.index.array))
  let hits = 0,
    deepest = 0,
    peak = 0,
    when = 0,
    vertex = -1
  const spin = new T.Quaternion()
  for (const f of frames) {
    const a = f.pose[side]
    if (f[side].length !== mesh.geometry.morphAttributes.position.length)
      throw new Error(
        'Recording and hand model pose counts differ. Select the matching --root and --mesh for this recording.'
      )
    if (!Number.isFinite(f.angle ?? f.steer) || a.length !== 7 || !a.every(Number.isFinite))
      throw new Error('Invalid pose in frame ' + f.t)
    spin.setFromAxisAngle(z, -(f.angle ?? -18.3 * f.steer)).multiply(rake)
    mesh.position.fromArray(a).sub(centre).applyQuaternion(spin)
    mesh.quaternion.fromArray(a, 3).normalize().premultiply(spin)
    mesh.scale.set(side === 'left' ? -1 : 1, 1, 1)
    mesh.morphTargetInfluences = f[side]
    mesh.updateMatrix()
    let n = 0
    for (const id of indices) {
      mesh.getVertexPosition(id, p).applyMatrix4(mesh.matrix).multiplyScalar(1000)
      const d = depth(p.x, p.y, p.z)
      if (d > tolerance) n++
      if (d > deepest) {
        deepest = d
        when = f.t
        vertex = id
      }
    }
    if (n) hits++
    peak = max(peak, n)
  }
  return { side, frames: frames.length, hits, peak, depth: +deepest.toFixed(2), when, vertex }
}
if (fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opt = (k, d) => process.argv.find((s) => s.startsWith('--' + k + '='))?.split('=')[1] ?? d
  const data = JSON.parse(fs.readFileSync(process.argv[2]))
  const mesh = await model(opt('root', '.'), opt('mesh', opt('root', '.')))
  const tolerance = Number(opt('mm', 2)),
    rows = []
  for (const test of opt('tests', Object.keys(data.scenes).join(',')).split(',')) {
    const frames = data.scenes[test]
    for (const side of ['left', 'right']) {
      const row = inspect(mesh, frames, side, tolerance)
      if (row.depth > 0 || process.argv.includes('--all')) rows.push({ test, ...row })
    }
  }
  console.log(
    'Hits: frames containing vertices deeper than ' +
      tolerance +
      ' mm. Peak: maximum vertex count over that threshold.'
  )
  console.table(rows)
  if (process.argv.includes('--strict') && rows.some((r) => r.hits)) process.exitCode = 1
}
