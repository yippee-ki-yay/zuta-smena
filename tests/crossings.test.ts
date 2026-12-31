import test from 'node:test'
import assert from 'node:assert/strict'
import {roads} from './roads'
import {insideJunction,repeatsLight,secondPhase,signalAxis,vehicleControl} from '../src/signals'
import {crossingsOf,stopLine} from '../src/crossings'
import {lettered,transitLanes} from '../src/markings'
import {lanesOf} from '../src/lanes'
import {inside,type RoadNode,type Segment} from '../src/geo'

const crossings=crossingsOf(roads),lanes=lanesOf(roads)
const nodes=new Set<RoadNode>()
for(const r of roads.roads)for(const n of r.points)if(inside(n.x,n.z))nodes.add(n)
const zebras=[...nodes].map(n=>crossings.zebra(n)).filter(z=>!!z)
const bars:{n:RoadNode;s:Segment;x:number;z:number}[]=[]
for(const n of nodes)for(const s of n.links)if(crossings.stop(n,s)){
  const {d,off}=crossings.bar(n,s)
  bars.push({n,s,x:s.a.x+s.dx*d-s.dz*off,z:s.a.z+s.dz*d+s.dx*off})
}
test('no zebra is painted across another',()=>{
  assert.ok(zebras.length>1500,`${zebras.length} zebras`)
  let over=0
  for(const z of zebras)for(const q of zebras){
    if(z===q||Math.hypot(z.n.x-q.n.x,z.n.z-q.n.z)>30||z.s.elevated!==q.s.elevated)continue
    if(z.at.some(o=>{
      const x=z.n.x-z.s.dz*o-q.n.x,y=z.n.z+z.s.dx*o-q.n.z,t=x*q.s.dx+y*q.s.dz,u=y*q.s.dx-x*q.s.dz
      return Math.abs(t)<q.depth&&q.at.some(a=>Math.abs(a-u)<q.wide/2)
    }))over++
  }
  assert.ok(over<3,`${over} overlap`)
})
test('stop lines keep off zebras and off each other',()=>{
  assert.ok(bars.length>1000,`${bars.length} stop lines`)
  for(const b of bars)assert.ok(!crossings.striped(b.s,b),`on a zebra at ${b.x.toFixed()},${b.z.toFixed()}`)
  const near=bars.filter(b=>bars.some(q=>q!==b&&q.s.road===b.s.road&&(q.n===q.s.b)===(b.n===b.s.b)
    &&q.s.dx*b.s.dx+q.s.dz*b.s.dz>.9&&Math.hypot(q.x-b.x,q.z-b.z)<8))
  assert.ok(near.length<6,`${near.length} close together`)
})
test('lane lines end at the stop line',()=>{
  for(const {n,s} of bars){
    const at=s.along+(n===s.b?s.length-stopLine(n,s):stopLine(n,s))
    if(at<0||at>s.road.length)continue
    assert.ok(crossings.breaks(s.road).some(([a,b])=>a<=at&&b>=at),`${s.road.id} at ${at.toFixed()}`)
  }
})
test('BUS TAXI is painted where a lane has room for it',()=>{
  let words=0
  for(const id of Object.keys(transitLanes)){
    const r=roads.byId.get(+id)
    if(!r)continue
    for(const d of lettered(r,(k,d)=>lanes.offset(r,k,d))){words++;assert.ok(d>=7&&d<=r.length-7)}
  }
  assert.ok(words>100,`${words}`)
})
test('no zebra lies in the middle of a junction whose arms have their own',()=>{
  // Takovska with Džordža Vašingtona, and two more.
  for(const [x,z] of [[959,-376],[-533,869],[1370,-568]]){
    const n=[...nodes].find(n=>Math.hypot(n.x-x,n.z-z)<1.5)!
    assert.ok(n.signal&2)
    assert.equal(crossings.zebra(n),undefined)
  }
})

test('Saborna crkva keeps the zebra and one vehicle light per approach to Kralja Petra',()=>{
  const [first,approach]=roads.byId.get(676108750)!.segments
  const [exit,opposite]=roads.byId.get(676108751)!.segments
  const zebra=first.b,centre=approach.b
  assert.equal(zebra.signal,2)
  assert.ok(crossings.zebra(zebra))
  assert.ok(!crossings.stop(zebra,first)&&!crossings.stop(zebra,approach))
  assert.equal(vehicleControl(centre,approach),1)
  assert.ok(crossings.stop(centre,approach))
  assert.ok(!repeatsLight(centre,approach,1))
  assert.ok(repeatsLight(centre,approach,-1))
  assert.equal(vehicleControl(centre,exit),0)
  assert.equal(vehicleControl(exit.b,exit),2)
  assert.equal(vehicleControl(exit.b,opposite),3)
  assert.ok(crossings.zebra(exit.b))
  assert.ok(crossings.stop(exit.b,opposite))
  assert.ok(!crossings.stop(exit.b,exit))
  assert.ok(repeatsLight(exit.b,opposite,1)&&!repeatsLight(exit.b,opposite,-1))
})

test('Resavska has one stop per direction across Kralja Milana, with both zebras intact',()=>{
  const [,near,link]=roads.byId.get(365056429)!.segments
  const exit=roads.byId.get(355758660)!.segments[0]
  const [farLink,far]=roads.byId.get(1152557405)!.segments
  assert.equal(vehicleControl(near.b,near),1)
  assert.equal(vehicleControl(near.b,link),0)
  assert.equal(vehicleControl(link.b,link),2)
  assert.equal(vehicleControl(exit.b,exit),2)
  assert.equal(vehicleControl(farLink.b,farLink),0)
  assert.equal(vehicleControl(farLink.b,far),1)
  assert.ok(crossings.zebra(link.b)&&crossings.zebra(exit.b))
  assert.ok(repeatsLight(link.b,link,1)&&repeatsLight(link.b,link,-1))
  assert.ok(!repeatsLight(near.b,near,1)&&repeatsLight(near.b,near,-1))
})

test('Karađorđeva keeps one approach light for the two adjacent crossings',()=>{
  const [,near,between]=roads.byId.get(762895938)!.segments
  assert.ok(crossings.zebra(near.b)&&crossings.zebra(between.b))
  assert.ok(crossings.stop(near.b,near)&&!crossings.stop(between.b,between))
  assert.ok(!repeatsLight(near.b,near,1)&&repeatsLight(between.b,between,1))
  assert.equal(vehicleControl(between.b,between),2)
  assert.equal(secondPhase(signalAxis(near.b,near)),secondPhase(signalAxis(between.b,between)))
})

test('the boulevard has one stop per approach, even across a wide junction or a map seam',()=>{
  const boulevard=roads.byId.get(23712306)!.segments
  const south=roads.byId.get(1191408501)!.segments
  const durmitorska=roads.byId.get(5210062)!.segments
  const visegradska=roads.byId.get(681230657)!.segments
  for(const [entry,...inside] of [durmitorska.slice(10,13),[...visegradska,...boulevard.slice(0,2)],
    boulevard.slice(2,5),[...south,roads.byId.get(1191408502)!.segments[0]]]){
    assert.ok(vehicleControl(entry.b,entry)&1)
    assert.ok(!repeatsLight(entry.b,entry,1))
    for(const s of inside){
      assert.equal(vehicleControl(s.b,s)&1,0)
      if(s.b.signal&1)assert.ok(repeatsLight(s.b,s,1))
    }
    const exit=inside.at(-1)!
    assert.ok(crossings.zebra(exit.b))
    assert.ok(!crossings.stop(exit.b,exit))
  }
})

test('a bend or a median link with the same name cannot change phase inside a through crossing',()=>{
  let count=0
  for(const n of nodes){
    if(n.links.length<3)continue
    for(const s of n.links)for(const q of n.links){
      if(s===q||!insideJunction(s)||!insideJunction(q)||!s.road.name||s.road.name!==q.road.name)continue
      if(s.road.one&&s.a===n||q.road.one&&q.b===n)continue
      const dot=(s.b===n?1:-1)*(q.a===n?1:-1)*(s.dx*q.dx+s.dz*q.dz)
      if(dot<=.84)continue
      count++
      assert.equal(secondPhase(signalAxis(n,s)),secondPhase(signalAxis(n,q)),s.road.name)
    }
  }
  assert.ok(count>50)
})
