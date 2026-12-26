import assert from 'node:assert/strict'
import {test} from 'node:test'
import {roads} from './roads'
import type {VehicleState} from '../src/physics'
import {TaxiShift,makeFare,shiftStart} from '../src/taxi/dispatch'
import {ShiftBook,rebuildPrice} from '../src/taxi/ledger'
import {adjust,earned,longRate,missPenalty,premiumCall,premiumRate,progress,standingLine,tierOf,tiers,wreckPenalty} from '../src/taxi/reputation'
import {CloudSave,merge,type PatchApi} from '../src/taxi/cloud'

const withStorage=<T>(run:(store:{saved:string})=>T)=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),store={saved:''}
  const restore=()=>{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(_:string,s:string)=>store.saved=s,getItem:()=>store.saved}})
  let result:T
  try{result=run(store)}catch(e){restore();throw e}
  if(result instanceof Promise)return result.finally(restore) as T
  restore()
  return result
}
const car=(p:{x:number,z:number,heading?:number})=>({x:p.x,z:p.z,y:roads.land.at(p.x,p.z),heading:p.heading??0,speed:0,impacts:[]}) as unknown as VehicleState
const [rookie,regular,trusted,legend]=tiers

test('tiers begin at their thresholds and a tier once reached is kept',()=>{
  assert.deepEqual([0,9,10,39,40,119,120,5000].map(n=>tierOf(n).name),['Rookie','Rookie','Regular','Regular','Trusted','Trusted','Legend','Legend'])
  assert.deepEqual([5,4,3,2,1].map(earned),[3,2,1,0,-1])
  assert.equal(adjust(20,-missPenalty),18)
  assert.equal(adjust(11,-wreckPenalty),10)
  assert.equal(adjust(3,-wreckPenalty),0)
  assert.deepEqual(progress(25),{part:.5,left:15,next:trusted})
  assert.equal(standingLine(25),'15 to Trusted')
  assert.equal(standingLine(140),'Top of the rank')
  for(let i=1;i<tiers.length;i++)assert.ok(tiers[i].from>tiers[i-1].from&&tiers[i].rate>tiers[i-1].rate)
  // Five-star fares alone: the first step inside a first sitting, and each later one a longer haul.
  const fares=tiers.map(t=>Math.ceil(t.from/earned(5)))
  assert.ok(fares[1]<=5,'Regular after '+fares[1]+' perfect fares')
  for(let i=2;i<tiers.length;i++)assert.ok(fares[i]-fares[i-1]>=2*(fares[i-1]-fares[i-2]))
})
test('good rides build reputation, a missed fare costs some, and a new shift keeps it',()=>withStorage(()=>{
  const b=new ShiftBook()
  for(let i=0;i<3;i++)b.credit(500,5)
  assert.deepEqual([b.reputation,b.tier],[9,rookie])
  b.credit(500,4)
  assert.deepEqual([b.reputation,b.tier],[11,regular])
  b.miss()
  assert.equal(b.reputation,regular.from,'a tier once reached is kept')
  b.credit(500,5);b.miss()
  assert.equal(b.reputation,regular.from+1)
  // An undamaged car handed in costs nothing. A wreck left at the kerb does.
  b.credit(500,5);b.credit(500,5)
  b.restart()
  assert.deepEqual([b.reputation,b.dinars,b.rides],[regular.from+7,3000,6])
  b.writeOff();b.restart()
  assert.deepEqual([b.reputation,b.tier,b.totaled],[regular.from+1,regular,false])
  assert.equal(new ShiftBook().reputation,regular.from+1,'reputation is written with the shift')
}))
test('a written-off Yugo can be rebuilt for cash, and the shift carries on',()=>withStorage(()=>{
  const t=new TaxiShift(roads)
  t.first()
  const b=t.book
  for(let i=0;i<3;i++)b.credit(rebuildPrice/4,5,'dvor',i+1)
  b.writeOff()
  t.update(.05,car(shiftStart))
  assert.equal(b.totaled,true)
  assert.equal(b.canRebuild,false,'three quarters of the price does not cover it')
  assert.equal(t.rebuild(car(shiftStart)),false)
  b.credit(rebuildPrice/4+200,5,'dvor',4)
  t.drown()
  assert.deepEqual([t.wrecked,b.canRebuild,b.canRepair],[true,true,false])
  const reputation=b.reputation
  assert.equal(t.rebuild(car(shiftStart)),true)
  assert.deepEqual([t.wrecked,t.stage,b.condition,b.dinars,b.rides,b.reputation,b.dents.length],[false,'offer',100,200,4,reputation,0])
  assert.ok(b.fuel>0)
  assert.equal(b.rebuild(),false,'only a wreck is rebuilt')
  // It costs more than any repair made in time, and no more than a handful of rookie fares.
  b.writeOff()
  assert.ok(rebuildPrice>=2*b.repairPrice&&rebuildPrice<=5*750)
  // The same choice is there after a reload.
  b.credit(rebuildPrice,5);b.writeOff()
  const again=new TaxiShift(roads)
  again.resume(car(shiftStart))
  assert.deepEqual([again.wrecked,again.book.canRebuild],[true,true])
}))
test('a shift saved before reputation existed is credited with its rides',()=>withStorage(store=>{
  store.saved=JSON.stringify({rides:6,dinars:900,gross:3100,stars:27,missed:1,damage:0,best:3100,career:3100,capacity:4000})
  const b=new ShiftBook()
  assert.deepEqual([b.rides,b.dinars,b.reputation,b.tier],[6,900,15,regular])
  store.saved=JSON.stringify({...b.snapshot(),reputation:-4})
  assert.equal(new ShiftBook().reputation,15,'a nonsense value is worked out again from the rides')
}))
test('a better name brings better-paid fares, long hauls and premium riders',()=>{
  const s=car(shiftStart)
  for(const trip of [5,6,9,12]){
    const a=makeFare(roads,s,trip+10,undefined,trip)!,b=makeFare(roads,s,trip+10,undefined,trip,legend)!
    assert.ok(b.price>a.price,trip+': '+b.price+' against '+a.price)
    assert.equal(a.premium,false)
  }
  // The opening fares are the same for everyone.
  for(const trip of [2,3])assert.deepEqual(makeFare(roads,s,trip,undefined,trip,regular)!.drop,makeFare(roads,s,trip,undefined,trip)!.drop)
  const lengths=(tier:typeof rookie)=>Array.from({length:28},(_,i)=>makeFare(roads,s,i+4,undefined,i+4,tier)!.distance)
  assert.ok(Math.max(...lengths(regular))>Math.max(...lengths(rookie))+400)
  // A long haul earns more for each minute on its clock than the same driver's short fares do.
  const calls=Array.from({length:28},(_,i)=>makeFare(roads,s,i+4,undefined,i+4,regular)!).filter(f=>!f.urgent&&!f.via)
  const perMinute=(list:typeof calls)=>list.reduce((n,f)=>n+f.price,0)/list.reduce((n,f)=>n+f.duration,0)
  const hauls=calls.filter(f=>f.distance>3000),hops=calls.filter(f=>f.distance<2200)
  assert.ok(hauls.length>2&&hops.length>2&&longRate>1)
  assert.ok(perMinute(hauls)>perMinute(hops),perMinute(hauls)+' against '+perMinute(hops))
  assert.equal(premiumCall(regular,10,false),false)
  assert.deepEqual([3,5,10,13,15].map(n=>premiumCall(trusted,n,n===13)),[false,true,true,false,true])
  assert.ok(Array.from({length:30},(_,i)=>i+1).filter(n=>premiumCall(legend,n,false)).length>Array.from({length:30},(_,i)=>i+1).filter(n=>premiumCall(trusted,n,false)).length)
  const plain=makeFare(roads,s,15,undefined,15,{...legend,premium:0})!,premium=makeFare(roads,s,15,undefined,15,legend)!
  assert.equal(premium.premium,true)
  assert.ok(Math.abs(premium.price/plain.price-premiumRate)<.03)
  // Every job a legend is sent can be driven and paid.
  for(let i=1;i<=30;i++){
    const job=makeFare(roads,s,i,undefined,i,legend)
    assert.ok(job&&job.distance>300&&job.price>0&&job.duration>0,'job '+i)
    if(job.original)assert.ok(job.original.price<=job.price)
  }
})
test('a promotion is announced with the ride that earned it',()=>withStorage(()=>{
  const t=new TaxiShift(roads)
  t.first()
  for(let i=0;i<3;i++)t.book.credit(500,5)
  assert.deepEqual([t.book.reputation,t.book.tier],[9,rookie])
  t.accept(car(shiftStart))
  t.stage='leaving'
  ;(t as unknown as {pay():void}).pay()
  assert.deepEqual([t.standing,t.promoted,t.book.tier],[3,'Regular',regular])
}))

type Fake=PatchApi&{store:Record<string,unknown>;writes:number}
function patch(player:{id:string;name?:string}|null,saved?:unknown,fail=false):Fake{
  const api:Fake={store:saved===undefined?{}:{shift:saved},writes:0,
    getPlayer:async()=>player,
    signIn:async()=>player,
    saves:{
      get:async key=>{if(!player)throw Error('not_signed_in');if(fail)throw Error('offline');return api.store[key]??null},
      update:async(key,change)=>{
        if(!player)throw Error('not_signed_in')
        if(fail)throw Error('offline')
        const next=change(api.store[key]??null)
        if(next!==undefined){api.store[key]=JSON.parse(JSON.stringify(next));api.writes++}
        return next
      }
    }}
  return api
}
const settle=()=>new Promise(resolve=>setTimeout(resolve,5))

test('with no Patch on the page, and for a guest, the shift stays in this browser',()=>withStorage(async()=>{
  const b=new ShiftBook()
  const none=new CloudSave(undefined,b)
  assert.deepEqual([await none.connect(),none.available,none.state,b.onSave],[false,false,'none',undefined])
  const api=patch(null),guest=new CloudSave(api,b,undefined,0)
  assert.equal(await guest.connect(),false)
  assert.equal(guest.state,'guest')
  b.credit(500,5)
  await settle()
  assert.equal(api.writes,0,'nothing is sent for a guest')
  assert.equal(new ShiftBook().dinars,500)
}))
test('a signed-in player picks up the account\'s shift when it is further along, and sends theirs when it is not',()=>withStorage(async store=>{
  const far=new ShiftBook()
  for(let i=0;i<20;i++)far.credit(600,5,'dvor',i+1)
  const theirs=far.snapshot()
  store.saved=''
  const b=new ShiftBook()
  b.credit(400,4)
  const api=patch({id:'p1',name:'Mila'},theirs),cloud=new CloudSave(api,b,undefined,0)
  assert.equal(await cloud.connect(),true)
  assert.deepEqual([b.rides,b.career,b.reputation,cloud.state,cloud.label],[20,12000,60,'saved','Mila'])
  assert.equal(new ShiftBook().career,12000,'and it is written to this browser')
  b.credit(700,5,'dvor',21)
  await settle()
  assert.equal((api.store.shift as {career:number}).career,12700)
  // A device that has fallen behind never writes over the account.
  store.saved=''
  const stale=new ShiftBook()
  stale.credit(300,3)
  const second=new CloudSave(api,stale,undefined,0)
  stale.onSave!()
  await settle()
  assert.equal((api.store.shift as {career:number}).career,12700)
  assert.equal(await second.connect(),true)
  assert.equal(stale.career,12700)
  // A fresh account takes this browser's shift.
  const empty=patch({id:'p2'}),third=new CloudSave(empty,stale,undefined,0)
  assert.equal(await third.connect(),false)
  await settle()
  assert.equal((empty.store.shift as {career:number}).career,12700)
}))
test('a broken or unreachable account save never touches the local shift',()=>withStorage(async()=>{
  const b=new ShiftBook()
  b.credit(500,5)
  for(const junk of ['nonsense',{career:'lots'},{career:9e9,best:1},{career:9e9,best:9e9,rides:-1},[]]){
    const cloud=new CloudSave(patch({id:'p'},junk),b,undefined,0)
    assert.equal(await cloud.connect(),false,JSON.stringify(junk))
    assert.deepEqual([b.dinars,b.rides],[500,1])
  }
  const down=new CloudSave(patch({id:'p'},undefined,true),b,undefined,0)
  assert.equal(await down.connect(),false)
  assert.equal(down.state,'offline')
  b.credit(500,5)
  await settle()
  assert.equal(b.dinars,1000)
  const slow:PatchApi={...patch({id:'p'}),getPlayer:()=>new Promise(()=>{})}
  assert.equal(await new CloudSave(slow,b).connect(20),false,'a slow network does not hold the game')
  assert.equal(merge(b.snapshot(),{career:400,best:9000,reputation:70,at:1}).reputation,70)
  assert.equal(merge(b.snapshot(),{career:400,best:9000,reputation:70,at:1}).rides,2)
}))
