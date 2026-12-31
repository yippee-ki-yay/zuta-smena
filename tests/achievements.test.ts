import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roads} from './roads'
import type {VehicleState} from '../src/physics'
import {Achievements,keys,rideGoals,savedGoals,type AchievementApi} from '../src/taxi/achievements'
import {TaxiShift,shiftStart} from '../src/taxi/dispatch'
import {ShiftBook} from '../src/taxi/ledger'
import {merge} from '../src/taxi/cloud'
import {TestBook} from '../src/taxi/test-drive'
import {perform,type Scene} from '../src/taxi/cast'

const at=(p:{x:number,z:number,heading?:number})=>({...p,y:roads.land.at(p.x,p.z),heading:p.heading??shiftStart.h,speed:0,impacts:[]}) as unknown as VehicleState
function ride(rush=false){
  const t=new TaxiShift(roads)
  t.first()
  if(rush)for(let i=0;i<2;i++)assert.ok(t.offer(at(shiftStart)))
  assert.equal(t.fare.urgent,rush)
  assert.ok(t.accept(at(shiftStart)))
  for(let i=0;i<84;i++)t.update(.05,at(t.fare.pickup))
  assert.equal(t.stage,'riding')
  return t
}
function finish(t:TaxiShift){
  for(let i=0;i<87;i++)t.update(.05,at(t.fare.drop))
  assert.equal(t.stage,'receipt')
}
test('only paid receipts count, including the requested honk, ratluk and Rush',()=>{
  const t=ride()
  for(let i=0;i<320;i++)t.update(.05,at(t.fare.pickup))
  t.update(.05,at(t.fare.pickup),false,{horn:true})
  t.offeredRatluk=true
  assert.deepEqual(t.book.awards,[])
  finish(t)
  assert.deepEqual(t.book.awards,['prva-smena','pet-zvezdica','sviraj-majstore','izvoli-komsija'])
  t.book.restart()
  assert.equal(t.book.rides,0)
  assert.equal(t.book.awards.length,4)
  const cancelled=ride()
  cancelled.offeredRatluk=true;cancelled.cancel()
  assert.deepEqual(cancelled.book.awards,[])
  const rush=ride(true)
  rush.stars=3;finish(rush)
  assert.deepEqual(rush.book.awards,['prva-smena','kasnim-brate'])
  const late=ride(true)
  late.remaining=.01
  for(let i=0;i<160;i++)late.update(.05,at(late.fare.pickup))
  assert.deepEqual(late.book.awards,[])
})
test('each of the five special riders checks the actual outcome',()=>{
  const t=ride()
  const scene:Scene={busy:false,calm:false,hit:false,hole:false,passed:false,wrongTurn:false,horn:false,radio:false,ahead:800}
  const advance=(seconds:number,speed=12,show=false)=>{
    const car={...at(shiftStart),speed,boost:show?1:0,sideSpeed:show?3:0}
    for(let i=0;i<seconds*20;i++)t.act!.update(.05,car,{...scene,passed:show,horn:show})
  }
  t.act=perform('gane');advance(10)
  assert.ok(rideGoals(t).includes('cista-sedista'))
  t.act.spoiled=true
  assert.ok(!rideGoals(t).includes('cista-sedista'))
  t.act=perform('nigel');advance(1)
  assert.ok(rideGoals(t).includes('posten-taksista'))
  t.act.press();advance(1)
  assert.ok(!rideGoals(t).includes('posten-taksista'))
  t.act=perform('jovana');advance(8,18)
  assert.ok(rideGoals(t).includes('pobegla-mlada'))
  advance(60,0)
  assert.ok(!rideGoals(t).includes('pobegla-mlada'))
  t.act=perform('lana');advance(2)
  assert.ok(!rideGoals(t).includes('ide-gas'))
  advance(16,27,true);advance(100)
  assert.ok(t.act.spoiled&&rideGoals(t).includes('ide-gas'),'peak audience still counts after it falls')
  t.act=perform('marija');advance(25,7)
  assert.ok(!rideGoals(t).includes('bice-sve-u-redu'))
  advance(24,7)
  assert.ok(rideGoals(t).includes('bice-sve-u-redu'))
})
test('shop milestones require real upgrades, fitted parts and a trade, with no trial credit',()=>{
  const b=new ShiftBook()
  b.credit(16000,3)
  b.buy('coffee');b.buy('life')
  assert.deepEqual(b.awards,['prva-smena'])
  b.buy('rims-star')
  assert.ok(b.awards.includes('kod-zike'))
  b.fit('rims-star',false);b.buy('neon');b.buy('wing-lip')
  assert.ok(!b.awards.includes('balkan-tuning'))
  b.fit('rims-star',true)
  assert.ok(b.awards.includes('balkan-tuning'))
  assert.ok(b.swap('octavia')&&b.awards.includes('gospodin-covek'))
  const trial=new TestBook()
  trial.buy('rims-star');trial.buy('neon');trial.buy('wing-lip');trial.swap('octavia')
  trial.credit(26000,5,'',1,[...keys])
  assert.deepEqual(trial.awards,[])
})
test('legacy saves, exact thresholds and cloud history exclude bets and resale proceeds',()=>{
  const b=new ShiftBook()
  b.won=30000;b.sold=30000;b.reputation=117;b.credit(24999,4)
  assert.deepEqual(savedGoals(b),['prva-smena'])
  b.credit(1,3)
  assert.deepEqual(savedGoals(b),['prva-smena','dobra-kinta','legenda-beograda'])
  const old=new ShiftBook()
  assert.ok(old.read({...b.snapshot(),awards:undefined,stars:9,car:'octavia'}))
  assert.deepEqual(old.awards,['prva-smena','pet-zvezdica','gospodin-covek','dobra-kinta','legenda-beograda'])
  const other={...b.snapshot(),awards:['ide-gas','ide-gas','not-a-goal']}
  assert.deepEqual(merge(old.snapshot(),other).awards,[...old.awards.slice(0,2),'ide-gas',...old.awards.slice(2)])
})
test('all fifteen keys match the published definitions, queue through guest play and retry once online',async()=>{
  const settings=JSON.parse(readFileSync('scripts/patch/achievements.json','utf8'))
  assert.deepEqual(settings.map((v:{key:string})=>v.key),keys)
  assert.equal(new Set(settings.map((v:{image:string})=>v.image)).size,15)
  const account:{player?:{id:string}}={},book=new ShiftBook()
  const calls:string[]=[]
  let fail=true
  const api:AchievementApi={
    async ready(){},has:()=>true,
    async achievements(){return [{key:keys[0],unlocked_at:'already earned'}]},
    async unlock(key,options){assert.equal(options.volume,0);calls.push(key);if(key===keys[1]&&fail)throw Error();return true}
  }
  const a=new Achievements(api,book,account,()=>0)
  book.credit(1000,5,'',1,[...keys])
  await a.send()
  assert.deepEqual(calls,[])
  account.player={id:'test'}
  await Promise.all([a.send(),a.send()])
  assert.deepEqual(calls,keys.slice(1))
  fail=false
  await a.send();await a.send()
  assert.deepEqual(calls,[...keys.slice(1),keys[1]])
})
