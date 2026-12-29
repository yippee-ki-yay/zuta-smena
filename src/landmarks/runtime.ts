import * as THREE from 'three'
import { waterJets } from './fountain'
import { gunzipSync } from 'fflate'
import {decodeMesh,decodeSite,finishes,type DecodedMesh} from './decode'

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

function buildMesh({kind,positions,normals,colors,faces,windows,uv}:DecodedMesh,detailed:boolean){
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(new THREE.BufferAttribute(faces, 1))
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3, true))
  if(windows)geometry.setAttribute('windowData',new THREE.BufferAttribute(windows,4,true))
  if(uv)geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))
  geometry.computeBoundingSphere()
  const mesh = new THREE.Mesh(geometry, finishMaterial(kind))
  // The curtain walls are opaque glass. They also have to cast shadows or
  // the upper balcony rings of the Waterfront tower appear on the ground.
  // Paving, planting, stock and fruit would only add passes, not visible shade.
  mesh.castShadow = detailed && !flat.has(kind)
  mesh.receiveShadow = true
  return mesh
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

// One serial decoder keeps large models off the driving thread. The skyline
// still opens its small, shared archive slices synchronously within its budget.
type Job={resolve:(levels:DecodedMesh[][])=>void,reject:(err:Error)=>void}
let worker:Worker|undefined,serial=0,unavailable=false
const jobs=new Map<number,Job>()
function unpack(data:Uint8Array){
  if(typeof Worker==='undefined'||unavailable)return decodeSite(data)
  if(!worker){
    try{worker=new Worker(new URL('./decode.worker.ts',import.meta.url),{type:'module'})}
    catch{unavailable=true;return decodeSite(data)}
    worker.onmessage=({data:{id,levels,error}})=>{
      const job=jobs.get(id)
      jobs.delete(id)
      if(error)job?.reject(new Error(error))
      else job?.resolve(levels)
    }
    worker.onerror=event=>{
      unavailable=true;worker?.terminate();worker=undefined
      for(const job of jobs.values())job.reject(new Error(event.message))
      jobs.clear()
    }
  }
  return new Promise<DecodedMesh[][]>((resolve,reject)=>{
    const id=++serial
    jobs.set(id,{resolve,reject})
    worker!.postMessage({id,data},[data.buffer])
  })
}

async function load(id: string, radius: number) {
  const url = './landmarks/' + id + '.lm'
  const response = await fetch(url)
  if (!response.ok) throw new Error('Missing landmark ' + id + ' (' + response.status + ')')
  const data = response.body && typeof DecompressionStream === 'function'
    ? new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : gunzipSync(new Uint8Array(await response.arrayBuffer()))
  const levels=await unpack(data)
  const obj = new THREE.LOD()
  obj.name = id
  const needed = new Set<Promise<void>>()
  for (const [i,level] of levels.entries()) {
    const distance=i?radius:0
    const part = new THREE.Group()
    for (const decoded of level) {
      const mesh=buildMesh(decoded,i===0)
      const texture = arriving.get(mesh.material.userData.landmarkFinish)
      if (texture) needed.add(texture)
      part.add(mesh)
    }
    if (id === 'slavija' && !distance) part.add(waterJets())
    obj.addLevel(part, distance, .09)
    part.visible = distance === 0
  }
  await Promise.all(needed)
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
      const decoded=decodeMesh(view,off)
      obj.add(buildMesh(decoded,false));off=decoded.finish
    }
    return obj
  }
}
