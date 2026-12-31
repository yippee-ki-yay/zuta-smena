// Writes the city the browser game builds at run time to files for the native
// app. It runs the game's own classes, so every hand-made fix comes along.
//   node --import tsx native/tools/bake.mts [--around x,z,radius]
import './browser.mts'
import {root} from './browser.mts'
import {mkdirSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import * as T from 'three'

const out=join(root,'native/baked')
for(const d of ['tiles','landmarks','textures'])mkdirSync(join(out,d),{recursive:true})
const arg=process.argv.indexOf('--around')
const [cx,cz,radius]=arg>0?process.argv[arg+1].split(',').map(Number):[560,-20,620]

// Pictures are decoded by the native app. Here a name is enough.
const named=(name:string)=>{const t=new T.Texture();t.name=name;return t}
T.TextureLoader.prototype.loadAsync=async function(url:string){return named(url)}
T.TextureLoader.prototype.load=function(url:string){return named(url) as any}
T.ImageLoader.prototype.loadAsync=async function(url:string){return {width:1,height:1,src:url} as any}

await import('../../src/tile.worker.ts')
const {Roads,tileKey,TILE}=await import('../../src/geo.ts')
const {Palette}=await import('../../src/materials.ts')
const {City}=await import('../../src/city.ts')
const {hasTile}=await import('../../src/area.ts')
const {StreetLife}=await import('../../src/street.ts')
const {loadTrams}=await import('../../src/trams.ts')
const {plantBlock}=await import('../../src/trees.ts')
const {build,names:species}=await import('../../src/novi/trees-mesh.ts')
const {landmarks}=await import('../../src/landmarks.ts')
const {siteCode}=await import('../../src/landmarks/lighting.ts')
const {Potholes}=await import('../../src/potholes.ts')

const palette=new Palette() as any
for(const n of ['novi-leaves','clay_roof_tiles_02_diff','concrete_wall_004_diff','clean_asphalt_diff','asphalt_04_diff',
  'concrete_pavement_02_diff','leafy_grass_diff','asphalt_surface','citySurface','facadeColor'])palette.textures[n]=named(n)
const role=(name:string,extra={})=>{
  const m=new T.MeshStandardMaterial({name,vertexColors:true,side:T.DoubleSide})
  m.userData={role:name,...extra};return m
}
palette.streets=role('street');palette.markings=role('paint');palette.water=role('water');palette.solid=role('solid')
palette.wall=(signs:any)=>role('building',{signs})
palette.ground=(x:number,z:number,mask:any)=>role('ground',{mask})

// ---- files -----------------------------------------------------------------
type Out={meshes:any[];chunks:Buffer[];size:number}
const file=():Out=>({meshes:[],chunks:[],size:0})
const materials:any[]=[],materialIds=new Map<string,number>(),pictures=new Map<string,string>()
function picture(t:T.Texture|null|undefined):string|undefined{
  if(!t)return
  const known=pictures.get(t.source.uuid)
  if(known!==undefined)return known||undefined
  const image=t.image as any
  let name=''
  if(typeof image?.toBuffer==='function'){
    name='canvas-'+pictures.size+'.png';writeFileSync(join(out,'textures',name),image.toBuffer('image/png'))
  }else if(typeof image?.src==='string')name=image.src
  else if(t.name)name=t.name
  pictures.set(t.source.uuid,name)
  return name||undefined
}
function material(m:any,local=''){
  const d:any={role:m.userData.role??(m.userData.landmarkFinish!==undefined?'finish':'plain'),name:m.name||undefined,
    finish:m.userData.landmarkFinish,color:m.color?.toArray(),roughness:m.roughness,metalness:m.metalness,
    emissive:m.emissive&&m.emissive.getHex()?m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray():undefined,
    map:picture(m.map),emissiveMap:picture(m.emissiveMap),transparent:m.transparent||undefined,opacity:m.opacity,
    alphaTest:m.alphaTest||undefined,double:m.side===T.DoubleSide,vertexColors:!!m.vertexColors,unlit:m.isMeshBasicMaterial||undefined,tile:local||undefined}
  const key=JSON.stringify(d)
  let id=materialIds.get(key)
  if(id===undefined){id=materials.length;materials.push(d);materialIds.set(key,id)}
  return id
}
/** 28 bytes a corner: position from the origin of the file, normal and kind, linear colour, uv. */
function put(f:Out,mesh:any,ox:number,oy:number,oz:number,mat:number,extra:any={}){
  const g=mesh.geometry as T.BufferGeometry,p=g.attributes.position
  if(!p||!p.count)return
  const n=g.attributes.normal,c=g.attributes.color,uv=g.attributes.uv,kind=g.attributes.kind,special=g.attributes.windowData
  mesh.updateWorldMatrix(true,false)
  const world=mesh.matrixWorld as T.Matrix4,still=mesh.isInstancedMesh,at=new T.Vector3(),nn=new T.Vector3(),turn=new T.Matrix3().getNormalMatrix(world)
  const index=g.index,start=g.drawRange.start,count=Math.min(g.drawRange.count,(index?index.count:p.count)-start)
  if(!(count>0))return
  // Several cells share one set of corners: keep those that this one uses.
  const map=new Int32Array(p.count).fill(-1),list:number[]=[],idx=new Uint32Array(count)
  for(let i=0;i<count;i++){
    const v=index?index.getX(start+i):start+i
    if(map[v]<0){map[v]=list.length;list.push(v)}
    idx[i]=map[v]
  }
  const size=list.length,buf=Buffer.alloc(size*28),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
  for(let i=0;i<size;i++){
    const v=list[i],o=i*28
    at.fromBufferAttribute(p as any,v);if(!still)at.applyMatrix4(world).sub(new T.Vector3(ox,oy,oz))
    const q=[at.x,at.y,at.z]
    for(let k=0;k<3;k++){buf.writeFloatLE(q[k],o+k*4);lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k])}
    if(n){nn.fromBufferAttribute(n as any,v);if(!still)nn.applyMatrix3(turn);nn.normalize()}else nn.set(0,1,0)
    buf.writeInt8(Math.round(nn.x*127)||0,o+12);buf.writeInt8(Math.round(nn.y*127)||0,o+13);buf.writeInt8(Math.round(nn.z*127)||0,o+14)
    // Glass has no uv: that holds the place in the pane, kind the lit share
    // and alpha the room, so its colour stays whole.
    buf.writeUInt8(special?Math.round(special.getComponent(v,3)*255):kind?kind.getX(v):0,o+15)
    for(let k=0;k<4;k++){
      const value=k===3&&special?special.getComponent(v,2):c?(k<c.itemSize?c.getComponent(v,k):1):1
      buf.writeUInt8(Math.max(0,Math.min(255,Math.round(value*255))),o+16+k)
    }
    buf.writeFloatLE(special?special.getComponent(v,0):uv?uv.getX(v):0,o+20);buf.writeFloatLE(special?special.getComponent(v,1):uv?uv.getY(v):0,o+24)
  }
  const faces=Buffer.from(idx.buffer)
  const entry:any={material:mat,name:mesh.name||undefined,vertices:size,indices:count,at:f.size,min:lo,max:hi,...extra}
  f.chunks.push(buf,faces);f.size+=buf.length+faces.length
  if(still){
    const m=new T.Matrix4(),all:number[]=[]
    for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);m.premultiply(world);const e=m.elements.slice();e[12]-=ox;e[13]-=oy;e[14]-=oz;all.push(...e.map((v:number)=>+v.toFixed(5)))}
    entry.instances=all
  }
  f.meshes.push(entry)
}
function save(name:string,f:Out,head:any={}){
  const text=Buffer.from(JSON.stringify({...head,meshes:f.meshes})),pad=(4-text.length%4)%4
  const top=Buffer.alloc(8);top.writeUInt32LE(0x3143535a,0);top.writeUInt32LE(text.length+pad,4)
  writeFileSync(join(out,name),Buffer.concat([top,text,Buffer.alloc(pad,32),...f.chunks]))
  return f.meshes.reduce((n,m)=>n+m.indices/3*(m.instances?m.instances.length/16:1),0)
}

// ---- the city --------------------------------------------------------------
const t0=Date.now()
const scene=new T.Scene(),roads=await Roads.load()
const city=new City(scene,roads,palette) as any
const before=new Set<T.Object3D>(scene.children)
const trams=await loadTrams(city)
city.trams=trams;roads.railAt=trams.trackAt;roads.potholes=new Potholes(roads)
const props=new StreetLife(city) as any
city.models.prepare=async()=>{};city.models.plan=()=>{};city.models.update=()=>{}
console.log('map ready',Date.now()-t0,'ms')

const wanted:[number,number][]=[]
for(let tx=Math.floor((cx-radius)/TILE);tx<=Math.floor((cx+radius)/TILE);tx++)
  for(let tz=Math.floor((cz-radius)/TILE);tz<=Math.floor((cz+radius)/TILE);tz++){
    const d=Math.hypot(Math.max(Math.abs((tx+.5)*TILE-cx)-256,0),Math.max(Math.abs((tz+.5)*TILE-cz)-256,0))
    if(d<=radius&&hasTile(tx,tz))wanted.push([tx,tz])
  }
let total=0
const done:string[]=[]
for(const [tx,tz] of wanted){
  const key=tileKey(tx,tz),ox=tx*TILE,oz=tz*TILE,x=ox+256,z=oz+256,at=Date.now()
  await city.prepare({x,z})
  const block=city.tiles.get(key)
  if(!block){console.log('no tile',key);continue}
  trams.lay()
  block.distance=0
  const run=props.decorate(block);let step=run.next();while(!step.done)step=run.next()
  const f=file(),y0=Math.round(roads.land.at(x,z)),signs=(block.materials as any[]).find(m=>m.userData.signs)?.userData.signs,mask=(block.materials as any[]).find(m=>m.userData.mask)?.userData.mask
  if(signs)writeFileSync(join(out,'tiles',key+'.signs.png'),signs.toBuffer('image/png'))
  if(mask)writeFileSync(join(out,'tiles',key+'.mask.png'),mask.toBuffer('image/png'))
  // How far away the browser game still shows a piece, in metres.
  const detail=step.value.root,within=(c:any,o:any):boolean=>!!c&&(c===o||within(c.parent,o))
  const reach=(c:any)=>within(c,detail)?265:block.ornaments.includes(c)?310:within(c,block.pavement.fine)?360:within(c,block.pavement.rails)?560:undefined
  const add=(o:any)=>o.traverse((c:any)=>{
    if(!c.isMesh||c.userData.motionRoot)return
    const m=Array.isArray(c.material)?c.material[0]:c.material
    // Signs and ground masks belong to one tile, so their materials do too.
    put(f,c,ox,y0,oz,material(m,m.userData.role==='building'||m.userData.role==='ground'?key:''),{shadow:c.castShadow,reach:reach(c)})
  })
  add(block.root)
  if(!step.value.root.parent)add(step.value.root)
  const trees=plantBlock(block,roads,trams).map((t:any)=>[t.x-ox,t.y-y0,t.z-oz,t.h,t.w,t.novi,t.turn,...t.hue,t.lean??0,t.to??0].map(v=>+v.toFixed(4)))
  const walls=new Set<any>();for(const cell of block.walls.cells.values())for(const w of cell)walls.add(w)
  writeFileSync(join(out,'tiles',key+'.walls.json'),JSON.stringify([...walls]))
  writeFileSync(join(out,'tiles',key+'.surface.bin'),Buffer.from(block.samples))
  const bins=step.value.bins.map((b:any)=>[b.x-ox,b.y-y0,b.z-oz])
  const tris=save('tiles/'+key+'.zsc',f,{origin:[ox,y0,oz],lamps:block.lamps.map((l:any)=>[l.x-ox,l.y-y0,l.z-oz,+l.warm,l.reach]),
    shopLights:block.shopLights.map((l:any)=>({...l,x:l.x-ox,y:l.y-y0,z:l.z-oz})),trees,bins})
  total+=tris;done.push(key)
  console.log(key,f.meshes.length,'meshes',Math.round(tris),'triangles',trees.length,'trees',block.lamps.length,'lamps',walls.size,'walls',Date.now()-at,'ms')
}

// Bridges, tram rails and signs that stand in the scene rather than in a tile.
{
  const f=file()
  for(const o of scene.children){
    if([...city.tiles.values()].some((b:any)=>b.root===o)||o.name==='Street lighting')continue
    o.traverse((c:any)=>{
      if(!c.isMesh||!c.geometry.attributes.position?.count||c.isInstancedMesh&&!c.count)return
      const m=Array.isArray(c.material)?c.material[0]:c.material
      c.geometry.computeBoundingSphere();const s=c.geometry.boundingSphere.clone().applyMatrix4(c.matrixWorld)
      if(Math.hypot(s.center.x-cx,s.center.z-cz)>radius+s.radius+1500)return
      put(f,c,cx,80,cz,material(m))
    })
  }
  console.log('shared',f.meshes.length,'meshes',Math.round(save('shared.zsc',f,{origin:[cx,80,cz]})),'triangles')
}
{
  const f=file(),leaves=material(Object.assign(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),{userData:{role:'tree'}}))
  const {geometry}=await import('../../src/materials.ts')
  for(let k=0;k<species.length;k++)for(let lod=0;lod<3;lod++)put(f,new T.Mesh(geometry(build(k,lod).finish())),0,0,0,leaves,{species:k,name:species[k],lod})
  save('trees.zsc',f)
}
let sites=0
const placed:any[]=[]
for(const l of landmarks as any[]){
  const d=Math.hypot(l.x-cx,l.z-cz)
  if(d>radius+1900)continue
  const lod:any=await l.build(),f=file(),y=roads.land.at(l.x,l.z)+.115
  const near=d<radius+l.radius
  for(const [i,level] of lod.levels.entries()){
    if(i===0&&!near)continue
    level.object.updateMatrixWorld(true)
    level.object.traverse((c:any)=>{if(c.isMesh)put(f,c,0,0,0,material(c.material),{lod:i,shadow:c.castShadow})})
  }
  total+=save('landmarks/'+l.id+'.zsc',f,{origin:[l.x,y,l.z],radius:l.radius,code:siteCode(l.id)});sites++
  placed.push({id:l.id,at:[l.x,y,l.z],radius:l.radius,near})
}
writeFileSync(join(out,'city.json'),JSON.stringify({around:[cx,cz,radius],tiles:done,landmarks:placed,materials},null,1))
console.log(done.length,'tiles',sites,'landmarks',Math.round(total),'triangles',materials.length,'materials',Math.round((Date.now()-t0)/1000),'s')
process.exit(0)
