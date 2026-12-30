/** Structural checks for both vehicle assets. Run from any working directory. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const source = file => readFileSync(new URL(file,import.meta.url))
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const file = source('../../public/yugo/yugo45.glb')
const {scene} = await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
const carSize = new Box3().setFromObject(scene).getSize(new Vector3())
// Roof sign and its base contribute to the assembled taxi height.
assert.ok(Math.abs(carSize.y-1.606)<.02)
assert.ok(Math.abs(carSize.z-3.49)<.06)
for(const name of ['Lacquer','Cabin','Glass','Dials','Rubber','Steering','Speed','Tach',
                   'Stop','Reverse','Headlamps','Driver','Chrome','Mirrors','TaxiLamp']){
  const mesh=scene.getObjectByName(name)
  assert.ok(mesh?.isMesh && mesh.geometry.index.count>0, 'Missing '+name)
}
for(const [name,x,z] of [['FL',-.66,-1.075],['FR',.66,-1.075],['RL',-.66,1.075],['RR',.66,1.075]]){
  const wheel=scene.getObjectByName('Wheel'+name)
  assert.ok(wheel?.position.distanceTo(new Vector3(x,.275,z))<.001, 'Pivot mismatch '+name)
}
console.log('Yugo wheel positions, envelope, Meshopt decoding and moving parts passed.')

const specs = JSON.parse(source('dimensions.json'))
const stream=gunzipSync(source('../../public/fleet/vehicles.bin.gz'))
let at=0
for(const [id,spec] of specs.entries()){
  const bus=[4,17,18].includes(id)
  let previous=Infinity
  for(let lod=0;lod<3;lod++){
    const n=stream.readUInt32LE(at), indices=stream.readUInt32LE(at+4)
    at+=8
    assert.ok(n>0&&indices>0&&indices%3===0&&indices<previous)
    previous=indices
    const bounds=new Box3(), bumpers=new Box3(), point=new Vector3()
    const mirrorTips=[Infinity, Infinity]
    for(let j=0;j<n;j++){
      bounds.expandByPoint(point.set(
        stream.readInt16LE(at)/2000,stream.readInt16LE(at+2)/2000,stream.readInt16LE(at+4)/2000))
      if(bus){
        if(point.y<1.25)bumpers.expandByPoint(point)
        if(point.y>1.8 && point.y<2.8 && Math.abs(point.x)>spec.width*.5){
          const side=Number(point.x>0)
          mirrorTips[side]=Math.min(mirrorTips[side],point.z)
        }
      }
      if(stream[at+13]) assert.ok(Math.abs(stream.readInt16LE(at+14)/4096-spec.radius)<.001)
      at+=18
    }
    for(let j=0;j<indices;j++,at+=2)assert.ok(stream.readUInt16LE(at)<n)
    const span=bounds.getSize(point)
    // Mirrors and roof furniture project slightly beyond nominal body dimensions.
    assert.ok(span.x>spec.width-.09 && span.x<spec.width+.84)
    // The bus has hanging mirrors ahead of its windshield and protruding
    // wiper arms. Check its bumper envelope and mirror tips independently.
    const length=bus?bumpers.max.z-bumpers.min.z:span.z
    assert.ok(Math.abs(length-spec.length)<.14, 'length '+id+' lod '+lod+' got '+length)
    if(bus){
      const half=spec.length*.5
      assert.ok(Math.abs(bumpers.min.z+half)<.08 && Math.abs(bumpers.max.z-half)<.08)
      assert.ok(bounds.max.z-half<.08)
      if(lod===0){
        for(const tip of mirrorTips)assert.ok(Math.abs(tip+half+.303)<.01,'bus mirror reach')
        assert.equal(bounds.min.z,Math.min(...mirrorTips))
      }else assert.ok(bounds.min.z+half>-.08)
    }
    // Collision dimensions include the animated courier, baked separately.
    const height=id===15?1.083:id===16?1.263:spec.height
    assert.ok(Math.abs(span.y-height)<.14, 'height '+id+' lod '+lod+' got '+span.y)
    assert.ok(Math.abs(bounds.min.y)<.061)
  }
}
assert.equal(at,stream.length)
console.log('All '+specs.length+' traffic types passed dimensions, wheel radius, indices and LOD checks.')
