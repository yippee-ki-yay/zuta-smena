import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {test} from 'node:test'
import {roads} from './roads'
import {angle,delta,dist} from '../src/geo'
import type {VehicleState} from '../src/physics'
import {stops,type TaxiStop} from '../src/taxi/stops'
import {inService} from '../src/area'
import {routeBetween} from '../src/navigation'
import {TaxiShift,fareStops,makeFare,shiftStart,approach,selectName} from '../src/taxi/dispatch'
import {flatOut} from '../src/taxi/shortcut'
import {PassengerStory,early,type Signals} from '../src/taxi/stories'
import type {Clip,Voice} from '../src/audio/voices'
import {ShiftBook} from '../src/taxi/ledger'
import lines from '../src/taxi/dialogue.json'
import driving from '../src/taxi/driving-lines.json'
import topics from '../src/taxi/topics.json'
import knowhow from '../src/taxi/knowhow.json'
import places from '../scripts/taxi/stops-voice.json'
import pending from '../src/taxi/pending-voices.json'

function car(p:{x:number,z:number,heading?:number,h?:number},speed=0){
  return {x:p.x,z:p.z,y:roads.land.at(p.x,p.z),heading:p.heading??p.h??0,speed,impacts:[]} as unknown as VehicleState
}
function hit(s:VehicleState,energy:number){
  return {...s,impacts:[{energy,speed:7.3}]} as VehicleState
}
function move(p:TaxiStop,along:number,right=0,speed=0){
  const c=Math.cos(p.heading),s=Math.sin(p.heading)
  return car({...p,x:p.x+along*s+right*c,z:p.z-along*c+right*s},speed)
}
function pass(t:TaxiShift,s:VehicleState,duration:number,signals:Signals={}){
  const n=Math.ceil(20*duration)
  for(let i=0;i<n;i++)t.update(duration/n,s,false,signals)
}
function begin(){
  const spoken:Clip[][]=[]
  const actor:Voice={say:(_,line)=>spoken.push(line),prepare:()=>{},stop:()=>{},mouth:undefined,talking:undefined}
  const t=new TaxiShift(roads,undefined,()=>actor)
  t.first()
  return {spoken,t}
}
function nextRush(t:TaxiShift,s=car(shiftStart)){
  assert.ok(t.offer(s))
  assert.equal(t.fare.urgent,false)
  assert.ok(t.offer(s))
  assert.equal(t.fare.urgent,true)
}
function board(t:TaxiShift,s=car(shiftStart)){
  assert.ok(t.accept(s))
  const stop=car(t.fare.pickup)
  pass(t,stop,.51)
  assert.equal(t.stage,'boarding')
  const sec=t.remaining
  for(let i=0;i<50;i++)t.update(.1,stop,true)
  assert.equal(t.remaining,sec)
  pass(t,stop,3.56)
  assert.equal(t.stage,'riding')
  return stop
}
function finish(t:TaxiShift){
  const s=car(t.fare.drop)
  pass(t,s,.57)
  assert.equal(t.stage,'leaving')
  const cash=t.book.dinars
  pass(t,s,3.7)
  assert.equal(t.stage,'receipt')
  assert.equal(t.book.dinars-cash,t.charge+t.tip)
  return s
}

test('opening offer is Mila waiting at Madera, brake in the correct lane to open the door',()=>{
  const {t}=begin()
  assert.equal(t.stage,'offer')
  assert.equal(t.fare.name,'Mila')
  assert.equal(t.fare.pickup.id,'madera')
  assert.equal(t.fare.drop.id,'skupstina')
  assert.ok(dist(t.fare.pickup,shiftStart)<28)
  t.accept(car(shiftStart))
  const p=t.fare.pickup
  pass(t,move(p,0,0,3),.66)
  assert.equal(t.stopText,'Brake to a stop')
  pass(t,move(p,-2,-4),.8)
  assert.equal(t.stopText,'Pull right')
  pass(t,move(p,8),.8)
  assert.equal(t.stopText,'Zone behind you')
  pass(t,{...car(p),y:car(p).y+5},.8)
  assert.equal(t.pickup,true)
  pass(t,move(p,-.5),.5)
  assert.equal(t.locked,true)
})
test('a clean opening fare pays 590 including a discrete honk after the request',()=>{
  const {t,spoken}=begin()
  const start=board(t)
  assert.equal(t.remaining,64)
  assert.deepEqual(spoken,[['intro']])
  pass(t,{...start,speed:6},7.5,{horn:true})
  assert.equal(t.story.active,true)
  assert.equal(t.story.bonus,0)
  pass(t,start,.25,{horn:false})
  pass(t,start,.1,{horn:true})
  assert.equal(t.story.bonus,60)
  const s=finish(t)
  assert.deepEqual(spoken,[['intro'],['hello'],['smile'],['thanks']])
  assert.equal(t.book.dinars,590)
  assert.equal(t.book.rides,1)
  assert.equal(t.resumeStop?.id,'skupstina')
  pass(t,s,9)
  assert.equal(t.book.dinars,590)
  assert.equal(t.stage,'offer')
  assert.equal(t.fare.pickup.id,'dvor')
})
test('hitting a pedestrian with a rider aboard loses the whole tip, for that ride only',()=>{
  const {t}=begin()
  assert.equal(t.dropTip(),false)
  const start=board(t)
  pass(t,{...start,speed:6},7.5,{horn:true})
  pass(t,start,.25,{horn:false})
  pass(t,start,.1,{horn:true})
  assert.equal(t.story.bonus,60)
  assert.equal(t.dropTip(),true)
  assert.equal(t.dropTip(),false)
  const stop=finish(t)
  assert.equal(t.tip,0)
  assert.equal(t.book.dinars,t.charge)
  pass(t,stop,9)
  board(t,stop)
  assert.equal(t.tipless,false)
})
test('a clean overtake pays once at drop-off, and a cancellation banks nothing',()=>{
  for(const cancel of [false,true]){
    const {t}=begin()
    board(t)
    const cab={x:0,y:100,z:0,heading:0,speed:15,boost:.8,impacts:[]}
    const other={type:9,id:54,x:2.65,y:100,z:-14,heading:0,speed:9,crashed:false,parked:false}
    for(let j=0;j<45;j++){
      other.z+=.6
      t.passes.update(.1,cab,[other])
    }
    assert.equal(t.book.dinars,0)
    assert.equal(t.passes.tips,40)
    if(cancel){
      t.cancel()
      assert.equal(t.book.dinars,0)
      assert.equal(t.book.rides,0)
    }else{
      const stop=finish(t)
      assert.equal(t.book.dinars,570)
      pass(t,stop,9)
      assert.equal(t.book.dinars,570)
    }
  }
})
test('the second passenger cannot skip the keys, the clock only extends once and is held at the window',()=>{
  const {t,spoken}=begin()
  board(t);const after=finish(t)
  t.offer(after)
  const before=t.fare.price,seconds=t.fare.duration
  const s=board(t,after)
  assert.equal(t.via,undefined)
  assert.equal(t.target?.id,'republika')
  pass(t,s,10.1)
  assert.equal(t.target?.id,'skadarlija')
  assert.ok(t.fare.price>before+150)
  assert.ok(t.budget>=seconds+15)
  assert.deepEqual(spoken.at(-1),['keys','to-skadarlija'])
  pass(t,car(t.fare.drop),1.2)
  assert.equal(t.book.rides,1)
  assert.equal(t.keys,true)
  const keyStop=car(t.target!)
  pass(t,{...keyStop,speed:7},.8)
  assert.equal(t.locked,false)
  pass(t,keyStop,.5)
  assert.equal(t.collecting,true)
  const clock=t.remaining
  pass(t,keyStop,4.3,{collecting:true})
  assert.equal(t.remaining,clock)
  assert.equal(t.collecting,true)
  pass(t,keyStop,.1)
  assert.equal(t.locked,false)
  assert.deepEqual(spoken.at(-1),['now','to-republika'])
  assert.equal(t.exchange,undefined)
  assert.equal(t.target?.id,'republika')
  finish(t)
  assert.equal(t.book.rides,2)
  assert.equal(t.charge,t.fare.detour?.price)
})
test('the same second fare resumes after reload, and cancelling and retrying cannot stack the adjustment',()=>{
  const {t}=begin()
  board(t);const s=finish(t)
  const b=begin().t
  b.book=t.book
  b.resume(s)
  const pickup=board(b,s)
  pass(b,pickup,11)
  const amount=b.fare.price
  b.cancel()
  assert.equal(b.book.rides,1)
  b.stage='offer'
  board(b,pickup)
  pass(b,pickup,11)
  assert.equal(amount,b.fare.price)
  assert.equal(b.fare.drop.id,'republika')
})
test('after a skipped offer and a reload, the next offer is not the rider just dropped',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let saved=''
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(_:string,s:string)=>saved=s,getItem:()=>saved}})
    const {t}=begin()
    board(t);let s=finish(t)
    assert.ok(t.offer(s))
    const skipped=t.fare.id
    assert.ok(t.offer(s))
    assert.equal(t.fare.id,skipped+1)
    const q=board(t,s)
    pass(t,q,11)
    if(t.via)pass(t,car(t.via),3)
    s=finish(t)
    assert.deepEqual([t.book.rides,t.book.lastFare],[2,3])
    // A reload reads the shift back from storage.
    const b=new TaxiShift(roads)
    assert.deepEqual(b.book,t.book)
    b.resume(s)
    assert.equal(b.stage,'offer')
    assert.equal(b.fare.id,4)
    assert.notEqual(b.fare.name,t.fare.name)
    // Without a reload the same offer comes next.
    assert.ok(t.offer(s))
    assert.deepEqual([t.fare.id,t.fare.name],[b.fare.id,b.fare.name])
    // A save from before the number was kept still loads, counting from the rides.
    const values=JSON.parse(saved)
    delete values.lastFare
    saved=JSON.stringify(values)
    const c=new TaxiShift(roads)
    assert.deepEqual([c.book.rides,c.book.dinars,c.book.lastFare],[2,t.book.dinars,0])
    c.resume(s)
    assert.equal(c.fare.id,3)
    // A new shift starts the count again.
    b.restart(s)
    assert.equal(b.book.lastFare,0)
    assert.equal(JSON.parse(saved).lastFare,0)
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
test('standard rides keep going after zero and a clean drive can make up the lost fare',()=>{
  const {t}=begin()
  assert.equal(t.timeLabel,'Target 1:04')
  const s=board(t)
  pass(t,s,t.budget)
  assert.equal(t.lateFee,0)
  pass(t,s,t.budget/8)
  const first=t.lateFee
  pass(t,s,t.budget/8-.4)
  pass(t,car(t.fare.drop),.2) // Halfway through the final stop.
  assert.ok(first>0&&first<t.lateFee)
  assert.equal(t.timeLabel,'Late −56 RSD')
  assert.equal(t.target,t.fare.drop)
  assert.equal(t.walkout,false)
  finish(t)
  assert.deepEqual([t.charge,t.drivingTip,t.tip],[394,80,80])
  assert.deepEqual([t.book.rides,t.book.missed,t.book.dinars,t.stars],[1,0,474,5])
})
test('the late deduction stops at 50%, with a smaller driving tip for four stars and none for three',()=>{
  for(const knocks of [1,2]){
    const {t}=begin()
    const s=board(t)
    pass(t,s,t.budget*3)
    for(let i=0;i<knocks;i++){
      t.update(.05,hit(s,.01))
      pass(t,s,1.1)
    }
    finish(t)
    assert.deepEqual([t.charge,t.stars,t.tip],[225,5-knocks,knocks===1?40:0])
  }
})
test('braking and steering preserve the displayed tip, rating and payout at any frame rate',()=>{
  for(const hz of [20,60]){
    const {t}=begin()
    const s={...board(t),speed:12}
    for(const motion of [{longitudinalG:-.9},{lateralG:.9},{longitudinalG:-.9,lateralG:-.9}]){
      const moving={...s,...motion}
      for(let i=0;i<6*hz;i++){
        t.update(1/hz,moving)
        assert.equal(t.projectedDrivingTip,80)
        assert.equal(t.stars,5)
      }
    }
    finish(t)
    assert.deepEqual([t.stars,t.drivingTip,t.tip,t.book.dinars,t.standing],[5,80,80,530,3])
  }
})
test('only the collision costs a star when braking hard before and after impact',()=>{
  const {t}=begin()
  const s={...board(t),speed:12,longitudinalG:-.9}
  pass(t,s,1)
  t.update(.05,hit(s,.01))
  assert.equal(t.projectedDrivingTip,40)
  pass(t,s,5)
  const stop=finish(t)
  assert.deepEqual([t.stars,t.drivingTip,t.tip,t.standing],[4,40,40,2])
  assert.ok(t.offer(stop))
  board(t,stop)
  assert.equal(t.stars,5)
  assert.equal(t.projectedDrivingTip,10*Math.round(t.fare.price*.18/10))
})
test('passengers praise actual distance and react to sustained braking or cornering, never to idling',()=>{
  for(const cue of ['smooth','brake','corner']){
    const spoken:Clip[]=[]
    const actor:Voice={say:(_,clips)=>spoken.push(...clips),prepare:()=>{},stop:()=>{},mouth:undefined,talking:undefined}
    const t=new TaxiShift(roads,undefined,()=>actor,()=>.01)
    t.first()
    const s=board(t)
    pass(t,s,14)
    pass(t,s,1,{horn:true})
    pass(t,s,5)
    assert.ok(!spoken.some(line=>line in driving))
    const motion={...s,speed:14,longitudinalG:cue==='brake'?-.85:0,lateralG:cue==='corner'?.85:0}
    pass(t,motion,cue==='smooth'?10:1)
    const heard=spoken.filter(line=>line in driving)
    assert.equal(heard.length,1)
    assert.ok(heard[0].startsWith('f-'+cue+'-'))
    assert.equal(t.message,driving[heard[0] as keyof typeof driving][0])
  }
})
test('no hurry riders pay the full fare and tip without a countdown or warning',()=>{
  const cues:string[]=[]
  const t=new TaxiShift(roads,cue=>cues.push(cue))
  const start=car(shiftStart)
  t.first()
  for(let i=2;i<=6;i++)assert.ok(t.offer(start))
  assert.equal(t.timeLabel,'No hurry')
  const s=board(t)
  pass(t,s,t.budget*3)
  assert.equal(t.timeLabel,'No hurry')
  assert.ok(!cues.includes('time')&&!cues.includes('fail'))
  finish(t)
  assert.equal(t.charge,t.fare.price)
  assert.equal(t.drivingTip,10*Math.round(t.fare.price*.18/10))
  assert.equal(t.book.missed,0)
})
test('cancelling an overdue standard ride still allows a retry',()=>{
  const {t}=begin()
  assert.ok(t.offer(car(shiftStart)))
  const s=board(t)
  pass(t,s,t.budget+2)
  t.cancel()
  assert.deepEqual([t.prompt,t.deserted,t.book.gross],['Try again',false,0])
})
test('missed pickup, expired rush timer and manual cancellation do not award cash',()=>{
  const {t}=begin()
  t.accept(car(shiftStart))
  pass(t,car(shiftStart),67)
  assert.equal(t.reason,'Pickup timed out')
  t.first()
  nextRush(t)
  const s=board(t)
  pass(t,s,t.budget+1)
  // The rider speaks up first, then gets out of the standing car.
  assert.equal(t.stage,'riding')
  assert.equal(t.walkout,true)
  pass(t,s,2)
  assert.equal(t.stage,'leaving')
  pass(t,s,3.7)
  assert.equal(t.stage,'missed')
  assert.equal(t.reason,'Time ran out')
  t.first();board(t);t.cancel()
  assert.equal(t.book.missed,3)
  assert.equal(t.book.gross,0)
})
test('damage persists between fares and through a return to the road. Paid repairs, wreck and restart preserve lifetime records',()=>{
  const {t}=begin()
  const p=board(t)
  t.update(.05,hit(p,.16))
  const damage=t.book.damage
  assert.ok(damage>0)
  assert.equal(t.stars,4)
  assert.equal(t.book.repair(),false)
  t.relocated(p)
  assert.equal(t.book.damage,damage)
  const s=finish(t)
  const gross=t.book.gross,price=t.book.repairPrice
  assert.equal(t.book.repair(),true)
  assert.equal(t.book.dinars,gross-price)
  assert.equal(t.book.condition,100)
  // A 4,000 point body survives three of the hardest hits. The fourth ends the shift.
  const blow=Math.round((.95-.014)*1150)
  for(let n=1;n<=3;n++){
    t.update(.05,hit(s,.95))
    assert.equal(t.wrecked,false)
    assert.equal(t.book.health,4000-n*blow)
  }
  t.update(.05,hit(s,.95))
  assert.equal(t.wrecked,true)
  pass(t,s,11)
  assert.equal(t.wrecked,true)
  assert.equal(t.book.condition,0)
  assert.equal(t.book.repair(),false)
  t.restart(car(shiftStart))
  assert.equal(t.book.best,gross)
  assert.equal(t.book.career,gross)
  assert.equal(t.book.dinars,0)
  assert.equal(t.book.lastStop,'')
  assert.equal(t.book.condition,100)
  assert.equal(t.fare.name,'Mila')
})
test('water ends the shift at once, even for an undamaged Yugo with a rider aboard',()=>{
  const {t}=begin()
  board(t)
  assert.equal(t.book.condition,100)
  t.drown()
  assert.deepEqual([t.wrecked,t.active,t.target,t.book.condition,t.book.canRepair],[true,false,undefined,0,false])
  t.restart(car(shiftStart))
  assert.deepEqual([t.wrecked,t.book.condition,t.fare.name],[false,100,'Mila'])
})
test('a life carries on the ride that the wreck broke off, and is spent',()=>{
  const {t}=begin()
  const p=board(t),b=t.book
  pass(t,p,3)
  t.update(.05,hit(p,.16))
  b.dinars=b.gross=2500
  assert.ok(b.buy('life'))
  const before=[t.fare.id,t.remaining,t.budget,t.stars,t.elapsed,t.story.name,b.dinars]
  t.drown()
  assert.deepEqual([t.wrecked,b.canRevive,b.lives],[true,true,1])
  const s=car(shiftStart)
  t.relocated(s)
  assert.ok(t.revive(s))
  assert.deepEqual([t.fare.id,t.remaining,t.budget,t.stars,t.elapsed,t.story.name,b.dinars],before)
  assert.deepEqual([t.stage,b.condition,b.dents.length,b.lives,t.target?.id],['riding',100,0,0,t.fare.drop.id])
  finish(t)
  assert.equal(b.rides,1)
  t.drown()
  assert.ok(!t.revive(s)&&t.wrecked,'one life, one wreck')
})
test('a life picks up from any stage: a rider getting in calls again, one who gave up is gone',()=>{
  const s=car(shiftStart)
  const wreck=(t:TaxiShift)=>{t.book.pantry={life:1};t.drown();assert.ok(t.revive(s))}
  const a=begin().t
  wreck(a)
  assert.equal(a.stage,'offer')
  a.accept(s)
  pass(a,car(a.fare.pickup),.51)
  assert.equal(a.stage,'boarding')
  const id=a.fare.id
  wreck(a)
  assert.deepEqual([a.stage,a.fare.id],['pickup',id])
  const b=begin().t
  nextRush(b)
  const p=board(b)
  pass(b,p,b.budget+.5)
  assert.ok(b.walkout)
  wreck(b)
  assert.deepEqual([b.stage,b.walkout,b.book.missed],['offer',false,1])
})
test('starting over after the third ride goes back to the save, at its last stop',()=>{
  const {t}=begin()
  for(let i=1;i<=3;i++)t.book.credit(500,5,i<3?'dvor':'madera',i)
  t.book.credit(500,5,'skupstina',4)
  t.drown()
  const stop=t.savedStop!
  assert.equal(stop.id,'madera')
  t.restart(car(stop))
  assert.deepEqual([t.stage,t.book.rides,t.book.dinars,t.fare.intro],['offer',3,1500,false])
})
test('ledger survives denied storage access, old saves and malformed data',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let saved=''
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(_:string,s:string)=>saved=s,getItem:()=>saved}})
    const a=new ShiftBook()
    a.credit(400,4,'dvor');a.impact([{energy:.08}])
    assert.deepEqual(new ShiftBook(),a)
    const values=JSON.parse(saved)
    delete values.lastStop
    saved=JSON.stringify(values)
    assert.equal(new ShiftBook().dinars,400)
    saved=JSON.stringify({...values,damage:4001})
    assert.equal(new ShiftBook().damage,0)
    Object.defineProperty(globalThis,'localStorage',{get:()=>{throw Error('denied')}})
    const b=new ShiftBook();b.credit(490,5)
    assert.equal(b.dinars,490)
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
test('all stops have a script and all released destination lines have all four passenger recordings',()=>{
  assert.deepEqual([...Object.keys(places),...Object.keys(pending)].sort(),stops.map(s=>s.id).sort())
  assert.ok(Object.keys(places).length>=112)
  for(const line of [...Object.keys(lines),...Object.keys(places).map(id=>'to-'+id)]){
    const owner=Object.entries(topics).find(([,talks])=>talks.some(t=>t[0]===line))?.[0]
      ??Object.values(knowhow).flatMap(s=>Object.entries(s)).find(([,talk])=>talk[0]===line)?.[0]
    for(const voice of line.startsWith('d-')?['']:owner?[owner+'-']:['m-','m2-','f-','f2-'])assert.ok(statSync('public/audio/dialogue/'+voice+line+'.mp3').size>2000,voice+line)
  }
})
test('the new stops are available for free driving only',()=>{
  assert.deepEqual(fareStops.map(p=>p.id).sort(),Object.keys(places).sort())
  const {t}=begin()
  const pickup=stops.find(p=>p.id==='cvetko')!,drop=stops.find(p=>p.id==='kaludjerica')!
  assert.ok(routeBetween(roads,car(pickup),{...drop,detail:drop.street}))
  assert.equal(t.offer(car(pickup)),false)
  assert.ok(t.outside)
  for(const p of stops)if(!fareStops.includes(p)){
    assert.equal(makeFare(roads,car(p),3),undefined,p.id)
    assert.equal(approach(roads,car(shiftStart),p),null,p.id)
  }
})
test('thirty successive jobs have routable stops with distinct destinations and working payment',()=>{
  const {t}=begin()
  let s=car(shiftStart),rush=0,relaxed=0
  for(let i=1;i<=30;i++){
    if(i>1)assert.ok(t.offer(s))
    for(const stop of [t.fare.pickup,t.fare.via,t.fare.drop])if(stop)assert.ok(fareStops.includes(stop),stop.id)
    if(t.fare.urgent)rush++
    if(t.fare.relaxed)relaxed++
    assert.ok(!(t.fare.urgent&&t.fare.relaxed))
    assert.notEqual(t.fare.pickup.id,t.fare.drop.id)
    const q=board(t,s)
    assert.equal(t.story.name==='deadline',t.fare.urgent)
    assert.ok(t.rides.route?.destination.fare)
    assert.ok(t.rides.route.points.every(p=>inService(p.x,p.z)))
    pass(t,q,11)
    if(t.via){
      const v=car(t.via)
      pass(t,v,3)
      assert.equal(t.via,undefined)
    }
    s=finish(t)
    assert.equal(t.book.rides,i)
  }
  assert.deepEqual([rush,relaxed],[3,3])
  assert.ok(t.book.dinars>=15000)
})
test('rush, wedding cake and radio requests reward actual player choices',()=>{
  const s=car(shiftStart),story=new PassengerStory()
  story.start(3,100,false,false,()=>{})
  story.update(8,s,{},false,50)
  assert.equal(story.name,'deadline')
  story.arrive()
  assert.ok(story.bonus>0)
  story.start(4,110,false,false,()=>{})
  story.update(9,s,{},false,55)
  story.update(3.5,{...s,speed:14},{},false,90)
  assert.equal(story.bonus,0)
  assert.equal(story.active,false)
  story.start(5,120,true,true,()=>{})
  story.update(33,s,{radio:true},false,80)
  story.update(1,s,{radio:false},false,81)
  assert.ok(story.bonus>0)
})
test('a bump on the way to the pickup does not excuse a crash with the rider aboard',()=>{
  const {t}=begin()
  const s=car(shiftStart)
  assert.ok(t.accept(s))
  pass(t,s,20)
  t.update(.05,hit(s,.05))
  assert.equal(t.stars,4)
  const stop=car(t.fare.pickup)
  pass(t,stop,.51)
  pass(t,stop,3.56)
  assert.equal(t.stage,'riding')
  pass(t,stop,2)
  t.update(.05,hit(stop,.05))
  assert.equal(t.stars,3)
  // One crash costs one star, however many frames the contact lasts.
  t.update(.05,hit(stop,.05))
  assert.equal(t.stars,3)
})
test('riders in a row have different names, and all twenty-four take a turn',()=>{
  const riders=Array.from({length:72},(_,i)=>selectName(i+2))
  assert.equal(riders[0].name,'Dušan')
  riders.forEach((rider,i)=>{
    assert.equal(rider.female,(i+2)%4<2)
    if(i)assert.notEqual(rider.name,riders[i-1].name)
  })
  for(let i=0;i+24<=riders.length;i++){
    assert.equal(new Set(riders.slice(i,i+24).map(r=>r.name)).size,24)
  }
})
test('a rush rider who adds a stop can still arrive early on the longer trip',()=>{
  const {t}=begin()
  let s=car(shiftStart)
  for(let i=1;i<=12;i++){
    if(i>1)assert.ok(t.offer(s))
    const q=board(t,s)
    pass(t,q,11)
    if(t.via)pass(t,car(t.via),3)
    s=finish(t)
  }
  assert.ok(t.offer(s))
  const {original,detour,via}=t.fare
  assert.ok(t.fare.urgent&&via&&original&&detour,'fare 13 should be a rush fare with a detour on this map')
  const q=board(t,s)
  pass(t,q,11)
  assert.equal(t.budget,detour.duration)
  pass(t,car(via),3)
  assert.equal(t.via,undefined)
  // Later than "early" for the direct trip, with time in hand on the real one.
  const now=original.duration*early+8
  assert.ok(now<detour.duration*early)
  pass(t,car(via),now-14)
  assert.equal(t.story.name,'deadline')
  assert.equal(t.story.active,true)
  assert.ok(Math.abs(t.story.timeLeft-(detour.duration*early-now))<2)
  finish(t)
  assert.equal(t.story.bonus,150)
  assert.ok(t.tip>=150)
})
test('the taxi is free between fares, idle and after a missed pickup, and hired once a fare is accepted',()=>{
  const t=new TaxiShift(roads)
  assert.equal(t.free,true)
  t.offer(car(shiftStart))
  assert.equal(t.free,true)
  t.accept(car(shiftStart))
  assert.equal(t.stage,'pickup')
  assert.equal(t.free,false)
  for(const stage of ['boarding','riding','leaving','wrecked'] as const){
    t.stage=stage
    assert.equal(t.free,false,stage)
  }
  for(const stage of ['receipt','missed','off','offer'] as const){
    t.stage=stage
    assert.equal(t.free,true,stage)
  }
})
test('a stop added after the rider asked to be early extends the same countdown',()=>{
  const s=car(shiftStart),story=new PassengerStory()
  story.start(13,100,false,true,()=>{})
  story.update(27,s,{},false,50)
  assert.ok(Math.abs(story.timeLeft-(100*early-27))<1e-9)
  story.extend(50)
  assert.ok(Math.abs(story.timeLeft-(150*early-27))<1e-9)
  story.update(60,s,{},false,80)
  assert.equal(story.active,true)
  story.arrive()
  assert.equal(story.bonus,150)
})
test('offers are available at every taxi stop in the service area',()=>{
  for(const p of fareStops){
    const job=makeFare(roads,car(p),3,p,3)
    assert.ok(job,p.id)
    assert.ok(job.duration>0&&job.price>0&&job.distance>229)
    assert.notEqual(job.pickup.id,p.id)
  }
})
test('the first two routes follow the curb lane without a mid-block or dead-end U-turn',()=>{
  for(const [a,b] of [['madera','skupstina'],['skupstina','dvor'],['dvor','republika'],['dvor','skadarlija'],['skadarlija','republika']]){
    const origin=stops.find(q=>q.id===a)!,dest=stops.find(q=>q.id===b)!
    const path=approach(roads,car(origin),dest)
    assert.ok(path)
    let h=origin.heading
    for(const leg of path.legs){
      const bend=Math.abs(delta(h,angle(leg)))
      assert.ok(bend<2.04,a+' to '+b+' turn on '+leg.seg.road.name+' '+(bend*180/Math.PI).toFixed(1))
      h=angle(leg)
    }
    assert.ok(Math.abs(delta(h,dest.heading))<.1)
  }
})

test('a pickup across the median keeps turn instructions through Terazije on screen',()=>{
  const {t}=begin()
  board(t)
  const s=finish(t)
  t.offer(s)
  t.accept(s)
  const median=car({x:302,z:-214,heading:-.975})
  pass(t,median,.55)
  assert.equal(t.fare.pickup.id,'dvor')
  assert.ok(t.distance<40)
  assert.ok(t.approachDistance>500)
  assert.ok((t.line?.length??0)>10)
  const stop=move(t.fare.pickup,-4)
  pass(t,stop,.16)
  assert.ok(t.approachDistance<6)
  assert.equal(t.line?.length,1)
})

test('a waiting voice never prints ahead of playback or holds a caption indefinitely',()=>{
  let playing=false,start:((index:number,duration:number)=>void)|undefined
  const actor:Voice={
    say:(_,clips,urgent,onStart)=>{playing=true;start=onStart},
    get talking(){return playing},mouth:undefined,prepare:()=>{},stop:()=>{playing=false}
  }
  const t=new TaxiShift(roads,undefined,()=>actor)
  t.first()
  const s=board(t)
  pass(t,s,2)
  assert.equal(t.messageFor,0)
  assert.equal(t.message,'')
  start!(0,2)
  assert.equal(t.message,lines.intro[0])
  assert.ok(t.messageFor>0)
  pass(t,s,5)
  assert.equal(t.messageFor,0)
})

test('conversation captions follow the speaker and wait until a favour is settled',()=>{
  const spoken:Clip[][]=[]
  const actor:Voice={say:(_,line)=>spoken.push(line),prepare:()=>{},stop:()=>{},mouth:undefined,talking:undefined}
  const t=new TaxiShift(roads,undefined,()=>actor,()=>.01)
  t.first();board(t)
  // With time to chat. A rider running late talks about that instead.
  t.remaining=t.budget=100
  const p=t.fare.pickup
  pass(t,car(p),14)
  assert.equal(spoken.at(-1)![0],'hello')
  pass(t,car(p),2,{horn:true})
  assert.equal(spoken.at(-1)![0],'smile')
  const before=spoken.length
  for(let i=0;i<900&&spoken.length===before;i++)t.update(.05,car(p))
  assert.deepEqual(spoken.at(-1),['horoscope','d-horoscope'])
  assert.equal(t.message,lines.horoscope[0]);assert.equal(t.driverSpeaking,false);assert.equal(t.passenger!.talking,true)
  pass(t,car(p),1.6+lines.horoscope[1].length/13)
  assert.equal(t.message,lines['d-horoscope'][0]);assert.equal(t.driverSpeaking,true);assert.equal(t.passenger!.talking,false)
  const stars=t.stars
  t.update(.05,{...car(p),impacts:[{speed:4,energy:.01}]} as unknown as VehicleState)
  assert.equal(t.stars,stars-1)
  assert.equal(spoken.at(-1)![0],'watch')
})

test('a rush rider whose time runs out gets out where the taxi stops, without paying, and only once',()=>{
  const {t,spoken}=begin()
  board(t);const after=finish(t),cash=t.book.dinars
  nextRush(t,after)
  const s=board(t,after),name=t.fare.name
  const moving={...s,x:s.x+40,speed:14} as VehicleState,standing=t.book.reputation
  pass(t,moving,11)
  assert.ok(t.via)
  pass(t,moving,t.remaining+.2)
  assert.equal(t.walkout,true)
  assert.deepEqual(spoken.at(-1),['pension'])
  assert.equal(t.book.missed,1)
  assert.ok(t.book.reputation<standing||!standing)
  assert.deepEqual([t.target,t.via,t.keys,t.line,t.locked],[undefined,undefined,false,undefined,false])
  // They stay in their seat until the car has stopped, and the ride cannot be cancelled on top.
  pass(t,moving,5)
  t.cancel()
  assert.equal(t.stage,'riding')
  assert.equal(t.passenger?.stage,'riding')
  const here={...moving,x:moving.x+30,speed:0} as VehicleState
  pass(t,here,.1)
  assert.equal(t.stage,'leaving')
  assert.deepEqual([t.passenger?.x,t.passenger?.z],[here.x,here.z])
  pass(t,here,3.7)
  assert.equal(t.stage,'missed')
  assert.equal(t.passenger,undefined)
  assert.deepEqual([t.book.missed,t.book.dinars,t.book.rides],[1,cash,1])
  // That rider is gone. The next call is somebody else.
  assert.equal(t.deserted,true)
  assert.equal(t.prompt,'Next fare')
  assert.ok(t.offer(here))
  assert.equal(t.fare.urgent,false)
  assert.notEqual(t.fare.name,name)
  assert.deepEqual([t.walkout,t.deserted],[false,false])
  t.accept(here);t.cancel()
  assert.equal(t.prompt,'Try again')
})
test('ride targets are brisk and the stock Yugo can always make them',()=>{
  let s=car(shiftStart),last:TaxiStop|undefined
  for(let id=2;id<32;id++){
    const job=makeFare(roads,s,id,last,id)!
    for(const leg of [job,job.detour]){
      if(!leg)continue
      const pace=leg.distance/leg.duration*3.6
      // The riders with a story set a pace of their own.
      assert.ok(pace>(job.cast?12:34)&&pace<110,job.drop.id+' at '+pace.toFixed(1)+' km/h')
      const ends=leg===job.detour?[job.pickup,job.via!,job.drop]:[job.pickup,job.drop]
      const least=ends.slice(1).reduce((n,p,i)=>n+flatOut(roads,ends[i],p)!,0)
      assert.ok(leg.duration>=least,job.drop.id+' needs '+least.toFixed(0)+' s')
    }
    last=job.drop;s=car(last)
  }
})
test('leaving the taxi zone takes the offer off the phone and coming back returns it',()=>{
  const {t}=begin(),s=car(shiftStart)
  const borca=roads.place(-237,-7482)!,abroad={...s,x:borca.x,y:borca.y,z:borca.z,heading:borca.heading}
  assert.equal(t.stage,'offer')
  const {id}=t.fare
  t.update(.1,abroad)
  assert.equal(t.stage,'off');assert.ok(t.outside)
  assert.equal(t.offer(abroad),false)
  assert.equal(t.stage,'off')
  t.resume(abroad)
  assert.equal(t.stage,'off')
  t.update(.1,s)
  assert.equal(t.stage,'offer');assert.ok(!t.outside)
  const b=begin()
  b.t.update(.1,abroad);b.t.update(.1,s)
  assert.equal(b.t.fare.id,id)
  // A driver who asked for free driving is left alone on the way back.
  b.t.update(.1,abroad);b.t.off();b.t.update(.1,s)
  assert.equal(b.t.stage,'off')
})
test('a rider aboard can be driven across the old map',()=>{
  const {t}=begin()
  board(t)
  const borca=roads.place(-237,-7482)!
  t.update(.1,{...car(t.fare.drop),x:borca.x,y:borca.y,z:borca.z,heading:borca.heading})
  assert.equal(t.stage,'riding')
  assert.ok(approach(roads,{...borca},t.fare.drop))
})
