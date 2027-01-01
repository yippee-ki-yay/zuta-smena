import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Buckets, random, type Segment } from '../../src/geo'
import type { City } from '../../src/city'
import type { FleetCar } from '../../src/fleet'
import { createPhysics, type Collider, type VehicleState } from '../../src/physics'
import { InstancedMesh } from 'three'
import { People } from '../../src/people'
import { dodgeTime, stanceAt } from '../../src/people/dodge'
import { Routes } from '../../src/people/routes'
import { Ensemble, look, type Figure } from '../../src/people/ensemble'
import { bodyMesh, crowdMesh, Bone, Fabric } from '../../src/people/model'
import { act, activity, holding, Hold, type Habit } from '../../src/people/gestures'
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

test('the wardrobe stays inside its triangle budget and shadows use the simpler body',()=>{
  for(const female of [true,false])for(const [lod,limit] of [14000,5800,700].entries()){
    const {geometry,visible,shadow}=crowdMesh(female,lod)
    assert.ok(visible/3<=limit,'LOD '+lod+' has '+visible/3+' triangles')
    assert.equal(visible+shadow,geometry.index!.count)
    assert.equal(geometry.drawRange.count,visible)
    assert.ok(lod===2?shadow===0:shadow<visible*.45)
    geometry.dispose()
  }
  const ensemble=new Ensemble(),mesh=ensemble['groups'][0],g=mesh.geometry,full=g.drawRange.count
  try{
    const args=[{},{},{},{},g,{},null] as unknown as Parameters<typeof mesh.onBeforeShadow>
    mesh.onBeforeShadow(...args)
    assert.ok(g.drawRange.start===full&&g.drawRange.count<full*.45)
    mesh.onAfterShadow(...args)
    assert.deepEqual({...g.drawRange},{start:0,count:full})
    for(const [name,simple] of [['Yugo • rear view',true],['Street environment',true],['Scene radiance',false]] as const){
      const view=[{getRenderTarget:()=>({texture:{name}})},{},{},g,{},null] as unknown as Parameters<typeof mesh.onBeforeRender>
      mesh.onBeforeRender(...view)
      assert.equal(g.drawRange.start>0,simple,name)
      mesh.onAfterRender(...view)
      assert.equal(g.drawRange.count,full)
    }
  }finally{ensemble.dispose()}
})

function person(habit:Habit,seed=1):Figure{
  const appearance=look(seed)
  appearance.habit=habit
  const a:Figure={appearance,x:0,y:0,z:0,heading:0,phase:0,headTurn:0,pace:1.3,alarm:0,lean:0,slope:0,activity:activity(seed,habit)}
  a.activity!.busy=true;a.activity!.timer=1e6
  return a
}
const idle={standing:true,waiting:false}
test('a phone stays at the ear or in view through the stride, and is dropped to run',()=>{
  const e=new Ensemble(),data=e['data'],v=[0,0,0]
  const at=(bone:Bone,x:number,y:number,z:number)=>{
    for(let r=0;r<3;r++){const k=(bone*3+r)*4;v[r]=data[k]*x+data[k+1]*y+data[k+2]*z+data[k+3]}
    return [...v]
  }
  try{
    for(const habit of ['call','text'] as const)for(const seed of [1,2,5,8,13]){
      const a=person(habit,seed),ax=a.appearance.female?.205:.221
      for(let i=0;i<60;i++)act(a,.05,i*.05,idle)
      for(let i=0;i<24;i++){
        a.phase=i/24
        act(a,.05,3+i*.05,idle)
        e.draw([a],3+i*.05,{x:0,z:0})
        const phone=at(Bone.RForearm,ax-.014,.744,-.079)
        const face=at(Bone.Head,habit==='call'?.08:0,1.6,habit==='call'?-.01:-.1)
        const gap=Math.hypot(phone[0]-face[0],phone[1]-face[1],phone[2]-face[2])
        assert.ok(habit==='call'?gap<.12:gap>.16&&gap<.5,habit+' '+seed+' '+gap)
        if(habit==='text')assert.ok(phone[2]<-.2)
        const props=Bone.Count*24
        assert.equal(data[props+Fabric.Phone*4+3],1)
        assert.equal(data[props+Fabric.Screen*4+3],habit==='text'?1:0)
      }
      a.alarm=1
      for(let i=0;i<20;i++)act(a,.05,5+i*.05,idle)
      assert.equal(a.activity!.right.hold,Hold.Free)
    }
  }finally{e.dispose()}
})

test('a call rises in front of the body and the phone rests outside the head',()=>{
  const e=new Ensemble(),data=e['data'],v=[0,0,0]
  const at=(bone:Bone,x:number,y:number,z:number)=>{
    for(let r=0;r<3;r++){const k=(bone*3+r)*4;v[r]=data[k]*x+data[k+1]*y+data[k+2]*z+data[k+3]}
    return [...v]
  }
  // The same point in the head's own rest frame: rotate back by its transpose.
  const inHead=(p:number[])=>{
    const k=Bone.Head*12,d=[p[0]-data[k+3],p[1]-data[k+7],p[2]-data[k+11]]
    return [0,1,2].map(c=>data[k+c]*d[0]+data[k+4+c]*d[1]+data[k+8+c]*d[2])
  }
  try{
    for(const seed of [1,8])for(const pace of [0,1.3]){
      const a=person('call',seed),ax=a.appearance.female?.205:.221
      a.pace=pace
      for(let i=0;i<60;i++){
        act(a,.02,i*.02,{standing:!pace,waiting:false})
        e.draw([a],i*.02,{x:0,z:0})
        // The palm never passes behind the spine on the way up.
        const palm=at(Bone.RForearm,ax,.766,-.066),chest=at(Bone.Chest,0,1.3,0)
        assert.ok(palm[2]-chest[2]<.06,`palm behind the body at ${i}: ${palm[2]-chest[2]}`)
        const {phone,screen}=holding(a)
        assert.ok(phone||!screen)
      }
      assert.equal(a.activity!.right.weight,1)
      // Finger-end corners of the screen, against the widest half-width of the skull.
      for(const z of [-.1155,-.0425]){
        const corner=inHead(at(Bone.RForearm,ax-.0215,.671,z))
        assert.ok(Math.abs(corner[0])>.074,`phone inside the head: ${corner}`)
      }
    }
  }finally{e.dispose()}
})

test('nobody shows a bare screen or drinks in the middle of a sentence',()=>{
  const a=person('coffee',4),b=person('none',9),c=person('text',6)
  a.activity!.busy=b.activity!.busy=false;b.x=.8
  let sips=0
  for(let t=0;t<400;t+=.05){
    act(a,.05,t,{...idle,friend:b});act(b,.05,t,{...idle,friend:a})
    if(a.activity!.sip>.8){sips++;assert.ok(a.activity!.speech<.3,'talking into the cup at '+t)}
    // Raise and lower the phone repeatedly.
    c.alarm=t%9>7?1:0
    act(c,.05,t,idle)
    const {phone,screen}=holding(c)
    assert.ok(phone||!screen,'screen without a phone at '+t)
  }
  assert.ok(sips>20)
})

test('friends take turns to speak, with one voice and gesture at a time',()=>{
  const a=person('none',11),b=person('none',24)
  a.activity!.busy=b.activity!.busy=false;b.x=.8
  let turnsA=0,turnsB=0
  for(let t=0;t<90;t+=.05){
    act(a,.05,t,{...idle,friend:b});act(b,.05,t,{...idle,friend:a})
    const x=a.activity!.speech,y=b.activity!.speech
    assert.ok(Math.min(x,y)<.35,'both talk at '+t)
    if(x>.4)turnsA++
    if(y>.4)turnsB++
  }
  assert.ok(turnsA>100&&turnsB>100)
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
  return {p,zebra,s,city}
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

test('a crossing over the lane kept clear for a pickup stays open both ways',()=>{
  const {p,zebra,s}=crossing(2)
  s.z=60
  const pickup={x:119,z:zebra.z-15,heading:0}
  for(const [t,dir] of [[0,1],[zebra.length,-1]] as const){
    p['walkers'].length=0;p['neighbors'].cells.clear();p['refresh']=100
    const a=p['spawn'](zebra,t,dir,0,1.45)!
    const start=a.x
    let over=false
    for(let i=0;i<400&&!over;i++){
      const was=a.crossing
      p.update(1/30,s,[],i/30,false,pickup)
      over=was&&!a.crossing
    }
    assert.ok(over&&Math.abs(a.x-start)>zebra.length-.6,`went from ${start.toFixed(1)} to ${a.x.toFixed(1)}`)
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

const coast={throttle:0,brake:0,steer:0,handbrake:false}
/** One person standing on the pavement ahead of a taxi that rolls straight at them. */
async function runOver(speed:number,act:'horn'|'flash'|'none',hz=60,side=0,reflexes=0,seed=1){
  const {city}=mock()
  Object.assign(city,{obstacles:()=>[]})
  const s0={x:300,y:100,z:87,vx:0,vz:0,heading:Math.PI,speed:0} as VehicleState
  const p=crowd(city,s0)
  p['walkers'].length=0
  p['refresh']=1e9
  p.reflexes=reflexes
  p['rng']=random(seed)
  const a=p['spawn'](p['routes'].paths[0],25,1,0,1.3)!
  a.idle=60;a.pause=90
  const taxi=await createPhysics(()=>({y:100,surface:'road'}),(x,z,r)=>{
    const out:Collider[]=[]
    p.colliders(x,z,r,out)
    return out
  })
  taxi.reset(a.x-side,100,a.z-14,Math.PI,speed)
  const shouting:unknown[]=[]
  let struck=0,before=speed,after=speed,energy=0,clock=0
  const run=(seconds:number)=>{
    for(let i=0;i<seconds*hz;i++,clock+=1/hz){
      const s=taxi.step(1/hz,coast)
      p.impacts(s.impacts)
      p.update(1/hz,s,[],clock,act==='horn'&&clock<.4,undefined,act==='flash'&&i===0&&clock===0)
      if(p.struck)after=s.speed
      else if(!struck)before=s.speed
      struck+=p.struck
      shouting.push(...p.fallen.map(f=>f.at))
      for(const e of s.impacts)energy=Math.max(energy,e.energy)
    }
  }
  return {p,a,taxi,run,shouting,result:()=>({struck,before,after,energy})}
}

test('the taxi knocks down someone who had no warning, hardly slows and takes damage',async()=>{
  for(const [speed,hz] of [[6,60],[14,20],[14,60],[14,144]]){
    const {p,a,taxi,run,shouting,result}=await runOver(speed,'none',hz)
    const x=a.x,z=a.z
    run(4)
    const {struck,before,after,energy}=result()
    assert.equal(struck,1,`${speed} m/s at ${hz} Hz`)
    assert.ok(after>before*.9)
    assert.ok(energy>.02&&energy<.3,'damages the car: '+energy)
    assert.ok(a.fall&&a.alarm>=0)
    assert.ok(Math.hypot(a.fall!.x-x,a.fall!.z-z)>1.5)
    run(12)
    assert.equal(a.fall,undefined,'back on their feet')
    assert.ok(Number.isFinite(a.x+a.y+a.z)&&a.y<100.2)
    assert.equal(result().struck,1)
    assert.deepEqual(shouting,[a],'they shout once, from where they are')
    p.dispose();taxi.dispose()
  }
})

test('a horn or a flash of the lights gets the same person out of the way in time',async()=>{
  for(const act of ['horn','flash'] as const)for(const side of [-.5,0,.5]){
    const {p,a,taxi,run,result}=await runOver(9,act,60,side)
    run(3)
    assert.equal(result().struck,0,act)
    assert.equal(a.fall,undefined)
    assert.ok(Math.abs(a.x-taxi.state.x)>1)
    p.dispose();taxi.dispose()
  }
})

test('some people leap or roll clear at the last moment, and some are hit',async()=>{
  const seen={leap:0,roll:0,hit:0}
  for(let seed=1;seed<=24;seed++){
    const {p,a,taxi,run,result}=await runOver(9,'none',60,seed%3*.4-.4,.55,seed)
    let kind:'leap'|'roll'|undefined
    for(let i=0;i<45;i++){run(1/15);if(a.dodge)kind=a.dodge.roll?'roll':'leap'}
    if(result().struck)seen.hit++
    else{
      assert.ok(kind,'nobody is missed by chance')
      seen[kind]++
      assert.ok(Math.abs(a.x-taxi.state.x)>1.1)
      run(12)
      assert.ok(!a.dodge&&!a.fall&&!a.astray&&p['routes'].clear(a.x,a.z,false,.2),'back on the pavement')
    }
    p.dispose();taxi.dispose()
  }
  assert.ok(seen.leap>1&&seen.roll>1&&seen.hit>5&&seen.hit<18,JSON.stringify(seen))
})

test('nobody dives away from a taxi that crawls or passes by',async()=>{
  for(const [speed,side] of [[2.4,0],[9,2.6]]){
    const {p,a,run}=await runOver(speed,'none',60,side,1)
    let dodged=false
    for(let i=0;i<60;i++){run(1/15);dodged||=!!a.dodge}
    assert.ok(!dodged,`${speed} m/s, ${side} m to the side`)
    p.dispose()
  }
})

test('a dodge starts and ends standing, and the body stays on the ground',()=>{
  const e=new Ensemble()
  for(const roll of [false,true])for(const female of [false,true]){
    let seed=1
    while(look(seed).female!==female)seed++
    const a={x:0,y:100,z:0,heading:0,phase:0,pace:0,headTurn:0,alarm:0,lean:0,slope:0,appearance:look(seed),
      dodge:{roll,age:0,dx:0,dz:-1,speed:0}} as Figure
    let last=0
    for(let t=0;t<=dodgeTime(roll);t+=1/60){
      a.dodge!.age=t
      const {reach}=stanceAt(roll,t)
      assert.ok(reach>=last-1e-9&&reach-last<.14,'moves steadily');last=reach
      e.draw([a],t,{x:3,z:3})
      const mesh=e.root.children.find((m):m is InstancedMesh=>m instanceof InstancedMesh&&m.count===1&&!!m.geometry.getAttribute('rig'))!
      const y=mesh.instanceMatrix.array[13],top=mesh.instanceMatrix.array[5]
      assert.ok(Number.isFinite(y)&&y>99&&y<102.5&&Number.isFinite(top))
      if(t===0)assert.ok(Math.abs(y-100)<.03,'starts on the ground: '+y)
    }
    const end=stanceAt(roll,dodgeTime(roll)-1e-6)
    assert.ok(Math.abs(Math.sin(end.pitch))<.001&&Math.abs(end.thigh)<.001&&end.lift<.001)
  }
  e.dispose()
})

test('a slow nudge moves people aside without knocking them over',async()=>{
  const {p,a,taxi,run,result}=await runOver(1.4,'none')
  taxi.reset(a.x,100,a.z-2.6,Math.PI,1.4)
  run(3)
  assert.equal(result().struck,0)
  assert.equal(a.fall,undefined)
  p.dispose();taxi.dispose()
})

test('someone who lands against a bollard steps clear of it and walks on',()=>{
  const {city,s,walls}=mock()
  Object.assign(city,{obstacles:()=>[]})
  const p=crowd(city,s)
  p['walkers'].length=0;p['refresh']=100
  const a=p['spawn'](p['routes'].paths[0],25,1,0,1.3)!
  s.x=300
  p['fell'](a,0,0,1)
  for(let i=0;i<100;i++)p.update(1/30,s,[],i/30,false)
  const {x,z}=a
  walls.insert({kind:'pole',id:'bollard',x,z:z+.1,y:100,height:1,radius:.1},x,z,x,z,1)
  for(let i=0;i<600;i++)p.update(1/30,s,[],i/30,false)
  assert.ok(!a.fall&&!a.astray&&Math.hypot(a.x-x,a.z-z)>1)
  p.dispose()
})

test('someone thrown onto the road walks back to the pavement',()=>{
  const {p,zebra,s,city}=crossing(3)
  Object.assign(city,{obstacles:()=>[]})
  const a=p['spawn'](zebra,0,1,0,1.45)!
  p['refresh']=100
  a.x+=zebra.dx*6;a.z+=zebra.dz*6
  p['fell'](a,0,4,1)
  s.x=300
  for(let i=0;i<1500&&(a.fall||a.astray);i++)p.update(1/30,s,[],17+i/30,false)
  assert.ok(!a.fall&&!a.astray)
  assert.ok(p['routes'].clear(a.x,a.z,false,.26))
  p.dispose()
})
