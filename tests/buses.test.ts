import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import type {Fleet} from '../src/fleet'
import {from,to} from '../src/geo'
import {transitLanes} from '../src/markings'
import type {VehicleState} from '../src/physics'
import {stops} from '../src/taxi/stops'
import {type Agent,Course,Traffic} from '../src/traffic'
import routes from '../src/traffic/bus-routes.json'
import {BusTrip,busNetwork,poleContacts} from '../src/traffic/buses'
import {trolley} from '../src/city-things/lists'
import {singleFile} from '../src/traffic/single-file'
import {roads} from './roads'

const network=busNetwork(roads)
const scene=()=>new Traffic(roads,{update(){}} as unknown as Fleet,{cover:()=>undefined} as unknown as City)
const observer=(x:number,z:number)=>({x,z,y:roads.land.at(x,z)+40,speed:0,vx:0,vz:0,heading:0} as VehicleState)

test('each destination follows a continuous, directed route with safe spawn points',()=>{
  const seen=new Set<number>()
  for(const [seg,options] of network){
    for(const {steps,board,index} of options){
      assert.equal(seg,steps[index].seg)
      assert.ok(seg.length>=36||[seg.a,seg.b].every(n=>!n.signal&&n.links.length<=2))
      if(seen.has(board))continue
      seen.add(board)
      const route=routes[board]
      assert.equal(steps.filter(p=>p.platform!==undefined).length,route.stops.length)
      assert.ok(route.stops.length>10)
      assert.ok(routes.some(r=>r.ref===route.ref&&r.to!==route.to))
      for(const [i,p] of steps.entries()){
        const road=p.seg.road
        assert.ok(road.idx&&!singleFile(road))
        if(i)assert.equal(to(steps[i-1]),from(p))
        if(p.rev&&road.one)assert.ok(road.forward<road.lanes&&transitLanes[road.id]&1)
        if(p.platform!==undefined)assert.ok(p.platform>=0&&p.platform<=1)
      }
    }
  }
  assert.equal(seen.size,routes.length)
  assert.ok(seen.size<=28)
})

test('only mapped services spawn and the board matches the actual lane and direction',()=>{
  const t=scene(),seen=new Set<number>()
  for(const {x,z} of stops){
    t.reset(observer(x,z))
    const active=new Set<number>()
    for(const a of t.cars.filter(c=>c.type===4)){
      const route=a.route!
      assert.ok(route.trip)
      assert.equal(a.busBoard,route.trip.board)
      assert.ok(!active.has(a.busBoard))
      active.add(a.busBoard)
      seen.add(a.busBoard)
      const {seg,rev}=route.line[1].path
      assert.ok(network.get(seg)?.some(p=>p.board===a.busBoard&&p.steps[p.index].rev===rev))
    }
  }
  assert.equal(seen.size,routes.length)
  t.density=0
  t.reset(observer(450,450))
  assert.ok(!t.cars.some(a=>a.type===4))
})

test('both directions of trolleybus 28 have paired wires above the carriageway through the underpass',()=>{
  const starts=[...network.values()].flat()
  const boards=routes.flatMap((r,i)=>r.trolley?[i]:[])
  assert.equal(boards.length,2)
  for(const board of boards){
    const start=starts.find(p=>p.board===board)!
    assert.ok(new BusTrip(start).trolley)
    assert.equal(routes[board].ref,'28')
    assert.ok(start.steps.some(q=>q.seg.road.tunnel))
    let last:ReturnType<typeof poleContacts>
    for(const path of start.steps){
      const {seg}=path
      assert.ok(trolley.has(seg.road.id))
      const span=[{d:0,path},{d:seg.length,path}]
      const first=poleContacts(roads,span,0,5.45)!
      if(last)for(const j of [0,1])for(const k of [0,1,2])assert.ok(Math.abs(first[j][k]-last[j][k])<.001)
      last=poleContacts(roads,span,0,seg.length+5.45)
      const pair=poleContacts(roads,span,0,seg.length/2+5.45)!
      const [a,b]=pair
      const spacing=Math.hypot(a[0]-b[0],a[2]-b[2])
      assert.ok(spacing>.48&&spacing<1.1)
      for(const p of pair){
        const height=p[1]-roads.height(seg,.5)
        assert.ok(height>3.6&&height<6.6,`${seg.road.id} at ${height}`)
      }
    }
  }
})

test('line 16 brakes at the platform, dwells once and departs across frame rates',()=>{
  const seg=roads.byId.get(675320911)!.segments[2]
  const start=network.get(seg)!.find(p=>routes[p.board].ref==='16')!
  for(const hz of [20,30,60]){
    const trip=new BusTrip(start)
    const route=new Course(roads,seg,.05,false,0,()=>assert.fail('random turn'),true,4,undefined,trip)
    const bus={id:1,type:4,route,pace:1,speed:12,heading:0,spin:0,stuck:0} as Agent
    route.place(bus,0)
    const t=scene(),player=observer(bus.x,bus.z)
    t.density=0
    t.cars=[bus]
    const center=route.s+trip.gap(route.s)
    let arrived=0,departed=0
    for(let i=0;i<hz*22;i++){
      t.update(1/hz,player)
      if(trip.stopping){
        if(!arrived)arrived=t.clock
        assert.ok(Math.abs(route.s-center)<.5)
        assert.ok(bus.speed<.1&&bus.braking&&bus.stuck===0)
      }else if(arrived&&!departed)departed=t.clock
    }
    assert.ok(arrived>0&&Math.abs(departed-arrived-7)<.11)
    assert.ok(route.s>center+8)
  }
})
