import * as T from 'three'
import {finishMaterial,type Landmark} from './runtime'
import type {Palette} from '../materials'
import {siteCode,skylineMaterial} from './lighting'
import {uploadGeometryOnce} from '../device'
import {clipRanges,vertexSphere} from '../render/mesh-bounds'
import {fixedScenery} from '../render/surfaces'

/** The side of one part of the skyline. A smaller one draws less behind the taxi, a larger one takes fewer draws. */
export const SECTOR=768
export const sectorOf=(x:number,z:number)=>Math.floor(x/SECTOR)+'_'+Math.floor(z/SECTOR)
interface Span{index:T.BufferAttribute;start:number;faces:Uint32Array}
interface Sector{root:T.Group;sites:readonly Landmark[];waiting:Landmark[];pieces:Map<number,Piece[]>;
  spans:Map<string,Span[]>;done:boolean}
interface Piece{site:Landmark;geometry:T.BufferGeometry;y:number}

/** Join the models of many sites into one mesh for each finish. Every vertex carries the place of
 * its own site, so the walls, windows and lamps come out exactly as they do on a model of its own. */
export function join(pieces:readonly Piece[],cx:number,cz:number,code:(id:string)=>number){
  let vertices=0,indices=0
  for(const {geometry} of pieces){vertices+=geometry.attributes.position.count;indices+=geometry.index!.count}
  const position=new Float32Array(vertices*3),normal=new Int8Array(vertices*3),color=new Uint8Array(vertices*3),
    site=new Float32Array(vertices*4),index=new Uint32Array(indices)
  const first=pieces[0].geometry
  const uv=first.attributes.uv&&new Float32Array(vertices*2)
  const Rooms=first.attributes.windowData?.array.constructor as Uint8ArrayConstructor|undefined
  const rooms=Rooms&&new Rooms(vertices*4)
  const spans:[string,number,Uint32Array][]=[]
  let v=0,f=0
  for(const {site:l,geometry,y} of pieces){
    const a=geometry.attributes,p=a.position.array,n=a.position.count
    const dx=l.x-cx,dz=l.z-cz,kind=code(l.id)
    for(let i=0;i<n;i++){
      const at=(v+i)*3,s=(v+i)*4
      position[at]=p[i*3]+dx;position[at+1]=p[i*3+1]+y;position[at+2]=p[i*3+2]+dz
      site[s]=dx;site[s+1]=y;site[s+2]=dz;site[s+3]=kind
    }
    normal.set(a.normal.array,v*3);color.set(a.color.array,v*3)
    uv?.set(a.uv.array,v*2);rooms?.set(a.windowData.array,v*4)
    const source=geometry.index!.array,faces=new Uint32Array(source.length)
    for(let i=0;i<source.length;i++)faces[i]=source[i]+v
    index.set(faces,f)
    spans.push([l.name,f,faces])
    v+=n;f+=faces.length
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index,1))
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  g.setAttribute('color',new T.BufferAttribute(color,3,true))
  g.setAttribute('site',new T.BufferAttribute(site,4))
  if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(rooms)g.setAttribute('windowData',new T.BufferAttribute(rooms,4,true))
  g.boundingSphere=vertexSphere(position)
  return {geometry:g,spans}
}

/** The far landmarks. Each used to be drawn by itself, several hundred draws for a view down one
 * street. Now a part of the city is a handful, and a site steps out of it once the taxi is near
 * enough for its detailed model. */
export class Skyline{
  private root=new T.Group()
  private sectors=new Map<string,Sector>()
  private grid=new Map<string,Landmark[]>()
  private materials=new Map<number,T.MeshStandardMaterial>()
  private hidden=new Set<string>()
  constructor(scene:T.Scene,sites:readonly Landmark[],private open:(id:string)=>T.Object3D|undefined,
    private ground:(x:number,z:number)=>number,private palette:Palette){
    this.root.name='Skyline'
    this.root.matrixAutoUpdate=false
    // The street probe sees 244 m, and a site this near has a model of its own.
    this.root.userData.omitFromProbe=true
    scene.add(this.root)
    // One of each program, linked behind the loading screen with the rest of the city.
    for(const kind of [0,1,8]){
      const mesh=new T.Mesh(new T.BufferGeometry(),this.material(kind))
      mesh.visible=false
      this.root.add(mesh)
    }
    for(const l of sites){
      const key=sectorOf(l.x,l.z),list=this.grid.get(key)
      if(list)list.push(l);else this.grid.set(key,[l])
    }
  }
  private material(kind:number){
    let m=this.materials.get(kind)
    if(!m){
      m=skylineMaterial(finishMaterial(kind),this.palette)
      // Glass sits a few centimetres before its wall, less than one step of the depth buffer at this
      // distance. Half a step towards the eye keeps it from flickering into the wall.
      if(kind){m.polygonOffset=true;m.polygonOffsetUnits=-1}
      this.materials.set(kind,m)
    }
    return m
  }
  /** Which parts to keep. Nearest first, and gone only once well out of range. */
  plan(x:number,z:number,range:number,buffer:number){
    for(const [key,sites] of this.grid){
      const d=Math.min(...sites.map(l=>Math.hypot(x-l.x,z-l.z))),sector=this.sectors.get(key)
      if(sector&&d>range+buffer){this.drop(sector);this.sectors.delete(key)}
      else if(!sector&&d<=range)this.sectors.set(key,{root:new T.Group(),sites,waiting:[...sites],pieces:new Map(),spans:new Map(),done:false})
    }
    this.queue=[...this.sectors.values()].filter(s=>!s.done).map(s=>({s,d:Math.min(...s.sites.map(l=>Math.hypot(x-l.x,z-l.z)))}))
      .sort((a,b)=>b.d-a.d).map(q=>q.s)
  }
  private queue:Sector[]=[]
  /** Read a few models in each frame, then join them one finish at a time, so no frame waits for a whole
   * part of the city. It goes up once it is complete.
   * After a jump across the map the whole distance is missing, and may take more of a few frames. */
  update(budget=this.queue.length>5?5:1.4){
    const start=performance.now()
    while(this.queue.length&&performance.now()-start<budget){
      const sector=this.queue[this.queue.length-1],l=sector.waiting.pop()
      if(!l){if(this.raise(sector))this.queue.pop();continue}
      const model=this.open(l.id),y=this.ground(l.x,l.z)+.115
      model?.traverse(o=>{
        if(!(o instanceof T.Mesh))return
        const kind=(o.material as T.Material).userData.landmarkFinish as number,list=sector.pieces.get(kind)
        const piece={site:l,geometry:o.geometry as T.BufferGeometry,y}
        if(list)list.push(piece);else sector.pieces.set(kind,[piece])
      })
    }
  }
  /** True once the part stands in the city. */
  private raise(sector:Sector){
    const next=sector.pieces.entries().next().value
    const [sx,sz]=sectorOf(sector.sites[0].x,sector.sites[0].z).split('_').map(n=>(+n+.5)*SECTOR)
    sector.root.position.set(sx,0,sz)
    if(next){
      const [kind,pieces]=next
      sector.pieces.delete(kind)
      const {geometry,spans}=join(pieces,sx,sz,siteCode)
      const mesh=new T.Mesh(geometry,this.material(kind))
      clipRanges(mesh)
      mesh.name='Skyline · '+kind
      mesh.receiveShadow=true
      // Behind everything near, and in the order of a single model. This far away panes and walls
      // can share a depth, and the later one shows.
      mesh.renderOrder=1+kind
      // The faces stay in memory, to take single sites out and put them back.
      const index=geometry.index!
      geometry.setIndex(null);uploadGeometryOnce(geometry);geometry.setIndex(index)
      for(const [name,start,faces] of spans){
        const list=sector.spans.get(name),span={index,start,faces}
        if(list)list.push(span);else sector.spans.set(name,[span])
      }
      sector.root.add(mesh)
    }
    if(sector.pieces.size)return false
    sector.done=true
    fixedScenery(sector.root)
    for(const l of sector.sites)if(this.hidden.has(l.name))this.fill(sector,l.name,false)
    this.root.add(sector.root)
    return true
  }
  private fill(sector:Sector,name:string,on:boolean){
    for(const {index,start,faces} of sector.spans.get(name)??[]){
      const all=index.array as Uint32Array
      // Every corner in one place is a triangle that is never drawn.
      if(on)all.set(faces,start);else all.fill(faces[0],start,start+faces.length)
      index.addUpdateRange(start,faces.length)
      index.needsUpdate=true
    }
  }
  /** Take a site out while its detailed model stands in the street, and put it back after. */
  show(l:Landmark,on:boolean){
    if(this.hidden.has(l.name)!==on)return
    if(on)this.hidden.delete(l.name);else this.hidden.add(l.name)
    const sector=this.sectors.get(sectorOf(l.x,l.z))
    if(sector?.done)this.fill(sector,l.name,on)
  }
  private drop(sector:Sector){
    sector.root.removeFromParent()
    for(const o of sector.root.children)(o as T.Mesh).geometry.dispose()
  }
}
