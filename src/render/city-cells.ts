import { vertexArrays, type Batch, type P } from '../mesh'

export interface CityCell {
  start: number
  count: number
  min: P
  max: P
  vertices?: [number, number]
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

// Nearby trim has a short draw distance. Give each cell a contiguous slice
// so visiting one corner of a tile doesn't upload all of its balconies and
// displays. Keep one worker transfer and exactly the same triangle order.
export function packTrim(batch: Batch, cells: CityCell[]) {
  if (!cells.length) return
  const { index, pos, norm, color, uv, kind } = batch
  const mapped = new Uint32Array(kind.length), source = new Uint32Array(index.length)
  let vertices = 0, largest = 0
  for (const cell of cells) {
    const first = vertices, end = cell.start + cell.count
    for (let i = cell.start; i < end; i++) {
      const old = index[i]
      // One-based offsets from earlier cells are always <= first. Only
      // vertices on a cell boundary can require more than one copy.
      if (mapped[old] <= first) {
        source[vertices++] = old
        mapped[old] = vertices
      }
      index[i] = mapped[old] - first - 1
    }
    cell.vertices = [first, vertices]
    largest = Math.max(largest, vertices - first)
  }
  const out = vertexArrays(vertices)
  // Most trim for one building stays contiguous. Copy those runs in
  // bulk, avoiding five temporary array views per short boundary run.
  for (let i = 0; i < vertices;) {
    const from = source[i]
    let end = i + 1
    while (end < vertices && source[end] === from + end - i) end++
    if (end - i >= 32) {
      const to = from + end - i
      out.pos.set(pos.subarray(3*from, 3*to), 3*i)
      out.norm.set(norm.subarray(3*from, 3*to), 3*i)
      out.color.set(color.subarray(3*from, 3*to), 3*i)
      out.uv.set(uv.subarray(2*from, 2*to), 2*i)
      out.kind.set(kind.subarray(from, to), i)
      i = end
      continue
    }
    for (; i < end; i++) {
      const old = source[i], a = 3*i, b = 3*old
      out.pos[a] = pos[b]
      out.pos[a+1] = pos[b+1]
      out.pos[a+2] = pos[b+2]
      out.norm[a] = norm[b]
      out.norm[a+1] = norm[b+1]
      out.norm[a+2] = norm[b+2]
      out.color[a] = color[b]
      out.color[a+1] = color[b+1]
      out.color[a+2] = color[b+2]
      out.uv[2*i] = uv[2*old]
      out.uv[2*i+1] = uv[2*old+1]
      out.kind[i] = kind[old]
    }
  }
  Object.assign(batch, out)
  if (largest < 65536 && index instanceof Uint32Array) batch.index = new Uint16Array(index)
}

export function trimSlice(b: Batch, cell: CityCell): Batch {
  const [lo, hi] = cell.vertices!
  return {
    pos: b.pos.subarray(3*lo, 3*hi), norm: b.norm.subarray(3*lo, 3*hi),
    color: b.color.subarray(3*lo, 3*hi), uv: b.uv.subarray(2*lo, 2*hi),
    kind: b.kind.subarray(lo, hi), index: b.index.subarray(cell.start, cell.start + cell.count)
  }
}
