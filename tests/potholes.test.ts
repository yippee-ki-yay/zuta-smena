import assert from 'node:assert/strict'
import {test,type TestContext} from 'node:test'
import {createPhysics,type Ground} from '../src/physics'
import {stock} from '../src/physics/types'
import {CRATER} from '../src/physics/wheels'
import {HALF_TRACK} from '../src/physics/powertrain'
import {dipAt,Potholes,type Pothole} from '../src/potholes'
import {ShiftBook} from '../src/taxi/ledger'
import {roads} from './roads'

const potholes=new Potholes(roads)
const coast={steer:0,throttle:0,brake:0,handbrake:false,brakeOnly:true}

// One hole on an endless flat road, 12 m ahead of the taxi in one wheel track.
async function pass(t:TestContext,size:number|undefined,kmh:number,side=1,setup=stock){
  const hole:Pothole={x:side*HALF_TRACK,y:0,z:-12,long:.23+.5*(size??0),wide:.8*(.23+.5*(size??0)),depth:.026+.058*(size??0),angle:0,size:size??0}
  const ground:Ground=(x,z)=>{
    const dip=size===undefined?0:dipAt(hole,x,z)
    return dip?{y:-dip,surface:'road',pothole:hole,dip}:{y:0,surface:'road'}
  }
  const p=await createPhysics(ground,()=>[])
  t.after(()=>p.dispose())
  p.tune(setup)
  p.reset(0,0,0,0,kmh/3.6)
  const s=p.state,r={steer:0,heave:0,jolt:0,low:0,x:0,heading:0,impacts:[] as typeof s.impacts,speed:0,angle:0,air:0}
  let last=[...s.travel]
  let thumps=0
  const seconds=16/(kmh/3.6)+.6
  for(let i=0;i<seconds*60;i++){
    p.step(1/60,coast)
    r.steer=Math.abs(s.steer)>Math.abs(r.steer)?s.steer:r.steer
    r.heave=Math.max(r.heave,s.y);r.low=Math.min(r.low,s.y)
    r.jolt=Math.max(r.jolt,...s.travel.map((v,j)=>v-last[j]))
    if(!s.grounded)r.air++
    last=[...s.travel]
    r.impacts.push(...s.impacts)
    if(s.pothole){thumps++;assert.equal(s.pothole.side,side)}
  }
  assert.equal(thumps,size===undefined?0:1)
  Object.assign(r,{x:s.x,heading:s.heading,speed:s.speed*3.6,angle:s.steer})
  return r
}

test('a hole pulls the wheel to its own side and lets the driver straighten up again',async t=>{
  for(const side of [-1,1])for(const size of [.1,.4,1]){
    const r=await pass(t,size,50,side)
    assert.ok(r.steer*side>.008&&r.steer*side<.04,'kick '+r.steer)
    assert.ok(r.heading*side>.005&&r.heading*side<.035,'heading '+r.heading)
    assert.ok(Math.abs(r.x)<.4,'thrown out of the lane by '+r.x)
    assert.ok(Math.abs(r.angle)<.004,'wheel still turned '+r.angle)
    assert.ok(r.jolt>.012)
    assert.equal(r.air,0)
  }
  // Fast roads need a far smaller angle for the same nudge.
  const fast=await pass(t,1,120)
  assert.ok(Math.abs(fast.heading)<.025&&Math.abs(fast.x)<.4)
})

test('only a crater taken at speed costs condition, once, and without a dent',async t=>{
  assert.equal((await pass(t,.4,120)).impacts.length,0)
  assert.equal((await pass(t,1,22)).impacts.length,0)
  const town=await pass(t,1,50),fast=await pass(t,1,100)
  for(const {impacts} of [town,fast]){
    assert.equal(impacts.length,1)
    const book=new ShiftBook()
    book.impact(impacts)
    assert.ok(book.damage>8&&book.damage<=60,'damage '+book.damage)
    assert.deepEqual(book.dents,[])
  }
  assert.ok(fast.impacts[0].energy>town.impacts[0].energy)
  // Long suspension takes some of the blow.
  const lifted=await pass(t,1,50,1,{...stock,rough:.45})
  assert.ok(Math.abs(lifted.steer)<.7*Math.abs(town.steer))
  assert.ok((lifted.impacts[0]?.energy??0)<town.impacts[0].energy)
})

test('potholes are common, mostly small, and the same on every visit',()=>{
  const lanes=roads.roads.filter(r=>r.idx>=2&&!r.tunnel&&!r.bridge).reduce((n,r)=>n+r.length*r.lanes,0)
  const gap=lanes/potholes.all.length
  assert.ok(gap>60&&gap<160,'one to '+gap+' m of lane')
  const big=potholes.all.filter(h=>h.size>=CRATER).length/potholes.all.length
  assert.ok(big>.1&&big<.3,'share of craters '+big)
  assert.deepEqual(new Potholes(roads).all.slice(0,400),potholes.all.slice(0,400))
})

test('every hole lies in the asphalt of its own street and leaves the heights around it alone',()=>{
  for(const h of potholes.all){
    const g=roads.ground(h.x,h.z,h.y),p=potholes.ground(h.x,h.z,h.y)
    assert.equal(g.surface,'road')
    assert.ok(Math.abs(g.y-h.y)<.02,'off its road at '+h.x+', '+h.z)
    assert.ok(Math.abs(g.y-p.y-p.dip!)<1e-9&&p.dip!>.02&&p.dip!<.09)
    const x=h.x+h.long*1.5,z=h.z+h.long*1.5
    if([...potholes.within(x,z,1)].every(o=>o===h||Math.hypot(o.x-x,o.z-z)>1))assert.deepEqual(potholes.ground(x,z,h.y),roads.ground(x,z,h.y))
  }
})
