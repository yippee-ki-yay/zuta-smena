import {lowGraphics} from './render/low'
import * as T from 'three'
import {slavijaPaint,transitLanes,transitLettering,yellow} from './markings'
import {level} from './spans/decks'
import {retaining} from './spans/autokomanda'
import {isStone} from './city-things/lists'
import {kerbPaint} from './city-things/paint'
import {drawPothole} from './potholes'
import {brankovaWall} from './spans/brankova-wall'
import {pierColliders} from './spans/model'
import {lining,lens} from './spans/skin'
import {Builder, type P, UP} from './mesh'
import {addBatch, type Palette} from './materials'
import type {Collider} from './physics'
import type {Lamp} from './lighting'
import {furnish} from './motorway/furniture'
import {railwayWest} from './rail'
import {glazing,stairwells} from './novi/stairwell-mesh'
import {overpasses} from './motorway/overpass'
import {footbridges} from './motorway/footbridges'
import {signSteel} from './motorway/signs'
import {Roads, type Segment, type RoadNode, type XZ, onSeg, mix} from './geo'

export function lightPhase(t:number,axis:number) {
  const a=Math.cos(axis*2-.32)<0
  const seconds=(t+(a?16:0))%32
  return seconds<12.8?'green':seconds<15?'amber':'red'
}
// A signal may be mapped at the actual stop bar, or at the centre of a
// four-way junction. Queue on the approach side of the crossing road.
export function stopLine(n:RoadNode,s:Segment){
  let offset=n.signal&2?3.3:.9
  if(n.links.length<3)return offset
  for(const q of n.links){
    if(q===s||q.road.idx<2||q.road.bridge!==s.road.bridge)continue
    const cross=Math.abs(s.dx*q.dz-s.dz*q.dx)
    if(cross<.54)continue
    offset=Math.max(offset,Math.min(9.5,q.road.width*.5/Math.max(.77,cross)+.16))
  }
  return offset
}
function pad(n:RoadNode,s:Segment){
  if(n.signal&2)return 2.75
  let gap=0
  for(const q of n.links){
    if(q===s||q.road.idx<2||q.road.bridge!==s.road.bridge)continue
    if(Math.abs(q.dx*s.dx+q.dz*s.dz)<.80)gap=Math.max(gap,q.road.width*.5+1)
  }
  return gap
}
const paint=0xfff9e8
const line=(s:Segment,roads:Roads,d:number,r:number,dy=0):P=>{
  const t=d/s.length,p=onSeg(s,t,r)
  return [p.x,(s.elevated?mix(s.ya,s.yb,t):roads.land.at(p.x,p.z))+dy,p.z]
}
function strip(b:Builder,s:Segment,roads:Roads,d0:number,d1:number,r:number,w:number,col=paint,h=.032,k=5){
  const n=Math.ceil((d1-d0)/3.6)
  if(s.elevated)k=s.road.tunnel?18:17
  for(let j=0;j<n;j++){
    const a=mix(d0,d1,j/n),c=mix(d0,d1,(j+1)/n)
    b.quad(line(s,roads,a,r-w*.5,h),line(s,roads,c,r-w*.5,h),line(s,roads,c,r+w*.5,h),line(s,roads,a,r+w*.5,h),col,k,[0,0,w,c-a],1,UP)
  }
}
function arrow(b:Builder,s:Segment,roads:Roads,d:number,r:number,turn:string){
  const p=(f:number,x:number)=>line(s,roads,d+f,r+x,.034)
  strip(b,s,roads,d-2.2,d+.16,r,.17)
  if(turn.includes('through')||turn==='none'||!turn){
    strip(b,s,roads,d+.12,d+1.1,r,.17)
    b.tri(p(1.94,0),p(.66,-.43),p(.66,.43),paint,5,UP)
  }
  for(const a of [-1,1]){
    if(!turn.includes(a===1?'right':'left'))continue
    b.quad(p(-.26,0),p(.05,0),p(.75,a*.72),p(.49,a*.72),paint,5)
    b.tri(p(.33,a*.43),p(.93,a*.39),p(1.12,a*1.03),paint,5,UP)
  }
}
function marks(s:Segment,roads:Roads,b:Builder){
  const r=s.road,hw=r.width*.5,spacing=r.width/r.lanes
  if(r.name==='Trg Slavija'&&r.lanes===5||isStone(r.id))return
  const mask=transitLanes[r.id]||0
  if(mask)transitLettering(b,s,roads)
  const a=pad(s.a,s),v=s.length-pad(s.b,s)
  const primary=r.idx>=6
  if(r.idx>1&&r.lanes>1&&v>a){
    for(let c=1;c<r.lanes;c++){
      const middle=!r.one&&r.lanes-r.forward===c
      const off=c*spacing-hw
      if(!middle&&((mask>>c)^(mask>>(c-1)))&1){
        const dashed=r.turns&&r.length-s.along<28
        if(!dashed)strip(b,s,roads,a,v,off,.167,yellow)
        else for(let d=a;d<v;d+=3.5)strip(b,s,roads,d,Math.min(d+1.79,v),off,.155,yellow)
      }else if(middle&&(r.idx>3||s.elevated||r.lanes>=3)){
        strip(b,s,roads,a,v,off,.136)
        if(r.lanes>=4)strip(b,s,roads,a,v,off-.28,.122)
      }else if(r.idx>=3||r.lanes>2){
        // Broad short dashes set off the lane for joining and leaving.
        const joining=r.idx===10&&r.one&&c===r.lanes-1&&/Čarnojevića|Zagreb/.test(r.name)
        const period=joining?4.5:r.idx>=10?12:6,dash=joining?2.5:r.idx>=10?4:2.8
        const phase=s.along+s.road.id%3
        for(let d=Math.floor((a+phase)/period)*period-phase;d<v;d+=period){
          const first=Math.max(a,d),last=Math.min(v,d+dash)
          if(first<last-.09)strip(b,s,roads,first,last,off,joining?.3:.13)
        }
      }
    }
    if(primary&&!(r.bits&8)){
      for(const side of [-1,1]){
        const outer=!!(mask&(side===1?1<<(r.lanes-1):1))&&!s.elevated&&r.idx<10
        const col=outer?0xf6c54c:0xece9df
        if(r.idx>=8||outer||s.elevated)strip(b,s,roads,a,v,side*(hw-.26),.122,col)
      }
    }
    if(primary&&s.length>17&&r.turns&&!s.elevated&&r.length-s.along-s.length<23){
      const turns=r.turns.split('|')
      if(turns.length===r.lanes){
        turns.forEach((q,i)=>arrow(b,s,roads,v-7,-hw+spacing*(i+.5),q))
      }
    }
  }
}
function crosswalk(n:RoadNode,s:Segment,roads:Roads,b:Builder){
  const u=n===s.a?0:s.length,hw=s.road.width*.5
  if((n.signal&2)&&s.road.idx>0){
    const count=Math.max(3,Math.floor((2*hw-.5)/.95)),w=(2*hw-.55)/count
    const d=s.road.idx>=6?2.3:1.72
    for(let i=0;i<count;i++)strip(b,s,roads,u-d,u+d,(i+.5-count/2)*w,w*.52,paint,.041)
  }
  if(n.signal&5){
    for(const approach of n.links){
      const sign=n===approach.b?1:-1
      if(approach.road.idx<=1||n.direction&&n.direction!==sign||approach.road.one&&sign<0)continue
      const center=(sign===1?approach.length:0)-sign*stopLine(n,approach)
      const width=approach.road.width*(approach.road.one?1:.5)
      strip(b,approach,roads,center-.19,center+.19,approach.road.one?0:sign*width*.5,width-.39,paint,.04)
    }
  }
}
export class Pavement{
  fine=new T.Group()
  constructor(parent:T.Object3D,ox:number,oz:number,roads:Roads,mat:Palette,collide:(w:Collider)=>void,lamps:Lamp[]=[],stops:readonly {kind:number;x:number;z:number}[]=[]){
    const marksMesh=new Builder(),bridge=new Builder(),rail=new Builder(),skin=new Builder(),light=new Builder(),fast=new Builder()
    const inside=(a:XZ)=>a.x>=ox&&a.z>=oz&&a.x<ox+512&&a.z<oz+512
    for(const s of roads.grid.within(ox+256,oz+256,278)){
      if(inside(s.a)&&s.a.signal&&s.a.links[0]===s)crosswalk(s.a,s,roads,marksMesh)
      if(inside(s.b)&&s.b.signal&&s.b.links[0]===s)crosswalk(s.b,s,roads,marksMesh)
      if(!inside(onSeg(s,.5)))continue
      if(s.elevated)level(s,roads,bridge,rail,skin,light,collide)
      marks(s,roads,marksMesh)
      furnish(s,roads,fast,lamps,collide)
    }
    overpasses(ox,oz,roads,fast,rail,lamps,collide)
    railwayWest(ox,oz,roads.land,fast,rail,lamps,collide)
    footbridges(ox,oz,roads,fast,rail,collide)
    signSteel(roads,ox,oz,fast,collide)
    for(const hole of roads.potholes?.within(ox+256,oz+256,257)??[])if(inside(hole))drawPothole(marksMesh,hole,roads)
    kerbPaint(marksMesh,roads,stops,ox,oz)
    if(ox===0&&oz===512)slavijaPaint(marksMesh,roads)
    if(ox===512&&(oz===1536||oz===2048))retaining(roads,ox,oz,bridge,rail,collide)
    if((ox===-1024||ox===-512)&&oz===-1024)brankovaWall(roads,ox,oz,bridge,rail,collide)
    const glass=stairwells(roads,ox,oz,bridge,rail,lamps,collide)
    pierColliders(roads,ox,oz,collide)
    addBatch(this.fine,marksMesh.finish(),mat.markings)
    addBatch(parent,fast.finish(),mat.streets,true)
    addBatch(parent,bridge.finish(),mat.streets,true)
    if(glass.size)addBatch(parent,glass.finish(),glazing(),false,false)
    if(skin.size)addBatch(parent,skin.finish(),lining(mat),true)
    if(light.size)addBatch(parent,light.finish(),lens(mat),false,false)
    addBatch(this.fine,rail.finish(),mat.streets,true)
    parent.add(this.fine)
  }
  update(d:number){this.fine.visible=d<(lowGraphics.on?120:360)}
}
