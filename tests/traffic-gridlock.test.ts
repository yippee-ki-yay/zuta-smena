import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import type {Fleet} from '../src/fleet'
import {random} from '../src/geo'
import {lightPhase} from '../src/pavement'
import {signalAxis} from '../src/signals'
import type {VehicleState} from '../src/physics'
import {type Agent,Course,Traffic,refillConflict} from '../src/traffic'
import {flow,singleFile,type Flow} from '../src/traffic/single-file'
import {separation} from '../src/yielding'
import {roads} from './roads'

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
