import assert from 'node:assert/strict'
import {test} from 'node:test'
import {cars,catalogue,itemOf} from '../src/garage/catalogue'
import {TaxiShift,shiftStart} from '../src/taxi/dispatch'
import {ShiftBook,durability} from '../src/taxi/ledger'
import {TestDrive,testSeconds} from '../src/taxi/test-drive'
import {roads} from './roads'

/** Run with a browser save in place, and count what is written to it. */
function withSave(saved:string,run:(store:{saved:string;writes:number;reads:number})=>void){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),store={saved,writes:0,reads:0}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(_:string,s:string)=>{store.saved=s;store.writes++},getItem:()=>{store.reads++;return store.saved}}})
  try{run(store)}finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
}

test('nothing done on a test drive reaches the save, on this device or on an account',()=>{
  const saved=JSON.stringify({rides:5,dinars:4210,gross:9000,stars:22,missed:1,damage:900,best:9000,career:21000,capacity:durability,
    nitro:3,fuel:14,lastStop:'skupstina',lastFare:6,reputation:14,parts:['tree'],fitted:['tree'],pantry:{coffee:2},car:'octavia'})
  withSave(saved,store=>{
    const shift=new ShiftBook(),mine=JSON.stringify(shift.snapshot())
    let copies=0
    shift.onSave=()=>{copies++}
    const {reads}=store,b=new TestDrive().book
    assert.deepEqual([b.rides,b.dinars,b.car,b.parts,b.reputation],[0,0,'yugo',[],0],'a clean start')
    assert.ok(b.swap('eclass')&&b.buy('rims-spin')&&b.buy('coffee')&&b.use('coffee'))
    b.spendNitro(3);b.burn(20);b.flush(true)
    assert.ok(b.refill()&&b.refuel())
    b.impact([{energy:.5}]);b.repair()
    for(let i=0;i<4;i++)b.credit(5000,5,'dvor',i+2)
    b.miss();b.tow();b.writeOff();b.revive();b.settle()
    assert.deepEqual([store.saved,store.writes,store.reads,copies],[saved,0,reads,0])
    assert.equal(JSON.stringify(shift.snapshot()),mine)
    // The shift itself still saves as ever.
    shift.credit(500,5,'dvor',7)
    assert.deepEqual([store.writes,copies],[1,1])
  })
})

test('every car and part can be had for nothing, as often as the driver likes',()=>{
  const b=new TestDrive().book
  for(const c of cars.filter(c=>c.car!=='yugo'))assert.ok(b.swapPrice(c.car)===0&&b.swap(c.car),c.id)
  assert.ok(b.swap('yugo'))
  for(const i of catalogue.filter(i=>!i.car&&!i.refill)){
    assert.equal(b.priceOf(i.id),0,i.id)
    assert.ok(b.buy(i.id),i.id)
  }
  // Even what is fitted for good in a shift comes off again, with what no longer fits.
  assert.ok(b.fitted.includes('plin')&&b.fitted.includes('nitro')&&b.nitro===b.nitroSize)
  assert.ok(b.fit('plin',false)&&b.fit('nitro',false))
  assert.ok(b.fuel<=b.tankSize&&b.nitro<=b.nitroSize)
  b.nitro=1;b.fuel=5;b.damage=1500
  assert.ok(b.refill()&&b.canRefuel&&b.canRepair&&b.repair())
  assert.equal(b.refuel()?.cost,0)
  assert.deepEqual([b.dinars,b.damage,b.nitro,b.fuel,b.tow()],[0,0,b.nitroSize,b.tankSize,0])
  // In a shift the prices are what they were.
  const real=new ShiftBook()
  assert.ok(!real.trial&&!real.canBuy('tree')&&real.priceOf('tree')===itemOf('tree')!.price&&!real.canSwap('eclass'))
})

test('the clock runs out after ten minutes at the wheel, with a word before',()=>{
  const t=new TestDrive(),said:number[]=[]
  let seconds=0
  assert.equal(testSeconds,600)
  while(!t.over){const warn=t.run(.05,12);if(warn)said.push(warn);seconds+=.05}
  assert.ok(Math.abs(seconds-600)<.11)
  assert.deepEqual([said,t.left],[[60,10],0])
})

test('the report names the cars driven, not the ones only looked at, with their real prices',()=>{
  const t=new TestDrive(),b=t.book
  assert.deepEqual(t.report.cars.map(c=>c.car),['yugo'],'at least the one it ended in')
  b.swap('a6');t.run(1,0)
  b.swap('giulia');b.buy('rims-mesh');t.run(1,9)
  b.credit(700,5,'dvor',4)
  const r=t.report
  assert.deepEqual([r.cars.map(c=>c.car),r.worth,r.rides,r.earned],[['giulia'],1900,1,700])
})

test('a wreck on a test drive brings a fresh car and keeps the rider and the parts',()=>{
  const taxi=new TaxiShift(roads),t=new TestDrive()
  taxi.book=t.book
  taxi.first()
  const s={...shiftStart,y:roads.land.at(shiftStart.x,shiftStart.z),heading:shiftStart.h}
  assert.ok(taxi.accept(s))
  t.book.buy('rims-spin')
  taxi.drown()
  assert.ok(taxi.wrecked&&t.book.canRevive)
  assert.ok(taxi.revive(s))
  assert.deepEqual([taxi.stage,t.book.damage,t.book.fuel===t.book.tankSize,t.book.fitted],['pickup',0,true,['rims-spin']])
})
