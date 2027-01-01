// Writes the picture arrays and the car for the native app.
//   node --import tsx native/tools/bake-art.mts [cars]
import './browser.mts'
import {root} from './browser.mts'
import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'

const out=join(root,'native/baked'),pub=join(root,'public')
mkdirSync(join(out,'textures'),{recursive:true});mkdirSync(join(out,'cars'),{recursive:true})
const linear=Float32Array.from({length:256},(_,i)=>{const n=i/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4})
const encode=(v:number)=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055))
/** Halve a picture. Colours are averaged as light, not as bytes. */
function half(p:Uint8Array,w:number,h:number,srgb:boolean){
  const W=Math.max(1,w>>1),H=Math.max(1,h>>1),q=new Uint8Array(W*H*4)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<4;k++){
    let sum=0
    for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){
      const v=p[(Math.min(h-1,y*2+j)*w+Math.min(w-1,x*2+i))*4+k];sum+=srgb&&k<3?linear[v]:v
    }
    q[(y*W+x)*4+k]=srgb&&k<3?encode(sum/4):Math.round(sum/4)
  }
  return q
}
/** magic, width, height, layers, mips, srgb, then each layer with its mips. */
function array(name:string,layers:Uint8Array[],side:number,srgb:boolean,tall=side){
  const mips=Math.floor(Math.log2(Math.max(side,tall)))+1,parts:Uint8Array[]=[new Uint8Array(new Uint32Array([0x3154535a,side,tall,layers.length,mips,+srgb]).buffer)]
  for(const first of layers){let p=first,w=side,h=tall
    for(let m=0;m<mips;m++){parts.push(p);if(m<mips-1){p=half(p,w,h,srgb);w=Math.max(1,w>>1);h=Math.max(1,h>>1)}}}
  writeFileSync(join(out,'textures',name+'.zst1'),Buffer.concat(parts))
  console.log(name,side+'x'+tall,layers.length,'layers')
}
const raw=async(file:string,side?:number,flip=false)=>{
  let s=sharp(join(pub,file)).ensureAlpha();if(flip)s=s.flip();if(side)s=s.resize(side,side,{kernel:'lanczos3'})
  const {data,info}=await s.raw().toBuffer({resolveWithObject:true});return {data:new Uint8Array(data),w:info.width,h:info.height}
}
if(process.argv[2]!=='cars'){
{
  const {ironwork}=await import('../../src/render/ironwork.ts')
  const main=await raw('textures/city-surfaces.webp'),n=512*512*4,layers:Uint8Array[]=[]
  for(let i=0;i<16;i++)layers.push(main.data.slice(i*n,(i+1)*n))
  layers.push(new Uint8Array(ironwork()))
  for(const strip of ['novi-surfaces','quarter-surfaces']){
    const s=await raw('textures/'+strip+'.webp')
    for(let at=0;at<s.data.length;at+=2*n){const l=s.data.slice(at,at+n);for(let j=3;j<n;j+=4)l[j]=s.data[at+n+j-3];layers.push(l)}
  }
  array('surfaces',layers,512,false)
}
const {facadeNames}=await import('../../src/city-surfaces.ts')
array('facades',await Promise.all(facadeNames.map(async n=>(await raw('textures/'+n+'.webp',undefined,true)).data)),1254,true)
mkdirSync(join(out,'public/map'),{recursive:true})
await sharp(join(pub,'map/terrain-far.webp')).resize(2048).png().toFile(join(out,'public/map/terrain-far.png'))
array('scans',await Promise.all(['clean_asphalt_diff','asphalt_04_diff','concrete_wall_004_diff','concrete_pavement_02_diff','leafy_grass_diff','clay_roof_tiles_02_diff']
  .map(async n=>(await raw('textures/'+n+'.webp',1024,true)).data)),1024,true)
array('repairs',[(await raw('textures/asphalt_surface.webp',1024,true)).data],1024,false)
{const l=await raw('textures/novi-leaves.webp',undefined,true);array('leaves',[l.data],l.w,true,l.h)}
{
  // Landmark finishes: ten small tiles after the ten the game paints itself.
  const {finishMaterial}=await import('../../src/landmarks/runtime.ts')
  const doc=(globalThis as any).document,layers:Uint8Array[]=[];(globalThis as any).document=undefined
  for(let k=0;k<10;k++){const m:any=finishMaterial(k).map;layers.push(m?new Uint8Array(m.image.data):new Uint8Array(512*512*4).fill(255))}
  ;(globalThis as any).document=doc
  for(const n of ['sheet','canvas','boards','asphalt','slabs','foliage','shelves','tiles','flowers','fruit']){
    const l=(await raw('textures/finish/'+n+'.webp',512,true)).data
    layers.push(l)
  }
  array('finishes',layers,512,false)
}
}
// ---- cars ------------------------------------------------------------------
const {MeshoptDecoder}=await import('three/examples/jsm/libs/meshopt_decoder.module.js');await MeshoptDecoder.ready
const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js')
const T=await import('three')
{
  // Dials and display as the web game draws them, for cars/ in trim.wesl: both
  // faces dark and lit, then strips of the display with every digit three times
  // and every gear, and last the writing on the tyres.
  const {Instruments}=await import('../../src/driver/instruments.ts')
  const root=new T.Group(),board=new Instruments(root),art=root.children.map((c:any)=>c.material.emissiveMap.image)
  const look=(kph:number,gear:number,lights:boolean)=>board.update({speed:kph/3.6,gear,lights,night:true,transmission:'auto',rpm:900} as any)
  const sheet=(from?:any)=>{const c=(globalThis as any).document.createElement('canvas');c.width=c.height=512;if(from)c.getContext('2d').drawImage(from,0,0,512,512);return c}
  const layers:any[]=[]
  for(const face of [0,1])for(const lights of [false,true]){look(0,1,lights);layers.push(sheet(art[face]))}
  for(let k=0;k<3;k++)layers.push(sheet())
  for(let row=0;row<11;row++){
    // A hundred shows the two noughts, nothing at all the empty places.
    look(row===0?100:row===10?0:row*111,Math.min(row,6)-1,true)
    layers[4+(row>>2)].getContext('2d').drawImage(art[2],0,(row&3)*128,512,128)
  }
  const c=layers[6].getContext('2d')
  c.fillStyle='#000';c.fillRect(0,384,512,128);c.fillStyle='#fff';c.textBaseline='middle'
  c.font='bold 50px Arial,sans-serif';c.fillText('BALKAN',14,416,190)
  c.font='bold 25px Arial,sans-serif';c.fillText('RADIAL',222,404,92);c.fillText('TUBELESS',222,430,92)
  c.font='bold 36px Arial,sans-serif';c.fillText('145 SR 13',334,416,164)
  const bytes=layers.map(l=>{const d=l.getContext('2d').getImageData(0,0,512,512).data;return new Uint8Array(d.buffer,d.byteOffset,d.length)})
  array('../cars/dials',bytes,512,true)
  if(process.argv.includes('--look'))for(const [i,l] of layers.entries())writeFileSync(process.argv.at(-1)!+i+'.png',l.toBuffer('image/png'))
  array('../cars/grain',[(await raw('yugo/trim.webp')).data],512,false)
}
// The web game's shader paints the driver. Here his colours go into the
// vertices, which are dense enough: skin from the picture, then glasses,
// metal, and the towel with its two stripes.
const portrait=await raw('yugo/driver.webp')
const step=(a:number,b:number,v:number)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
function dress(id:number,u:number,v:number){
  if(id<.5){
    const x=Math.floor((u-Math.floor(u))*portrait.w)%portrait.w,y=Math.min(portrait.h-1,Math.max(0,Math.floor(v*portrait.h))),o=(y*portrait.w+x)*4
    return [0,1,2].map(k=>linear[portrait.data[o+k]])
  }
  if(id<1.5)return [.06,.05,.04]
  if(id<4.5||id>5.5)return [1,1,1]
  const h=v*100,stripe=step(-.4,.4,h-19)*step(-.4,.4,25.5-h)+step(-.4,.4,h-32)*step(-.4,.4,38.5-h)
  return [[.026,.76],[.124,.68],[.138,.47]].map(([a,b])=>a+(b-a)*stripe)
}
for(const [id,path] of [['yugo','yugo/yugo45.glb'],...readdirSync(join(pub,'cars')).filter(f=>f.endsWith('.glb')).map(f=>[f.slice(0,-4),'cars/'+f])]){
  const b=readFileSync(join(pub,path)),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const gltf:any=await new Promise((ok,no)=>loader.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length) as ArrayBuffer,'',ok,no))
  gltf.scene.updateMatrixWorld(true)
  const meshes:any[]=[],chunks:Buffer[]=[];let size=0,tris=0
  gltf.scene.traverse((c:any)=>{
    if(!c.isMesh)return
    const g=c.geometry,p=g.attributes.position,n=g.attributes.normal,col=g.attributes.color,uv=g.attributes.uv,skin=c.name==='Driver'?g.attributes.uv1:null,m=c.material,count=p.count
    // Every part keeps its own pivot: wheels, needles and doors turn on it.
    const turn=new T.Quaternion(),scale=new T.Vector3(),at=new T.Vector3();c.matrixWorld.decompose(at,turn,scale)
    const buf=Buffer.alloc(count*48)
    for(let i=0;i<count;i++){
      const o=i*48,q=[p.getX(i)*scale.x,p.getY(i)*scale.y,p.getZ(i)*scale.z]
      q.forEach((v,k)=>buf.writeFloatLE(v,o+k*4));[n.getX(i),n.getY(i),n.getZ(i)].forEach((v,k)=>buf.writeFloatLE(v,o+12+k*4))
      const tint=skin?dress(uv.getX(i)*8,skin.getX(i),skin.getY(i)):[1,1,1]
      for(let k=0;k<4;k++)buf.writeFloatLE((tint[k]??1)*(col?(k<col.itemSize?col.getComponent(i,k):1):1),o+24+k*4)
      buf.writeFloatLE(uv?uv.getX(i):0,o+40);buf.writeFloatLE(uv?uv.getY(i):0,o+44)
    }
    const idx=Buffer.from(Uint32Array.from(g.index.array).buffer)
    meshes.push({name:c.name,material:m.name,vertices:count,indices:g.index.count,at:size,pos:at.toArray(),turn:turn.toArray(),
      color:m.color.toArray(),roughness:m.roughness,metalness:m.metalness,emissive:m.emissive.toArray(),clearcoat:m.clearcoat??0,clearcoatRoughness:m.clearcoatRoughness??0,opacity:m.opacity,transparent:m.transparent,double:m.side===T.DoubleSide})
    chunks.push(buf,idx);size+=buf.length+idx.length;tris+=g.index.count/3
  })
  const text=Buffer.from(JSON.stringify({meshes})),pad=(4-text.length%4)%4,top=Buffer.alloc(8);top.writeUInt32LE(0x3152435a,0);top.writeUInt32LE(text.length+pad,4)
  writeFileSync(join(out,'cars',id+'.zcr'),Buffer.concat([top,text,Buffer.alloc(pad,32),...chunks]))
  console.log(id,meshes.length,'parts',tris,'triangles',id==='yugo'?meshes.map(m=>m.name+'@'+m.pos.map((v:number)=>v.toFixed(2))).join(' '):'')
}
process.exit(0)
