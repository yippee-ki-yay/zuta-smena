import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Buckets, type Segment } from '../../src/geo'
import type { City } from '../../src/city'
import type { FleetCar } from '../../src/fleet'
import type { Collider, VehicleState } from '../../src/physics'
import { People } from '../../src/people'
import { Routes } from '../../src/people/routes'
import { Ensemble, look, type Figure } from '../../src/people/ensemble'
import { bodyMesh, Bone, Fabric } from '../../src/people/model'
import { PassengerRig } from '../../src/taxi/passenger-rig'

function mock(){
  const grid=new Buckets<Segment>(12)
  const walls=new Buckets<Collider>(10)
  const land={at:()=>100}
  const sample=(x:number,z:number)=>z<72?3:z>141?4:1
  const block={ox:0,oz:0,walls,sample,props:{walks:[{ax:80,az:102,bx:146,bz:102}]}}
  const city={tiles:new Map([['0_0',block]]),roads:{land,grid,ground:()=>({y:100,surface:'road'})}} as unknown as City
  const s={x:101,y:100,z:87,vx:0,vz:0,heading:Math.PI,speed:0} as VehicleState
  return {city,s,walls,grid}
}
function crowd(city:City,s:VehicleState){
  const p=new People(city)
  p.reset(s)
  p.update(.016,s,[],0,false)
  return p
}

test('all meshes have bounded anatomy, skinning weights and palette indices',()=>{
  for(const female of [true,false]){
    let last=Infinity
    for(let i=0;i<3;i++){
      const g=bodyMesh(female,i)
      const v=g.getAttribute('position'),rig=g.getAttribute('rig')
      assert.equal(v.count,rig.count)
      assert.ok(v.count<last&&v.count>200)
      for(let j=0;j<v.count;j++){
        assert.ok(Number.isFinite(v.getX(j)+v.getY(j)+v.getZ(j)))
        assert.ok(Math.abs(v.getX(j))<.36&&Math.abs(v.getZ(j))<.35)
        assert.ok(v.getY(j)>=0&&v.getY(j)<1.81)
        assert.ok(rig.getX(j)<Bone.Count&&rig.getY(j)<Bone.Count)
        assert.ok(rig.getZ(j)>=0&&rig.getZ(j)<=1&&rig.getW(j)<Fabric.Count)
      }
      last=v.count
      g.dispose()
    }
  }
})

test('walking, standing and alarm poses are finite over two full steps at every LOD',()=>{
  const e=new Ensemble()
  const poses:Figure[]=Array.from({length:37},(_,i)=>({
    appearance:look(i),x:i*2.5,y:0,z:0,heading:i,phase:0,headTurn:.6,
    pace:[1.2,0,3.1][i%3],alarm:i%3===2?1:0,lean:.09,slope:.075
  }))
  for(let i=0;i<28;i++){
    for(const a of poses)a.phase=i/28
    e.draw(poses,i/28,{x:0,z:0})
    assert.ok(e['data'].every(Number.isFinite))
    assert.equal(e['groups'].reduce((sum,m)=>sum+m.count,0),poses.length)
  }
  e.draw([],0,{x:0,z:0})
  assert.equal(e['contact'].count,0)
  e.dispose()
})

test('motion follows the actor through reordered instances, LOD changes and a missing frame',()=>{
  const ensemble=new Ensemble(),eye={x:0,z:0}
  const [a,b]:Figure[]=[1,4].map(x=>({
    appearance:look(5),x,y:0,z:0,heading:0,phase:.18*x,headTurn:.1,pace:1.29,
    alarm:0,lean:0,slope:0
  }))
  const data=ensemble['data'],pose=Bone.Count*12,row=pose*2+Fabric.Count*4
  try{
    ensemble.draw([a,b],.1,eye)
    const mesh=ensemble['groups'].find(m=>m.count)!
    assert.equal(mesh.userData.motionLocal,true)
    const [idA,idB]=mesh.userData.motionIds
    assert.notEqual(idA,idB)
    const first=data.slice(0,pose)
    assert.deepEqual(data.slice(pose,pose*2),first)
    a.phase+=.28
    ensemble.draw([b,a],.32,eye)
    assert.deepEqual([...mesh.userData.motionIds.slice(0,2)],[idB,idA])
    assert.deepEqual(data.slice(row+pose,row+pose*2),first)
    const second=data.slice(row,row+pose)
    assert.notDeepEqual(second,first)
    a.x=26
    ensemble.draw([a,b],.42,eye)
    const medium=ensemble['groups'].find(m=>m.count&&m!==mesh)!
    assert.equal(medium.userData.motionIds[0],idA)
    assert.deepEqual(data.slice(pose,pose*2),second)
    ensemble.draw([b],.5,eye)
    a.phase+=.15
    ensemble.draw([a,b],.65,eye)
    assert.deepEqual(data.slice(pose,pose*2),data.slice(0,pose))
  }finally{ensemble.dispose()}
})

test('near contact shadows follow each foot with a softer patch under the airborne shoe',()=>{
  const ensemble=new Ensemble(),eye={x:0,z:0},contact=ensemble['contact']
  const a:Figure={appearance:look(22),x:2,y:1,z:0,heading:0,phase:.75,headTurn:0,pace:1.36,alarm:0,lean:0,slope:.02}
  const alpha=contact.geometry.getAttribute('contactStrength')
  try{
    ensemble.draw([a],0,eye)
    assert.equal(contact.count,3)
    assert.ok(alpha.getX(1)<alpha.getX(2))
    assert.equal(new Set(contact.userData.motionIds.slice(0,3)).size,3)
    a.phase=.25
    ensemble.draw([a],.34,eye)
    assert.ok(alpha.getX(1)>alpha.getX(2))
    a.x=80
    ensemble.draw([a],.5,eye)
    assert.equal(contact.count,1)
  }finally{ensemble.dispose()}
})

test('each crowd LOD and passenger face extension has complete surface attributes',()=>{
  const ensemble=new Ensemble(),rider=new PassengerRig(1,true)
  try{
    for(const actor of [...ensemble['groups'],rider.mesh]){
      const g=actor.geometry,finish=g.getAttribute('garment')
      assert.equal(finish.itemSize,4)
      assert.equal(finish.count,g.getAttribute('position').count)
      const layers=new Set<number>()
      for(let i=0;i<finish.count;i++){
        assert.ok(finish.getY(i)>0&&finish.getW(i)>0)
        layers.add(finish.getX(i))
      }
      assert.ok(layers.size>=4)
    }
  }finally{rider.dispose();ensemble.dispose()}
})

test('pedestrians respect the walls and avoid water, buildings, benches and lamp posts',()=>{
  const {city,s,walls}=mock()
  const r=new Routes(city)
  walls.insert({kind:'pole',id:1,x:99,z:99,y:100,height:3,radius:.18},99,99)
  walls.insert({kind:'wall',id:2,x1:104,z1:90,x2:104,z2:116,y:100,height:8},104,90,104,116)
  walls.insert({kind:'box',id:3,x:117,z:96,y:100,height:1,width:.55,length:2.1,heading:0},117,96)
  r.refresh(s,true)
  assert.ok(r.clear(91,100))
  assert.ok(!r.clear(104.06,93))
  assert.ok(!r.clear(99.24,99))
  assert.ok(!r.clear(117,96.9))
  assert.ok(!r.clear(101,54))
  assert.ok(!r.clear(101,160))
  const p=crowd(city,s)
  const people=p['walkers']
  assert.ok(people.length>2)
  for(let i=0;i<780;i++){
    p.update(1/30,s,[],i/30,false)
    for(const a of people)assert.ok(r.clear(a.x,a.z,false,.25))
  }
  p.dispose()
})

function crossing(signal:number){
  const {city,s,grid}=mock()
  const a={x:120,z:112,signal,links:[] as Segment[]},b={x:120,z:138,signal:0,links:[] as Segment[]}
  const segment={a,b,dx:0,dz:1,length:26,angle:0,road:{width:8,idx:4}} as Segment
  a.links.push(segment)
  grid.insert(segment,a.x,a.z,b.x,b.z,9)
  const p=crowd(city,s)
  const zebra=p['routes'].paths.find(r=>r.kind==='zebra')
  assert.ok(zebra)
  p['walkers'].length=0
  p['neighbors'].cells.clear()
  return {p,zebra,s}
}

test('walkers wait for the car light to turn red at marked crossings',()=>{
  const {p,zebra,s}=crossing(3)
  const walker=p['spawn'](zebra,0,1,0,1.45)!
  assert.ok(walker)
  p['refresh']=100
  for(let i=0;i<450;i++){
    p.update(1/30,s,[],i/30,false)
    assert.equal(walker.crossing,false)
  }
  for(let i=450;i<530;i++)p.update(1/30,s,[],i/30,false)
  assert.equal(walker.crossing,true)
  assert.ok(Math.abs(walker.x-zebra.x)>2.9)
  p.dispose()
})

test('nearby walkers look toward the horn and step out of the Yugo’s path',()=>{
  const {city,s}=mock()
  const p=crowd(city,s)
  p['walkers'].length=0
  const a=p['spawn'](p['routes'].paths[0],25,1,0,1.3)!
  a.idle=13
  p['refresh']=100
  s.x=a.x;s.z=a.z-12
  p.update(.016,s,[],0,true)
  assert.ok(a.watch>1)
  s.vz=9;s.speed=9
  for(let i=0;i<65;i++){
    s.z+=s.vz/30
    p.update(1/30,s,[],i/30,false)
    assert.ok(Math.abs(a.x-s.x)>1||Math.abs(a.z-s.z)>1.8)
  }
  assert.ok(Math.abs(s.x-a.x)>1)
  p.density=0
  p.update(.016,s,[],2.2,false)
  assert.equal(p.root.visible,false)
  p.dispose()
})


test('a mid-crossing stop leaves room to walk around either bumper without contact',()=>{
  const {p,zebra,s}=crossing(2)
  for(const dz of [-2.2,-1.9,-1.75,-1.65,-1.4,-1.1,-.9,-.7,-.5,-.3,-.1,0,.1,.3,.5,.7,.9,1.1,1.4,1.6,1.75,1.9,2.2]){
    for(const lane of [-.42,-.15,0,.27,.42]){
      p['walkers'].length=0;p['neighbors'].cells.clear();p['refresh']=100
      s.z=87
      p['indexCars'](s,[])
      const a=p['spawn'](zebra,0,1,lane,1.45)!
      for(let i=0;i<400;i++){
        if(i===24){
          assert.ok(a.crossing)
          s.x=118.5;s.z=112+dz
        }
        p.update(1/30,s,[],i/30,false)
        assert.ok(Math.abs(a.x-s.x)>=.81+.259||Math.abs(a.z-s.z)>=1.78+.259)
        if(i>24&&!a.crossing)break
      }
      assert.equal(a.crossing,false,'blocked by bumper at '+dz+' m')
      assert.ok(a.x<115.2,'must reach the opposite curb')
    }
  }
  p.dispose()
})

test('a bus across the entire zebra makes pedestrians return and wait on the pavement',()=>{
  const {p,zebra,s}=crossing(2)
  // Exclude alternative footways so a pedestrian who turns back must
  // wait at this curb and use the same crossing when the bus leaves.
  p['routes'].grid.cells.clear()
  const a=p['spawn'](zebra,0,1,0,1.45)!
  p['refresh']=100
  const bus={type:4,x:118.5,y:100,z:112,heading:0,speed:0} as FleetCar
  for(let i=0;i<390;i++){
    p.update(1/30,s,i<50?[]:[bus],i/30,false)
    if(i===49)assert.ok(a.crossing&&a.x<124)
    if(a.x<124)assert.equal(a.crossing,true)
    assert.ok(a.x>119.8)
  }
  assert.ok(a.x>124.9&&!a.crossing)
  for(let i=0;i<75;i++)p.update(1/30,s,[],(390+i)/30,false)
  assert.ok(a.crossing&&a.x<124)
  p.dispose()
})

test('a flash makes walkers clear the crossing, wait on the kerb or ignore a taxi facing away',()=>{
  for(const mode of ['crossing','waiting','outside']){
    const {p,zebra,s}=crossing(3)
    const a=p['spawn'](zebra,0,1,0,1.46)!
    p['refresh']=100
    assert.ok(a)
    a.crossing=mode!=='waiting'
    if(a.crossing){a.x+=zebra.dx*2;a.z+=zebra.dz*2}
    a.idle=0
    s.x=a.x;s.z=a.z+16;s.heading=mode==='outside'?Math.PI:0
    for(let i=0;i<24;i++)p.update(1/30,s,[],17+i/30,false,undefined,i===0)
    if(mode==='waiting'){
      assert.ok(!a.crossing&&a.stop&&a.watch>0)
    }else if(mode==='crossing'){
      assert.ok(a.pace>2.35&&a.watch>0&&a.crossing)
    }else assert.ok(a.pace<1.6&&a.hurry===0)
    p.dispose()
  }
})
