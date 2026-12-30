import {lowGraphics} from './render/low'
import * as T from 'three'
import type {Lamp} from './lighting'
import {ApartmentLayer} from './apartment-layer'
import {MarketDoors} from './market-doors'
import type {ShopLight} from './shop-display'
import type {Trams} from './trams'
import {Horizon} from './horizon'
import earcut from 'earcut'
import {Builder,type P} from './mesh'
import {Palette,addBatch,addBuildings,destroy} from './materials'
import {hasTile} from './area'
import {TILE, tileKey, tileAt, read, Roads, Buckets, type TerrainKind, type XZ} from './geo'
import type {TileResult} from './tile.worker'
import {landmarks} from './landmarks'
import {LandmarkLayer} from './landmarks/layer'
import type {Collider} from './physics'
import type {TerrainProps} from './terrain'
import {addSpans} from './spans'
import {groundPaths} from './city-things/streets'
import {verges} from './city-trees/rows'
import {underLanes} from './mapped-walls'
import {wearPaths} from './motorway/edges'
import {Pavement} from './pavement'
import {silhouette} from './waterfront/towers'
import {handheld,uploadGeometryOnce} from './device'

export class Block{
  root=new T.Group()
  lamps:Lamp[]=[]
  readonly shopLights:ShopLight[]
  readonly apartments:ApartmentLayer
  readonly markets:MarketDoors[]=[]
  walls=new Buckets<Collider>(28)
  samples:Uint8Array
  private asphalt:Uint8Array
  props:TerrainProps
  materials:T.Material[]=[]
  shell:T.Mesh[]
  ornaments:T.Mesh[]
  distance=Infinity
  pavement:Pavement
  constructor(result:TileResult,public ox:number,public oz:number,roads:Roads,palette:Palette){
    const {buildings,ground}=result
    this.shopLights=buildings.shopLights
    const stone=palette.wall(buildings.signs),surface=palette.ground(ox,oz,ground.mask)
    this.materials.push(stone,surface)
    this.apartments=new ApartmentLayer(buildings.apartments,this.root,stone)
    if(buildings.markets.length){
      const glass=new T.MeshStandardMaterial({color:0xabcbd4,metalness:.37,roughness:.14,
        transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide})
      glass.forceSinglePass=true
      this.materials.push(glass)
      for(const market of buildings.markets){
        const doors=new MarketDoors(market,stone,glass)
        this.root.add(doors.root)
        this.markets.push(doors)
      }
    }
    this.root.name='Block '+result.key
    this.root.matrixAutoUpdate=false
    this.shell=addBuildings(this.root,buildings.shell,result.cells.shell,stone)
    this.ornaments=addBuildings(this.root,buildings.details,result.cells.details,stone)
    const floors=[addBatch(this.root,ground.floor,surface),addBatch(this.root,ground.edge,palette.streets),addBatch(this.root,ground.water,palette.water)]
    this.samples=ground.samples;this.asphalt=ground.tarmac;this.props=ground.props
    for(const w of buildings.walls)this.addWall(w)
    for(const w of ground.walls)if(!underLanes(w,roads))this.addWall(w)
    // The streets of Novi Beograd read the blind gables back from the walls.
    for(const mesh of this.shell)uploadGeometryOnce(mesh.geometry,['position','kind'])
    for(const mesh of [...this.ornaments,...floors])uploadGeometryOnce(mesh?.geometry)
    this.pavement=new Pavement(this.root,ox,oz,roads,palette,w=>this.addWall(w),this.lamps,this.props.street)
  }
  addWall(w:Collider){
    if(w.kind==='wall')this.walls.insert(w,w.x1,w.z1,w.x2,w.z2,1)
    else this.walls.insert(w,w.x,w.z,w.x,w.z,w.kind==='box'?Math.max(w.width,w.length):Math.max(w.radius,1))
  }
  update(d:number,x:number,z:number){
    this.distance=d
    // Near trim is split into cells. Avoid drawing the far side of a
    // 512 m block just because the taxi is next to one of its corners.
    for(const mesh of this.ornaments){
      const box=mesh.geometry.boundingBox
      const range=box?Math.hypot(Math.max(0,box.min.x-x,x-box.max.x),Math.max(0,box.min.z-z,z-box.max.z)):d
      mesh.visible=range<(lowGraphics.on?170:310)
      mesh.castShadow=range<(lowGraphics.on?60:140)
    }
    for(const mesh of this.shell)mesh.castShadow=d<(lowGraphics.on?60:180)
    this.pavement.update(d)
  }
  sample(x:number,z:number){return this.samples[Math.floor(z-this.oz)*512+Math.floor(x-this.ox)]}
  /** Whether the ground is a carriageway, wider at places than its lanes. */
  tarmac(x:number,z:number){
    const u=Math.floor((x-this.ox)*2),v=Math.floor((z-this.oz)*2)
    return !!(this.asphalt[(v>>1)*512+(u>>1)]>>(v&1)*2+(u&1)&1)
  }
  dispose(){destroy(this.root,this.materials)}
}
const distanceToTile=(tx:number,tz:number,x:number,z:number)=>Math.hypot(
  Math.max(Math.abs((tx+.5)*512-x)-256,0),
  Math.max(Math.abs((tz+.5)*512-z)-256,0))
interface Request {tx:number;tz:number;key:string;d:number}
type Tower=[id:number,height:number,outline:number[]]
interface HorizonTile {tx:number;tz:number;towers:Tower[];mesh?:T.Mesh}
export class City{
  trams?:Trams
  /** Christmas trees and figures that stand on the squares while the season is on. */
  festive?:{taken(x:number,z:number,r:number):boolean}
  tiles=new Map<string,Block>()
  private models:LandmarkLayer
  get places(){return this.models.places}
  exclude=new Set(landmarks.flatMap(l=>l.remove))
  private jobs=new Map<string,Request>()
  private backlog:Request[]=[]
  private workers:Worker[]=[]
  private completed:TileResult[]=[]
  private queueErrors=new Map<string,string>()
  private lastX=Infinity
  private lastZ=Infinity
  private refresh=true
  private horizon=new Map<string,HorizonTile>()
  private terrain:Horizon
  private get radius(){return handheld||lowGraphics.on?360:560}
  /** Look again at what is in range, after a change of graphics. */
  replan(){this.refresh=true}
  constructor(public scene:T.Scene,public roads:Roads,public palette:Palette){
    for(let i=0;i<Math.min(handheld?2:3,Math.max(1,navigator.hardwareConcurrency-2));i++){
      const w=new Worker(new URL('./tile.worker.ts',import.meta.url),{type:'module'})
      w.postMessage({heights:roads.land.data,levels:roads.land.levels,remove:[...this.exclude],base:new URL('./',document.baseURI).href,compact:handheld})
      w.onmessage=({data})=>{
        if(data.error){
          console.error(data.error)
          this.queueErrors.set(data.key,data.error);this.jobs.delete(data.key)
        }else this.completed.push(data)
        this.workers.push(w)
        this.dispatch()
      }
      w.onerror=e=>{console.error('World worker failed',e);this.queueErrors.set('*',e.message)}
      this.workers.push(w)
    }
    this.models=new LandmarkLayer(scene,roads,palette)
    this.terrain=new Horizon(scene,roads.land)
    roads.cover=this.cover
    addSpans(this.scene,this.roads,this.palette)
  }
  cover=(x:number,z:number):TerrainKind|undefined=>{
    const block=this.tiles.get(tileAt(x,z))
    if(!block)return
    const p=block.sample(x,z)
    return p===3?'water':p===2||p===5?'grass':'paving'
  }
  obstacles(x:number,z:number,r:number){
    const out:Collider[]=[]
    for(const block of this.tiles.values()){
      if(Math.abs(x-block.ox-256)>r+425||Math.abs(z-block.oz-256)>r+425)continue
      for(const c of block.walls.within(x,z,r))out.push(c)
    }
    return out
  }
  private dispatch(){
    while(this.workers.length&&this.backlog.length){
      const job=this.backlog.shift()!
      if(this.jobs.has(job.key)||this.tiles.has(job.key))continue
      this.jobs.set(job.key,job)
      const wear=wearPaths(this.roads,job.tx,job.tz),foot=wearPaths(this.roads,job.tx,job.tz,true),streets=groundPaths(this.roads,job.tx*TILE,job.tz*TILE),strips=verges(this.roads,job.tx*TILE,job.tz*TILE)
      this.workers.pop()!.postMessage({...job,wear,foot,streets,verges:strips},[wear.buffer,foot.buffer,streets.buffer,strips.buffer])
    }
  }
  async skyline(){
    const data=await read<Tower[]>('./map/horizon.bg')
    const reserve=(tower:Tower)=>{
      const r=tower[2]
      if(r.length<6)return
      const tx=Math.floor(r[0]/TILE),tz=Math.floor(r[1]/TILE),key=tileKey(tx,tz)
      let tile=this.horizon.get(key)
      if(!tile)this.horizon.set(key,tile={tx,tz,towers:[]})
      tile.towers.push(tower)
    }
    for(const tower of data){
      const id=tower[0]
      if(this.exclude.has(id))continue
      const parts=silhouette(id)
      if(parts)for(const [h,r] of parts)reserve([id,h*10,r])
      else reserve(tower)
    }
    this.updateHorizon(this.lastX,this.lastZ,2000)
  }
  private buildHorizon(towers:Tower[]){
    const b=new Builder()
    for(const [id,h,r] of towers){
      const y=this.roads.land.at(r[0],r[1]),col=[0xc3c3be,0xc4bbb1,0xb3b5b7,0xb4b7ba][Math.abs(id)%4]
      const roof=earcut(r)
      const vertex=(i:number):P=>[r[i*2],y+h*.1,r[i*2+1]]
      for(let j=0;j<roof.length;j+=3)b.tri(vertex(roof[j]),vertex(roof[j+2]),vertex(roof[j+1]),0x958e84,0,[0,1,0])
      for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
        const a:P=[r[j],y-15,r[j+1]],c:P=[r[i],y+h*.1,r[i+1]]
        b.quad(a,[a[0],c[1],a[2]],c,[c[0],a[1],c[2]],col,0,undefined,.41)
      }
    }
    return addBatch(this.scene,b.finish(),this.palette.solid,false,false)
  }
  // Keep outlines until a tile first comes into view. Build it immediately
  // at the original distance, then reuse its mesh on every return trip.
  private updateHorizon(x:number,z:number,range:number){
    for(const [key,tile] of this.horizon){
      if(this.tiles.has(key)||distanceToTile(tile.tx,tile.tz,x,z)>=range){
        tile.mesh?.removeFromParent()
      }else if(!tile.mesh){
        tile.mesh=this.buildHorizon(tile.towers)
        tile.towers.length=0
      }else if(!tile.mesh.parent)this.scene.add(tile.mesh)
    }
  }
  private plan(x:number,z:number,r:number){
    this.backlog=[]
    for(let tx=Math.floor((x-r)/TILE);tx<=Math.floor((x+r)/TILE);tx++)for(let tz=Math.floor((z-r)/TILE);tz<=Math.floor((z+r)/TILE);tz++){
      const d=distanceToTile(tx,tz,x,z)
      if(d>r||!hasTile(tx,tz))continue
      const key=tileKey(tx,tz)
      if(!this.jobs.has(key)&&!this.tiles.has(key)&&!this.queueErrors.has(key))this.backlog.push({tx,tz,key,d})
    }
    this.backlog.sort((a,b)=>a.d-b.d)
    this.dispatch()
    for(const [k,b] of this.tiles){
      const d=distanceToTile(b.ox/TILE,b.oz/TILE,x,z)
      if(d>this.radius+195){b.dispose();this.tiles.delete(k)}
      else b.update(d,x,z)
    }
    this.updateHorizon(x,z,lowGraphics.on?1500:2400)
    this.lastX=x;this.lastZ=z
    this.models.plan(x,z)
    this.terrain.update(x,z)
    this.refresh=false
  }
  private attach(x:number,z:number){
    const q=this.completed.shift()!
    const d=distanceToTile(q.tx,q.tz,x,z)
    this.jobs.delete(q.key)
    if(d>this.radius+220){q.ground.mask.close();q.buildings.signs.close();return}
    const block=new Block(q,q.tx*TILE,q.tz*TILE,this.roads,this.palette)
    this.tiles.set(q.key,block);block.update(d,x,z)
    this.scene.add(block.root)
    this.horizon.get(q.key)?.mesh?.removeFromParent()
  }
  async prepare(p:XZ,onProgress?:(n:number)=>void){
    const {x,z}=p
    // One dropped request used to fail every later recovery and map jump
    // until a reload. Retry those tiles. A worker that failed to start
    // is keyed '*' and stays fatal.
    for(const key of this.queueErrors.keys())if(key!=='*')this.queueErrors.delete(key)
    const nearby=this.models.prepare(x,z)
    this.plan(x,z,225)
    const count=this.jobs.size+this.backlog.length
    // A slow phone or connection may need a while. Only give up when nothing arrives any more.
    let start=performance.now()
    while(this.jobs.size||this.backlog.length||this.completed.length){
      if(this.queueErrors.size)throw new Error([...this.queueErrors.values()][0])
      if(performance.now()-start>45000)throw new Error('Local map took too long to load')
      if(this.completed.length){this.attach(x,z);start=performance.now()}
      onProgress?.(1-(this.jobs.size+this.backlog.length)/Math.max(1,count))
      await new Promise(resolve=>setTimeout(resolve,8))
    }
    await nearby
    if(this.queueErrors.size)throw new Error([...this.queueErrors.values()][0])
    this.refresh=true
  }
  begin(){
    this.skyline().catch(console.warn)
    this.models.begin().catch(console.warn)
  }
  update(x:number,z:number){
    if(this.refresh||Math.hypot(x-this.lastX,z-this.lastZ)>30)this.plan(x,z,this.radius)
    for(const block of this.tiles.values())if(block.distance<180)block.apartments.update(x,z)
    this.models.update()
    if(this.completed.length)this.attach(x,z)
  }
}
