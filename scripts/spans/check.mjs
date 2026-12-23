// Run with node --import tsx scripts/spans/check.mjs. The driver follows the
// same metre-scale centrelines as the city. It never overrides y after reset.
import assert from 'node:assert/strict'
import {createPhysics} from '../../src/physics.ts'
import {delta,clamp,laneOffset,onSeg,Buckets} from '../../src/geo.ts'
import {Builder} from '../../src/mesh.ts'
import {level,family} from '../../src/spans/decks.ts'
import {cuts} from '../../src/spans/profiles.ts'
import {roads} from './network.mjs'
const barriers=new Buckets(21)
const add=c=>{
  if(c.kind==='wall')barriers.insert(c,c.x1,c.z1,c.x2,c.z2,2)
  else barriers.insert(c,c.x,c.z,c.x,c.z,6)
}
const tracked=[]
for(const r of roads.roads){
  for(const s of r.segments){
    if(!s.elevated)continue
    level(s,roads,new Builder(),new Builder(),new Builder(),new Builder(),add)
    if(r.tunnel||cuts.has(s)||family(s)!=='local')tracked.push(s)
  }
}
const errors=[]
let samples=0
for(const s of tracked){
  const n=Math.ceil(s.length/2)
  for(let c=0;c<s.road.lanes;c++){
    const off=((c+.5)/s.road.lanes-.5)*s.road.width
    for(let i=0;i<=n;i++){
      const t=i/n,p=onSeg(s,t,off),h=roads.height(s,t)
      const hit=roads.ground(p.x,p.z,h)
      if(Math.abs(hit.y-h)>.32)errors.push([s.road.id,s.i,c,t,hit.y-h])
      samples++
    }
  }
}
console.log('Surface checks',samples,'samples across',tracked.length,'segments; failures',errors.length,errors.slice(0,8))
const runs=[
  [705363889,973137675,23650408,1360181825,1360181826,705363890],[822320893,676108741,973137676],[23789021],[23789072,704657434],
  [593948550],[593948551,724298010],[23428571,919864848],[919864847,23428586],
  // Pupin and Ostružnica are outside the compact driving boundary. Exercise
  // their decks only in the full-city dataset that still contains them.
  ...[147150003,311139077,162252947,705814578].filter(id=>roads.byId.has(id)).map(id=>[id]),
  [448103775,23672605],[23672605],[-23672605], [1217525928,23102985],
  ...roads.roads.filter(r=>r.tunnel&&![23672605,23102985,1217525928].includes(r.id)).map(r=>[r.id])
]
let meters=0
const physics=await createPhysics(roads.ground,(x,z,r)=>[...barriers.within(x,z,r)])
function drive(ids){
  const parts=[]
  let length=0
  for(const id of ids){
    const r=roads.byId.get(Math.abs(id)),rev=id<0
    for(const s of rev?[...r.segments].reverse():r.segments){
      parts.push({s,rev,off:(rev?-1:1)*laneOffset(r,rev),d:length})
      length+=s.length
    }
  }
  const pose=d=>{
    const {s,rev,off,d:along}=parts.find(p=>p.d+p.s.length>=d)||parts.at(-1)
    const t=clamp((d-along)/s.length)
    const p=onSeg(s,rev?1-t:t,off)
    return {...p,y:s.elevated?roads.height(s,rev?1-t:t):roads.land.at(p.x,p.z),heading:s.angle+(rev?Math.PI:0)}
  }
  const start=pose(2)
  physics.reset(start.x,start.y,start.z,start.heading,10)
  const active=physics.state
  let d=2,j=0,top=0,altitude=0
  while(d<length-2&&j++<length*6+165){
    let best=Infinity
    for(let a=Math.max(d-1,0),end=Math.min(d+3,length);a<=end;a+=.19){
      const q=pose(a),score=Math.hypot(active.x-q.x,active.z-q.z)
      if(score<best){d=a;best=score}
    }
    const look=pose(d+Math.min(8.8,Math.max(4.4,active.speed*.48)))
    const aim=Math.atan2(look.x-active.x,active.z-look.z)
    const steer=clamp(delta(active.heading,aim)*1.31,-1,1)
    const speed=length>190?15:10
    const s=physics.step(1/30,{throttle:clamp((speed-active.speed)*.52+.14),brake:clamp((active.speed-speed-1)*.28),steer,handbrake:false})
    top=Math.max(top,best);altitude=Math.max(altitude,Math.abs(s.y-pose(d).y))
    if(s.impacts.length||best>1.65||altitude>1.3){
      return {at:Math.round(d),deviation:best.toFixed(2),altitude:altitude.toFixed(2),impacts:s.impacts}
    }
  }
  if(d<length-2)return {stuckAt:d,length}
  meters+=d
}
const failed=[]
for(const ids of runs){
  const outcome=drive(ids)
  if(outcome){failed.push([ids,outcome]);console.error('fail',ids,outcome)}
}
physics.dispose()
console.log('Drove',meters.toFixed(0),'metres;',runs.length-failed.length,'/',runs.length,'passed')
assert.equal(failed.length+errors.length,0)
