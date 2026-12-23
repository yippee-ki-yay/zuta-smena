import type { Batch, P } from '../mesh'

export interface CityCell {
  start: number
  count: number
  min: P
  max: P
}

// Run in the map worker. Group opaque triangle indices in spatially coherent
// ranges so each headlight, mirror and camera can reject unseen city blocks.
// Keep the original vertices, attributes, winding and within-cell draw order.
export function partitionCity(batch: Batch, x: number, z: number, side: number): CityCell[] {
  const { index, pos } = batch
  const triangles = index.length / 3
  if (triangles < 12000) return []
  const n = triangles < 38000 ? 2 : 4
  const keys = new Uint8Array(triangles)
  const counts = new Uint32Array(n * n)
  const scale = n / (3 * side)
  for (let i = 0, t = 0; i < index.length; i += 3, t++) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3
    const u = (pos[a] + pos[b] + pos[c] - 3 * x) * scale
    const v = (pos[a + 2] + pos[b + 2] + pos[c + 2] - 3 * z) * scale
    const key = Math.max(0, Math.min(n - 1, Math.floor(u))) + n * Math.max(0, Math.min(n - 1, Math.floor(v)))
    keys[t] = key
    counts[key] += 3
  }
  if (counts.includes(index.length)) return []
  const output = index instanceof Uint32Array ? new Uint32Array(index.length) : new Uint16Array(index.length)
  const cells: CityCell[] = []
  const cursor = new Uint32Array(counts.length)
  let start = 0
  for (let k = 0; k < counts.length; k++) {
    const count = counts[k]
    cursor[k] = start
    cells.push({ start, count, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] })
    start += count
  }
  for (let t = 0; t < keys.length; t++) {
    const k = keys[t]
    const { min, max } = cells[k]
    // Buildings can straddle any grid line or overhang a map tile. The
    // complete triangle, including every overhanging vertex, sets the bounds.
    for (let i = t * 3; i < t * 3 + 3; i++) {
      const vertex = index[i]
      output[cursor[k]++] = vertex
      const p = vertex * 3
      for (let j = 0; j < 3; j++) {
        const value = pos[p + j]
        if (value < min[j]) min[j] = value
        if (value > max[j]) max[j] = value
      }
    }
  }
  batch.index = output
  return cells.filter(cell => cell.count > 0)
}
