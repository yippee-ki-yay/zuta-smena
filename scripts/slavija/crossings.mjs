// Waits over a full signal cycle, with trams, at the surveyed locations and
// three signalled crossings. Run from the repo with
// node --import tsx scripts/slavija/crossings.mjs  (SHARD=i/n for parallel runs).
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {fleetDimensions} from '../../src/fleet.ts'
import {laneOffset,onSeg} from '../../src/geo.ts'
import {Traffic} from '../../src/traffic.ts'
import {TramNetwork} from '../../src/trams/network.ts'
import {TramService} from '../../src/trams/service.ts'
import {separation} from '../../src/yielding.ts'
import {roads,spots} from './gridlock.mjs'

const cycle=32,hz=20,seconds=+(process.env.CYCLES||5)*cycle
const [shard,shards]=(process.env.SHARD||'0/1').split('/').map(Number)
const densities=(process.env.DENSITY||'1,1.5').split(',').map(Number)
const crossings=[
  {name:'Bulevar Mihajla Pupina × Milentija Popovića',x:-2001,z:-529,road:'Bulevar Mihajla Pupina'},
  {name:'Požeška × Kirovljeva',x:-3308,z:3110,road:'Požeška'},
  {name:'Beogradska × Bulevar kralja Aleksandra',x:916,z:323,road:'Beogradska'}
]
const network=new TramNetwork(roads,JSON.parse(gunzipSync(readFileSync('public/trams/network.bg'))))
roads.railAt=(...a)=>network.near(...a)

// The taxi stands about 45 m before the crossing, in the outside lane or against the kerb.
function taxi({x,z,road},roadside){
  let best
  for(const seg of new Set(roads.segments??[...roads.byId.values()].flatMap(r=>r.segments))){
    if(seg.road.name!==road)continue
    for(let u=.05;u<1;u+=.1)for(const rev of seg.road.one?[false]:[false,true]){
      const p=onSeg(seg,u),d=Math.hypot(p.x-x,p.z-z),along=(x-p.x)*seg.dx+(z-p.z)*seg.dz
      if((rev?-along:along)>d*.8&&(!best||Math.abs(d-45)<Math.abs(best.d-45)))best={d,seg,u,rev}
    }
  }
  const {seg,u,rev}=best,side=roadside?seg.road.width/2+1.3:laneOffset(seg.road,rev,0)
  const p=onSeg(seg,u,rev?-side:side)
  return {...p,y:roads.land.at(p.x,p.z),heading:seg.angle+(rev?Math.PI:0),vx:0,vz:0,speed:0}
}
// Drivers whose lane leads into the back of the taxi can't pass it.
function behind(c,player,start){
  if(start!=='lane')return false
  for(let d=0;d<70;d+=1.5){
    const p=c.route.target(d)
    if(Math.hypot(p.x-player.x,p.z-player.z)<1.9)return true
  }
  return false
}
function run({name,x,z},density,player,start){
  const trams=new TramService(network)
  trams.containsRail=(...a)=>network.near(...a)
  const t=new Traffic(roads,{update(){}},{cover:()=>undefined,trams,obstacles:()=>[]})
  t.density=density
  t.reset(player)
  trams.reset(player,t.cars,density)
  const last=new Map(),waits=new Map(),contacts=new Set(),seen=new Set(),steps=[]
  let removed=0,longest=0,inside=0
  for(let k=1;k<=seconds*hz;k++){
    const before=t.cars,at=performance.now()
    t.update(1/hz,player)
    trams.update(1/hz,player,t.cars,t.clock)
    steps.push(performance.now()-at)
    if(t.cars!==before)for(const c of before)if(c.route&&c.stuck>27&&!t.cars.includes(c))removed++
    for(const c of t.cars){
      if(!c.route)continue
      seen.add(c.id)
      const p=last.get(c.id)??{x:c.x,z:c.z,since:t.clock}
      last.set(c.id,p)
      if(Math.hypot(c.x-p.x,c.z-p.z)>6)Object.assign(p,{x:c.x,z:c.z,since:t.clock})
      const wait=t.clock-p.since,across=c.route.entered<Infinity?t.clock-Math.max(p.since,c.route.entered):0
      longest=Math.max(longest,wait)
      inside=Math.max(inside,across)
      if(wait>cycle)waits.set(c.id+'@'+p.since.toFixed(1),{id:c.id,x:Math.round(c.x),z:Math.round(c.z),
        road:c.route.line[c.route.current+1].path.seg.road.name,from:Math.round(p.since),wait:Math.round(wait),inside:across>0,
        ...behind(c,player,start)&&{taxi:true}})
    }
    if(k%4)continue
    for(const [i,a] of t.cars.entries())if(a.route)for(const b of t.cars.slice(0,i)){
      if(b.route&&Math.abs(a.y-b.y)<2.4&&Math.hypot(a.x-b.x,a.z-b.z)<fleetDimensions[a.type].length+fleetDimensions[b.type].length&&
        separation(a,b)<0)contacts.add(a.id+'/'+b.id)
    }
  }
  steps.sort((a,b)=>a-b)
  return {name,x,z,density,start,drivers:seen.size,longest:Math.round(longest),longestInside:Math.round(inside),
    waits:[...waits.values()],removed,contacts:[...contacts],stepMs:+steps[steps.length>>1].toFixed(2)}
}
const above=(x,z)=>({x,z,y:roads.land.at(x,z)+40,vx:0,vz:0,speed:0,heading:0})
const jobs=densities.flatMap(density=>[
  ...process.env.CROSSINGS?[]:spots.map(([x,z])=>()=>run({x,z},density,above(x,z),'above')),
  ...crossings.flatMap(c=>[()=>run(c,density,above(c.x,c.z),'above'),
    ()=>run(c,density,taxi(c,false),'lane'),()=>run(c,density,taxi(c,true),'roadside')])
]).filter((_,i)=>i%shards===shard)
const totals={runs:0,drivers:0,behindTaxi:0,waitsOverCycle:0,inside:0,removed:0,contacts:0}
for(const job of jobs){
  const {waits,...r}=job(),queued=waits.filter(w=>w.taxi),others=waits.filter(w=>!w.taxi)
  totals.runs++;totals.drivers+=r.drivers;totals.behindTaxi+=queued.length;totals.waitsOverCycle+=others.length
  totals.inside+=others.filter(w=>w.inside).length;totals.removed+=r.removed;totals.contacts+=r.contacts.length
  console.log(JSON.stringify({...r,behindTaxi:queued.length,waits:process.env.TRACE?others:others.length,contacts:process.env.TRACE?r.contacts:r.contacts.length}))
}
console.error(totals)
assert.equal(totals.contacts,0,'vehicles overlap')
