import assert from 'node:assert/strict'
import test from 'node:test'
import {d2Seg, inRing, onLane, random} from '../src/geo'
import {Builder} from '../src/mesh'
import {routeBetween} from '../src/navigation'
import type {Collider} from '../src/physics'
import {Course} from '../src/traffic'
import {saplings} from '../src/waterfront/ground'
import {scenery} from '../src/waterfront/scenery'
import {roads} from './roads'

test('Svetozara Radića and Braće Krsmanović reach the Zadruga roundabout in either direction',()=>{
  function route(x:number,z:number,heading:number,u:number,v:number,max:number){
    const trip=routeBetween(roads,{x,z,y:roads.land.at(x,z),heading},{x:u,z:v,title:'',detail:''})
    assert.ok(trip&&trip.distance<max,`detour from ${x},${z}: ${trip?.distance} m`)
    return [...new Set(trip.legs.map(l=>l.seg.road.id))]
  }
  assert.deepEqual(route(-607,-438,-2.5,-586,-336,160),[23168173,725884940,2000000002,1497622042,317122498])
  assert.deepEqual(route(-605,-362,1,-609,-439,125),[1497622042,2000000001,725884940,23168173])
  // Without a second red-light penalty on Karađorđeva, the main road wins.
  assert.deepEqual(route(-761,-532,2,-586,-336,315),[711298921,721787581,721787582,710642184,23066628,725884940,2000000002,1497622042,317122498])
  assert.deepEqual(route(-761,-532,2,-691,-393,220),[711298921,706050479,390542489,393447979])
  assert.deepEqual(route(-747,-517,2.7,-586,-336,340),[706050479,390542489,393447979,1497622042,317122498])
  assert.deepEqual(route(-605,-362,1,-757,-448,260),[1497622042,393447979,390542489])
})

test('opposing cars keep right on Milorada Ekmečića and Braće Krsmanović',()=>{
  for(const id of [393447979,390542489]){
    const road=roads.byId.get(id)!
    assert.deepEqual([road.one,road.lanes,road.forward],[false,2,1])
    const seg=road.segments.reduce((a,b)=>a.length>b.length?a:b)
    for(const rev of [true,false]){
      const car=new Course(roads,seg,.5,rev,0,random(55),false)
      const p=car.target(0),q=car.target(2),expected=onLane({seg,rev},seg.length/2)
      assert.ok(Math.hypot(p.x-expected.x,p.z-expected.z)<.3)
      assert.ok(((q.x-p.x)*seg.dx+(q.z-p.z)*seg.dz)*(rev?-1:1)>1.8)
    }
  }
})

test('Bristol is green on the map and the former station fence closes across all four tiles',()=>{
  const park=roads.green.find(([ring])=>inRing(-535,-174,ring))!
  assert.ok(park)
  assert.ok(saplings.filter(([x,z])=>inRing(x,z,park[0])).length>=60)
  const walls:Collider[]=[]
  for(const x of [-1024,-512])for(const z of [-512,0]){
    scenery(new Builder(),new Builder(),walls,x,z,roads.land)
  }
  const ends=new Map<string,number>()
  for(const w of walls){
    if(w.kind!=='wall'||!String(w.id).startsWith('bas-hoarding'))continue
    for(const [x,z] of [[w.x1,w.z1],[w.x2,w.z2]]){
      const key=x.toFixed(3)+','+z.toFixed(3)
      ends.set(key,(ends.get(key)??0)+1)
      assert.ok(!inRing(x,z,park[0]))
      for(const s of roads.grid.at(x,z))assert.ok(Math.sqrt(d2Seg(s,x,z))>s.road.width/2+3,key)
    }
  }
  assert.ok(ends.size>100)
  for(const [key,n] of ends)assert.equal(n,2,key)
})
