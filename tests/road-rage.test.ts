import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ShiftBook} from '../src/taxi/ledger'
import {RoadControls} from '../src/driver/road-controls'
import {CleanPass} from '../src/taxi/clean-pass'
import type {Impact} from '../src/physics'

function storage(){
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let data=''
  const store={getItem:()=>data,setItem:(_:string,value:string)=>data=value}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store})
  return {store,done:()=>{
    if(before)Object.defineProperty(globalThis,'localStorage',before)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }}
}
test('saves from the 1,000 and 2,000 point cars keep their condition and repair price, new hits take a quarter of the percentage',()=>{
  const {store,done}=storage()
  try{
    const data={rides:2,dinars:510,gross:810,stars:9,missed:1,damage:350,best:810,career:2400}
    store.setItem('',JSON.stringify(data))
    const b=new ShiftBook()
    assert.deepEqual([b.capacity,b.health,b.damage,b.condition,b.repairPrice,b.nitro],[4000,2600,1400,65,440,6])
    b.impact([{energy:.214}])
    assert.deepEqual([b.damage,b.health,b.condition],[1630,2370,60])
    assert.equal(new ShiftBook().damage,1630)
    // The same blow used to cost 11.5% of a 2,000 point car, and 23% of the first one.
    const fresh=new ShiftBook()
    fresh.repair()
    store.setItem('',JSON.stringify({...data,damage:700,capacity:2000}))
    const doubled=new ShiftBook()
    assert.deepEqual([doubled.health,doubled.damage,doubled.condition,doubled.repairPrice],[2600,1400,65,440])
    store.setItem('',JSON.stringify({...data,damage:2000,capacity:2000}))
    assert.equal(new ShiftBook().totaled,true)
    store.setItem('',JSON.stringify({...data,damage:700,capacity:3000}))
    assert.deepEqual([new ShiftBook().damage,new ShiftBook().gross],[0,0])
    store.setItem('',JSON.stringify({...data,damage:1000}))
    const wreck=new ShiftBook()
    assert.equal(wreck.health,0)
    assert.equal(wreck.totaled,true)
    assert.equal(wreck.canRefill,false)
    assert.equal(wreck.repair(),false)
  }finally{done()}
})
test('nitro accounts for partial seconds, only debits available money, coalesces use and survives reload',()=>{
  const {store,done}=storage()
  try{
    const b=new ShiftBook()
    assert.equal(b.refill(),false)
    for(const seconds of [NaN,-10,Infinity])b.spendNitro(seconds)
    assert.equal(b.nitro,6)
    b.credit(300,4,'madera')
    for(let i=0;i<120;i++)b.spendNitro(1/120)
    assert.equal(b.refillPrice,40)
    b.spendNitro(.003)
    assert.equal(b.refillPrice,41)
    b.flush()
    const c=new ShiftBook()
    assert.equal(c.nitro,b.nitro)
    assert.equal(c.refill(),true)
    assert.equal(c.refill(),false)
    assert.deepEqual([c.dinars,c.gross,c.lastStop,c.nitro],[259,300,'madera',6])
    c.spendNitro(20)
    const d=new ShiftBook()
    assert.deepEqual([d.nitro,d.refillPrice,d.canRefill],[0,240,true])
    assert.ok(d.refill())
    d.spendNitro(6)
    assert.equal(d.refill(),false)
    assert.equal(d.dinars,19)
    assert.equal(d.nitro,0)
    d.restart()
    assert.deepEqual([new ShiftBook().nitro,d.dinars,d.career],[6,0,300])
    assert.ok(!('savedNitro' in JSON.parse(store.getItem())))
  }finally{done()}
})
test('a tap gives two high and dark intervals, a held key repeats and braking or lifting cuts nitro',()=>{
  const control=new RoadControls()
  const frame=(flash=false,nitro=false,throttle=1,brake=0,handbrake=false,remaining=6)=>{
    const i={throttle,brake,handbrake,steer:0,flash,nitro}
    const hint=control.prepare(.05,i,remaining)
    return {on:i.nitro,high:control.flashing,dark:control.dark,start:control.flashStarted,hint}
  }
  for(const held of [false,true]){
    control.reset()
    for(let i=0;i<48;i++){
      const f=frame(i===0||held,true)
      const active=held||i<16
      assert.equal(f.start,active&&i%16===0)
      assert.equal(f.high,active&&i%8<4)
      assert.equal(f.dark,active&&i%8>=4)
    }
    const f=frame()
    assert.ok(!f.high&&!f.dark&&!f.start)
  }
  assert.ok(frame(false,true).on)
  for(let i=0;i<6;i++)assert.ok(frame().on)
  assert.equal(frame(false,false,0).on,false)
  assert.equal(frame().on,false)
  assert.equal(frame(false,true,1,.1).on,false)
  assert.equal(frame(false,true,1,0,true).on,false)
  control.reset()
  assert.equal(frame(false,true,1,0,false,0).on,false)
  assert.equal(frame().high,false)
})
test('a clean pass rewards a full overtake just once per car, capped at 120 RSD',()=>{
  const pass=new CleanPass()
  const car={id:1,x:3.2,z:-12,speed:7.4,heading:0,y:100,crashed:false,parked:false}
  const s={x:0,z:0,y:100,heading:0,speed:15,boost:.9,impacts:[] as Impact[]}
  const run=(damage=false)=>{
    let earned=0
    for(let j=-12;j<=7;j++){
      car.z=j
      s.impacts=damage&&j===0?[{energy:.2} as Impact]:[]
      earned+=pass.update(.1,s,[car])
    }
    return earned
  }
  assert.equal(run(),40)
  assert.equal(run(),0)
  car.id=2
  assert.equal(run(true),0)
  car.id=3
  assert.equal(run(),40)
  car.id=4
  car.heading=Math.PI
  assert.equal(run(),0)
  car.heading=0
  car.y=104
  assert.equal(run(),0)
  car.y=100
  assert.equal(run(),40)
  car.id=5
  assert.equal(run(),0)
  assert.equal(pass.tips,120)
  pass.reset()
  assert.equal(pass.tips,0)
  s.boost=0
  assert.equal(run(),0)
  car.z=-14
  pass.update(.016,s,[car],{id:5,x:car.x,z:car.z,kind:'right'})
  assert.equal(run(),40)
  car.id=6
  car.z=-14
  pass.update(.016,s,[car],{id:6,x:car.x,z:car.z,kind:'go'})
  pass.abort()
  assert.equal(run(),0)
})
