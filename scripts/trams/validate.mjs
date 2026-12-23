import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { gunzipSync } from 'node:zlib'
import { loadRoads } from '../roads.mjs'
import { TramNetwork } from '../../src/trams/network.ts'
import { Tram, TramService } from '../../src/trams/service.ts'
import { dist } from '../../src/geo.ts'
import { Traffic } from '../../src/traffic.ts'
import { body } from '../../src/trams/body.ts'

for(const key of ['redFront','redRear','lowFront','lowRear','mid','saloon','fold','link']){
  for(const near of [true,false]){
    const b=body(key,near)
    assert.ok(b.pos.length>0&&b.pos.every(Number.isFinite)&&b.uv.every(Number.isFinite))
    assert.ok(b.index.every(i=>i<b.pos.length/3))
  }
}
const roads=loadRoads()
const raw=JSON.parse(gunzipSync(readFileSync('public/trams/network.bg')))
const net=new TramNetwork(roads,raw)
const far={x:99999,z:99999,y:0,heading:0,vx:0,vz:0,speed:0}
let total=0,halts=0,err=0,maxJoint=0
for(const loop of net.loops){
  for(const type of ['tatra','urbos']){
    const tram=new Tram(1,type,loop,0)
    let time=0,top=0,open=false,openings=0,maxCurve=0,maxPitch=0
    const dt=1/20
    while(time<9000){
      const d=tram.d
      tram.update(dt,time,[],far,[tram]);time+=dt
      top=Math.max(tram.speed,top)
      assert.ok(Number.isFinite(tram.d))
      assert.ok(tram.speed>=0&&tram.speed<14.3)
      assert.ok(tram.doors<=0||tram.speed<.01)
      if(!open&&tram.doors>.1){open=true;openings++}
      if(open&&tram.doors===0)open=false
      if(tram.d<d)break
      for(const [i,b] of tram.sections.entries()){
        maxPitch=Math.max(maxPitch,Math.abs(b.pitch))
        if(i){
          const a=tram.sections[i-1],angle=a.heading-b.heading
          maxJoint=Math.max(maxJoint,Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle))))
          const dx=a.x-b.x-Math.sin(a.heading)*a.length/2-Math.sin(b.heading)*b.length/2
          const dz=a.z-b.z+Math.cos(a.heading)*a.length/2+Math.cos(b.heading)*b.length/2
          err=Math.max(err,Math.hypot(dx,dz))
        }
        if(type==='urbos'&&i%2===1)continue
        const shift=type==='tatra'?(i===0?.0775:-.0775):i===0?1.32:i===4?-1.32:0
        const center=loop.at(tram.d-tram.sections.slice(0,i).reduce((sum,s)=>sum+s.length,0)-b.length/2-shift)
        maxCurve=Math.max(maxCurve,dist(center,{x:b.x-shift*Math.sin(b.heading),z:b.z+shift*Math.cos(b.heading)}))
      }
    }
    const expected=loop.events.filter(e=>e.stop).length
    console.log('Line',loop.services[0].ref,type,Math.round(loop.length)+'m',Math.round(time)+'s',openings+'/'+expected,'stops, max bogie error',maxCurve.toFixed(2),'grade',maxPitch.toFixed(3),'peak',Math.round(top*3.6)+'km/h')
    assert.ok(time<9000,'failed to close loop')
    assert.equal(openings,expected)
    assert.ok(maxCurve<.01)
    total+=loop.length;halts+=openings
  }
}
assert.ok(err<.23&&maxJoint<.86,'articulation limit exceeded')
console.log('Travelled',Math.round(total/10)*.01,'km',halts,'stops. Joint error in metres',err.toFixed(3),'max angle',Math.round(maxJoint*180/Math.PI))
const service=new TramService(net)
for(const [x,z] of [[604,56],[-320,206],[496,845],[1465,510]]){
  const q={...far,x,y:roads.land.at(x,z),z}
  service.reset(q,[],1)
  assert.ok(service.vehicles.length>0)
  const colliders=[]
  const b=service.sections[0]
  service.colliders(b.x,b.z,5,colliders)
  assert.ok(colliders.length>0)
  assert.ok(service.safeSpeed({...q,x:b.x-Math.sin(b.heading)*10,z:b.z+Math.cos(b.heading)*10,y:b.y,heading:b.heading,speed:12,type:1},16)<16)
  service.reset(q,[],0)
  assert.equal(service.sections.length,0)
}


// Controlled traffic uses the live routing code with a stationary Yugo,
// no rendering and no parked-car generator. An idle car must stay safe at
// the mission start. Report AI-to-AI overlaps separately from those checks.
const sites=[[496.41,934.52,.129],[615,59,2.22],[506,819,2.72],[-273,173,1.11],[1467,507,2],[-20,-1200,-.35],
  [725,100,-.9],[1856,654,.83],[-320,824,1.82]]
roads.railAt=(x,z,r,y)=>net.near(x,z,r,y)
const contacts=new Set()
for(const [i,[x,z,heading]] of sites.entries()){
  const s={...far,x,y:roads.land.at(x,z),z,heading}
  const trams=new TramService(net)
  const agents=new Traffic(roads,{update(){}},{cover:()=>null,trams})
  agents.reset(s)
  trams.reset(s,agents.cars,1)
  const limit=i===0?300:90
  for(let step=0;step<limit*20;step++){
    agents.update(.05,s);trams.update(.05,s,agents.cars,agents.clock)
    for(const t of trams.vehicles){
      if(i===0)assert.ok(!t.blocked(s,.32),'idle driver at Slavija has insufficient clearance')
      const record=b=>{
        const a=t.sections[0]
        if(Math.abs(a.x-b.x)>46||Math.abs(a.z-b.z)>46||!t.blocked(b,-.074))return
        contacts.add([i,t.serial,b.id].join('/'))
      }
      for(const b of agents.cars)record(b)
      for(const o of trams.vehicles)if(o.serial<t.serial)for(const b of o.sections)record(b)
    }
  }
}
console.log('Mixed traffic across',sites.length,'locations passed idle-driver check. AI overlaps',contacts.size)
