import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import * as T from 'three'
import {cab,chassisOf,measure,perch,rear,shapeOf,top,yugo} from '../src/cars/shape'
import {cars,gearsOf,perksOf,setupOf,tradeShare} from '../src/garage/catalogue'
import {stageFor} from '../src/garage/showroom'
import {createPhysics} from '../src/physics'
import type {Gear} from '../src/physics/types'
import {CabTalk} from '../src/taxi/banter'
import {merge} from '../src/taxi/cloud'
import {durability,ShiftBook} from '../src/taxi/ledger'
import {CabPath,outsideCab} from '../src/taxi/passenger-path'

const bought=cars.filter(c=>c.car!=='yugo')
const rich=(cash:number)=>{
  const b=new ShiftBook()
  b.dinars=b.gross=cash
  return b
}

test('the yard goes from classics to premium cars, each dearer and better paid than the last',()=>{
  assert.deepEqual(cars.map(c=>c.car),['yugo','octavia','cactus','p408','rav4','giulia','a6','eclass'])
  for(let i=1;i<cars.length;i++){
    assert.ok(cars[i].price>cars[i-1].price,cars[i].id)
    assert.ok((cars[i].perks?.fare??0)>(cars[i-1].perks?.fare??0),cars[i].id)
    // One step up is always worth saving for, and never needs a fortune.
    assert.ok(cars[i].price-cars[i-1].price*tradeShare<20000,cars[i].id)
  }
})

test('every car has its own model with each part the game moves or lights',()=>{
  const needed='Lacquer Rubber Cabin Chrome Glass Mirrors Lens Stop Reverse Headlamps SignalL SignalR TaxiLamp Wiper0 Wiper1 WheelFL WheelFR WheelRL WheelRR DoorLacquer DoorCabin DoorChrome DoorRubber DoorGlass DoorMirrors Seatcloth Dials Gearstick Tuning Volume Steering HornPad Speed Tach'.split(' ')
  const dashes=new Set<string>()
  for(const c of bought){
    const file=readFileSync('public/cars/'+c.car+'.glb'),size=file.readUInt32LE(12)
    const names=new Set(JSON.parse(file.toString('utf8',20,20+size)).nodes.map((n:{name:string})=>n.name))
    for(const part of needed)assert.ok(names.has(part),c.car+' '+part)
    assert.ok(file.length<3.2e6,c.car)
    const s=shapeOf(c.car)
    assert.equal(s.id,c.car)
    // No two cars share a dashboard.
    assert.ok(s.cluster&&s.screens?.length&&!dashes.has(s.cluster.look),c.car+' instruments')
    dashes.add(s.cluster.look)
    assert.ok(s.nose<yugo.nose&&s.stern>yugo.stern&&s.half>yugo.half&&s.wheelbase>yugo.wheelbase,c.car)
    // Roof, tail and spoiler follow the body that was modelled.
    assert.ok(Math.abs(top(s,0,.3)-s.roof)<.06,c.car)
    assert.ok(rear(s,.5,s.plate[1])<=rear(s,0,s.plate[1])+.002,c.car)
    const {y,z}=perch(s)
    assert.ok(y>.75&&y<s.roof+.05&&z>1&&z<s.stern,c.car)
  }
})

test('a trade takes the old car for part of the price, and the parts move over',()=>{
  const b=rich(20000)
  assert.ok(b.buy('rims-star')&&b.buy('tree'))
  const cash=b.dinars,worth=b.tradeIn
  assert.equal(worth,2500*tradeShare)
  assert.ok(!b.canSwap('yugo')&&!b.canSwap('a6')&&!b.canSwap('nothing'))
  b.dents.push([.5,-1.7,.4]);b.damage=durability/2
  // Dents come off the price, to the nearest ten.
  assert.equal(b.tradeIn,1130)
  assert.ok(b.swap('octavia'))
  assert.deepEqual([b.car,b.dinars,b.damage,b.dents,b.fitted],['octavia',cash-(6500-1130),0,[],['rims-star','tree']])
  assert.ok(b.perks.fare===.05&&b.tankSize>new ShiftBook().tankSize)
})

test('trading down pays cash back, and the car is there after a reload but not after starting over',()=>{
  const b=rich(40000)
  assert.ok(b.swap('eclass'))
  assert.ok(b.swap('cactus'))
  assert.equal(b.dinars,40000-34500+36000*tradeShare-8500)
  // Sales can leave more in the till than the riders ever paid.
  b.gross=1000
  b.sold=b.dinars
  const c=new ShiftBook()
  assert.ok(c.read(b.snapshot()))
  assert.deepEqual([c.car,c.dinars,c.perks.fare],['cactus',b.dinars,b.perks.fare])
  assert.ok(!c.read({...b.snapshot(),sold:0}),'cash from nowhere')
  assert.ok(c.read({...b.snapshot(),car:'tank'})&&c.car==='yugo')
  const old=b.snapshot() as Record<string,unknown>
  delete old.car;delete old.sold;old.gross=old.dinars
  assert.ok(c.read(old)&&c.car==='yugo','a save from before the yard opened')
  b.damage=b.capacity
  assert.ok(b.totaled&&!b.canSwap('octavia'))
  b.restart()
  assert.deepEqual([b.car,b.dinars,b.sold],['yugo',0,0])
  assert.ok(b.swapPrice('cactus')>0);b.car='cactus'
  assert.equal((merge({...b.snapshot(),at:2},{...new ShiftBook().snapshot(),at:1}) as {car?:string}).car,'cactus')
})

test('every car stands level, and the dearer ones pull harder, stop shorter and stay on their wheels',async t=>{
  const flat=()=>({y:0,surface:'road' as const}),go={throttle:1,brake:0,steer:0,handbrake:false}
  let last={top:0,hundred:99,stop:99}
  for(const id of ['yugo','octavia','p408','giulia','eclass']){
    const p=await createPhysics(flat,()=>[])
    t.after(()=>p.dispose())
    p.fit(chassisOf(shapeOf(id)));p.tune(setupOf(perksOf([],id)))
    p.reset(0,0,0,0)
    for(let i=0;i<40;i++)p.step(1/60,{...go,throttle:0})
    assert.ok(Math.abs(p.state.y)<.01&&p.state.travel.every(v=>Math.abs(v)<.01),id)
    let hundred=0
    for(let i=0;i<60*45;i++){
      p.step(1/60,go)
      if(!hundred&&p.state.speed>100/3.6)hundred=i/60
    }
    const top=p.state.speed*3.6
    p.reset(0,0,0,0,100/3.6)
    for(let i=0;i<600&&p.state.speed>.3;i++)p.step(1/60,{...go,throttle:0,brake:1})
    const stop=-p.state.z
    p.reset(0,0,0,0,30)
    for(let i=0;i<200;i++){
      p.step(1/60,{...go,throttle:.4,steer:1})
      const q=p.state.quaternion
      assert.ok(1-2*(q.x*q.x+q.z*q.z)>.98,id+' leans too far')
    }
    if(id!=='eclass')assert.ok(top>last.top&&hundred<last.hundred&&stop<last.stop,id)
    assert.ok(top<200&&hundred>7,id)
    last={top,hundred,stop}
  }
})

test('each car has its own gearbox, nine gears in the Mercedes, and shifts it without hunting',async t=>{
  assert.deepEqual(cars.map(c=>gearsOf(c.car)),[4,5,5,8,6,8,7,9])
  const flat=()=>({y:0,surface:'road' as const}),pedals={throttle:0,brake:0,steer:0,handbrake:false}
  for(const id of ['yugo','octavia','rav4','eclass']){
    const p=await createPhysics(flat,()=>[]),n=gearsOf(id)
    t.after(()=>p.dispose())
    p.fit(chassisOf(shapeOf(id)));p.tune(setupOf(perksOf([],id)))
    // The driver can reach every gear, and none that is not there.
    p.reset(0,0,0,0,150/3.6)
    p.setTransmission('manual')
    assert.equal(p.shift(n as Gear,0),'',id)
    assert.equal(p.state.gear===n||p.shift(n as Gear,0)==='',true,id)
    if(n<9)assert.match(p.shift(n+1 as Gear,0),new RegExp(n+' gears'),id)
    p.setTransmission('auto')
    // A key tapped to stay near 60 does not send the box up and down.
    p.reset(0,0,0,0)
    let shifts=0,last=1
    for(let i=0;i<60*40;i++){
      p.step(1/60,{...pedals,digitalPedals:true,throttle:p.state.speed<(i%60<30?58:62)/3.6?1:0})
      if(p.state.gear!==last){last=p.state.gear;if(i>60*20)shifts++}
    }
    assert.ok(shifts<=2,id+' hunts between gears')
    // Another car's box may have fewer gears than the one it was in.
    p.reset(0,0,0,0,160/3.6)
    p.tune(setupOf(perksOf([])))
    assert.ok(p.state.gear>=1)
    p.step(1/60,pedals)
    assert.ok(p.state.gear<=4,id)
  }
})

test('riders walk round a longer car and nothing is measured differently for the Yugo',()=>{
  const from=new T.Vector3(-2,0,2.4),to=new T.Vector3(1.3,0,.7)
  const short=new CabPath(from,to).length
  measure(shapeOf('eclass'))
  try{
    assert.ok(cab.longer>1&&cab.wider>.2&&cab.behind>.8)
    assert.ok(new CabPath(from,to).length>short+.5)
    const q=outsideCab(new T.Vector3(.2,0,2.9))
    assert.ok(q.z>shapeOf('eclass').stern)
  }finally{measure(yugo)}
  for(const k of ['longer','wider','taller','ahead','behind','nose','tail','shift','lift','door','hinge','grip','raise'] as const)assert.ok(Math.abs(cab[k])<1e-9,k)
  assert.equal(new CabPath(from,to).length,short)
  for(const c of bought)for(const angle of ['car','wheel','rear','front','roof'] as const){
    const s=shapeOf(c.car),{eye}=stageFor(angle,0,.4,false,s)
    assert.ok(Math.abs(eye.x)>s.half||eye.z<s.nose||eye.z>s.stern||eye.y>s.roof,c.car+' '+angle)
  }
})

test('the driver brags about the Yugo only while he drives one',()=>{
  const seed=()=>{let n=0;return ()=>(n=(n*9301+49297)%233280)/233280}
  const lines=(car:string)=>{
    const talk=new CabTalk(seed())
    talk.behind(car)
    return new Set(Array.from({length:60},()=>[talk.line('dHit'),talk.line('dCrash'),talk.line('dFast')]).flat())
  }
  assert.ok(lines('yugo').has('d-tough')&&lines('yugo').has('d-fallapart'))
  assert.ok(!lines('a6').has('d-tough')&&!lines('a6').has('d-fallapart'))
})
