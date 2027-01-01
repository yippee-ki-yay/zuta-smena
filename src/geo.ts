import {coordinateSignals} from './signals'
import {savamala} from './spans/savamala'
import {underpass} from './spans/underpass'
import {motorwayCut,rampBed} from './motorway/cut'
import {brankova} from './spans/brankova'
import {railway} from './rail/ground'
import {apron} from './apron'
import {airfieldEdge} from './airport/field'
import {kerbAt,tapers,type Ease} from './kerbs'
import {decodeHeightfield} from './heightfield'
import {adjustProfiles,cuts} from './spans/profiles'
import {onWalkway,VERGE,walkways} from './spans/walkways'
import {pocketAt,pockets,type Pocket} from './spans/pockets'
import {applyLevels,flares,landfalls,Relief,type LevelData} from './spans/levels'
import { gunzipSync } from 'fflate'
import type { Surface } from './physics'
import type { Potholes } from './potholes'

import {grid,inside,inService,onMap} from './area'
import {cobbles} from './city-things/lists'
export {inside,onMap}
export const TILE = 512, SEA = 71.3
export const {west:XMIN,east:XMAX,north:ZMIN,south:ZMAX}=grid
export const CURB = .135, GRID = 16, W = (XMAX - XMIN) / GRID + 1
export const clamp = (a:number, min=0, max=1) => Math.max(min,Math.min(a,max))
export const mix = (a:number,b:number,t:number) => a+(b-a)*t
export const delta = (a:number,b:number) => Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const dist = (a:XZ,b:XZ) => Math.hypot(a.x-b.x,a.z-b.z)
export const heading = (a:XZ,b:XZ) => Math.atan2(b.x-a.x,a.z-b.z)
export const asLL = (p:XZ) => ({lat:44.81-p.z/111130,lon:20.46+p.x/79100})
export const tileKey = (tx:number,tz:number)=>tx+'_'+tz
export const tileAt = (x:number,z:number)=>tileKey(Math.floor(x/TILE),Math.floor(z/TILE))
export function random(seed:number) {
  return () => {
    let a=seed+=0x6D2B79F5
    a=Math.imul(a^(a>>>15),a|1);a^=a+Math.imul(a^(a>>>7),a|61)
    return ((a^a>>>14)>>>0)/4294967296
  }
}
export interface XZ {x:number; z:number}
export interface XYZ extends XZ {y:number}
export function factor(x:number,z:number,a:XZ,b:XZ) {
  const dx=b.x-a.x,dz=b.z-a.z
  return clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1))
}
export function d2Line(x:number,z:number,a:XZ,b:XZ) {
  const t=factor(x,z,a,b)
  return (x-mix(a.x,b.x,t))**2+(z-mix(a.z,b.z,t))**2
}
export async function packed(url:string) {
  const res=await fetch(url)
  if(!res.ok||res.headers.get('Content-Type')?.startsWith('text/html')) throw new Error('Missing map file '+url)
  if (typeof DecompressionStream!=='undefined'&& res.body)
    return new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  return gunzipSync(new Uint8Array(await res.arrayBuffer()))
}
export async function read<T>(url:string):Promise<T> { return JSON.parse(new TextDecoder().decode(await packed(url))) }
export class Heights {
  readonly relief?:Relief
  constructor(public data:Uint16Array,readonly levels?:LevelData){
    if(levels){
      this.relief=new Relief(levels)
      this.levels=this.relief.source
    }
  }
  /** `side` picks one of the two levels at a wall of the railway. */
  at(x:number,z:number,side=0) {
    const relief=this.relief?.at(x,z)??0
    const a=clamp((x-XMIN)/GRID,0,W-1.0001),b=clamp((z-ZMIN)/GRID,0,(ZMAX-ZMIN)/GRID-.0001)
    const i=a|0,j=b|0,t=a-i,k=b-j,n=j*W+i,d=this.data
    const y=60+.01*mix(mix(d[n],d[n+1],t),mix(d[n+W],d[n+W+1],t),k)
    if(x>-5700&&x< -2260&&z> -1980&&z<340){
      const cut=motorwayCut(x,z,y)
      const ground=x>-5270&&x< -3630&&z> -1000&&z<200?railway(x,z,cut,side):cut
      return rampBed(x,z,ground+relief)
    }
    if(x>-811&&x< -505&&z> -668&&z< -443)return brankova(x,z,x< -608?savamala(x,z,y):y)+relief
    return (x>400&&x<710&&z>1890&&z<2205?underpass(x,z,y):y)+relief
  }
}
export type Shape = number[]|number[][]
export function rings(s:Shape):number[][] {return Array.isArray(s[0])?s as number[][]:[s as number[]]}
export function decode(line:number[],ox=0,oz=0) {
  let p:XZ[]=[]
  for(let i=0;i<line.length;i+=2)p.push({x:ox+line[i]*.1,z:oz+line[i+1]*.1})
  return p
}
export function inRing(x:number,z:number,ring:number[]) {
  let c=false
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const ax=ring[i],az=ring[i+1],bx=ring[j],bz=ring[j+1]
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c
  }
  return c
}
/** Test a fixed set of separate footprints. Only cross the edges of a
 * polygon when the point lies within its bounds, including the boundary. */
export function inFootprints(polygons:[number,number][][]){
  const footprints=polygons.map(points=>{
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
    return {minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),ring:points.flat()}
  })
  return (x:number,z:number)=>{
    for(const f of footprints){
      if(x>=f.minX&&x<=f.maxX&&z>=f.minZ&&z<=f.maxZ&&inRing(x,z,f.ring))return true
    }
    return false
  }
}
export interface Outline { water:number[][][]; green:number[][][]; beaches?:number[][][] }
export type RawBuilding = [id:number,levels:number,height:number,style:number,flags:number,shape:Shape,no:string,shops?:Shop[]|0,color?:string,base?:number,entries?:Entry[]]
// Entrance confidence 2 marks a tagged door, 1 a wall address and 0 an inferred frontage.
export type Entry = [edge:number,offset:number,evidence:number,plate:string]
export type Shop = [edge:number,offset:number,category:number,name:string,trade?:string]
export type RawSurface = [[number,...Shape[]][],number[][],[number,Shape][],[number,number,number[]][],[number,number,number,string|number][]]
export type RawRoad = [id:number,idx:number,bits:number,lanes:number,width:number,forward:number,speed:number,name:number,coords:number[],profile:number[]|null,turns:string]
export type RoadData = [string[],RawRoad[],[number,number,number,number][]]
export type TerrainKind=Exclude<Surface,'road'>

// A sparse uniform grid avoids an all-city scan in physics, navigation and crowd updates.
export class Buckets<T> {
  cells=new Map<number,T[]>()
  empty:T[]=[]
  constructor(public size:number){}
  key(x:number,z:number) {return Math.floor(x/this.size)*131072+Math.floor(z/this.size)}
  insert(item:T,x:number,z:number,u=x,v=z,margin=0) {
    const s=this.size
    const a=Math.floor((Math.min(x,u)-margin)/s),b=Math.floor((Math.max(x,u)+margin)/s)
    const c=Math.floor((Math.min(z,v)-margin)/s),d=Math.floor((Math.max(z,v)+margin)/s)
    for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){
      const k=i*131072+j
      const cell=this.cells.get(k)
      if(cell)cell.push(item)
      else this.cells.set(k,[item])
    }
  }
  remove(item:T) {
    for(const cell of this.cells.values()){
      const i=cell.indexOf(item)
      if(i>=0)cell.splice(i,1)
    }
  }
  at(x:number,z:number) {return this.cells.get(this.key(x,z))||this.empty}
  within(x:number,z:number,r:number) {
    const s=this.size,a=Math.floor((x-r)/s),b=Math.floor((x+r)/s),c=Math.floor((z-r)/s),d=Math.floor((z+r)/s)
    const found=new Set<T>()
    for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){
      const cell=this.cells.get(i*131072+j)
      if(cell)for(const q of cell)found.add(q)
    }
    return found
  }
}
export const keyed=(x:number,z:number)=>Math.round(x*10)*1048576+Math.round(z*10)
export type TurnRule = [number,number,number,number,number]
/** `zoned` nodes are on the detailed map. Service nodes also allow fares. */
export interface RoadNode extends XZ { zoned?:boolean; service?:boolean; rules?:TurnRule[]; key:number; links:Segment[]; signal:number; direction:number; }
export interface Road {
  id:number; idx:number; bits:number; width:number; lanes:number; forward:number; limit:number; name:string; turns:string
  one:boolean; tunnel:boolean; bridge:boolean; points:RoadNode[]; segments:Segment[]; length:number
  /** Tapers of the left and the right kerb, where the street changes width. */
  kerbs?:[Ease[],Ease[]]
}
export type Shore=readonly [x:number,z:number,dx:number,dz:number]
export interface Segment {
  road:Road; i:number; a:RoadNode; b:RoadNode; length:number; along:number
  dx:number; dz:number; angle:number; ya:number; yb:number; elevated:boolean
  /** Extra half width of a deck at a and b, where a wider road narrows to it,
   * and the length over which each one tapers away. */
  flare?:[number,number,number]
  /** Where the deck comes down to a street past a and past b: a point there
   * and the direction away from the bridge. */
  shoreA:Shore|null
  shoreB:Shore|null
  /** Width of the walkway on the right of a river bridge. */
  walk?:number
  /** Small holes between the decks of a junction, paved level with the lanes. */
  pockets?:Pocket[]
}
export interface Snapped extends XYZ { seg:Segment; t:number; distance:number; angle:number }
export interface Travel {seg:Segment; rev:boolean}
export const from=(s:Travel)=>s.rev?s.seg.b:s.seg.a
export const to=(s:Travel)=>s.rev?s.seg.a:s.seg.b
export const angle=(s:Travel)=>s.seg.angle+(s.rev?Math.PI:0)
export function permitted(prev:Travel,seg:Segment){
  const rules=to(prev).rules
  if(!rules)return true
  for(const [inbound,,,outbound,only] of rules){
    if(prev.seg.road.id===inbound&&(only?outbound!==seg.road.id:outbound===seg.road.id))return false
  }
  return true
}
export function outgoing(node:RoadNode, allowReverse=false){
  const exits:Travel[]=[]
  for(const seg of node.links){
    if(seg.a===node)exits.push({seg,rev:false})
    else if(allowReverse||!seg.road.one)exits.push({seg,rev:true})
  }
  return exits
}
export function laneOffset(road:Road,rev:boolean,lane=0){
  if(road.lanes===1)return road.one?0: Math.max(0,road.width*.5-1.24)
  const w=road.width/road.lanes
  const n=rev?road.lanes-road.forward:road.forward
  return road.width*.5-(Math.min(lane,Math.max(n-1,0))+.5)*w
}
export const onSeg=(seg:Segment,t:number,off=0):XZ=>({
  x:mix(seg.a.x,seg.b.x,t)-seg.dz*off,
  z:mix(seg.a.z,seg.b.z,t)+seg.dx*off,
})
export function onLane(s:Travel,d:number,lane=0):XZ {
  const {seg,rev}=s
  const t=clamp(d/seg.length)
  return onSeg(seg,rev?1-t:t,laneOffset(seg.road,rev,lane)*(rev?-1:1))
}
export function closestT(seg:Segment,x:number,z:number){
  return clamp(((x-seg.a.x)*seg.dx+(z-seg.a.z)*seg.dz)/seg.length)
}
export function d2Seg(seg:Segment,x:number,z:number,t=closestT(seg,x,z)){
  return (x-mix(seg.a.x,seg.b.x,t))**2+(z-mix(seg.a.z,seg.b.z,t))**2
}

export function flareAt(s:Segment,d:number){
  const f=s.flare
  return f?Math.max(0,f[0]*(1-d/f[2]),f[1]*(1-(s.length-d)/f[2])):0
}

/** The drive in front of the Skupština, as mapped, runs through its steps and both flagpoles.
 * Take it round them. Decimetres, like the map. */
const detours:Record<number,number[]>={
  // The VMA service tunnel is a dead end inside the hospital. Only its
  // approach is at street level. End all three drives outside the doors.
  287857396:[5295,49978,5206,50037,5134,50096,5181,50215,5246,50314],
  429958422:[5434,49891,5705,50310],
  429958421:[5674,49739,5954,50146],
  590881012:[4139,-1700,4214,-1604,4261,-1552,4393,-1430,4448,-1386,4540,-1322],
  1010492017:[4540,-1322,4577,-1306,4614,-1300,4618,-1263,4613,-1226,4593,-1160,4562,-1024,4554,-990,4544,-931,4531,-880],
  1010492018:[4139,-1700,4121,-1729,4107,-1754,3894,-1903,3717,-1999,3602,-2073,3528,-2110]
}
export class Roads {
  readonly grid=new Buckets<Segment>(42)
  readonly nodes=new Map<number,RoadNode>()
  readonly roads:Road[]=[]
  readonly byId=new Map<number,Road>()
  readonly green:number[][][]
  readonly beaches:number[][][]
  readonly water:number[][][]
  readonly controls:RoadNode[]=[]
  readonly hydro=new Buckets<number[][]>(320)
  cover?:(x:number,z:number)=>TerrainKind|undefined
  railAt?:(x:number,z:number,radius:number,y:number)=>boolean
  potholes?:Potholes
  wet=0
  /** Packed snow, from 0 for a clear street to 1 in a heavy fall. Ploughs and grit keep the lanes better than the rest. */
  snow=0
  constructor(public land:Heights, data:RoadData, outline:Outline={water:[],green:[]},turns:TurnRule[]=[]){
    this.water=outline.water;this.green=outline.green;this.beaches=outline.beaches??[]
    for(const group of [this.water,this.green,this.beaches])for(const poly of group)for(const r of poly)for(let j=0;j<r.length;j++)r[j]*=.1
    for(const poly of this.water){
      let xmin=Infinity,zmin=Infinity,xmax=-Infinity,zmax=-Infinity
      for(let i=0;i<poly[0].length;i+=2){
        const x=poly[0][i],z=poly[0][i+1]
        xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z)
      }
      this.hydro.insert(poly,xmin,zmin,xmax,zmax)
    }
    const [names,raw,flags]=data
    for(const [id,idx,bits,lanes,width,forward,limit,n,mapped,profile,turns] of raw) {
      const coords=detours[id]??mapped
      const road:Road={id,idx,bits:cobbles.has(id)?bits|16:bits,lanes,width:width*.1,forward,limit,name:names[n],turns,one:!!(bits&1),bridge:!!(bits&2),tunnel:!!(bits&4),points:[],segments:[],length:0}
      this.roads.push(road);this.byId.set(id,road)
      let prev:RoadNode|undefined
      // West of its fourth node the yard lane behind Cetinjska 15 is a path to
      // a foot tunnel, narrower than a car. Segment numbers stay as mapped.
      for(let j=id===415643948&&coords[0]===4240&&coords[1]===-8963?6:0;j<coords.length;j+=2){
        const x=coords[j]*.1,z=coords[j+1]*.1,k=keyed(x,z)
        let node=this.nodes.get(k)
        if(!node){node={x,z,key:k,links:[],signal:0,direction:0,zoned:inside(x,z,20),service:inService(x,z,20)};this.nodes.set(k,node)}
        road.points.push(node)
        if(prev){
          const dx=x-prev.x,dz=z-prev.z,length=Math.sqrt(dx*dx+dz*dz)
          if(length<.03)continue
          const seg:Segment={road,i:j/2-1,a:prev,b:node,along:road.length,dx:dx/length,dz:dz/length,length,
            angle:Math.atan2(dx,-dz),ya:profile?profile[j/2-1]*.01:0,yb:profile?profile[j/2]*.01:0,elevated:!!profile,shoreA:null,shoreB:null}
          prev.links.push(seg);node.links.push(seg)
          this.grid.insert(seg,prev.x,prev.z,x,z,road.width*.5+4.1)
          road.length+=length;road.segments.push(seg)
        }
        prev=node
      }
    }
    for(const [x,z,flag,direction] of flags){
      const node=this.nodes.get(x*1048576+z)
      if(node){node.direction=direction;node.signal=flag;this.controls.push(node)}
    }
    // At Saborna crkva the light belongs at Kralja Petra. Keep the
    // separate zebra 35 m up Kneza Sime Markovića without a second light.
    const church=this.nodes.get(keyed(-645,-871.3))
    if(church?.signal===3)church.signal=2
    coordinateSignals(this.nodes.values())
    for(const rule of turns){
      const node=this.nodes.get(rule[1]*1048576+rule[2])
      if(node)(node.rules??=[]).push(rule)
    }
    adjustProfiles(this)
    if(land.levels)applyLevels(this,land.levels)
    flares(this,s=>s.road.tunnel||cuts.has(s))
    walkways(this)
    pockets(this)
    landfalls(this)
    tapers(this)
  }
  static async load(){
    const [h,r,o,turns,levels]=await Promise.all([packed('./map/terrain.bin'),read<RoadData>('./map/roads.bg'),read<Outline>('./map/outline.bg'),read<TurnRule[]>('./map/turns.bg'),read<LevelData>('./map/levels.bg')])
    return new Roads(new Heights(decodeHeightfield(h,W*((ZMAX-ZMIN)/GRID+1)),levels), r,o,turns)
  }
  isWater(x:number,z:number) {
    for(const p of this.hydro.at(x,z))if(inRing(x,z,p[0])&&!p.slice(1).some(h=>inRing(x,z,h)))return true
    return false
  }
  height(s:Segment,t:number){
    return s.elevated?mix(s.ya,s.yb,t):this.land.at(mix(s.a.x,s.b.x,t),mix(s.a.z,s.b.z,t))
  }
  snap(x:number,z:number,radius=100,y?:number,normalRoads=false,aim?:number):Snapped|null {
    let best=Infinity,res:Snapped|null=null
    for(const s of radius<4?this.grid.at(x,z):this.grid.within(x,z,radius)){
      if(normalRoads&&s.road.idx<2)continue
      const t=closestT(s,x,z),d2=d2Seg(s,x,z,t)
      if(d2>radius*radius)continue
      const p=onSeg(s,t)
      const h=s.elevated?mix(s.ya,s.yb,t):this.land.at(p.x,p.z)
      const score=Math.max(0,Math.sqrt(d2)-s.road.width*.42)+.08*Math.sqrt(d2)+(y===undefined?0:Math.abs(h-y)*2)
        +(aim===undefined?0:2*(1-(s.road.one?Math.cos(aim-s.angle):Math.abs(Math.cos(aim-s.angle)))))+(s.road.idx===0?.6:0)
      if(score>=best)continue
      best=score;res={...p,y:h,seg:s,t,distance:Math.sqrt(d2),angle:s.angle}
    }
    return res
  }
  place(x:number,z:number,dir?:number,allowSmall=false,y?:number){
    const hit=this.snap(x,z,130,y,!allowSmall,dir)??this.snap(x,z,300,y,false,dir)
    if(!hit)return null
    const s=hit.seg
    const rev=!s.road.one&&dir!==undefined&&Math.cos(s.angle-dir)<0
    const t=clamp(hit.t,.025,.975)
    const p=onSeg(s,t,(rev?-1:1)*laneOffset(s.road,rev))
    return {...p,y:s.elevated?this.height(s,t):this.land.at(p.x,p.z),heading:s.angle+(rev?Math.PI:0),road:s.road,seg:s}
  }
  // No allocations in the inner segment loop. refY keeps a wheel on its chosen deck at a crossing.
  ground=(x:number,z:number,refY:number):{y:number;surface:Surface;grip:number}=>{
    const base=this.land.at(x,z),slick=Math.max(this.wet*.28,this.snow*.34)
    let edge=1e6,deck=0,match=1e6,best=1e6,pad=0,roadGrip=1,covered=false
    for(const s of this.grid.at(x,z)){
      const t=closestT(s,x,z),d=Math.sqrt(d2Seg(s,x,z,t))-s.road.width*.5-(s.flare?flareAt(s,t*s.length):0)
        -(s.road.kerbs?kerbAt(s.road,(z-s.a.z)*s.dx-(x-s.a.x)*s.dz>0?1:0,s.along+t*s.length):0)
      if(s.elevated){
        const pocket=d>0&&s.pockets?pocketAt(s,(z-s.a.z)*s.dx-(x-s.a.x)*s.dz>0?1:-1,t*s.length):0
        if(d>(s.road.bridge?VERGE:1.15)&&d>pocket&&!onWalkway(s,x,z,d))continue
        // Beyond its end the deck has no say: the street there may climb or fall.
        const shore=t===0?s.shoreA:t===1?s.shoreB:null
        if(shore&&(x-shore[0])*shore[2]+(z-shore[1])*shore[3]>0)continue
        const h=mix(s.ya,s.yb,t), err=Math.abs(h-refY)+Math.max(0,d)*.5
        if(Math.abs(base-refY)<.3&&Math.abs(h-refY)>1.6)continue
        // Past an endpoint, another segment may continue the carriageway at
        // a different elevation. Prefer the piece the tyre projects onto.
        const extension=t===0?-(x-s.a.x)*s.dx-(z-s.a.z)*s.dz:t===1?(x-s.b.x)*s.dx+(z-s.b.z)*s.dz:0
        const weight=err+Math.max(extension,0)*1.45
        if(weight<best&&err<Math.max(2.35,Math.abs(base-refY)+.25)){
          deck=h;match=err;best=weight;covered=s.road.tunnel
          pad=pocket?0:d
        }
      }else if(d<edge){edge=d;roadGrip=s.road.bits&16?.88:1}
    }
    if(deck&&!(pad>.01&&edge<-.2&&Math.abs(base-refY)<match)){
      // The selected deck can be under a surface road at the same x,z.
      // Only the sheltered carriageway keeps its dry grip in a shower.
      return {y:deck+CURB*clamp(pad*5),surface:pad<.04?'road':'paving',grip:covered?1:1-slick}
    }
    if(edge>-.035&&apron(x,z))return {y:base,surface:'road',grip:1-slick}
    if(edge>-.035&&this.railAt?.(x,z,1.48,base))return {y:base,surface:'road',grip:.95-slick}
    // The rim of the airfield slopes up to the grass like the edge of a road.
    edge=Math.min(edge,airfieldEdge(x,z))
    if(edge<.04)return {y:base+CURB*clamp((edge+.035)*5),surface:'road',grip:roadGrip-slick}
    const cover=this.cover?.(x,z)??(edge>3&&this.isWater(x,z)?'water':'paving')
    return {y:cover==='water'?Math.min(SEA-1,base):base+CURB*clamp((edge+.035)*5),surface:cover,grip:1-Math.max(this.wet*.22,this.snow*.46)}
  }
}
