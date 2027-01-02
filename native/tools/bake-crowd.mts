// Writes people, the couriers' gear and their cloth textures for the native app.
//   node --import tsx native/tools/bake-crowd.mts
import {root} from './browser.mts'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import * as T from 'three'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {KIND,rider} from './rider.mts'
import {fork} from 'node:child_process'
import {cloth,SIZE} from './cloth.mts'
import {Mesh,type Corner} from './shape.mts'
import {carried} from './carried.mts'
const {crowdMesh}=await import('../../src/people/model.ts')
const {outfitSurfaces}=await import('../../src/people/surfaces.ts')
const {DeliveryGear,deliveryPrint}=await import('../../src/people/delivery-gear.ts')

const out=join(root,'native/baked/crowd');mkdirSync(out,{recursive:true})
carried(out)
const chunks:Buffer[]=[];let size=0
const put=(b:Buffer)=>{const at=size;chunks.push(b);size+=b.length;return at}
const indices=(list:number[])=>Buffer.from(Uint32Array.from(list).buffer)

// ---- people: 28 bytes a corner ----------------------------------------------
// Position, normal and kind, rig (two bones, how much of the second, garment),
// swell and shade, mark. The nearest few have 52 bytes, as the taxi's rider.
const people:any[]=[],streets:any[]=[],byte=(v:number)=>Math.max(-127,Math.min(127,Math.round(v*127)))
const coarse=(list:Corner[])=>{
  const b=Buffer.alloc(list.length*28)
  list.forEach((c,i)=>{
    const o=i*28,m=c.mark??[0,0,0,0]
    c.p.forEach((v,k)=>b.writeFloatLE(v,o+k*4))
    ;[...c.n,c.kind/16].forEach((v,k)=>b.writeInt8(byte(v),o+12+k))
    // Hands are one with the forearm here, and straps are ribbons like cloth.
    const arm=(b:number)=>b===13?10:b===14?12:b
    ;[arm(c.rig[0]),arm(c.rig[1]),Math.round(c.rig[2]*255),c.part].forEach((v,k)=>b.writeUInt8(v,o+16+k))
    ;[...(c.swell??c.n),c.shade??1].forEach((v,k)=>b.writeInt8(byte(v),o+20+k))
    // Hair: how far inside its edge, and the way to the scalp in twentieths of a metre.
    const hair=c.kind===KIND.hull
    ;(hair?[m[0],...c.bend!.slice(0,3).map(v=>v*20)]:[c.kind===KIND.cap?m[0]:m[3],0,0,0]).forEach((v,k)=>b.writeInt8(byte(v),o+24+k))
  })
  return b
}
const both=await Promise.all(['man','woman'].map(sex=>new Promise<any>((done,fail)=>{
  const child=fork(new URL('./street.mts',import.meta.url),['--sex',sex],{serialization:'advanced'})
  child.once('message',done);child.once('error',fail);child.once('exit',code=>code&&fail(new Error(`${sex}: ${code}`)))
})))
for(const female of [false,true]){
  const [near,far]=['near','far'].map(k=>Object.assign(new Mesh(),both[+female][k])),list=both[+female].list,name=female?'woman':'man'
  streets.push({female,vertices:near.corners.length,indices:near.index.length,at:put(Buffer.concat([near.bytes(),indices(near.index)]))})
  people.push({female,lod:1,vertices:far.corners.length,indices:far.index.length,at:put(Buffer.concat([coarse(far.corners),indices(far.index)]))})
  console.log(name,'close',near.corners.length,'corners',near.index.length/3,'triangles, street',far.corners.length,far.index.length/3)
  if(process.argv.includes('--list'))console.log(list.join(', '))
  // Far off the web game's own simplest body will do. Its shoes and hair have
  // numbers of their own, because what was modelled anew is hidden by the old.
  const {geometry:g,visible}=crowdMesh(female,2),{position:p,normal:n,rig,swell}=g.attributes
  const renamed=new Map<number,number>(),index:number[]=[],own:Record<number,number>={8:54,9:55,3:56,27:57}
  for(let i=0;i<visible;i++){
    const v=g.index!.getX(i);if(!renamed.has(v))renamed.set(v,renamed.size);index.push(renamed.get(v)!)
  }
  const three=(a:any,i:number)=>[a.getX(i),a.getY(i),a.getZ(i)] as [number,number,number]
  const simple=[...renamed.keys()].map((i):Corner=>({p:three(p,i),n:three(n,i),rig:three(rig,i),part:own[rig.getW(i)]??rig.getW(i),kind:0,swell:three(swell,i),shade:swell.getW(i),mark:[0,0,0,rig.getW(i)?1:-1]}))
  people.push({female,lod:2,vertices:simple.length,indices:index.length,at:put(Buffer.concat([coarse(simple),indices(index)]))})
  console.log(name,'far off',simple.length,'corners',index.length/3,'triangles')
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
// Scarves and beanies are a thick knit, packs nylon.
finishes[34]=[9,.95,0,.55];finishes[18]=finishes[36]=[9,.94,0,.6];finishes[14]=[8,.62,0,.35]
// ---- packs, helmets, cranks and pedals: 48 bytes a corner, as in the car files -
const group=new T.Group(),gear:any[]=[];new DeliveryGear(group)
for(const m of group.children.slice(0,10) as T.InstancedMesh[]){
  const g=mergeVertices(m.geometry,1e-5),{position:p,normal:n,color:c,uv}=g.attributes,b=Buffer.alloc(p.count*48)
  for(let i=0;i<p.count;i++)[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),c.getX(i),c.getY(i),c.getZ(i),1,uv.getX(i),1-uv.getY(i)].forEach((v,k)=>b.writeFloatLE(v,i*48+k*4))
  gear.push({name:m.name,vertices:p.count,indices:g.index!.count,at:put(Buffer.concat([b,indices([...g.index!.array as any])]))})
  console.log(m.name,p.count,'corners',g.index!.count/3,'triangles')
}
const text=Buffer.from(JSON.stringify({people,streets,riders,finishes,gear})),pad=(4-text.length%4)%4,top=Buffer.alloc(8)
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
array('cloth',cloth(),SIZE,SIZE,false)
{
  const c:any=deliveryPrint()!.image
  array('print',[new Uint8Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data)],c.width,c.height,true)
}
process.exit(0)
