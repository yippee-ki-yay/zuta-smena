import {windowLayout} from './windows'

// Finishes 10 and up use a small tiling image. Each one loads with the first
// site that needs it and is then shared. Distant models never use them.
export const finishes: [name: string, metres: number][] = [
  ['sheet', 4.8], ['canvas', 3.84], ['boards', 4.8], ['asphalt', 9.6],
  ['slabs', 4.8], ['foliage', 1.25], ['shelves', 4.8], ['tiles', 6.4],
  ['flowers', 1.5], ['fruit', .75]
]

// See scripts/landmarks/bake.mjs. Positions are signed 5.5 mm units.
// Coordinates, normals and indices are stored as separate delta byte planes.
// A single draw per material keeps repeated mouldings and columns inexpensive.
export function decodeMesh(view: DataView, offset: number) {
  const count = view.getUint32(offset, true)
  const indices = view.getUint32(offset + 4, true)
  const finish = offset + 12 + count * 12 + indices * 4
  const code = view.getUint32(offset + 8, true)
  const kind = code & 255, grain = (code >>> 8) / 4096 * 2 * Math.PI
  const positions = new Float32Array(count * 3)
  const normals = new Int8Array(count * 3)
  const src = new Uint8Array(view.buffer, view.byteOffset + offset + 12)
  for (let k = 0; k < 3; k++) {
    let q = 0, normal = 0
    for (let i = k, j = k * count; i < count * 3; i += 3, j++) {
      q = (q + src[j] + (src[3 * count + j] << 8)) << 16 >> 16
      positions[i] = q * .0055
      normal += src[6 * count + j]
      normals[i] = normal
    }
  }
  const colors = src.slice(9 * count, 12 * count)
  const faces = count < 65536 ? new Uint16Array(indices) : new Uint32Array(indices)
  let previous = 0
  for (let i = 0, j = 12 * count; i < indices; i++, j++) {
    previous += src[j] | (src[j+indices] << 8) | (src[j+2*indices] << 16) | (src[j+3*indices] << 24)
    faces[i] = previous
  }
  const windows=kind===1?windowLayout(positions,normals,faces):undefined
  let uv:Float32Array|undefined
  if (kind !== 1 && kind !== 8) {
    uv = new Float32Array(count * 2)
    const metres = kind < 10 ? 9.6 : finishes[kind - 10][1]
    const c = Math.cos(grain), s = Math.sin(grain)
    for (let i = 0; i < count; i++) {
      const j = 3 * i
      const x = positions[j], y = positions[j + 1], z = positions[j + 2]
      const nx = normals[j] / 127, nz = normals[j + 2] / 127
      if (kind >= 18) {
        // Flowers and fruit lie on low mounds.
        uv[2 * i] = (x + .6 * y) / metres
        uv[2 * i + 1] = (z + .8 * y) / metres
        continue
      }
      if (kind >= 10) {
        // Ribs, tiles and folds run down the slope. Level surfaces follow the site.
        const slope = Math.hypot(nx, nz)
        uv[2 * i] = (slope > .2 ? (x * nz - z * nx) / slope : x * c + z * s) / metres
        uv[2 * i + 1] = (slope > .2 ? y / slope : z * c - x * s) / metres
        continue
      }
      const vertical = Math.abs(normals[j + 1]) < 89
      uv[2 * i] = (vertical ? x * nz - z * nx : x) / 9.6
      uv[2 * i + 1] = (vertical ? y : z) / 9.6
    }
  }
  return {kind,positions,normals,colors,faces,windows,uv,finish}
}
export type DecodedMesh=ReturnType<typeof decodeMesh>

export function decodeSite(data:Uint8Array){
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength)
  if(view.getUint32(0,true)!==0x324d4c42)throw new Error('Damaged landmark')
  let at=4
  const levels:DecodedMesh[][]=[]
  for(let i=0;i<2;i++){
    const count=view.getUint32(at,true),level:DecodedMesh[]=[]
    at+=4
    for(let j=0;j<count;j++){
      const part=decodeMesh(view,at)
      level.push(part);at=part.finish
    }
    levels.push(level)
  }
  return levels
}
