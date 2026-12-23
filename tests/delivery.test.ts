import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Matrix4,Vector3,InstancedMesh} from 'three'
import {Riders,riderPose,crankLength,crankY,crankZ} from '../src/people/rider'
import {Ensemble,look} from '../src/people/ensemble'
import {Bone} from '../src/people/model'
import {BICYCLE,SCOOTER,courier} from '../src/traffic/kinds'
import {Traffic} from '../src/traffic'
import type {Fleet,FleetCar} from '../src/fleet'
import {CleanPass} from '../src/taxi/clean-pass'
import type {City} from '../src/city'
import type {VehicleState} from '../src/physics'
import {roads} from './roads'

const eye={x:0,z:0}
function vehicle(type:number,id=7):FleetCar{
  return {id,type,x:0,y:.01,z:-4,heading:0,speed:4,spin:0,roll:0,pitch:0,color:'#00c',braking:false}
}

test('rider hands stay on both grips and both shoes follow the pedals throughout the cycle',()=>{
  const rig=new Riders(look)
  const bones=Array.from({length:Bone.Count},()=>new Matrix4())
  for(const motor of [false,true])for(const female of [false,true]){
    const [a]=rig.update([vehicle(motor?SCOOTER:BICYCLE)],.03,eye,false)
    a.appearance.female=female
    const r=a.delivery!
    r.cadence=motor?0:1
    for(let i=0;i<128;i++){
      r.pedal=i*Math.PI/64
      riderPose(bones,a,i/38)
      for(const m of bones){
        assert.ok(m.elements.every(Number.isFinite))
        assert.ok(Math.abs(m.determinant()-1)<.00001)
      }
      for(const s of [-1,1]){
        const glove=new Vector3(s*(female?.205:.221),.779,-.066).applyMatrix4(bones[s<0?Bone.LForearm:Bone.RForearm])
        const grip=motor?new Vector3(s*.32,1.059,-.369):new Vector3(s*.275,1.05,-.398)
        assert.ok(glove.distanceTo(grip)<.01,'grip error '+glove.distanceTo(grip))
        const shoe=new Vector3(s*(female?.088:.082),0,-.085).applyMatrix4(bones[s<0?Bone.LFoot:Bone.RFoot])
        const step=motor?new Vector3(s*.133,.257,-.081):new Vector3(s*.133,crankY+.012+s*crankLength*Math.cos(r.pedal),crankZ-s*crankLength*Math.sin(r.pedal))
        assert.ok(shoe.distanceTo(step)<.026,'pedal error '+shoe.distanceTo(step))
      }
    }
  }
})

test('freewheel and foot-down transition respect speed, braking and horn',()=>{
  const rig=new Riders(look)
  const car=vehicle(BICYCLE)
  const [a]=rig.update([car],.03,eye,false)
  const ride=a.delivery!,start=ride.pedal
  for(let i=0;i<24;i++){
    car.spin+=.33
    rig.update([car],1/30,eye,false)
  }
  assert.ok(Math.abs(ride.pedal-start)>.6)
  car.braking=true
  for(let i=0;i<40;i++){car.spin+=.2;rig.update([car],1/30,eye,false)}
  assert.ok(ride.cadence<.001)
  car.speed=0
  for(let i=0;i<32;i++)rig.update([car],1/30,eye,true)
  assert.ok(ride.foot>.99&&Math.abs(a.headTurn)>.5)
  assert.equal(rig.update([],1/30,eye,false).length,0)
  assert.equal(rig.update([{...car,parked:true}],1/30,eye,false).length,0)
})

test('two-wheelers keep riders and packs without pedestrians, at distance and after reordering',()=>{
  const rig=new Riders(look),crowd=new Ensemble()
  const a=vehicle(BICYCLE,23),b=vehicle(SCOOTER,55)
  const draw=(cars:FleetCar[])=>{
    crowd.draw([],1,eye,0,rig.update(cars,.025,eye,false))
    const all=crowd.root.children.filter((m):m is InstancedMesh=>m instanceof InstancedMesh&&!!m.count)
    const count=(label:string)=>all.filter(m=>m.name.includes(label)).reduce((n,m)=>n+m.count,0)
    assert.equal(count('Walkers'),cars.length)
    assert.equal(count('helmet'),cars.length)
    assert.equal(count('delivery pack'),cars.length)
    assert.equal(count('contact shadows'),0)
    return all
  }
  const close=draw([a,b])
  assert.equal(close.find(m=>m.name==='Bicycle pedals')?.count,2)
  const id=close.find(m=>m.name==='Glovo delivery pack')!.userData.motionIds[0]
  a.z=-312
  const far=draw([b,a])
  assert.equal(far.find(m=>m.name==='Glovo delivery pack')!.userData.motionIds[0],id)
  assert.ok(!far.find(m=>m.name==='Bicycle pedals'))
  draw([a]);draw([])
  crowd.dispose()
})

test('both services spawn on mapped streets, obey their speed caps and stay clear of the opening kerb',()=>{
  const city={cover:()=>null,obstacles:()=>[]} as unknown as City
  const t=new Traffic(roads,{update(){}} as unknown as Fleet,city)
  const s={x:792.042,z:204.236,y:roads.land.at(792.042,204.236),heading:-.8755057,speed:0,vx:0,vz:0} as VehicleState
  t.reset(s)
  for(const type of [BICYCLE,SCOOTER,8,9,10,11,12,14]){
    assert.ok(t.cars.some(a=>a.type===type&&Math.hypot(s.x-a.x,s.z-a.z)<48),'missing opening type '+type)
  }
  for(const car of t.cars){
    const dx=car.x-s.x,dz=car.z-s.z,f=dx*Math.sin(s.heading)-dz*Math.cos(s.heading)
    assert.ok(f<=0||f>30||Math.abs(dx*Math.cos(s.heading)+dz*Math.sin(s.heading))>1.66)
  }
  let moved=0
  for(let i=0;i<140;i++){
    t.update(1/20,s,true)
    for(const a of t.cars){
      if(!courier(a.type))continue
      assert.ok(!a.driver&&!a.parked&&a.route)
      assert.ok(Math.abs(a.roll)<.51)
      assert.ok(a.speed<=(a.type===BICYCLE?6.14:12.65)+1e-5)
      assert.ok(a.route.line.every(p=>!p.path.seg.elevated&&!p.path.seg.road.tunnel&&p.path.seg.road.idx<10))
      if(a.speed>2)moved+=a.speed/20
    }
  }
  assert.ok(moved>45)
})

test('a close pass on a delivery rider never pays a tip',()=>{
  const passes=new CleanPass()
  const s={x:0,y:0,z:0,heading:0,speed:12,impacts:[],boost:1}
  const cy={...vehicle(BICYCLE),crashed:false,parked:false,x:2,speed:5,z:-10}
  for(let i=0;i<41;i++){
    cy.z+=.5
    assert.equal(passes.update(.06,s,[cy]),0)
  }
  assert.equal(passes.tips,0)
})
