import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadRoads} from '../roads.mjs'
import {createPhysics} from '../../src/physics.ts'
import {Traffic} from '../../src/traffic.ts'
import {fleetDimensions} from '../../src/fleet.ts'
import {TramNetwork} from '../../src/trams/network.ts'
import {TramService} from '../../src/trams/service.ts'
import {SlavijaRun,start,project,line} from '../../src/slavija.ts'
import {pilot} from './pilot.mjs'
const roads=loadRoads()
const net=new TramNetwork(roads,JSON.parse(gunzipSync(readFileSync('public/trams/network.bg'))))
const trams=new TramService(net)
roads.railAt=trams.containsRail=(...args)=>net.near(...args)
const buildings=[{kind:'pole',id:'fountain',x:498.74,z:835.63,y:roads.land.at(498.74,835.63),height:1.21,radius:16.42}]
const city={trams,cover:()=>undefined,obstacles:()=>buildings}
const traffic=new Traffic(roads,{update(){}},city)
const close=(x,z,r)=>{
  const out=[...buildings]
  traffic.colliders(x,z,r,out)
  trams.colliders(x,z,r,out)
  return out
}
const physic=await createPhysics(roads.ground,close)
const run=new SlavijaRun()
const s=physic.state
const hz=+(process.env.HZ||30),dt=1/hz
assert.ok(Number.isInteger(hz)&&hz>=12&&hz<=144)
let cleared=0,trials=0,clean=0,queued=0
// Deliberate contacts, separate from the driving trials. Catch a moving
// car on the southeast arc and brake as soon as Rapier reports a hit.
function impactCheck(relative){
  physic.reset(start.x,roads.land.at(start.x,start.z),start.z,start.h)
  traffic.reset(s);trams.reset(s,traffic.cars,1)
  const range=a=>Math.hypot(a.x-525,a.z-853)
  const a=traffic.cars.filter(a=>a.route&&a.type!==4&&a.speed>4).sort((a,b)=>range(a)-range(b))[0]
  const d=fleetDimensions[a.type].length*.5+1.92
  const x=a.x-d*Math.sin(a.heading)+.38*Math.cos(a.heading)
  const z=a.z+d*Math.cos(a.heading)+.38*Math.sin(a.heading)
  physic.reset(x,roads.land.at(x,z),z,a.heading,a.speed+relative)
  let energy=0,deflected=false
  for(let i=0;i<90;i++){
    const old={x:a.x,z:a.z}
    physic.step(1/30,{steer:0,throttle:0,brake:energy?.95:0,handbrake:false,brakeOnly:true})
    for(const e of s.impacts)if(e.id===a.id)energy=Math.max(energy,e.energy)
    traffic.impacts(s.impacts)
    if(energy>0&&!a.route)deflected=true
    traffic.update(1/30,s);trams.update(1/30,s,traffic.cars,traffic.clock)
    assert.ok(Math.hypot(old.x-a.x,old.z-a.z)<.7,'instantaneous lane recovery')
  }
  assert.ok(deflected&&energy>0)
  assert.equal(!!a.route,relative<3,'unexpected collision recovery')
  return energy
}
function drive(density,delay,wet=0,wish=8){
  roads.wet=wet
  traffic.density=density
  physic.reset(start.x,roads.land.at(start.x,start.z),start.z,start.h)
  physic.setTransmission('manual')
  traffic.reset(s);trams.reset(s,traffic.cars,density)
  run.start()
  let error=0,lo=999,hi=0,n=0,checked=0,queue=0
  const hits=[]
  for(let frame=0;frame<(80+delay)*hz;frame++){
    if(s.gear===1&&s.speed>7&&!s.shifting)physic.shift(2)
    if(s.gear===2&&s.speed<3.3&&!s.shifting)physic.shift(1)
    const input=frame<delay*hz?{steer:0,throttle:0,brake:1,handbrake:false}:pilot(s,run,close(s.x,s.z,26).slice(1),wish)
    physic.step(dt,input)
    // Dynamic vehicles also report a slight scrape with zero damage.
    // Count every physical contact, including those light touches.
    for(const e of s.impacts){
      hits.push([e.id,+e.speed.toFixed(1),+e.energy.toFixed(2),+s.x.toFixed(1),+s.z.toFixed(1)])
    }
    traffic.impacts(s.impacts)
    traffic.update(dt,s)
    trams.update(dt,s,traffic.cars,traffic.clock)
    run.update(dt,s)
    if(process.env.BLOCK&&frame%hz===0&&frame>delay*hz&&s.speed<.7){
      const group=close(s.x,s.z,22).filter(b=>b.kind==='box').map(b=>[b.id,...[b.x,b.z,b.heading,b.vx,b.vz].map(v=>+v.toFixed(1))].join(' '))
      console.log('wait',frame/hz,+s.x.toFixed(1),+s.z.toFixed(1),group.join(' | '))
    }
    if(process.env.TRACK&&frame%hz===0){
      const a=traffic.cars.find(q=>q.id===+process.env.TRACK)
      if(a)console.log('follow',frame/hz,...[s.speed,s.x,s.z,a.x,a.z,a.heading,a.speed,a.target,a.route?.s||0,a.stuck].map(x=>x.toFixed(3)))
    }
    const p=project(s)
    error=Math.max(error,p.distance)
    // Use the same queue definition as the stationary test, but include
    // every simulation step, including the wait before the driver leaves.
    let draw=0,stopped=0
    for(const car of traffic.cars){
      if(car.parked||(car.x-498.74)**2+(car.z-835.63)**2>=39**2)continue
      draw++
      if(car.speed<.4)stopped++
    }
    if(stopped>Math.max(6,draw*.5))queue++
    if(frame%Math.round(hz/2)===0){
      lo=Math.min(lo,draw);hi=Math.max(hi,draw);n+=draw;checked++
    }
    if(process.env.TRACE&&frame%Math.round(hz/2)===0)console.log(frame,(frame/hz).toFixed(2),...[s.x,s.z,s.speed,s.heading,p.along,p.distance].map(n=>n.toFixed(1)),s.surface,run.gate)
    if(!run.active)break
  }
  const ok=run.status==='won'
  if(!ok&&process.env.OBSERVE){
    console.log('stalled driver',s.x,s.z,s.heading)
    if(process.env.RAIL){
      const far={...s,x:-50000,z:-50000}
      for(const t of trams.vehicles)if(t.stalledTime>1){
        const cars=traffic.cars.filter(a=>!a.parked&&t.check([a],far,[],6)<.4)
        const rail=trams.vehicles.filter(v=>v!==t&&t.check([],far,[v],6)<.4)
        console.log('rail blockage',t.serial,t.stalledTime.toFixed(2),'target',t.target,'signal',t.plan(traffic.clock),
          'vehicle',cars.map(a=>a.id),'trains',rail.map(a=>a.serial),'player',t.check([],s,[],6))
        for(const a of cars)for(const tram of trams.vehicles)for(const b of tram.sections)if(Math.hypot(b.x-a.x,b.z-a.z)<16)console.log('rail contact',a.id,b.id,...[a.x,a.z,a.heading,b.x,b.z,b.heading].map(q=>q.toFixed(2)),b.speed)
        for(const a of cars)console.log('rail lead',a.id,'target',a.target,'speed',a.speed,'allowed',trams.safeSpeed(a,2),
          'close',traffic.cars.filter(b=>b!==a&&Math.hypot(b.x-a.x,b.z-a.z)<8).map(b=>b.id))
      }
    }
    for(const b of traffic.cars)if(!b.parked&&b.route&&Math.hypot(s.x-b.x,s.z-b.z)<53){
      console.log('nearby',b.id,b.type,...[b.x,b.z,b.heading,b.speed,b.target,b.stuck,b.route.speed(traffic.clock,b),trams.safeSpeed(b,2)].map(x=>+x.toFixed(2)),b.route.line[b.route.current+1].path.seg.road.id)
    }
    for(const b of trams.sections)if(Math.hypot(s.x-b.x,s.z-b.z)<48)console.log('tram',b.id,...[b.x,b.z,b.heading,b.speed].map(x=>+Number(x).toFixed(2)))
    for(const b of close(s.x,s.z,13))if(Math.hypot(s.x-b.x,s.z-b.z)<15)console.log('next to',b.id,+b.x.toFixed(1),+b.z.toFixed(1),+b.heading.toFixed(2),+Math.hypot(b.vx,b.vz).toFixed(2),traffic.cars.find(c=>c.id===b.id)?.route?.line?.[0]?.path?.seg?.road?.id)
  }
  console.log(JSON.stringify({density,delay,wet,wish,status:run.status,tip:run.info,at:Math.round(run.along),error:+error.toFixed(2),hits:hits.slice(0,4),queueS:+(queue/hz).toFixed(2),occupancy:[lo,+(n/checked).toFixed(1),hi]}))
  if(queue/hz>=5)queued++
  if(!density){assert.ok(error<1.9);assert.ok(ok)}
  else {trials++;cleared+=+ok;clean+=+(ok&&hits.length===0)}
}
if(process.env.CHECK){
  const light=impactCheck(1.5),hard=impactCheck(12)
  assert.ok(hard>3*light)
  console.log('Impact checks passed. Damage fractions',light.toFixed(3),hard.toFixed(3))
}
drive(0,1)
drive(0,1,1)
if(!process.env.SOLO)for(const delay of (process.argv.length>2?process.argv.slice(2).map(Number):[0,2,5,10,16,24,32,38])){
  drive(+(process.env.DENSITY||1),delay,+(process.env.WET||0),+(process.env.WISH||8))
}
if(!process.argv[2]&&!process.env.SOLO)for(const delay of [5,12,23])drive(1.5,delay,1,7)
console.log('Completed in traffic',cleared,'/',trials,'with',clean,'contact-free runs')
physic.dispose()
if(queued)console.log('Runs with sustained queues',queued)
if(cleared<trials||process.env.CHECK&&(clean<trials||queued))process.exitCode=1
