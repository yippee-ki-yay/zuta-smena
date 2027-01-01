// Writes people, the couriers' gear and their cloth textures for the native app.
//   node --import tsx native/tools/bake-crowd.mts
import {root} from './browser.mts'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import * as T from 'three'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {rider} from './rider.mts'
import {carried} from './carried.mts'
const {crowdMesh}=await import('../../src/people/model.ts')
const {outfitMaterial,outfitSurfaces}=await import('../../src/people/surfaces.ts')
const {DeliveryGear,deliveryPrint}=await import('../../src/people/delivery-gear.ts')

const out=join(root,'native/baked/crowd');mkdirSync(out,{recursive:true})
carried(out)
const chunks:Buffer[]=[];let size=0
const put=(b:Buffer)=>{const at=size;chunks.push(b);size+=b.length;return at}
const indices=(list:number[])=>Buffer.from(Uint32Array.from(list).buffer)

// ---- people: 24 bytes a corner ----------------------------------------------
// Position, normal, rig (two bones, how much of the second, garment), swell.
const people:any[]=[]
for(const female of [false,true])for(let lod=0;lod<3;lod++){
  const {geometry:g,visible}=crowdMesh(female,lod),{position:p,normal:n,rig,swell}=g.attributes
  const renamed=new Map<number,number>(),index:number[]=[]
  for(let i=0;i<visible;i++){
    const v=g.index!.getX(i);if(!renamed.has(v))renamed.set(v,renamed.size);index.push(renamed.get(v)!)
  }
  const b=Buffer.alloc(renamed.size*24),byte=(v:number)=>Math.max(-127,Math.min(127,Math.round(v*127)))
  for(const [from,to] of renamed){
    const o=to*24
    ;[p.getX(from),p.getY(from),p.getZ(from)].forEach((v,k)=>b.writeFloatLE(v,o+k*4))
    ;[n.getX(from),n.getY(from),n.getZ(from)].forEach((v,k)=>b.writeInt8(byte(v),o+12+k))
    ;[rig.getX(from),rig.getY(from),Math.round(rig.getZ(from)*255),rig.getW(from)].forEach((v,k)=>b.writeUInt8(v,o+16+k))
    ;[0,1,2,3].forEach(k=>b.writeInt8(byte(swell.getComponent(from,k)),o+20+k))
  }
  people.push({female,lod,vertices:renamed.size,indices:index.length,at:put(Buffer.concat([b,indices(index)]))})
  console.log(female?'woman':'man','level',lod,renamed.size,'corners',index.length/3,'triangles')
}
// ---- the taxi's own rider, drawn much finer: 52 bytes a corner ----------------
const riders:any[]=[]
for(const female of [false,true]){
  const {mesh}=rider(female)
  riders.push({female,vertices:mesh.corners.length,indices:mesh.index.length,at:put(Buffer.concat([mesh.bytes(),indices(mesh.index)]))})
  console.log(female?'woman':'man','in the taxi',mesh.corners.length,'corners',mesh.index.length/3,'triangles')
}
// ---- how each garment answers light: layer, roughness, metal, relief ----------
const PARTS=46,dots=new T.BufferGeometry()
dots.setAttribute('position',new T.BufferAttribute(new Float32Array(PARTS*3),3))
outfitSurfaces(dots,i=>i)
const finishes=Array.from({length:PARTS},(_,i)=>[0,1,2,3].map(k=>(dots.attributes.garment as T.BufferAttribute).getComponent(i,k)/(k?255:1)))
// ---- packs, helmets, cranks and pedals: 48 bytes a corner, as in the car files -
const group=new T.Group(),gear:any[]=[];new DeliveryGear(group)
for(const m of group.children.slice(0,10) as T.InstancedMesh[]){
  const g=mergeVertices(m.geometry,1e-5),{position:p,normal:n,color:c,uv}=g.attributes,b=Buffer.alloc(p.count*48)
  for(let i=0;i<p.count;i++)[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),c.getX(i),c.getY(i),c.getZ(i),1,uv.getX(i),1-uv.getY(i)].forEach((v,k)=>b.writeFloatLE(v,i*48+k*4))
  gear.push({name:m.name,vertices:p.count,indices:g.index!.count,at:put(Buffer.concat([b,indices([...g.index!.array as any])]))})
  console.log(m.name,p.count,'corners',g.index!.count/3,'triangles')
}
const text=Buffer.from(JSON.stringify({people,riders,finishes,gear})),pad=(4-text.length%4)%4,top=Buffer.alloc(8)
top.write('ZSP1');top.writeUInt32LE(text.length+pad,4)
writeFileSync(join(out,'people.zsp'),Buffer.concat([top,text,Buffer.alloc(pad,32),...chunks]))

// ---- pictures, in the format of bake-art.mts ----------------------------------
const linear=(v:number)=>{const n=v/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}
const encode=(v:number)=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055))
function half(p:Uint8Array,w:number,h:number,srgb:boolean){
  const W=Math.max(1,w>>1),H=Math.max(1,h>>1),q=new Uint8Array(W*H*4)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<4;k++){
    let sum=0
    for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){const v=p[(Math.min(h-1,y*2+j)*w+Math.min(w-1,x*2+i))*4+k];sum+=srgb&&k<3?linear(v):v}
    q[(y*W+x)*4+k]=srgb&&k<3?encode(sum/4):Math.round(sum/4)
  }
  return q
}
function array(name:string,layers:Uint8Array[],w0:number,h0:number,srgb:boolean){
  const mips=Math.floor(Math.log2(Math.max(w0,h0)))+1
  const parts:Uint8Array[]=[new Uint8Array(new Uint32Array([0x3154535a,w0,h0,layers.length,mips,+srgb]).buffer)]
  for(const first of layers)for(let m=0,p=first,w=w0,h=h0;m<mips;m++){parts.push(p);p=half(p,w,h,srgb);w=Math.max(1,w>>1);h=Math.max(1,h>>1)}
  writeFileSync(join(out,name+'.zst1'),Buffer.concat(parts))
  console.log(name,w0+'x'+h0,layers.length,'layers')
}
{
  // The cloth is private to its shader, so take it from one.
  const shader:any={uniforms:{},vertexShader:'',fragmentShader:''}
  outfitMaterial(dots,0,{}).onBeforeCompile(shader,null as any)
  const {data,width:w,height:h,depth}=shader.uniforms.outfitMaps.value.image
  array('cloth',Array.from({length:depth},(_,i)=>data.slice(i*w*h*4,(i+1)*w*h*4)),w,h,false)
}
{
  const c:any=deliveryPrint()!.image
  array('print',[new Uint8Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data)],c.width,c.height,true)
}
process.exit(0)
