// Regenerate with node --import tsx scripts/taxi/stops.mjs
import {gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import {Roads,Heights,d2Seg,dist,onSeg,inside,clamp,from,to,angle,delta,permitted} from '../../src/geo.ts'
import {TramNetwork} from '../../src/trams/network.ts'
import {routeBetween} from '../../src/navigation.ts'
import {staticGap,parkedCenters} from './stops-clearance.mjs'
import {noStopping} from './stops-restrictions.mjs'
import {createPhysics} from '../../src/physics.ts'
import {departure} from './departure.mjs'
import {targets} from './stops-anchors.mjs'

const read=file=>gunzipSync(readFileSync('public/'+file))
const json=name=>JSON.parse(read(name+'.bg'))
const terrain=read('map/terrain.bin')
const roads=new Roads(new Heights(new Uint16Array(terrain.buffer,terrain.byteOffset,terrain.byteLength/2),json('map/levels')),
  json('map/roads'),json('map/outline'),json('map/turns'))
const trams=new TramNetwork(roads,json('trams/network'))
const tau=Math.PI*2
// The graph's 128 flag combines restrictions on either side. The single
// exception below is for the explicitly mapped parking:left=yes side only.
const sideAllowed=(r,rev)=>r.id===1104022949?rev:!noStopping.has(r.id)&&!(r.bits&128)
const fitsRoad=road=>!((road.bits&14)||road.width<4.38||road.limit>60||
  ![2,3,4,6,8].includes(road.idx)||!road.name)
const tiles=new Map()
function extras(u,v){
  const id=u+'_'+v
  if(!tiles.has(id)){
    const extra=json('map/s/'+id)[4].map(([k,x,z])=>({k,x:u*512+x*.1,z:v*512+z*.1}))
    tiles.set(id,extra)
  }
  return tiles.get(id)
}
function obstacles(x,z){
  const result=[]
  for(let u=Math.floor((x-23)/512);u<=Math.floor((x+23)/512);u++)
    for(let v=Math.floor((z-23)/512);v<=Math.floor((z+23)/512);v++)
      result.push(...extras(u,v))
  return result
}
// Prefer approaches with a forward view of the landmark when the building
// dominates the street. Smaller shops stay close to their actual door.
const vista=new Set(['pozoriste','savski','hram','genex','sava-centar',
  'biblioteka','skupstina','dvor','kalemegdan','muzej-yu','cvetni','savremena'])
function laneCandidates([id,title,x,z,street],district){
  const items=[],goal={x,z}
  for(const seg of roads.grid.within(x,z,250)){
    const r=seg.road
    if(!fitsRoad(r)||seg.elevated||seg.length<5.4||d2Seg(seg,x,z)>250**2)continue
    if(street&&r.name!==street)continue
    const clear=node=>node.signal||node.links.length>2?11:2.14
    const min=clear(seg.a),max=seg.length-clear(seg.b)
    if(min>max)continue
    const n=Math.max(1,Math.ceil((max-min)/2.35))
    for(let i=0;i<=n;i++)for(const rev of r.one?[false]:[false,true]){
      if(!sideAllowed(r,rev))continue
      const t=(min+(max-min)*i/n)/seg.length
      const signed=rev?-1:1,heading=(seg.angle+(rev?Math.PI:0)+tau)%tau
      const offset=r.width*.5-1.37
      const p=onSeg(seg,t,signed*offset)
      const d=dist(goal,p)
      if(!inside(p.x,p.z,36)||d>250)continue
      const toRight=(x-p.x)*Math.cos(heading)+(z-p.z)*Math.sin(heading)
      const curbPenalty=toRight<-.6?18:0
      const ahead=(x-p.x)*Math.sin(heading)-(z-p.z)*Math.cos(heading)
      const outlook=vista.has(id)?clamp((Math.atan2(Math.abs(toRight),ahead)-.45)*1.6,0,1)*84:0
      const score=d+outlook+curbPenalty+(r.one?0:9)+(r.idx===8?8:0)+(r.width<5.4?2:0)+
        ((r.bits&(rev?64:32))?7:0)+(r.lanes===1?2:0)
      items.push({id,title,district,street:r.name,...p,heading,score,d,rev,seg})
    }
  }
  items.sort((a,b)=>a.score-b.score)
  return items
}
function clear(q){
  const {x,z,seg,heading}=q,y=roads.land.at(x,z)
  const nose=Math.sin(heading),side=Math.cos(heading)
  if(roads.isWater(x,z)||roads.snap(x,z,45,y,false,heading)?.seg!==seg||
    roads.snap(x,z,45,undefined,true)?.seg!==seg)return false
  for(const p of obstacles(x,z)){
    if(dist(q,p)<(p.k===3?15.8:p.k===8?4.5:p.k===6?3.3:2.64))return false
  }
  for(const s of roads.grid.within(x,z,18)){
    if(s.elevated)continue
    for(const p of [s.a,s.b])if((p.signal||p.links.length>=3)&&dist(q,p)<10.42)return false
    if(s.road.id!==seg.road.id&&d2Seg(s,x,z)<(s.road.width*.5+2.82)**2)return false
  }
  for(const forward of [-3.25,-1.74,0,1.74,3.25]) {
    const u=x+forward*nose,v=z-forward*side
    if(trams.near(u,v,3.2,y))return false
    for(const lateral of [-.98,.98]){
      const X=u+lateral*side,Z=v+lateral*nose
      if(roads.ground(X,Z,y).surface!=='road'||Math.abs(roads.land.at(X,Z)-y)>.4)return false
    }
  }
  // Passenger waits on the pavement by the front right door.
  const wait={x:x+side*2.4+nose*1.3,z:z+nose*2.4-side*1.3}
  if(roads.ground(wait.x,wait.z,y).surface!=='paving'||trams.near(wait.x,wait.z,3.0,y))return false
  if(staticGap(wait.x,wait.z)<.92||staticGap(x,z)<2.61)return false
  if(obstacles(x,z).some(p=>dist(p,wait)<(p.k===8?2.65:1.2)))return false
  const door={x:x+side*2.11,z:z+nose*2.11}
  const drop={x:x+side*2.413-nose*.938,z:z+nose*2.413+side*.938}
  if(staticGap(door.x,door.z)<.78||staticGap(drop.x,drop.z)<.74)return false
  if(roads.ground(drop.x,drop.z,y).surface!=='paving'||trams.near(drop.x,drop.z,2.95,y))return false
  if(obstacles(x,z).some(p=>dist(p,drop)<(p.k===8?2.62:.91)))return false
  if(parkedCenters(roads,x,z).some(p=>dist(p,q)<2.56))return false
  for(const f of [-4.5,-3,-1.5,1.5,3,4.5]){
    if(staticGap(x+f*nose,z-f*side)<1.53)return false
  }
  return true
}
// Traverse directed segments in both directions from the first taxi
// stand. Keep only curbs from which it is possible to reach the centre
// and to which a driver can return without reversing at a dead end.
function reach(anchor,incoming){
  const queue=[],seen=new Map()
  function add(s){
    const bit=s.rev?2:1,mask=seen.get(s.seg)||0
    if(mask&bit)return
    seen.set(s.seg,mask|bit)
    queue.push(s)
  }
  add(anchor)
  for(let i=0;i<queue.length;i++){
    const s=queue[i],n=incoming?from(s):to(s)
    if(n.zoned===false)continue
    for(const seg of n.links){
      const rev=(incoming?seg.a:seg.b)===n
      if(seg===s.seg||rev&&seg.road.one)continue
      const a={seg,rev}
      if(incoming?!permitted(a,s.seg):!permitted(s,seg))continue
      if(Math.abs(delta(angle(s),angle(a)))>2.65&&Math.max(s.seg.road.width,seg.road.width)<10.5)continue
      add(a)
    }
  }
  return q=>!!(seen.get(q.seg)&(q.rev?2:1))
}
// A level parking spot can lead straight onto a steep cross slope or
// downhill run. Check the actual rounded coordinates sent to the game.
const taxi=await createPhysics(roads.ground,()=>[])
taxi.setTransmission('manual')
const position=q=>({...q,x:+q.x.toFixed(2),z:+q.z.toFixed(2),heading:+q.heading.toFixed(5)})
function driveable(q){
  for(const rain of [0,1]){
    roads.wet=rain
    if(!departure(taxi,roads,position(q)).pass)return false
  }
  return true
}
const stops=[]
let connected=()=>true
const list=process.argv.includes('--list')
let missing=0
for(const [district,venues] of targets)for(const target of venues){
  const candidates=laneCandidates(target,district)
  const best=candidates.find(q=>connected(q)&&stops.every(prev=>dist(q,prev)>74)&&clear(q)&&driveable(q))
  if(!best){console.error('No curb:',target[0]);missing++;continue}
  if(!stops.length){
    const outward=reach(best,false),inward=reach(best,true)
    connected=q=>outward(q)&&inward(q)
  }
  if(list)console.log(best.id,best.street,Math.round(best.d),best.seg.road.one?'→':'↔',best.seg.road.id,
    best.x.toFixed(1),best.z.toFixed(1))
  stops.push(position(best))
}
taxi.dispose()
roads.wet=0
if(missing)throw Error(missing+' missing curb positions')
if(!process.argv.includes('--quick')){
  const all=process.argv.includes('--all-pairs')
  const checked=new Set()
  let n=0,short=0,longest=0
  for(const a of stops)for(const b of stops){
    if(a===b||!all&&a!==stops[0]&&b!==stops[0])continue
    const start={x:a.x,z:a.z,y:roads.land.at(a.x,a.z),heading:a.heading}
    const route=routeBetween(roads,start,{x:b.x,z:b.z,title:b.title,detail:b.street,heading:b.heading,curb:true})
    if(!route||route.end.seg!==b.seg||route.legs.at(-1)?.rev!==b.rev||!route.legs.length||Math.abs(delta(angle(route.legs[0]),a.heading))>.07||route.legs.some((leg,i)=>i>0&&leg.seg===route.legs[i-1].seg))
      throw Error('Bad route '+a.id+' to '+b.id)
    // Do not send the player around a turn via the scenery apron. Check
    // long diagonals between nodes too, near an inward bend of the boundary.
    for(const leg of route.legs){
      if(leg.seg.a.zoned===false||leg.seg.b.zoned===false){
        if(!inside(leg.start.x,leg.start.z,16)||!inside(leg.end.x,leg.end.z,16))
          throw Error('Route leaves the service area '+a.id+' to '+b.id)
      }
      if(leg.distance>32&&!checked.has(leg.seg)){
        const s=leg.seg
        for(let d=16;d<s.length;d+=16)if(!inside(s.a.x+s.dx*d,s.a.z+s.dz*d,10))
          throw Error('Route cuts the perimeter '+a.id+' to '+b.id+' on '+s.road.id)
        checked.add(s)
      }
    }
    n++
    if(route.distance<500)short++
    longest=Math.max(longest,route.distance)
  }
  console.log(n+' directed routes checked, '+short+' under 500 m. Longest '+Math.round(longest)+' m.')
}
const quote=s=>"'"+s.replaceAll("'","\\'")+"'"
const output=[`// Generated by scripts/taxi/stops.mjs from the in-game road graph.
// OpenStreetMap contributors, ODbL. Coordinates in metres, heading in radians.
export interface TaxiStop {
  id:string
  title:string
  street:string
  x:number
  z:number
  heading:number
  district:string
}
export const stops:TaxiStop[]=[`]
let section=''
for(const s of stops){
  if(section!==s.district)output.push('  // '+(section=s.district))
  output.push('  {id:'+quote(s.id)+',title:'+quote(s.title)+',street:'+quote(s.street)+
    ',x:'+s.x.toFixed(2)+',z:'+s.z.toFixed(2)+',heading:'+s.heading.toFixed(5)+',district:'+quote(s.district)+'},')
}
output.push(']',`
// Only parked cars need to avoid the pickup bay. Through traffic remains
// live. Key the centre of each bay into the cells touched by its ends.
const bays=new Map<number,Array<{x:number,z:number,s:number,c:number}>>()
const cell=(x:number,z:number)=>Math.floor(x/16)*4096+Math.floor(z/16)
// The first fare approaches Madera from 27 m behind the waiting rider.
// Clear a continuous 30 m curb so no parked car obscures the introduction.
const start=stops.find(p=>p.id==='madera')!
const approach=[9,18,26].map(d=>({
  x:start.x-d*Math.sin(start.heading),z:start.z+d*Math.cos(start.heading),heading:start.heading
}))
for(const stop of [...stops,...approach]){
  const c=Math.cos(stop.heading),s=Math.sin(stop.heading)
  const bay={x:stop.x+2.4*c,z:stop.z+2.4*s,s,c}
  for(const u of [-6,6])for(const v of [-6,6]){
    const k=cell(bay.x+u,bay.z+v),list=bays.get(k)
    if(!list)bays.set(k,[bay])
    else if(!list.includes(bay))list.push(bay)
  }
}
export function taxiParkingReserved(x:number,z:number){
  const list=bays.get(cell(x,z))
  if(!list)return false
  for(const p of list){
    const dx=x-p.x,dz=z-p.z
    if(Math.abs(dx*p.c+dz*p.s)<2.1&&Math.abs(dx*p.s-dz*p.c)<5.3)return true
  }
  return false
}
`)
if(!process.argv.includes('--dry'))writeFileSync(process.argv.includes('--audit')?'.cache/taxi-stops-audit.ts':'src/taxi/stops.ts',output.join('\n'))
console.log(stops.length+' stops, '+stops.filter(s=>s.seg.road.one).length+' on one-way roads.')

