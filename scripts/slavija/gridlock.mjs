// Dense stationary traffic on the shipped road graph. Run from the repo with
// node --import tsx scripts/slavija/gridlock.mjs  (TRACE=1 for individual pairs).
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
import {loadRoads} from '../roads.mjs'
import {Traffic} from '../../src/traffic.ts'
import {courier} from '../../src/traffic/kinds.ts'
import {separation} from '../../src/yielding.ts'

export const roads=loadRoads()
export const spots=[[230,-1080],[120,-900],[70,-700],[520,-830],[300,-1150],[450,-500],
  [790,-250],[900,50],[1300,350],[650,1140],[140,1300],[-390,30],[40,-589],
  [-3058,-641],[-283,156],[1390,388],[319,-186],[450,450],[1250,-300],
  [1200,820],[-510,820],[110,870],[1200,1400],[-150,-300]]
const hz=20,window=100,follow=64 // two full signal cycles after detection
const observer=(x,z)=>({x,z,y:roads.land.at(x,z)+40,vx:0,vz:0,speed:0,heading:0})
function scene(player){
  const traffic=new Traffic(roads,{update(){}},{cover:()=>undefined})
  traffic.density=1.5
  traffic.reset(player)
  return traffic
}
function nearby(a,b){
  return a!==b&&b.route&&b.stuck>=7&&Math.abs(a.y-b.y)<2.4&&
    Math.abs(a.x-b.x)<12&&Math.abs(a.z-b.z)<12&&separation(a,b)<1.4&&
    Math.cos(a.heading-b.heading)<.8
}
const track=car=>({car,x:car.x,z:car.z,moved:false})
function cleared(t,pair){
  for(const p of pair)if(!p.moved&&t.cars.includes(p.car)){
    p.moved=Math.hypot(p.x-p.car.x,p.z-p.car.z)>6
  }
  return pair.every(p=>p.moved)
}
// A far-away blocked car can be culled after 27 seconds. Replay the
// original arrivals up to the alert, then observe directly overhead so
// neither car times out. Keep all existing traffic but stop new refills.
function replay(player,alert,seconds){
  const t=scene(player)
  for(let k=0;k<=alert.tick;k++)t.update(1/hz,player)
  const pair=alert.ids.map(id=>track(t.cars.find(c=>c.id===id)))
  const local=observer(pair[0].x,pair[0].z)
  t.density=0
  for(let k=1;k<=seconds*hz;k++){
    t.update(1/hz,local)
    if(cleared(t,pair))return {replayed:k/hz}
  }
  const stalled=pair.filter(p=>!p.moved&&t.cars.includes(p.car))
  if(!stalled.length)return {lost:true}
  const focus=stalled[0].car
  const queue=t.cars.filter(c=>c.route&&c.stuck>5&&Math.abs(c.y-focus.y)<2.4&&Math.hypot(c.x-focus.x,c.z-focus.z)<35)
  return {blocked:stalled.map(p=>p.car.id),queue:queue.map(c=>({
    ...describe(c),stuck:Math.round(c.stuck),target:c.target,free:c.route.speed(t.clock,c),
    obstruction:obstruction(c,queue)
  }))}
}
// Project the stationary driver's body along the same smoothed course
// as Course.place. This is an obstruction estimate, not a priority rule.
function obstruction(c,queue){
  const r=c.route,span=r.bus?3.7:courier(c.type)?.64:1.9
  for(let d=.25;d<=8;d+=.25){
    const a=r.target(d-span),m=r.target(d),b=r.target(d+span)
    const pose={type:c.type,x:m.x*.52+(a.x+b.x)*.24,z:m.z*.52+(a.z+b.z)*.24,
      heading:Math.atan2(b.x-a.x,a.z-b.z)}
    const other=queue.find(q=>q!==c&&separation(pose,q)<.15)
    if(other)return {id:other.id,d}
  }
}
function describe(c){
  const r=c.route,q=r.line[r.current+1],road=q.path.seg.road
  return {id:c.id,type:c.type,x:Math.round(c.x),z:Math.round(c.z),road:road.id,name:road.name,
    ring:!!(road.bits&8),waiting:!!r.waiting,heading:Math.round(c.heading*180/Math.PI),width:road.width,one:road.one,lanes:road.lanes,
    next:r.line.slice(r.current+2).find(p=>p.path.seg.road!==road)?.path.seg.road.name}
}
export function survey(x,z,wide=false){
  const player=observer(x,z)
  const visited=new Set(),junctions=new Set(),drivers=new Set()
  const t=scene(player),alerts=[],seen=new Set(),waits=new Set()
  function flag(cars,tick,kind){
    for(const c of cars)(kind==='pair'?seen:waits).add(c.id)
    const release=cars.some(c=>c.route.speed(t.clock-.25,c)<.5)
    alerts.push({tick,ids:cars.map(c=>c.id),pair:cars.map(track),release,kind,at:cars.map(describe)})
  }
  for(let k=0;k<(window+follow)*hz;k++){
    t.update(1/hz,player)
    for(const alert of alerts){
      if(!alert.delay&&k-alert.tick<=follow*hz&&cleared(t,alert.pair))alert.delay=(k-alert.tick)/hz
    }
    if(k>=window*hz){
      if(alerts.every(a=>a.delay||a.pair.some(p=>!p.moved&&!t.cars.includes(p.car))))break
      continue
    }
    if(k%hz)continue
    // Preserve the original detector, including the first green tick.
    for(const a of t.cars){
      if(!a.route||a.stuck<8||seen.has(a.id)||a.route.speed(t.clock,a)<=1)continue
      const b=t.cars.find(b=>nearby(a,b)&&b.route.speed(t.clock,b)>1)
      if(!b)continue
      flag([a,b],k,'pair')
    }
    if(wide)for(const a of t.cars){
      if(!a.route)continue
      drivers.add(a.id)
      const r=a.route,q=r.line[r.current+1],s=q.path.seg
      visited.add(s.road.id)
      for(const n of [s.a,s.b])if(n.links.length>=3&&Math.hypot(a.x-n.x,a.z-n.z)<12)junctions.add(n.key)
      // Include back-to-back queues, wider gaps and drivers still waiting
      // for permission to enter a single-file street. Catch them before
      // the 27 s removal threshold, even if their signal is red.
      if(a.stuck>=22&&!seen.has(a.id)&&!waits.has(a.id))flag([a],k,'wait')
    }
  }
  const records=[]
  for(const {pair,...a} of alerts){
    if(!a.delay){
      // In a large survey a single jam can generate dozens of alerts.
      // Skip a duplicate only after confirming a persistent blockage.
      const at=a.at[0]
      const duplicate=wide&&records.find(b=>b.blocked&&Math.hypot(b.at[0].x-at.x,b.at[0].z-at.z)<40)
      if(duplicate)a.nearby=duplicate.ids[0]
      else Object.assign(a,replay(player,a,wide?192:follow))
    }
    records.push(a)
  }
  return {x,z,drivers:drivers.size,visited:[...visited],junctions:[...junctions],alerts:records}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const alerts=spots.flatMap(([x,z])=>{
    const {alerts}=survey(x,z)
    for(const a of alerts)if(process.env.TRACE||!a.delay&&!a.replayed)console.log({x,z,...a})
    return alerts
  })
  const releases=alerts.filter(a=>a.delay&&a.release).length
  const clearedInTraffic=alerts.filter(a=>a.delay).length
  const clearedOnReplay=alerts.filter(a=>a.replayed).length
  const unresolved=alerts.length-clearedInTraffic-clearedOnReplay
  console.log({locations:spots.length,alerts:alerts.length,clearedInTraffic,ofWhichSignalReleases:releases,clearedOnReplay,unresolved})
  assert.equal(unresolved,0,'pairs still blocked after two full cycles')
}
