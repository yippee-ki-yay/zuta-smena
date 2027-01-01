import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import {fleetDimensions,type Fleet} from '../src/fleet'
import {random} from '../src/geo'
import {lightPhase} from '../src/pavement'
import type {Impact,VehicleState} from '../src/physics'
import {Course,Traffic,type Agent,type TrafficHonk} from '../src/traffic'
import {BICYCLE} from '../src/traffic/kinds'
import {driverFor} from '../src/traffic/drivers'
import {separation,type Pedestrian} from '../src/yielding'
import {roads} from './roads'

const tesle=roads.byId.get(478280102)!.segments[1]
const nemanjina=roads.byId.get(355758665)!.segments[3]
const dt=1/30

function car(id:number,lane=1,speed=8,segment=tesle,offset=0,type=0){
  const route=new Course(roads,segment,.35,false,lane,random(id),false,type)
  const a:Agent={id,route,driver:type?undefined:driverFor(id,0),type,pace:.93,speed,target:speed,parked:false,
    x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,braking:false,color:'#bbc',
    vx:0,vz:0,omega:0,stuck:0,crashed:false}
  route.s+=offset
  route.place(a,0)
  return a
}
// The taxi at rest on a car's own lane, that many metres ahead of it.
function taxi(a:Agent,d:number){
  const {x,y,z}=a.route!.target(d)
  return {x,y,z,speed:0,vx:0,vz:0,heading:a.heading} as VehicleState
}
function scene(cars:Agent[],city={} as City){
  const t=new Traffic(roads,{update(){}} as unknown as Fleet,city)
  t.density=0
  t.cars=cars
  return t
}
type Heard=TrafficHonk&{at:number}
// Every horn on the side channel. The taxi sounds nothing here, so any
// reply on the answering channel would be a new horn in the wrong place.
function listen(t:Traffic,s:VehicleState,seconds:number,people:Pedestrian[]=[],each?:(frame:number)=>void){
  const heard:Heard[]=[]
  for(let i=0;i<Math.round(seconds/dt);i++){
    each?.(i)
    assert.equal(t.update(dt,s,true,people),undefined)
    for(const honk of t.honks)heard.push({...honk,at:t.clock})
  }
  return heard
}
const spacing=(heard:Heard[])=>Math.min(Infinity,...heard.slice(1).map((h,i)=>h.at-heard[i].at))

test('a driver held up by the taxi taps, then doubles with the headlights, then leans on the horn',()=>{
  for(const id of [1,2,3]){
    const a=car(id),s=taxi(a,20),t=scene([a])
    assert.ok(!a.driver!.bold)
    let stopped=0,pulses=0,lit=false
    const flashes:number[]=[]
    const heard=listen(t,s,40,[],()=>{
      if(!stopped&&a.speed<.5&&t.clock>1)stopped=t.clock
      if(a.warning&&!lit){pulses++;flashes.push(t.clock)}
      lit=!!a.warning
      assert.ok(separation(a,s)>0)
    })
    assert.ok(stopped>2&&separation(a,s)<2.4)
    assert.deepEqual(heard.slice(0,3).map(h=>h.kind),['tap','double','long'])
    assert.ok(heard.every(h=>h.id===id&&Math.hypot(h.x-a.x,h.z-a.z)<.5))
    // Patience runs from 1.7 to 3 s for an ordinary driver.
    const wait=heard[0].at-stopped
    assert.ok(wait>1.2&&wait<3.2,'first horn after '+wait)
    assert.ok(heard[1].at-heard[0].at>=1.5&&heard[2].at-heard[1].at>=2.2)
    // The tap comes without lights. Each later horn brings a double flash.
    assert.equal(pulses,2*(heard.length-1))
    assert.ok(flashes[0]>heard[1].at-.1&&flashes[0]<heard[1].at+.1)
    // Five goes, then the driver gives it a rest for at least 20 s.
    assert.equal(heard.length,5)
    assert.ok(spacing(heard)>1.1&&heard.slice(3).every(h=>h.kind==='long'))
    // Once the taxi clears off the driver calms down and starts afresh.
    Object.assign(s,taxi(a,90))
    assert.equal(listen(t,s,3).length,0)
    assert.ok(a.speed>4)
    const again=listen(t,s,16)
    assert.deepEqual(again.slice(0,2).map(h=>h.kind),['tap','double'])
  }
})

test('nobody honks at a red light, and the horn follows about a second after the green',()=>{
  for(const id of [1,3,6]){
    const a=car(id,1,0,nemanjina),r=a.route!,q=r.line[1],half=fleetDimensions[a.type].length*.5
    // The taxi waits at the bar with the driver a queue gap behind it.
    r.s=q.d-q.clearance-.34-.4-3.5-1.25-half
    r.place(a,0)
    const s=taxi(a,half+1.25+1.75),t=scene([a])
    t.clock=3
    assert.equal(lightPhase(3,q.bearing),'red')
    assert.equal(lightPhase(15.95,q.bearing),'red')
    assert.equal(lightPhase(16.05,q.bearing),'green')
    const heard=listen(t,s,24)
    assert.equal(heard[0].kind,'tap')
    const late=heard[0].at-16
    assert.ok(late>.9&&late<1.65,'driver '+id+' honked '+late+' s after the green')
    assert.deepEqual(heard.map(h=>h.kind),['tap','double','long'])
    // The next red silences the driver again.
    assert.ok(heard.every(h=>lightPhase(h.at,q.bearing)==='green'))
    assert.ok(separation(a,s)>0&&a.speed===0)
  }
})

test('a taxi with a reason to wait is left in peace',()=>{
  for(const mode of ['crossing','queue','wreck','tram','cross traffic','none']){
    const a=car(1),s=taxi(a,20),cars=[a]
    const people:Pedestrian[]=[]
    let city={} as City
    const ahead=a.route!.target(28)
    if(mode==='crossing')people.push({...ahead,crossing:true,pace:0,heading:a.heading+Math.PI/2})
    if(mode==='queue'||mode==='wreck'){
      const b=car(2,1,0,tesle,28)
      b.pace=0
      if(mode==='wreck'){b.route=null;b.crashed=true}
      cars.push(b)
    }
    if(mode==='tram'){
      const tram={...ahead,id:'t',width:2.3,length:14,heading:a.heading+Math.PI/2,pitch:0,speed:0,vx:0,vz:0}
      city={trams:{vehicles:[],sections:[tram],safeSpeed:(_:Agent,v:number)=>v}} as unknown as City
    }
    const t=scene(cars,city)
    const across:Agent[]=[]
    const heard=listen(t,s,mode==='cross traffic'?12:30,people,frame=>{
      if(mode!=='cross traffic')return
      for(const b of across){b.x+=b.vx*dt;b.z+=b.vz*dt}
      if(frame%45)return
      // A steady stream crossing the taxi's nose from the left, a car
      // every 9 m. Nothing else would make the taxi wait here.
      const b=car(100+frame,1,6,tesle,27)
      b.route=null
      b.heading=a.heading+Math.PI/2
      b.vx=Math.sin(b.heading)*6;b.vz=-Math.cos(b.heading)*6
      b.x-=b.vx*2;b.z-=b.vz*2
      across.push(b);t.cars.push(b)
    })
    assert.equal(across.length,mode==='cross traffic'?8:0)
    assert.equal(heard.length,mode==='none'?5:0,mode)
  }
})

test('a driver the taxi runs into leans on the horn once, and parked or wrecked cars stay silent',()=>{
  const city={obstacles:()=>[]} as unknown as City
  const hit=(a:Agent,energy=.05)=>[{id:a.id,energy,speed:1.5,impulse:600,vx:a.vx,vz:a.vz,spin:0,
    x:a.x,y:a.y,z:a.z,localX:0,localZ:1.7}] as Impact[]
  for(const speed of [8,0]){
    const a=car(1,1,speed),s=taxi(a,-16),t=scene([a],city)
    if(!speed)a.pace=0
    // The first bump, the bumpers still touching, and two more knocks
    // after the driver has pulled themselves together.
    const heard=listen(t,s,8,[],frame=>{
      if(frame===0||frame===3||frame===60||frame===100)t.impacts(hit(a))
    })
    assert.equal(heard.length,1)
    assert.equal(heard[0].kind,'long')
    assert.equal(heard[0].id,a.id)
    assert.ok(heard[0].at>.2&&heard[0].at<.6)
    // A new incident, well after the first.
    t.impacts(hit(a))
    assert.deepEqual(listen(t,s,2).map(h=>h.kind),['long'])
  }
  // A touch too light to dent anything is not worth a horn.
  const light=car(1),t=scene([light],city),behind=taxi(light,-16)
  t.impacts(hit(light,.008))
  assert.equal(listen(t,behind,3).length,0)
  for(const mode of ['parked','wreck','bicycle']){
    const a=car(4,1,0,tesle,0,mode==='bicycle'?BICYCLE:0),s=taxi(a,4.9)
    if(mode==='parked'){a.parked=true;a.route=null}
    if(mode==='wreck'){a.crashed=true;a.route=null;a.resume=undefined}
    const t=scene([a],city)
    assert.ok(separation(a,s)>0&&separation(a,s)<2.4)
    const heard=listen(t,s,12,[],frame=>{
      if(frame===30&&mode!=='bicycle')t.impacts(hit(a))
    })
    assert.equal(heard.length,0,mode)
  }
})

test('a driver flashes and honks at a taxi coming the wrong way down their lane',()=>{
  for(const lane of [1,0]){
    const a=car(1,1,10),far=car(9,lane,0,tesle,62),t=scene([a])
    const s={x:far.x,y:far.y,z:far.z,heading:a.heading+Math.PI,speed:8,
      vx:-Math.sin(a.heading)*8,vz:Math.cos(a.heading)*8} as VehicleState
    let pulses=0,lit=false
    const heard=listen(t,s,3,[],()=>{
      if(a.warning&&!lit)pulses++
      lit=!!a.warning
      // The taxi comes to its senses a couple of car lengths short.
      if(separation(a,s)>6){s.x+=s.vx*dt;s.z+=s.vz*dt}
      else s.vx=s.vz=s.speed=0
      assert.ok(separation(a,s)>0)
    })
    // The next lane over is the taxi's own side of the road.
    assert.equal(heard.length,lane)
    assert.equal(pulses,lane*2)
    if(!lane)continue
    assert.ok(heard[0].kind==='double'||heard[0].kind==='long')
    assert.equal(heard[0].id,a.id)
    assert.ok(a.speed<6)
  }
})

test('a calmer driver answers a cut-in with the headlights and at most a short horn of their own',()=>{
  let horns=0
  for(const id of [1,2,3,5,7,12]){
    for(const lane of [0,1]){
      const a=car(id,1,13)
      assert.ok(!a.driver!.bold)
      const q=car(2,lane,5,tesle,9.4)
      const s={x:q.x,y:q.y,z:q.z,speed:5,heading:q.heading,vx:q.vx,vz:q.vz} as VehicleState
      const t=scene([a])
      let pulses=0,lit=false
      // listen() checks that no retort reaches the cab's own banter.
      const heard=listen(t,s,68*dt,[],()=>{
        if(a.warning&&!lit)pulses++
        lit=!!a.warning
        s.x+=s.vx*dt;s.z+=s.vz*dt
      })
      assert.equal(pulses,lane*2)
      assert.ok(heard.length<=lane&&heard.every(h=>h.kind==='tap'&&h.id===id))
      horns+=heard.length
    }
  }
  assert.ok(horns>=2&&horns<=5)
})

test('drivers in a queue grumble at whoever holds it up, rarely and only within earshot',()=>{
  for(const mode of ['near','far','bicycle','red']){
    const street=mode==='red'?nemanjina:tesle
    const b=car(2,mode==='bicycle'?0:1,0,street,14)
    const a=car(12,mode==='bicycle'?0:1,mode==='red'?0:8,street,0,mode==='bicycle'?BICYCLE:0)
    b.pace=0
    if(mode==='red'){
      // Two cars at the Nemanjina bar. The first never moves off.
      const q=b.route!.line[1],half=fleetDimensions[b.type].length*.5
      b.route!.s=q.d-q.clearance-.34-.4-half
      b.route!.place(b,0)
      a.route!.s=b.route!.s-2*half-1.25
      a.route!.place(a,0)
    }
    const t=scene([a,b]),s=taxi(a,-20)
    // The third in line has nobody to blame: the car ahead is stuck too.
    if(mode==='near')t.cars.push(car(15,1,8,tesle,-9))
    if(mode==='far'){s.x+=Math.cos(a.heading)*75;s.z+=Math.sin(a.heading)*75}
    if(mode==='red'){
      s.x+=Math.cos(a.heading)*9;s.z+=Math.sin(a.heading)*9
      t.clock=1
      const q=b.route!.line[1],heard=listen(t,s,25)
      assert.ok(heard.length>=1&&heard.every(h=>h.id===a.id&&h.at>19&&lightPhase(h.at,q.bearing)==='green'))
      continue
    }
    const heard=listen(t,s,mode==='far'?24:120,[],()=>assert.ok(separation(a,b)>0))
    assert.ok(separation(a,b)<2.4&&t.cars.every(c=>c.speed===0))
    if(mode!=='near'){
      assert.equal(heard.length,0,mode)
      continue
    }
    assert.ok(heard.length>=2&&heard.length<=5)
    assert.ok(heard.every(h=>h.id===a.id&&h.kind!=='long'))
    assert.ok(heard[0].at-a.stuck<120&&heard[0].at>6&&spacing(heard)>9)
  }
})

test('a jam around the taxi never becomes a wall of horns, and replays exactly',()=>{
  const jam=()=>{
    const cars=[car(1),car(3,1,8,tesle,-9),car(5,1,8,tesle,-18),car(7,0,8,tesle,-4),car(12,0,0,tesle,22),car(14,0,8,tesle,-14)]
    cars[4].pace=0
    const t=scene(cars)
    return listen(t,taxi(cars[0],20),90,[],()=>{
      for(const a of cars)for(const b of cars)assert.ok(a===b||separation(a,b)>0)
    })
  }
  const heard=jam()
  assert.ok(heard.length>=6&&heard.length<=16)
  assert.ok(new Set(heard.map(h=>h.id)).size>=2)
  assert.ok(spacing(heard)>1.1)
  for(const h of heard)assert.ok(heard.filter(q=>q.at>=h.at&&q.at<h.at+10).length<=4)
  assert.deepEqual(jam(),heard)
})

test('nobody honks at a taxi the game holds for a fare, and the complaint starts afresh afterwards',()=>{
  const a=car(1),s=taxi(a,20),t=scene([a])
  const kinds:string[]=[]
  for(let i=0;i<20/dt;i++){
    assert.equal(t.update(dt,s,true,[],{horn:false,flash:false,waiting:true}),undefined)
    assert.equal(t.honks.length,0)
  }
  assert.ok(a.speed===0&&separation(a,s)<2.4)
  for(const honk of listen(t,s,8))kinds.push(honk.kind)
  assert.deepEqual(kinds.slice(0,2),['tap','double'])
})

test('a taxi behind a bus, a car across its lane or an oncoming stream is given room',()=>{
  // The gap to a long bus is measured from its tail.
  const bus=fleetDimensions[4].length
  {
    const a=car(1),s=taxi(a,20),b=car(51,1,0,tesle,20+1.75+4.6+bus/2,4)
    b.pace=0
    assert.equal(listen(scene([a,b]),s,16).length,0)
  }
  // A car stopped across the nose, its middle outside the taxi's lane.
  {
    const a=car(1),s=taxi(a,20),b=car(50,1,0,tesle,26)
    b.route=null;b.crashed=true;b.heading=a.heading+Math.PI/2
    b.x+=Math.cos(a.heading)*2.2;b.z+=Math.sin(a.heading)*2.2
    assert.equal(listen(scene([a,b]),s,16).length,0)
  }
  // Oncoming cars passing on the left, as when waiting to turn across
  // them: the driver behind holds off about three times as long.
  const first=(stream:boolean)=>{
    const a=car(1),s=taxi(a,20),t=scene([a]),coming:Agent[]=[]
    const sin=Math.sin(a.heading),cos=Math.cos(a.heading)
    const heard=listen(t,s,14,[],frame=>{
      if(!stream)return
      for(const b of coming){b.x+=b.vx*dt;b.z+=b.vz*dt}
      if(frame%40===0){
        const b=car(200+frame,1,9,tesle,70)
        b.route=null;b.heading=a.heading+Math.PI
        b.x-=cos*3.2;b.z-=sin*3.2
        b.vx=-sin*9;b.vz=cos*9
        coming.push(b)
      }
      for(const b of coming)if(!t.cars.includes(b))t.cars.push(b)
    })
    return heard[0].at
  }
  const open=first(false),busy=first(true)
  assert.ok(open>5&&open<8,'open road '+open)
  assert.ok(busy>open+3,'oncoming '+busy)
})

test('a calm driver stuck behind a crawling taxi complains, slower than behind a parked one',()=>{
  for(const pace of [1,3]){
    const a=car(1),ghost=car(900,1,pace,tesle,12),t=scene([a])
    assert.ok(!a.driver!.bold)
    const s={x:ghost.x,y:ghost.y,z:ghost.z,speed:pace,vx:ghost.vx,vz:ghost.vz,heading:ghost.heading} as VehicleState
    const heard=listen(t,s,30,[],()=>{
      ghost.route!.place(ghost,dt)
      Object.assign(s,{x:ghost.x,y:ghost.y,z:ghost.z,vx:ghost.vx,vz:ghost.vz,heading:ghost.heading})
      assert.ok(separation(a,s)>0)
    })
    assert.deepEqual(heard.slice(0,3).map(h=>h.kind),['tap','double','long'])
    assert.ok(heard[0].at>4&&heard[1].at-heard[0].at>3)
  }
  // A taxi keeping up with the road draws nothing.
  const a=car(1),ghost=car(900,1,8,tesle,14),t=scene([a])
  const s={x:ghost.x,y:ghost.y,z:ghost.z,speed:8,vx:ghost.vx,vz:ghost.vz,heading:ghost.heading} as VehicleState
  assert.equal(listen(t,s,12,[],()=>{
    ghost.route!.place(ghost,dt)
    Object.assign(s,{x:ghost.x,y:ghost.y,z:ghost.z,vx:ghost.vx,vz:ghost.vz,heading:ghost.heading})
  }).length,0)
})

test('drivers hit in the same crash sound their horns one after another, not together',()=>{
  const queue=[car(1,1,0),car(2,1,0,tesle,6),car(3,1,0,tesle,12)]
  for(const c of queue)c.pace=0
  const t=scene(queue,{obstacles:()=>[]} as unknown as City),s=taxi(queue[0],-16)
  t.update(dt,s,true,[])
  t.impacts(queue.map(a=>({id:a.id,energy:.05,speed:1.5,impulse:600,vx:0,vz:0,spin:0,x:a.x,y:a.y,z:a.z,localX:0,localZ:1.7})) as Impact[])
  const heard=listen(t,s,5)
  assert.ok(heard.length>=1&&heard.length<=2&&heard.every(h=>h.kind==='long'))
  assert.ok(spacing(heard)>=1.15)
})
