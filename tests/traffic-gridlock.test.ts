import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import {fleetDimensions,type Fleet} from '../src/fleet'
import {d2Seg,onSeg,random} from '../src/geo'
import {lightPhase} from '../src/pavement'
import {signalAxis} from '../src/signals'
import type {VehicleState} from '../src/physics'
import {type Agent,Course,Traffic,refillConflict} from '../src/traffic'
import {reserveJunctions,type RailPath} from '../src/traffic/junction-space'
import {flow,singleFile,type Flow} from '../src/traffic/single-file'
import {TramNetwork} from '../src/trams/network'
import {Tram,TramService} from '../src/trams/service'
import {separation} from '../src/yielding'
import {raw,roads} from './roads'

const scene=()=>new Traffic(roads,{update(){}} as unknown as Fleet,{cover:()=>undefined} as unknown as City)
const observer=(x:number,z:number)=>({x,z,y:roads.land.at(x,z)+40,speed:0,vx:0,vz:0,heading:0} as VehicleState)

function driver(route:Course,id:number,type:number,speed:number){
  const car:Agent={id,type,route,speed,pace:.9,x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,
    vx:0,vz:0,omega:0,stuck:0,target:0,crashed:false,parked:false,braking:false,color:'#fff'}
  route.place(car,0)
  return car
}

type Approach=[id:number,type:number,road:number,segment:number,reverse:boolean,lane:number,seed:number,vertex:number]
function approach([id,type,road,segment,reverse,lane,seed,vertex]:Approach,distance:number,speed:number){
  const route=new Course(roads,roads.byId.get(road)!.segments[segment],.5,reverse,lane,random(seed),false,type)
  const at=route.line[vertex].d
  route.s=at-distance
  return {car:driver(route,id,type,speed),remaining:()=>at-route.s}
}

// Recorded paths. The turn and the opposing straight approach share
// space at different distances from the same mapped junction.
const junctions:{name:string;clock:number;turn:Approach;straight:Approach}[]=[
  {name:'Zeleni venac into Kraljice Natalije',clock:77,
    turn:[196,13,37053189,0,true,0,2,2],straight:[220,1,834023364,2,false,0,1,2]},
  {name:'Katanićeva into Bore Stankovića',clock:25,
    turn:[132,6,9473979,4,false,0,9,2],straight:[118,3,9473979,6,true,0,2,1]},
  {name:'Francuska into Trg republike',clock:50,
    turn:[200,1,23115219,3,false,1,1,2],straight:[11,11,714776106,1,true,1,1,2]}
]
for(const {name,clock,turn,straight} of junctions)test(name+' clears staggered and simultaneous arrivals',()=>{
  for(const hz of [20,30,60])for(const reversed of [false,true]){
    for(const [d,e,speed] of [[8,8,8],[8,10,6],[8,12,8],[12,12,6],[16,14,8],[20,16,3]]){
      const a=approach(turn,d,speed),b=approach(straight,e,6)
      const t=scene(),taxi=observer(a.car.x,a.car.z)
      t.density=0
      t.clock=clock
      t.cars=reversed?[b.car,a.car]:[a.car,b.car]
      for(let i=0;i<hz*14;i++){
        t.update(1/hz,taxi)
        assert.equal(t.cars.length,2)
        assert.ok(separation(a.car,b.car)>.1)
        if(Math.max(a.remaining(),b.remaining())< -9)break
      }
      assert.ok(Math.max(a.remaining(),b.remaining())< -9,`blocked at ${hz} Hz from ${d} and ${e} metres`)
    }
  }
})

test('a blocked single-file continuation is retried after opposing traffic clears',()=>{
  let occupied=true
  const route=new Course(roads,roads.byId.get(667217912)!.segments[0],.3,true,0,random(3),false,0,
    (road,rev)=>occupied&&road.id===387276434&&rev)
  const car=driver(route,1,0,5),t=scene(),taxi=observer(car.x,car.z)
  t.density=0
  t.cars=[car]
  for(let i=0;i<120;i++)t.update(.05,taxi)
  assert.equal(car.speed,0)
  assert.ok(route.remaining>7&&!route.dead)
  occupied=false
  for(let i=0;i<90;i++)t.update(.05,taxi)
  assert.equal(t.cars[0],car)
  assert.equal(route.line[route.current+1].path.seg.road.name,'Lenke Rabasović')
  assert.ok(car.speed>1)
})

test('traffic passes kerb parking without stopping on an open stretch',()=>{
  // A widening, a shared street meeting a wider road, and a 3.4 m
  // single-file street mapped as two lanes. Keep the real parking rows.
  for(const [id,index,type] of [[1191501599,0,4],[1191501599,0,12],
    [235483309,13,0],[235483309,13,6],[477924421,14,3],[1281158026,3,10]]){
    const seg=roads.byId.get(id)!.segments[index]
    const mid=onSeg(seg,.5,24),taxi=observer(mid.x,mid.z),t=scene()
    t.city.cover=()=>'paving'
    t.city.obstacles=()=>[]
    t.reset(taxi)
    const parked=t.cars.filter(p=>p.parked&&d2Seg(seg,p.x,p.z)<(seg.road.width/2+1.25)**2)
    assert.ok(parked.length>=4)
    const route=new Course(roads,seg,.05,false,0,random(1),type===4,type)
    const car=driver(route,250,type,7),end=route.line[1].d+3
    car.target=car.speed
    t.density=0
    t.cars=[car,...parked]
    for(let i=0;i<20*24&&route.s<end;i++){
      t.update(.05,taxi)
      assert.ok(car.speed>1,`stopped on ${seg.road.name} at ${route.s} m`)
      for(const p of parked)assert.ok(separation(car,p)>.2)
    }
    assert.ok(route.s>=end,seg.road.name)
  }
})

test('a turn onto Trubareva clears kerb parking but stops for a blocked lane',()=>{
  for(const blocked of [false,true]){
    const seg=roads.byId.get(312834188)!.segments[0]
    const route=new Course(roads,seg,.5,true,0,random(1),false,13)
    const car=driver(route,1,13,6),turn=route.line[1].d,exit=route.line[2].path.seg
    assert.equal(exit.road.name,'Trubareva')
    const pos=onSeg(exit,6/exit.length,blocked?.26:exit.road.width/2+1.22)
    const parked={...car,...pos,id:-1,type:12,route:null,parked:true,heading:exit.angle,speed:0,vx:0,vz:0}
    const t=scene(),taxi=observer(car.x,car.z)
    t.density=0
    t.cars=[car,parked]
    for(let i=0;i<160;i++){
      t.update(.05,taxi)
      assert.ok(separation(car,parked)>.2)
      if(!blocked)assert.ok(car.speed>1)
    }
    if(blocked)assert.equal(car.speed,0)
    else assert.ok(route.s>turn+12)
  }
})

test('passing clearance depends on width and a passage continues across map seams',()=>{
  const road=(id:number)=>roads.byId.get(id)!
  assert.ok(singleFile(road(88999403))) // Višnjićeva, two lanes in 2 m
  assert.ok(singleFile(road(230163909))) // Jerusalimska, 4.8 m
  assert.ok(!singleFile(road(667217912))) // 5.9 m
  assert.ok(!singleFile(road(103961963))) // one-way
  assert.ok(!singleFile(road(35673966))) // short straight section of Put za Crvenku
  // Dositeja Obradovića is mapped in opposite directions on either side.
  const dir=flow(road(139855136),false)!
  assert.ok(dir===flow(road(804460998),true))
  assert.ok(dir.opposite===flow(road(804460998),false))
  assert.ok(flow(road(362974828),false)===flow(road(362974831),false))
  // Sanje Živanovića permits turns but has no traffic spawn points here.
  const side=flow(road(1311173014),false)!
  assert.ok(side===flow(road(1311173015),false))
  assert.ok(side.opposite===flow(road(1311173015),true))
  // The next link is on the other side of the Banjičkih žrtava junction.
  assert.ok(side.opposite!==flow(road(1282747610),true))
})

test('a waiting driver gets the next turn once the last oncoming car clears Lenke Rabasović',()=>{
  const t=scene(),narrow=roads.byId.get(387276434)!
  const lead=new Course(roads,narrow.segments.at(-1)!,.5,false,0,random(3),false)
  t.cars=[driver(lead,1,0,5)]
  const approach=new Course(roads,roads.byId.get(667217912)!.segments[0],.3,true,0,random(3),false,0,t['oncoming'])
  t.cars.push(driver(approach,2,0,5))
  assert.ok(approach.waiting)
  approach.retryTurn()
  assert.ok(t['oncoming'](narrow,false),'no more refills into the departing convoy')
  lead.s=lead.line[1].d+1
  approach.retryTurn()
  assert.ok(approach.waiting,'wait for the rear bumper')
  lead.s+=5
  approach.retryTurn()
  assert.ok(!approach.waiting)
  assert.equal(approach.line[2].path.seg.road.id,narrow.id)
  assert.ok(t['oncoming'](narrow,false),'the entering car now holds the direction')
  t.cars=[]
  assert.ok(!t['oncoming'](narrow,false),'removing traffic releases the street')
})

test('two inbound queues at Sadika Ramiza leave the last arm of the T open to exit',()=>{
  const t=scene(),last=roads.byId.get(660602074)!
  const a=new Course(roads,roads.byId.get(38496535)!.segments.at(-1)!,.3,true,0,random(3),false)
  const b=new Course(roads,roads.byId.get(38496312)!.segments[0],.3,false,0,random(3),false)
  t.cars=[driver(a,1,0,5)]
  assert.ok(!t['oncoming'](last,true))
  t.cars.push(driver(b,2,0,5))
  assert.ok(t['oncoming'](last,true))
  // Even an older request from outside cannot claim the only exit.
  const outside=new Course(roads,roads.byId.get(38496173)!.segments[0],.3,false,0,random(1),false)
  outside.line.splice(2)
  outside.waiting=flow(last,true)
  outside.waitTicks=50
  t.cars.push(driver(outside,3,0,0))
  assert.ok(!t['oncoming'](last,false))
  t.cars.shift()
  assert.ok(t['oncoming'](last,false),'restore queue priority when another exit opens')
})

test('a committed car behind a waiting driver can drain with the same convoy',()=>{
  const t=scene(),narrow=roads.byId.get(387276434)!,approach=roads.byId.get(667217912)!
  const front=new Course(roads,approach.segments[0],.3,true,0,random(3),false,0,t['oncoming'])
  const back=new Course(roads,approach.segments.at(-1)!,.5,true,0,random(3),false)
  const other=new Course(roads,approach.segments.at(-1)!,.5,false,0,random(3),false)
  // Queue state at a priority handoff. The back car planned its turn
  // before the older request reached the stop on the far side.
  other.line.splice(2)
  other.waiting=flow(narrow,false)
  other.waitTicks=50
  front.line.splice(2)
  front.waiting=flow(narrow,true)
  front.waitTicks=10
  t.cars=[driver(other,1,0,0),driver(front,2,0,0)]
  front.retryTurn()
  assert.ok(front.waiting)
  t.cars.push(driver(back,3,0,4))
  front.retryTurn()
  assert.ok(!front.waiting)
  assert.equal(front.line[2].path.seg.road.id,narrow.id)
  assert.ok(t['oncoming'](narrow,true),'keep later refills out')
})

test('waiting before the one-way fork leaves room for returning traffic',()=>{
  const road=roads.byId.get(103961963)!
  const route=new Course(roads,road.segments.at(-1)!,.5,false,0,random(3),false,0,()=>true)
  const car=driver(route,1,0,0)
  assert.ok(route.waiting)
  route.s=route.line.at(-1)!.d-13
  assert.equal(route.speed(0,car),0)
  route.s-=6
  assert.ok(route.speed(0,car)>0)
})

for(const [x,z] of [[2300,3410],[3300,4545],[5247.6,2702.8]])test(`single-file streets near ${x},${z} take one direction at a time`,()=>{
  const t=scene(),taxi=observer(x,z)
  t.density=1.5
  t.reset(taxi)
  const seen=new Set<number>()
  for(let tick=0;tick<2000;tick++){
    t.update(.05,taxi)
    if(tick%10)continue
    const directions=new Set<Flow>()
    for(const car of t.cars){
      const r=car.route
      if(!r)continue
      const {seg,rev}=r.line[r.current+1].path,road=seg.road
      const dir=flow(road,rev)
      if(!dir)continue
      seen.add(car.id)
      assert.ok(!directions.has(dir.opposite),road.name)
      directions.add(dir)
      assert.ok(car.stuck<30,`blocked on ${road.name}`)
    }
  }
  assert.ok(seen.size>=5,'narrow streets should still carry traffic')
})

test('a queue beyond Bore Stankovića leaves the crossing open until there is room to exit',()=>{
  const straight=junctions[0].straight
  const follower=approach(straight,19,7),lead=approach(straight,-6,0)
  lead.car.id=300
  const t=scene(),taxi=observer(lead.car.x,lead.car.z)
  const stop=lead.car.route!.target(5)
  Object.assign(taxi,stop,{heading:lead.car.heading})
  t.density=0
  t.cars=[follower.car,lead.car]
  for(let i=0;i<120;i++)t.update(.05,taxi)
  assert.ok(follower.remaining()>5,'leave the crossing clear behind the stationary lead car')
  taxi.y+=40
  for(let i=0;i<120;i++){
    t.update(.05,taxi)
    assert.ok(separation(follower.car,lead.car)>.1)
  }
  assert.ok(follower.remaining()< -9)
})

test('skewed crossing streets get separate green phases, including split exits and nearby zebras',()=>{
  // Each group spans both sides of one street. The last junction has
  // signals on the arms only, with a separate stop bar on Resavska.
  const crossings=[
    [[63204501,676379851],[437717139,676379849,779973176],844,-269],
    [[121005674,751933284],[289948617,676606164],1481,457],
    [[204028995,629807506],[676333410,676333411],702,-759],
    [[56693672,30424732,391815713],[1105798504,36948808],1172,892],
    [[355758670,355758671],[355758676,676383993],772,1004],
    [[355758659,355758661],[355758660,1390877310,365056429],350,366]
  ] as const
  for(const [a,b,x,z] of crossings){
    function axes(ids:readonly number[]){
      const set=new Set<string>()
      for(const id of ids)for(const s of roads.byId.get(id)!.segments)for(const n of [s.a,s.b]){
        if(!(n.signal&1)||Math.hypot(n.x-x,n.z-z)>28)continue
        set.add(lightPhase(3,signalAxis(n,s)))
      }
      assert.equal(set.size,1,`inconsistent stop bars at ${x}, ${z}`)
      return set.has('green')
    }
    assert.notEqual(axes(a),axes(b),`conflicting approaches at ${x}, ${z}`)
  }
})

test('a red on Višegradska holds the queue on Nikolaja Kravcova clear of the boulevard',()=>{
  const route=new Course(roads,roads.byId.get(751317699)!.segments[0],.1,false,0,random(1),false)
  const car=driver(route,1,0,5),t=scene(),taxi=observer(car.x,car.z)
  const crossing=route.line[3].d
  assert.equal(route.line[4].path.seg.road.name,'Višegradska')
  t.density=0
  t.cars=[car]
  for(let i=0;i<15*20;i++)t.update(.05,taxi)
  assert.equal(car.speed,0)
  assert.ok(crossing-route.s>7,'keep the front bumper out of the crossing lanes')
  for(let i=0;i<7*20;i++)t.update(.05,taxi)
  assert.ok(route.s>crossing+10,'leave the crossing on green')
})

test('refilling traffic on Resavska leaves the green approach on Kralja Milana clear',()=>{
  const t=scene(),taxi=observer(450,450)
  // Reproduce the recorded 42.3 s refill directly. Bus service changes
  // the random spawn order, including which car is here at 42 seconds.
  const road=roads.byId.get(355758661)!
  const route=new Course(roads,road.segments[2],.5,false,1,random(1),false,9)
  route.s=route.line[1].d+.988
  const through=driver(route,130,9,13.347)
  through.pace=.961
  t.density=0
  t.clock=42
  t.cars=[through]
  assert.ok(through.route)
  assert.ok(Math.hypot(through.x-355.55,through.z-378.27)<2)
  assert.equal(through.route.line[through.route.current+1].path.seg.road.name,'Kralja Milana')
  const start=through.route.s
  for(let i=0;i<40;i++){
    if(i===6){
      const crossing=new Course(roads,roads.byId.get(365056429)!.segments[2],.836873,false,0,random(1),false,5)
      const refill=driver(crossing,131,5,8.039)
      assert.ok(separation(through,refill)>5)
      assert.equal(refillConflict(refill,[],t.clock),false)
      assert.equal(refillConflict(refill,t.cars,t.clock),true)
    }
    t.update(.05,taxi)
    assert.ok(t.cars.includes(through))
    for(const b of t.cars)if(b!==through&&Math.abs(through.y-b.y)<2.4)assert.ok(separation(through,b)>.1)
  }
  assert.ok(through.route.s-start>20,'the through driver should clear the intersection')
})

test('a rolling queue on Svetozara Markovića leaves the turn from Njegoševa open',()=>{
  const path:Approach=[1,2,1120911308,1,false,0,2,2]
  const follower=approach(path,8.5,3.5),lead=approach(path,-.5,3)
  lead.car.id=2
  const t=scene(),taxi=observer(lead.car.x,lead.car.z)
  Object.assign(taxi,lead.car.route!.target(10),{heading:lead.car.heading})
  t.clock=40
  t.density=0
  t.cars=[follower.car,lead.car]
  for(let i=0;i<80;i++)t.update(.05,taxi)
  assert.ok(follower.remaining()>5,'hold the follower before the junction even as the lead car slows')
  taxi.y+=40
  for(let i=0;i<28*20;i++)t.update(.05,taxi)
  assert.ok(follower.remaining()< -6,'resume on the next green')
})

test('the slip lane into Dečanska clears the inner northbound lane',()=>{
  const t=scene(),taxi=observer(225,-465)
  const join=new Course(roads,roads.byId.get(98993994)!.segments[0],.62,false,0,random(1),false,11)
  const north=new Course(roads,roads.byId.get(23098071)!.segments[0],.69,true,2,random(1),false,10)
  assert.equal(join.line[2].path.seg.road.id,23098071)
  const a=driver(join,101,11,6),b=driver(north,80,10,9)
  t.density=0
  t.cars=[a,b]
  const entry=join.s,opposite=north.s
  for(let i=0;i<100;i++){
    t.update(.05,taxi)
    assert.ok(separation(a,b)>.1)
  }
  assert.ok(join.s>entry+20&&north.s>opposite+20)
})

test('traffic turning from Njegoševa waits behind the zebra for space on Svetozara Markovića',()=>{
  const turn:Approach=[1,2,195576435,1,true,0,1,2]
  const straight:Approach=[2,2,1120911308,1,false,0,2,2]
  const follower=approach(turn,22,4),lead=approach(straight,-6,0)
  const t=scene(),taxi=observer(lead.car.x,lead.car.z)
  Object.assign(taxi,lead.car.route!.target(5),{heading:lead.car.heading})
  t.clock=17
  t.density=0
  t.cars=[follower.car,lead.car]
  const r=follower.car.route!,bar=r.line[1]
  for(let i=0;i<100;i++)t.update(.05,taxi)
  assert.ok(r.s<bar.d-bar.clearance-2,`stopped ${follower.remaining()} m before the turn`)
  taxi.y+=40
  for(let i=0;i<200;i++){
    t.update(.05,taxi)
    assert.ok(separation(follower.car,lead.car)>.1)
  }
  assert.ok(follower.remaining()< -9)
})

test('the inside left turn from Baba-Višnjina clears the red-light queue on Krunska',()=>{
  const left=approach([21,3,1105798504,0,false,1,1,2],18,5)
  const opposite=approach([36,1,56693672,0,true,0,1,1],12,4)
  assert.equal(left.car.route!.line[3].path.seg.road.id,56693672)
  const t=scene(),taxi=observer(left.car.x,left.car.z)
  t.density=0
  t.cars=[opposite.car,left.car]
  for(let i=0;i<240;i++){
    t.update(.05,taxi)
    assert.ok(separation(left.car,opposite.car)>.1)
  }
  assert.ok(opposite.remaining()>5,'the opposing car waits at red')
  assert.ok(left.remaining()< -15,'the left turn clears without waiting for the opposing green')
})

test('a turn onto Kralja Milana clears the exit zebra while the cross street has red',()=>{
  const car=approach([1,2,1120911308,1,false,0,2,5],13,4).car
  const r=car.route!,exit=r.line[7],t=scene(),taxi=observer(car.x,car.z)
  assert.equal(exit.path.seg.road.name,'Kralja Milana')
  t.clock=17
  t.density=0
  t.cars=[car]
  for(let i=0;i<200;i++)t.update(.05,taxi)
  assert.ok(r.s>exit.d+4)
})

test('a car entering on green clears the boulevard even when the light changes mid-crossing',()=>{
  for(const [id,index,end] of [[5210062,10,3],[681230657,0,4],[23712306,2,3],[1191408501,0,3]]){
    const {car}=approach([1,2,id,index,false,0,1,1],8,5)
    const r=car.route!,exit=r.line[end],t=scene(),taxi=observer(car.x,car.z)
    assert.equal(exit.path.seg.road.name,r.line[1].path.seg.road.name)
    t.clock=12
    t.density=0
    t.cars=[car]
    for(let i=0;i<140;i++)t.update(.05,taxi)
    assert.ok(r.s>exit.d+5,`stopped inside junction on ${id}`)
  }
})

test('both lanes of Karađorđeva wait at the first red and leave together on green',()=>{
  const t=scene(),cars=[0,1].map(lane=>approach([lane+1,2,762895938,1,false,lane,1,1],15,4).car)
  const taxi=observer(cars[0].x,cars[0].z)
  t.clock=26
  t.density=0
  t.cars=cars
  for(let i=0;i<100;i++)t.update(.05,taxi)
  for(const car of cars){
    assert.equal(car.speed,0)
    assert.ok(car.route!.s<car.route!.line[1].d-5)
  }
  for(let i=0;i<140;i++)t.update(.05,taxi)
  for(const car of cars)assert.ok(car.route!.s>car.route!.line[2].d+5)
})

// Straight across Milentija Popovića on Bulevar Mihajla Pupina.
const across=(id:number,type:number,distance=8,speed=0)=>approach([id,type,675478314,3,false,1,0,2],distance,speed).car
// A driver on the same lane, stopped with the rear bumper this far past the light.
function stopped(id:number,rear:number,type=2){
  const car=across(id,type,8),r=car.route!
  r.s=r.line[2].d+rear+fleetDimensions[type].length/2
  r.place(car,0)
  car.stuck=5
  return car
}
// The least room beyond the light with which a driver is let through on green.
function roomNeeded(type:number,...others:Agent[]){
  for(let rear=35;rear<90;rear+=.25){
    const car=across(1,type,fleetDimensions[type].length/2+4)
    reserveJunctions([car,stopped(2,rear),...others],20)
    if(!car.route!.held)return rear
  }
  return Infinity
}

test('drivers wait at the light until their whole vehicle fits beyond the crossing',()=>{
  const car=roomNeeded(2),bus=roomNeeded(4)
  assert.ok(car>40&&car<60,`car needs ${car} m`)
  const longer=fleetDimensions[4].length-fleetDimensions[2].length
  assert.ok(Math.abs(bus-car-longer)<1,`a bus needs ${bus-car} m more`)
  // Someone already crossing takes the place at the back of the queue first.
  const incoming=across(3,2,-6,5)
  const shared=roomNeeded(2,incoming)
  assert.ok(shared-car>fleetDimensions[2].length,`${shared-car} m more behind an incoming car`)
})

test('a full exit on the boulevard holds a car and a bus at green, then lets them go',()=>{
  for(const type of [2,4]){
    const car=across(1,type,fleetDimensions[type].length/2+9,4),lead=stopped(2,34),r=car.route!,at=lead.route!.s
    const t=scene(),taxi=observer(car.x,car.z),line=r.line[2]
    t.density=0
    t.clock=16.2
    t.cars=[car,lead]
    for(let i=0;i<20*7;i++){
      Object.assign(lead,{speed:0,target:0,vx:0,vz:0})
      lead.route!.s=at
      lead.route!.place(lead,0)
      t.update(.05,taxi)
      assert.ok(r.s+fleetDimensions[type].length/2<line.d,'crossed the light with no room to leave')
    }
    assert.equal(lightPhase(t.clock,signalAxis(roads.nodes.get(line.path.seg.b.key)??line.path.seg.b,line.path.seg)),'green')
    t.cars=[car]
    for(let i=0;i<20*12;i++)t.update(.05,taxi)
    assert.ok(r.s>line.d+40,'still blocked after the exit cleared')
  }
})

test('nobody enters the path of a tram that is about to cross',()=>{
  const car=across(1,2,6),r=car.route!,bar=r.line[2].path.seg
  const middle=r.target(30),side={x:-bar.dz,z:bar.dx}
  const tram=(speed:number,behind:number):RailPath=>{
    const at=(d:number)=>({x:middle.x+side.x*(d-behind),z:middle.z+side.z*(d-behind)}),n=speed?36:16
    return {...at(0),y:middle.y,length:30,width:2.4,speed,stuck:0,track:()=>({
      x:Float32Array.from({length:n},(_,i)=>at(i*2-30).x),z:Float32Array.from({length:n},(_,i)=>at(i*2-30).z),n})}
  }
  reserveJunctions([car],20,[tram(6,18)])
  assert.ok(r.held===r.line[2],'held for the tram')
  reserveJunctions([car],20,[tram(0,18)])
  assert.ok(!r.held,'a tram standing short of the crossing holds nobody')
})

test('opposing left turns on Bulevar Mihajla Pupina clear without interlocking',()=>{
  for(const hz of [20,30])for(const gap of [0,2,5]){
    const cars=[0,1].flatMap(i=>[
      approach([i*2+1,2,675478314,3,false,3,0,2],8+i*9,0).car,
      approach([i*2+2,2,675302536,0,false,2,0,2],8+gap+i*9,0).car])
    const t=scene(),taxi=observer(-2001,-529),done=new Set<number>()
    t.density=0
    t.clock=14
    t.cars=cars
    for(let i=0;i<hz*50&&done.size<4;i++){
      t.update(1/hz,taxi)
      for(const [k,a] of cars.entries()){
        if(a.route!.s>a.route!.line[2].d+55)done.add(a.id)
        for(const b of cars.slice(0,k))assert.ok(separation(a,b)>0)
      }
    }
    assert.equal(done.size,4,`${done.size} of 4 cleared at ${hz} Hz with ${gap} m offset`)
  }
})

test('a bus turning beside a car for the same exit does not pin it',()=>{
  // Rolling up to a fresh green from Milentija Popovića, the car catches
  // the bus as its tail swings into the next lane.
  for(const type of [2,6])for(const distance of [16.5,19.5,21,22.5,24]){
    const turn=(id:number,kind:number,lane:number,before:number)=>{
      const route=new Course(roads,roads.byId.get(1337559058)!.segments[0],.05,false,lane,random(0),kind===4,kind)
      route.s=route.line[2].d-before
      return driver(route,id,kind,6)
    }
    const bus=turn(1,4,0,10),car=turn(2,type,1,distance)
    const t=scene(),taxi=observer(bus.x,bus.z)
    t.density=0
    t.clock=31
    t.cars=[bus,car]
    for(let i=0;i<20*17;i++){
      t.update(.05,taxi)
      assert.ok(separation(bus,car)>0)
    }
    for(const c of t.cars)assert.ok(c.route!.s>c.route!.line[2].d+22,`${c===bus?'bus':'car'} is pinned after ${distance} m`)
  }
})

test('drivers already inside a crossing leave it in the order they arrived',()=>{
  for(const [ahead,behind] of [[18,30],[33,15]])for(const earlier of [0,1]){
    const cars=[approach([1,2,675478314,3,false,3,0,2],-ahead,4).car,approach([2,2,675302536,0,false,2,0,2],-behind,4).car]
    cars.forEach((c,i)=>c.route!.entered=i===earlier?1:2)
    const t=scene(),taxi=observer(-2001,-529),slowest=[9,9]
    t.density=0
    t.clock=5
    t.cars=cars
    for(let i=0;i<20*14;i++){
      t.update(.05,taxi)
      assert.ok(separation(cars[0],cars[1])>0)
      cars.forEach((c,k)=>slowest[k]=Math.min(slowest[k],c.speed))
    }
    assert.ok(slowest[earlier]>2.5,'the first to arrive keeps moving')
    assert.ok(slowest[1-earlier]<.5,'the later driver gives way')
    for(const c of cars)assert.ok(c.route!.s>c.route!.line[2].d+45,'both clear the crossing')
  }
})

test('a driver beside a tram on a bend leaves room for its tail',()=>{
  // Leaving Trg Slavija the last section swings out long after the cab has
  // passed. A driver waiting there for the tram must not be what stops it.
  let tested=0
  for(const [loop,start] of [[0,13522],[2,16613],[5,3568]])for(const kind of ['tatra','urbos'] as const)
    for(const [type,before] of [[0,14],[13,14],[0,24],[4,24]])for(const segment of [0,4]){
      const route=new Course(roads,roads.byId.get(1268420077)!.segments[segment],.05,false,0,random(0),type===4,type)
      let d=0
      while(Math.hypot(route.target(d).x-490.6,route.target(d).z-871.9)>2.5)assert.ok(++d<120)
      route.s+=d-before
      const car=driver(route,1,type,5),trams=new TramService(network),tram=new Tram(1,kind,network.loops[loop],start)
      const gap=()=>Math.min(...tram.sections.map(b=>separation(b,car)))
      if(gap()<.5)continue
      tested++
      tram.speed=5
      trams.vehicles=[tram]
      trams.sections=[...tram.sections]
      const t=scene(),taxi=observer(car.x+30,car.z),name=`${kind} on loop ${loop}, vehicle ${type} from ${before} m`
      t.city.trams=Object.assign(trams,{containsRail:network.near.bind(network)}) as unknown as City['trams']
      t.density=0
      t.cars=[car]
      trams.density=0
      const from=route.s
      for(let i=0;i<20*30;i++){
        t.update(.05,taxi)
        trams.update(.05,taxi,t.cars,t.clock)
        assert.ok(gap()>0,name+' touch')
        assert.ok(tram.stalledTime<8,name+' wait for each other')
      }
      assert.ok(route.s>from+before+15,name+' is still waiting')
    }
  assert.ok(tested>=30,`only ${tested} started clear of each other`)
})

// The taxi waits 45 m before each crossing, first in the outside lane and
// then against the kerb. Both have left different traffic jammed.
const crossings:[name:string,x:number,z:number,lane:number[],roadside:number[]][]=[
  ['Bulevar Mihajla Pupina and Milentija Popovića',-2001,-529,[-2046.1,-537.4,1.999],[-2047.3,-534.7,1.999]],
  ['Požeška and Kirovljeva',-3308,3110,[-3331.5,3146.8,.553],[-3329,3148.3,.553]],
  ['Beogradska and Bulevar kralja Aleksandra',916,323,[891.8,361,.741],[894,363,.741]]
]
const network=new TramNetwork(roads,raw('trams/network'))
for(const [name,x,z,lane,roadside] of crossings)for(const [start,[tx,tz,heading]] of Object.entries({lane,roadside}))
  test(`${name} stays clear with the taxi in the ${start==='lane'?'outside lane':'roadside bay'}`,()=>{
    const taxi={...observer(tx,tz),y:roads.land.at(tx,tz),heading}
    const trams=new TramService(network),t=scene()
    t.city.trams=Object.assign(trams,{containsRail:network.near.bind(network)}) as unknown as City['trams']
    t.city.obstacles=()=>[]
    t.density=1.5
    t.reset(taxi)
    trams.reset(taxi,t.cars,1.5)
    const seen=new Map<number,{x:number;z:number;since:number}>()
    for(let i=1;i<=20*32*3;i++){
      const before=t.cars
      t.update(.05,taxi)
      trams.update(.05,taxi,t.cars,t.clock)
      if(t.cars!==before)for(const c of before)if(c.route&&c.stuck>27&&!t.cars.includes(c))
        assert.ok(Math.hypot(c.x-x,c.z-z)>24||c.route.entered===Infinity,'a blocked car was removed from the crossing')
      for(const [k,a] of t.cars.entries()){
        if(!a.route)continue
        const p=seen.get(a.id)
        if(!p||Math.hypot(a.x-p.x,a.z-p.z)>6)seen.set(a.id,{x:a.x,z:a.z,since:t.clock})
        // Standing anywhere between the light and the far side of the crossing.
        else if(a.route.entered<Infinity)assert.ok(t.clock-Math.max(p.since,a.route.entered)<=32,
          `${a.id} blocked the crossing for a whole cycle at ${a.x.toFixed()},${a.z.toFixed()}`)
        if(i%4===0)for(const b of t.cars.slice(0,k))
          if(b.route&&Math.abs(a.y-b.y)<2.4&&Math.abs(a.x-b.x)<16&&Math.abs(a.z-b.z)<16)assert.ok(separation(a,b)>=0)
      }
    }
  })
