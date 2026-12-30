// Measure traffic throughput and oriented body overlap on the real road graph.
// Run node --import tsx scripts/slavija/traffic.mjs [seconds] [density]
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {gunzipSync} from 'node:zlib'
import {loadRoads} from '../roads.mjs'
import {Traffic} from '../../src/traffic.ts'
import {lowGraphics} from '../../src/render/low.ts'
import {fleetDimensions} from '../../src/fleet.ts'
import {heading} from '../../src/geo.ts'
import {TramNetwork,railDist} from '../../src/trams/network.ts'
import {TramService} from '../../src/trams/service.ts'
import {Junctions,obstacleGap,separation} from '../../src/yielding.ts'
import {shove,slide} from '../../src/traffic/impact.ts'
import {slavijaEastBoxes} from '../../src/landmarks/slavija-east.sites.ts'
import {taxiParkingReserved} from '../../src/taxi/stops.ts'

const roads=loadRoads()
const net=new TramNetwork(roads,JSON.parse(gunzipSync(readFileSync('public/trams/network.bg'))))
const trams=new TramService(net)
roads.railAt=trams.containsRail=(...args)=>net.near(...args)
const boxes=slavijaEastBoxes.map(([x,z,heading,width,length,height],i)=>({
  id:'east-'+i,kind:'box',x,z,heading,width,length,height,y:roads.land.at(x,z)
}))
const city={cover:()=>process.env.PARKED?'paving':undefined,trams,obstacles:()=>boxes}
const traffic=new Traffic(roads,{update(){}},city)
const size=c=>c.type!=null?fleetDimensions[c.type]:c
const radial=({x,z})=>Math.hypot(x-498.74,z-835.63)
const hits=(a,b,pad=.15)=>{
  const dx=b.x-a.x,dz=b.z-a.z
  if(Math.abs(dx)>14||Math.abs(dz)>14||Math.abs(a.y-b.y)>2.4)return false
  const c=Math.abs(Math.cos(a.heading-b.heading)),q=Math.abs(Math.sin(a.heading-b.heading))
  const test=(r,s)=>{
    const {length:l,width:w}=size(r),{length:m,width:h}=size(s),f=Math.sin(r.heading),d=Math.cos(r.heading)
    return Math.abs(dx*d+dz*f)<(w+c*h+q*m)*.5-pad&&Math.abs(dx*f-dz*d)<(l+c*m+q*h)*.5-pad
  }
  return test(a,b)&&test(b,a)
}
const seconds=Number(process.argv[2]||90),density=Number(process.argv[3]||1)
const hz=Number(process.env.HZ||20),dt=1/hz
assert.ok(Number.isInteger(hz)&&hz>=12&&hz<=144&&seconds>0&&density>=0)
const fmt=a=>[a.id,Math.round(a.x),Math.round(a.z),Math.round(a.heading*57.2958),+a.speed.toFixed(1),a.route?.lane,a.route?.line[a.route.current+1].path.seg.road.name]
const samples=process.env.MULTI?[[496.41,934.52,.129],[319,-186,2.33],[40,-589,0],[-3058,-641,2],[-283,156,4.1],[1390,388,.83]]:[[496.41,934.52,.129]]
// Check the actual smoothed traffic path independently of which vehicles
// happen to reach Beogradska during a timed drive. The inner lane threads
// between an opposing tram on the bend and a city bus in the outer lane.
function beogradska(Course){
  const seg=roads.byId.get(473409310).segments[0]
  const inner=new Course(roads,seg,0,false,1,()=>.5,false)
  const outer=new Course(roads,seg,0,false,0,()=>.5,true)
  const van={type:6,speed:0,spin:0},bus={type:4,speed:0,spin:0}
  const {width,length}=size(van)
  let railGap=Infinity,busGap=Infinity
  for(let d=6;d<=62;d+=.25){
    inner.s=d;outer.s=d
    inner.place(van,0);outer.place(bus,0)
    busGap=Math.min(busGap,separation(van,bus))
    const c=Math.cos(van.heading),s=Math.sin(van.heading)
    for(const front of [-length*.5,length*.5]){
      const corner={x:van.x-c*width*.5+s*front,z:van.z-s*width*.5-c*front}
      for(const edge of net.edges.at(corner.x,corner.z)){
        if(!(edge.flags&2)||Math.cos(heading(edge.a,edge.b)-van.heading)>-.94)continue
        // The widest tram in service is 2.30 m across.
        railGap=Math.min(railGap,Math.sqrt(railDist(edge,corner))-1.15)
      }
    }
  }
  console.log('Beogradska minimum clearance, metres', {tram:+railGap.toFixed(3),bus:+busGap.toFixed(3)})
  assert.ok(Number.isFinite(railGap)&&railGap>.25,'inner lane conflicts with opposing tram')
  assert.ok(busGap>.25,'inner lane crowds the adjacent bus')
}
function regressions(p){
  const snapshot=()=>{
    traffic.reset(p);trams.reset(p,traffic.cars,traffic.density)
    return [...traffic.cars,...trams.sections].map(a=>[a.id,a.x,a.y,a.z,a.heading,a.speed])
  }
  const fresh=snapshot()
  for(let k=0;k<160;k++){
    traffic.update(.05,p);trams.update(.05,p,traffic.cars,traffic.clock)
  }
  assert.deepEqual(snapshot(),fresh,'tram locations or timers leaked across a restart')
  const car=traffic.cars.find(a=>a.route&&a.type!==4&&radial(a)<39)
  assert.ok(car)
  beogradska(car.route.constructor)
  const junction=new Junctions()
  const walker={...car.route.target(8),heading:0,pace:0,crossing:true}
  const speed=()=>{
    const test={...car,target:8,speed:8}
    junction.scan([test],p,[walker],0)
    return test.target
  }
  assert.ok(speed()<6,'driver failed to slow for an occupied crossing')
  walker.crossing=false
  assert.equal(speed(),8,'driver stopped for a pedestrian on the pavement')
  // Isolated collision fixture. Push a parked hatchback into another
  // hatchback with a wall less than a metre beyond the second bumper.
  const actor=z=>({...car,x:0,y:0,z,type:0,omega:0,heading:0,parked:true,route:null,vx:0,vz:0,speed:0})
  const first=actor(0),second=actor(-5),bodies=[first,second]
  const wall={id:'wall',kind:'wall',x1:-10,z1:-8,x2:10,z2:-8,height:2,y:0}
  const level={ground:()=>({surface:'road',y:0})}
  shove(first,0,-12,0,false)
  for(let i=0;i<45;i++){
    for(const a of bodies)if(a.crashed)slide(a,.05,level,{obstacles:()=>[wall]},bodies)
    assert.ok(separation(first,second)>=0&&obstacleGap(second,wall)>=0,'car passed through an obstacle')
  }
  assert.ok(second.crashed&&second.z< -5.25,'second car received no impulse')
  const original=lowGraphics.on
  for(const low of [true,false])for(const d of [.5,1]){
    lowGraphics.on=low
    const parking=new Traffic(roads,{update(){}},{...city,cover:()=>'paving'})
    parking.density=d;parking.reset(p)
    const lot=parking.cars.filter(car=>car.id<=-11_000_000_000_000)
    assert.ok(lot.length>=4)
    assert.ok(parking.cars.length<=(low?150:232))
    assert.equal(new Set(parking.cars.map(a=>a.id)).size,parking.cars.length)
    assert.ok(parking.cars.every(a=>!a.parked||!taxiParkingReserved(a.x,a.z)),'taxi pickup blocked by a parked car')
    for(const a of lot){
      assert.ok(boxes.every(b=>obstacleGap(a,b)>.15))
      assert.ok(parking.cars.every(b=>a===b||!hits(a,b,0)))
    }
    console.log('East parking at density',d,low?'low':'normal',lot.length,'occupied bays')
  }
  lowGraphics.on=original
  console.log('Restart, pedestrian yielding and secondary collision checks passed')
}
for(const [x,z,heading] of samples){
  const p={id:'Yugo',x,z,heading,y:roads.land.at(x,z),speed:0,vx:0,vz:0,width:1.56,length:3.49}
  if(process.env.CHECK&&x===samples[0][0])regressions(p)
  traffic.density=density;traffic.reset(p)
  trams.reset(p,traffic.cars,density)
  const pairs=new Map(),stopped=new Set(),touched=new Set(),rotating=new Set()
  let total=0,delay=0,tramHits=0,peak=0,off=0,cycles=0,queue=0,flow=0,maxWait=0
  const opening=traffic.cars.filter(a=>!a.parked&&radial(a)<39).length
  const measurements=[],contacts=new Set()
  for(let k=0;k<seconds/dt;k++){
    const then=performance.now()
    traffic.update(dt,p);trams.update(dt,p,traffic.cars,traffic.clock)
    measurements.push(performance.now()-then)
    const group=[...traffic.cars,...trams.sections,p]
    let n=0,jammed=0
    for(let i=0;i<traffic.cars.length;i++){
      const a=group[i],rad=radial(a),local=Math.hypot(a.x-x,a.z-z)
      if(local>161)continue
      if(!a.parked&&rad<39){
        rotating.add(a.id);n++;total++
        if(a.speed<.4){delay++;jammed++}
        maxWait=Math.max(maxWait,a.stuck)
        if(a.stuck>10){
          if(process.env.TRACE&&!stopped.has(a.id)){
            const near=group.filter(b=>b!==a&&Math.hypot(a.x-b.x,a.z-b.z)<17)
            console.log('Slow on the circle',k*dt,fmt(a),'near',near.map(fmt))
          }
          stopped.add(a.id)
        }
        if(rad<21.75)off++
        flow+=a.speed
      }
      for(let j=i+1;j<group.length;j++){
        const b=group[j]
        if(!hits(a,b,0))continue
        contacts.add(a.id+'/'+b.id)
        if(!hits(a,b))continue
        const index=a.id+'/'+b.id,count=(pairs.get(index)||0)+1
        pairs.set(index,count)
        if(count===1){
          if(j>=traffic.cars.length&&b!==p)tramHits++
          if(b===p)touched.add(index)
          if(process.env.TRACE)console.log(k*dt,fmt(a),fmt(b))
        }
      }
    }
    peak=Math.max(peak,n)
    if(jammed>Math.max(6,.5*n))queue++
    cycles++
  }
  measurements.sort((a,b)=>a-b)
  const ms=p=>+measurements[Math.floor(p*measurements.length)].toFixed(3)
  console.log(JSON.stringify({x,z,seconds,hz,density,opening,through:rotating.size,occupancy:+(total/cycles).toFixed(1),peak,
    stuck:stopped.size,maxWaitS:+maxWait.toFixed(2),queueS:+(queue/hz).toFixed(2),stoppedPct:Math.round(100*delay/total),meanKph:Math.round(3.6*flow/total),
    off,contacts:contacts.size,pairs:pairs.size,secondsOfOverlap:[...pairs.values()].reduce((x,y)=>x+y,0)/hz,
    tramHits,playerHits:touched.size,stepMs:{median:ms(.5),p95:ms(.95),p99:ms(.99)}}))
  if(process.env.CHECK){
    assert.equal(contacts.size,0,'overlapping vehicle bodies')
    assert.equal(off,0,'a driver entered the fountain island')
    if(x===samples[0][0]&&density>=.5)assert.ok(opening>=Math.floor(11*density),'sparse launch traffic')
    assert.ok(queue/hz<5,'sustained traffic queue')
  }
}
