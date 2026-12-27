import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import {driverFor} from '../src/traffic/drivers'
import type {Fleet} from '../src/fleet'
import {random} from '../src/geo'
import {bestChance,catalogue,categories,colourOf,coffeeSeconds,items,itemOf,perkLabels,perksOf,pocket,rakijaSeconds,refit,setupOf,taxiYellow,treatChance} from '../src/garage/catalogue'
import {stageFor} from '../src/garage/showroom'
import {Refreshments} from '../src/garage/refreshments'
import type {VehicleState} from '../src/physics'
import {stock} from '../src/physics/types'
import {merge} from '../src/taxi/cloud'
import {bakshishFloor,bakshishShare,TaxiShift} from '../src/taxi/dispatch'
import {ShiftBook,nitroCapacity} from '../src/taxi/ledger'
import {subjects} from '../src/taxi/knowhow'
import {litrePrice,tankLitres} from '../src/fuel/tank'
import {Course,Traffic,type Agent} from '../src/traffic'
import {roads} from './roads'

const rich=(cash=100000)=>{
  const b=new ShiftBook()
  b.dinars=b.gross=cash
  return b
}

test('every item has a shelf, a price, a label and one name, and the cheapest is within reach of a first fare',()=>{
  assert.equal(new Set(items.map(i=>i.id)).size,items.length)
  for(const c of categories)assert.ok(catalogue.some(i=>i.category===c.id),c.id)
  for(const i of items){
    assert.ok(i.price>0&&i.price%10===0&&i.about&&i.local,i.id)
    assert.ok(perkLabels(i).every(Boolean)&&perkLabels(i).length,i.id)
    assert.ok(!(i.supply&&i.slot),i.id)
  }
  assert.ok(items.filter(i=>i.category==='cabin').some(i=>i.price<=250&&i.perks?.tips))
  // The lamp is the dearest thing in the shop, apart from the cars.
  assert.equal(items.reduce((a,b)=>b.price>a.price?b:a).id,'beacon')
})

test('nothing fitted leaves the car exactly as it was',()=>{
  const p=perksOf([])
  assert.deepEqual(setupOf(p),{...stock})
  assert.deepEqual([p.tips,p.armour,p.nitro,p.tank,p.cheaper,p.lift],[0,0,0,0,0,0])
  const b=new ShiftBook()
  assert.deepEqual([b.tankSize,b.litre,b.nitroSize],[tankLitres,litrePrice,nitroCapacity])
})

test('parts that share a place replace each other and the old one waits in the garage',()=>{
  const b=rich()
  assert.ok(b.buy('rims-star')&&b.buy('tree')&&b.buy('rims-spin'))
  assert.deepEqual(b.fitted,['tree','rims-spin'])
  assert.ok(b.owns('rims-star')&&!b.canBuy('rims-star')&&!b.buy('rims-star'))
  const cash=b.dinars
  assert.ok(b.fit('rims-star',true)&&!b.fit('rims-star',true))
  assert.deepEqual([b.fitted,b.dinars],[['tree','rims-star'],cash])
  assert.ok(b.fit('rims-star',false))
  assert.deepEqual(b.fitted,['tree'])
  assert.ok(!b.fit('beacon',true),'only what is owned')
  assert.deepEqual(refit(['plates'],'bullbar',true),['bullbar'])
  // Every slot, all at once: tips are good but never certain.
  const all=items.filter(i=>!i.supply).reduce<string[]>((on,i)=>refit(on,i.id,true),[])
  assert.ok(perksOf(all).tips<=bestChance&&perksOf(all).tips>.6)
})

test('the icon and the cross go in beside everything else in the cabin',()=>{
  const b=rich(),cabin=['trees','dice','dog','deodorant','smokes','icon','cross']
  for(const id of cabin)assert.ok(b.buy(id),id)
  assert.deepEqual(b.fitted,cabin)
  assert.ok(b.fit('icon',false)&&b.owns('icon')&&b.fitted.includes('cross'))
})

test('the till takes the price once, and refuses a poor driver, a wreck and a full glovebox',()=>{
  const b=rich(300)
  assert.ok(!b.buy('beacon')&&!b.buy('nothing'))
  assert.ok(b.buy('tree'))
  assert.equal(b.dinars,300-itemOf('tree')!.price)
  b.dinars=b.gross=9999
  for(let i=0;i<pocket;i++)assert.ok(b.buy('coffee'))
  assert.ok(!b.buy('coffee')&&b.stock('coffee')===pocket)
  assert.ok(b.use('coffee')&&b.stock('coffee')===pocket-1&&!b.use('rakija'))
  b.damage=b.capacity
  assert.ok(!b.canBuy('dice'))
})

test('parts and supplies survive a reload but not starting over, and bad saves are cleaned up',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let saved=''
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(_:string,s:string)=>saved=s,getItem:()=>saved}})
  try{
    const b=rich()
    for(const id of ['plin','nitro','rims-mesh','rims-neon','rakija','rakija'])assert.ok(b.buy(id),id)
    b.fuel=55
    b.settle()
    const again=new ShiftBook()
    assert.deepEqual([again.parts,again.fitted.sort(),again.stock('rakija'),again.fuel,again.nitro],[b.parts,b.fitted.sort(),2,55,10])
    again.damage=again.capacity
    again.restart()
    for(const c of [again,new ShiftBook()])
      assert.deepEqual([c.dinars,c.fuel,c.nitro,c.pantry,c.parts,c.fitted,c.totaled],[0,tankLitres,nitroCapacity,{},[],[],false])
    saved=JSON.stringify({...JSON.parse(saved),parts:['rims-star','rims-mesh','hovercraft',7,'rakija'],fitted:['rims-star','rims-mesh','beacon'],pantry:{rakija:-3,coffee:400,rims:2},fuel:55})
    const c=new ShiftBook()
    assert.deepEqual([c.parts,c.fitted,c.pantry],[['rims-star','rims-mesh'],['rims-mesh'],{coffee:pocket}])
    assert.equal(c.fuel,tankLitres,'without the plin tank it cannot hold 55 litres')
    // A save from before the shop opened.
    const {parts,fitted,pantry,...plain}=JSON.parse(saved)
    void parts;void fitted;void pantry
    saved=JSON.stringify({...plain,fuel:20})
    const d=new ShiftBook()
    assert.deepEqual([d.parts,d.fitted,d.pantry,d.fuel],[[],[],{},20])
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})

test('parts lost by starting over do not come back from the account',()=>{
  const b=rich()
  b.buy('plin');b.career=900
  const account=b.snapshot()
  b.writeOff();b.restart()
  const kept=merge({...b.snapshot(),at:account.at+1},account) as Record<string,unknown>
  assert.deepEqual([kept.parts,kept.fitted],[[],[]])
})

test('the third ride saves the shift: starting over brings back what was owned then, and nothing since',()=>{
  const b=new ShiftBook()
  b.credit(1500,5,'dvor',1);b.credit(1500,5,'dvor',2)
  assert.equal(b.checkpoint,undefined)
  b.buy('rims-star');b.buy('coffee')
  b.credit(1000,5,'madera',3)
  const then=[3,2510,['rims-star'],['rims-star'],{coffee:1},'yugo','madera']
  const now=()=>[b.rides,b.dinars,b.parts,b.fitted,b.pantry,b.car,b.lastStop]
  assert.deepEqual(now(),then)
  for(let round=0;round<2;round++){
    b.credit(40000,5,'dvor',4)
    b.buy('plin');b.buy('rims-neon');b.use('coffee');b.swap('octavia')
    b.writeOff();b.restart()
    assert.deepEqual(now(),then)
    assert.deepEqual([b.totaled,b.fuel,b.nitro],[false,tankLitres,nitroCapacity])
  }
  assert.equal(b.career,84000)
  const c=new ShiftBook()
  assert.ok(c.read(b.snapshot())&&c.checkpoint)
  c.checkpoint={...c.checkpoint!,dinars:9e9}
  c.restart()
  assert.deepEqual([c.rides,c.dinars,c.checkpoint],[0,0,undefined],'a broken save starts from nothing')
})

test('every third ride moves the save on, also after starting over from one',()=>{
  const b=new ShiftBook(),ride=(n:number)=>{for(let i=0;i<n;i++)b.credit(1000,5,'stop'+(b.rides+1),b.rides+1)}
  const wreck=()=>{b.writeOff();b.restart();return [b.rides,b.dinars,b.lastStop]}
  ride(3)
  assert.ok(b.justSaved)
  assert.deepEqual(wreck(),[3,3000,'stop3'])
  ride(2)
  assert.ok(!b.justSaved)
  assert.deepEqual(wreck(),[3,3000,'stop3'],'two rides are not enough for a new save')
  // Five rides after a save, and wrecked on the sixth.
  ride(5)
  assert.deepEqual(wreck(),[6,6000,'stop6'])
  // A shift from when only the third ride saved catches up at its next third ride.
  const old=new ShiftBook()
  assert.ok(old.read({...b.snapshot(),rides:50,checkpoint:undefined}))
  old.credit(1000,5,'dvor',51)
  assert.equal(old.checkpoint?.rides,51)
})

test('a life costs 2,000 and saves one wreck with everything on board',()=>{
  const b=rich(4500)
  assert.equal(itemOf('life')!.price,2000)
  assert.ok(b.buy('rims-star')&&b.buy('life')&&!b.canRevive&&!b.revive())
  b.writeOff()
  assert.ok(b.canRevive&&b.revive())
  assert.deepEqual([b.condition,b.dinars,b.fitted,b.lives],[100,1100,['rims-star'],0])
  b.writeOff()
  assert.ok(!b.canRevive&&!b.buy('life'),'too late to buy one')
})

test('plin holds more and costs less, and cannot be taken out again',()=>{
  const b=rich()
  b.fuel=10
  const petrol=b.fuelPrice
  assert.ok(b.buy('plin')&&!b.fit('plin',false))
  assert.deepEqual([b.tankSize,b.litre],[60,7])
  const cash=b.dinars,sold=b.refuel()!
  assert.deepEqual([sold.litres,sold.cost,b.fuel],[50,350,60])
  assert.equal(cash-b.dinars,350)
  assert.ok(350/50<petrol/22/2,'less than half the price a litre')
})

test('the big bottle comes full and is refilled to its own size',()=>{
  const b=rich()
  b.spendNitro(4)
  b.buy('nitro')
  assert.equal(b.nitro,6)
  assert.equal(b.refillPrice,160)
  b.refill()
  assert.equal(b.nitro,10)
})

test('a respray changes only the colour, is paid for once, and taxi yellow is always free',()=>{
  const paints=items.filter(i=>i.category==='paint')
  assert.equal(new Set(paints.map(i=>i.colour)).size,paints.length)
  assert.ok(paints.length>=6&&paints.every(i=>i.slot==='paint'&&/^#[0-9a-f]{6}$/.test(i.colour!)&&i.colour!==taxiYellow))
  const b=rich(2500)
  assert.equal(colourOf(b.fitted),taxiYellow)
  assert.ok(b.buy('tree')&&b.buy('paint-red'))
  const cash=b.dinars,red=itemOf('paint-red')!.colour
  assert.equal(colourOf(b.fitted),red)
  assert.deepEqual(setupOf(b.perks),{...stock})
  assert.ok(b.fit('paint-red',false))
  assert.equal(colourOf(b.fitted),taxiYellow)
  assert.ok(b.fit('paint-red',true)&&!b.buy('paint-red'))
  assert.deepEqual([colourOf(b.fitted),b.dinars],[red,cash])
  assert.ok(b.buy('paint-white'))
  assert.deepEqual([colourOf(b.fitted),b.fitted.includes('paint-red'),b.owns('paint-red')],[itemOf('paint-white')!.colour,false,true])
  b.damage=b.capacity;b.restart()
  assert.equal(colourOf(b.fitted),taxiYellow,'starting over is in the old yellow Yugo')
})

test('Žika refills the nitro for what was used, and it is never kept as a part',()=>{
  const b=rich(500)
  assert.ok(!b.canBuy('nitro-fill')&&!b.buy('nitro-fill'),'a full bottle')
  b.spendNitro(2.5)
  assert.equal(b.priceOf('nitro-fill'),100)
  assert.ok(b.buy('nitro-fill'))
  assert.deepEqual([b.nitro,b.dinars,b.parts,b.fitted,b.pantry],[6,400,[],[],{}])
  b.spendNitro(6)
  assert.equal(b.priceOf('nitro-fill'),itemOf('nitro-fill')!.price,'the listed price is for an empty stock bottle')
  b.dinars=239
  assert.ok(!b.buy('nitro-fill'))
  assert.deepEqual([b.nitro,b.dinars],[0,239])
  assert.equal(b.priceOf('dice'),itemOf('dice')!.price)
})

test('steel plates and the bull bar take the edge off the same crash',()=>{
  const hit=(...parts:string[])=>{
    const b=rich()
    for(const id of parts)b.buy(id)
    b.impact([{x:0,z:0,energy:.6,localX:0,localZ:-1.7}] as never)
    return b.damage
  }
  const bare=hit()
  assert.ok(bare>0)
  assert.ok(Math.abs(hit('plates')-bare/1.25)<=1&&Math.abs(hit('bullbar')-bare/1.5)<=1)
})

test('a drink wears off by itself and tells the running gear at both ends',()=>{
  let told=0
  const f=new Refreshments(()=>told++)
  f.take('rakija');f.take('coffee')
  assert.equal(told,2)
  assert.ok(f.active('rakija')&&f.left('rakija')===1)
  for(let t=0;t<rakijaSeconds+.5;t+=.1)f.update(.1)
  assert.deepEqual([f.active('rakija'),f.active('coffee'),told],[false,true,3])
  for(let t=0;t<coffeeSeconds;t+=.1)f.update(.1)
  assert.deepEqual([f.coffee,told],[0,4])
  f.take('treat')
  assert.equal(f.chance,treatChance)
  f.clear()
  assert.equal(f.chance,0)
})

test('the blue light moves the traffic ahead over again and again, without horns behind',()=>{
  const street=roads.byId.get(478280102)!.segments[1],dt=1/30
  const agent=(id:number)=>{
    const route=new Course(roads,street,.35,false,0,random(id),false,0)
    const a={id,route,driver:driverFor(id,0),type:0,pace:.93,speed:8,target:8,parked:false,x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,
      braking:false,color:'#bbc',vx:0,vz:0,omega:0,stuck:0,crashed:false} as Agent
    route.place(a,0)
    return a
  }
  const moved=(beacon:boolean)=>{
    const a=agent(1),t=new Traffic(roads,{update(){}} as unknown as Fleet,{} as City)
    t.density=0;t.cars=[a]
    const p=a.route!.target(-42),s={x:p.x,y:p.y,z:p.z,speed:12,vx:0,vz:0,heading:a.heading} as VehicleState
    let replies=0
    for(let i=0;i<150;i++){
      if(t.update(dt,s,true,[],{horn:false,flash:false,beacon}))replies++
      assert.equal(beacon?t.honks.length:0,0)
    }
    return replies
  }
  assert.equal(moved(false),0)
  assert.ok(moved(true)>=1)
})

/** The opening ride, driven well enough for `stars`. */
function ride(chance:number,luck:number){
  const t=new TaxiShift(roads,()=>{},()=>undefined,()=>luck)
  let asked=0
  t.charm=()=>{asked++;return chance}
  return {t,asked:()=>asked}
}
test('a big tip is asked for once per ride paid, and only a nicer cab ever gets one',()=>{
  const pay=(chance:number,luck:number,stars=5)=>{
    const {t,asked}=ride(chance,luck),before=t.book.dinars
    t.stars=stars
    ;(t as unknown as {pay():void}).pay()
    assert.equal(asked(),1)
    assert.equal(t.book.dinars-before,t.charge+t.tip)
    return t
  }
  const plain=pay(0,0),lucky=pay(.3,.29),unlucky=pay(.3,.31),rough=pay(.9,0,2)
  assert.deepEqual([plain.bakshish,unlucky.bakshish,rough.bakshish],[0,0,0])
  assert.equal(lucky.bakshish,Math.max(bakshishFloor,10*Math.round(lucky.fare.price*bakshishShare/10)))
  assert.equal(lucky.tip-plain.tip,lucky.bakshish)
})

test('the shop shows the car without the driver, inside and out, except to fit the gloves',()=>{
  for(const i of items){
    const s=stageFor(i.angle,0,.4,false)
    assert.equal(s.vacant,i.id!=='gloves',i.id)
  }
  assert.ok(items.some(i=>i.id==='leopard'&&stageFor(i.angle,0,.4,false).vacant))
})

test('what the driver has learned stays learned, is no part of the car, and is lost with the shift it was bought in',()=>{
  const b=rich()
  assert.deepEqual(b.subjects,[])
  assert.ok(b.buy('know-politics')&&b.buy('know-law')&&!b.buy('know-law')&&!b.fit('know-law',false))
  assert.deepEqual(b.subjects,['politics','law'])
  assert.deepEqual(perksOf(b.fitted),perksOf([]))
  b.swap('octavia')
  assert.deepEqual(b.subjects,['politics','law'])
  const c=new ShiftBook()
  assert.ok(c.read(b.snapshot()))
  assert.deepEqual(c.subjects,['politics','law'])
  c.writeOff();c.restart()
  assert.deepEqual(c.subjects,[])
  assert.equal(items.filter(i=>i.subject).length,subjects.length)
})
