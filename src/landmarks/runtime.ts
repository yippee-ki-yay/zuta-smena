import * as THREE from 'three'
import { vertexSphere } from '../render/mesh-bounds'
import { waterJets } from './fountain'
import { gunzipSync } from 'fflate'
import { windowLayout } from './windows'

export interface Landmark {
  id: string
  name: string
  x: number
  z: number
  remove: number[]
  radius: number
  build: () => Promise<THREE.Object3D>
}

// Continuous weathering, and dressed stone for the walls of Glavna pošta.
// The small shared tileable textures also cover the upper floors at
// oblique angles where individual carved features have left the silhouette.
const textures = new Map<number, THREE.Texture>()

// Finishes 10 and up use a small tiling image. Each one loads with the first
// site that needs it and is then shared. Distant models never use them.
const finishes: [name: string, metres: number][] = [
  ['sheet', 4.8], ['canvas', 3.84], ['boards', 4.8], ['asphalt', 9.6],
  ['slabs', 4.8], ['foliage', 1.25], ['shelves', 4.8], ['tiles', 6.4],
  ['flowers', 1.5], ['fruit', .75]
]
const flat = new Set([13, 14, 15, 16, 18, 19])
const arriving = new Map<number, Promise<void>>()
function finishMap(kind: number) {
  let map = textures.get(kind)
  if (map) return map
  const [name] = finishes[kind - 10]
  map = new THREE.Texture()
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.anisotropy = 4
  if (name === 'foliage' || name === 'shelves') map.colorSpace = THREE.SRGBColorSpace
  textures.set(kind, map)
  // The model checks run in Node, where images are not decoded.
  if (typeof document === 'undefined') return map
  const target = map
  arriving.set(kind, new THREE.ImageLoader().loadAsync('./textures/finish/' + name + '.webp').then(image => {
    target.image = image
    target.needsUpdate = true
  }).catch(e => {
    // Let the next site try again.
    arriving.delete(kind)
    textures.delete(kind)
    throw e
  }))
  return map
}
function masonry(kind: number) {
  const cached = textures.get(kind)
  if (cached) return cached
  const size = 512
  const data = new Uint8Array(size * size * 4)
  const random = (a: number, b: number) => {
    let n = Math.imul(a + 47, 0x24fa2569) ^ Math.imul(b + 31, 0x38511f87)
    n = Math.imul(n ^ n >>> 16, 0x1f123bb5)
    return ((n ^ n >>> 15) >>> 0) / 4294967296
  }
  function noise(x: number, y: number, period: number) {
    const span = size / period
    const ix = Math.floor(x / span), iy = Math.floor(y / span)
    const dx = x / span - ix, dy = y / span - iy
    const x1 = (ix + 1) % period, y1 = (iy + 1) % period
    return (random(ix, iy) * (1 - dx) + random(x1, iy) * dx) * (1 - dy)
      + (random(ix, y1) * (1 - dx) + random(x1, y1) * dx) * dy
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const j = 4 * (y * size + x)
      const grain = noise(x, y, 8) * .21 + noise(x, y, 32) * .24 + noise(x, y, 128) * .24 + random(x, y) * .31
      let v = 202 + 58 * grain
      let warmth = 0
      if (kind === 2) {
        const row = y >> 5, col = (x + (row % 2) * 32) & 511
        v *= .81 + .21 * random(col >> 6, row)
        if ((y & 31) === 0 || (col & 63) === 0) v *= .68
        warmth = (random(row+29, (col >> 6) + 13) - .5) * 17
      }
      if (kind === 3) {
        const row = y >> 5, col = (x + (row % 2) * 8) & 511
        v = (225 + 34 * grain) * (.929 + .075 * random(col >> 4, row))
        if ((y & 31) === 0 || (col & 15) === 0) v *= .802
      }
      if (kind === 4) {
        const row = y >> 5, col = (x + (row % 2) * 32) & 511
        const stripe = (y & 31) < 7 || (col & 63) < 3
        v *= .897 + .136 * random(col >> 6, row)
        if (stripe) {
          data[j] = v * .705
          data[j + 1] = v * .341
          data[j + 2] = v * .293
          data[j + 3] = 255
          continue
        }
        warmth = 14
      }
      if (kind === 6) {
        // The small warm red bricks at Trg Republike are laid in running bond.
        const row = y >> 2, col = (x + (row % 2) * 8) & 511
        const seam = (y & 3) === 0 || (col & 15) === 0
        const light = Math.min(255, v * (.87 + .19 * random(col >> 4, row)))
        data[j] = light
        data[j + 1] = light * (seam ? .48 : .29)
        data[j + 2] = light * (seam ? .42 : .21)
        data[j + 3] = 255
        continue
      }
      if (kind === 7) {
        const u = (x + y) & 511, w = (x - y) & 511
        const seam = (u & 15) < 2 || (w & 15) < 2
        const light = v * (seam ? .52 : .83 + .16 * random(u >> 4, w >> 4))
        data[j] = light * .71
        data[j + 1] = light
        data[j + 2] = light * .9
        data[j + 3] = 255
        continue
      }
      if (kind === 9) {
        // Travertine panels, darkened beneath the cornice and around rainwater streaks.
        const col = x >> 5, row = y >> 5
        const seam = (y & 31) === 0 || (x & 31) === 0
        const streak = .71 * noise(x, Math.floor(y / 12), 32) + .29 * noise(x, Math.floor(y / 8), 128)
        const stain = 1 - .45 * Math.max(streak - .36, 0)
        v *= (seam ? .6 : .76 + random(col, row) * .224) * stain
        warmth = 21 * (random(col + 21, row + 63) - .43)
      }
      if (kind === 5) {
        const u = (x + y) & 511, w = (x - y) & 511
        const t = random(u >> 4, w >> 4)
        const seam = (u & 15) < 2 || (w & 15) < 2
        const light = v * (seam ? .42 : .72 + .34 * t)
        data[j] = light * (t > .91 ? .85 : .43)
        data[j + 1] = light * .91
        data[j + 2] = light * (t > .91 ? .57 : .77)
        data[j + 3] = 255
        continue
      }
      data[j] = Math.min(255, v + warmth)
      data[j + 1] = Math.min(255, v)
      data[j + 2] = Math.min(255, v - warmth)
      data[j + 3] = 255
    }
  }
  const map = new THREE.DataTexture(data, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.anisotropy = 4
  map.generateMipmaps = true
  map.needsUpdate = true
  textures.set(kind, map)
  return map
}

// See scripts/landmarks/bake.mjs. Positions are signed 5.5 mm units.
// Coordinates, normals and indices are stored as separate delta byte planes.
// A single draw per material keeps repeated mouldings and columns inexpensive.
function readMesh(view: DataView, offset: number, detailed: boolean) {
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
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(new THREE.BufferAttribute(faces, 1))
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3, true))
  if(kind===1)geometry.setAttribute('windowData',new THREE.BufferAttribute(windowLayout(positions,normals,faces),4,true))
  if (kind !== 1 && kind !== 8) {
    const uv = new Float32Array(count * 2)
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
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  }
  const mesh = new THREE.Mesh(geometry, finishMaterial(kind))
  // The curtain walls are opaque glass. They also have to cast shadows or
  // the upper balcony rings of the Waterfront tower appear on the ground.
  // Paving, planting, stock and fruit would only add passes, not visible shade.
  mesh.castShadow = detailed && !flat.has(kind)
  mesh.receiveShadow = true
  return { mesh, finish }
}

export function finishMaterial(kind: number) {
  // Keep the baked surface class separate from the Three material class.
  // All three kinds now share the same lighting model and reflection probes.
  const material = new THREE.MeshStandardMaterial({
    vertexColors:true, map:kind===1||kind===8?null:kind>=10?finishMap(kind):masonry(kind),
    roughness:kind===1?.196:kind===8?.36:.78,
    metalness:kind===1?.074:0
  })
  material.userData.landmarkFinish=kind
  return material
}

async function load(id: string, radius: number) {
  const url = './landmarks/' + id + '.lm'
  const response = await fetch(url)
  if (!response.ok) throw new Error('Missing landmark ' + id + ' (' + response.status + ')')
  const data = response.body && typeof DecompressionStream === 'function'
    ? new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : gunzipSync(new Uint8Array(await response.arrayBuffer()))
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  if (view.getUint32(0, true) !== 0x324d4c42) throw new Error('Damaged landmark ' + id)
  const obj = new THREE.LOD()
  obj.name = id
  let at = 4
  for (const distance of [0, radius]) {
    const part = new THREE.Group()
    const meshes = view.getUint32(at, true)
    at += 4
    for (let j = 0; j < meshes; j++) {
      const { mesh, finish } = readMesh(view, at, distance === 0)
      // Archive fragments are joined before rendering. Only the standalone
      // levels here need a separate sphere for every piece.
      mesh.geometry.boundingSphere = vertexSphere(mesh.geometry.attributes.position.array as Float32Array)
      part.add(mesh)
      at = finish
    }
    if (id === 'slavija' && !distance) part.add(waterJets())
    if(id==='ada-jezero'&&!distance){
      const spray=waterJets(true)
      spray.position.y=-1.69 // Nozzle on the raft above the lake, relative to the site datum.
      part.add(spray)
    }
    obj.addLevel(part, distance, .09)
    part.visible = distance === 0
  }
  await Promise.all(arriving.values())
  return obj
}

export function site(id: string, name: string, x: number, z: number, radius: number, remove: number[]): Landmark {
  let pending: Promise<THREE.LOD> | undefined
  function build() {
    // Adjacent streaming tiles can request the same site in one frame.
    pending ??= load(id, radius).finally(() => { pending = undefined })
    return pending
  }
  return { id, name, x, z, remove, build, radius }
}

/** Distant models are much smaller. Keep only one binary in memory and
 *  expand individual sites when they approach the fog horizon. */
export function skylineArchive(data:Uint8Array){
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength)
  if(view.getUint32(0,true)!==0x3153424c)throw new Error('Invalid landmark skyline')
  const addresses=new Map<string,number>()
  const decoder=new TextDecoder()
  let ptr=4
  while(ptr<view.byteLength){
    const n=view.getUint32(ptr,true)
    const id=decoder.decode(data.subarray(ptr+4,ptr+4+n))
    ptr+=4+n
    const bytes=view.getUint32(ptr,true)
    addresses.set(id,ptr+4)
    ptr+=4+bytes
  }
  if(ptr!==view.byteLength)throw new Error('Incomplete landmark skyline')
  return (id:string)=>{
    let off=addresses.get(id)
    if(off===undefined)return
    const size=view.getUint32(off,true)
    off+=4
    const obj=new THREE.Group()
    obj.name=id
    for(let j=0;j<size;j++){
      const {mesh,finish}=readMesh(view,off,false)
      obj.add(mesh);off=finish
    }
    return obj
  }
}
