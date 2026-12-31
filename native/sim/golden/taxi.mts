// Writes data/taxi.json, the tables of the taxi game, and taxi.json.gz: the
// books, matches, calls and whole shifts of the web game. tests/taxi.rs plays
// them again in the Rust port.
//   node --import tsx native/sim/golden/taxi.mts [output file]
// from the root of the repository.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {dist,Heights,random,Roads} from '../../../src/geo'
import {decodeHeightfield} from '../../../src/heightfield'
import {grid} from '../../../src/area'
import {items,cars,perkLabels,perksOf,setupOf} from '../../../src/garage/catalogue'
import {leagues} from '../../../src/betting/clubs'
import {drawRound,marks} from '../../../src/betting/match'
import {resultOf,stakes,totalOdds} from '../../../src/betting/slip'
import {roles} from '../../../src/taxi/cast'
import {chats,own,remarks,tales} from '../../../src/taxi/banter'
import {stops} from '../../../src/taxi/stops'
import {CleanPass} from '../../../src/taxi/clean-pass'
import {flatOut} from '../../../src/taxi/shortcut'
import {TaxiShift,makeFare,shiftStart} from '../../../src/taxi/dispatch'
import {ShiftBook} from '../../../src/taxi/ledger'
import {TestBook} from '../../../src/taxi/test-drive'
import {tiers} from '../../../src/taxi/reputation'
import {PumpSale} from '../../../src/fuel/sale'
import {season} from '../../../src/winter/season'
import {reading,type Clip,type Line,type Voice} from '../../../src/audio/voices'
import knowhow from '../../../src/taxi/knowhow.json'
import driving from '../../../src/taxi/driving-lines.json'

// ---- Tables ----
const react=[...new Set(Object.values(knowhow).flatMap(s=>[s.f[0],s.f2[0],s.m[0],s.m2[0],...s.tales]))]
const shelf=(i:any)=>({...i,labels:perkLabels(i)})
writeFileSync(fileURLToPath(new URL('../data/taxi.json',import.meta.url)),JSON.stringify({
  stops:stops.map(s=>({...s,line:'to-'+s.id})),items:items.map(shelf),cars:cars.map(shelf),leagues,
  roles:Object.entries(roles).map(([id,r])=>({id,...r})),chats,own,tales,remarks,react,driving:Object.keys(driving)
},null,1)+'\n')

const gz=(file:string)=>gunzipSync(readFileSync('public/'+file)),raw=(name:string)=>JSON.parse(gz(name+'.bg').toString())
const cells=((grid.east-grid.west)/16+1)*((grid.south-grid.north)/16+1)
const roads=new Roads(new Heights(decodeHeightfield(new Uint8Array(gz('map/terrain.bin')),cells),raw('map/levels')),raw('map/roads'),raw('map/outline'),raw('map/turns'))
const rng=random(30101),pick=<T>(a:readonly T[])=>a[Math.floor(rng()*a.length)],mm=(v:number)=>Math.round(v*1e3)/1e3
const at=(p:any)=>({x:p.x,y:mm(roads.land.at(p.x,p.z)),z:p.z,heading:p.heading})

// ---- What parts add up to ----
const fits=Array.from({length:80},()=>{
  const fitted=[...new Set(Array.from({length:Math.floor(rng()*7)},()=>pick(items.filter(i=>!i.supply&&!i.refill)).id))],car=pick(cars).car,r=rng()<.5,c=rng()<.5
  const p=perksOf(fitted,car);return [fitted,car,r,c,[p.tips,p.lift,p.armour,p.nitro,p.tank,p.cheaper,p.fare],Object.values(setupOf(p,r,c)).map(Number)]
})
// ---- Betting ----
const rounds=Array.from({length:60},(_,i)=>{
  const seed=1+Math.floor(rng()*4294967294),luck=1+Math.floor(rng()*4294967294),round=drawRound(seed),picks=round.map(()=>rng()<.6?pick(marks):null)
  if(!picks.some(Boolean))picks[0]='X'
  const stake=pick(stakes),odds=totalOdds(round,picks),slip={round:seed,luck,picks,stake,odds,time:0}
  const r=resultOf(slip)
  return [slip,round.map(m=>[m.home.name,m.away.name,...Object.values({a:m.odds['1'],b:m.odds.X,c:m.odds['2']})]),r.games.map(g=>[...g.score,g.goals.map(o=>o.home?o.minute:-o.minute)]),r.missed,r.pays]
})
// ---- The books, under whatever a driver may do to them ----
const books=Array.from({length:40},(_,n)=>{
  const seed=9000+n;Math.random=random(seed)
  const b=n%8===7?new TestBook():new ShiftBook(false),steps:any[]=[]
  const parts=items.map(i=>i.id)
  for(let i=0;i<150;i++){
    const kind=pick(['credit','credit','credit','buy','buy','buy','fit','use','burn','burn','nitro','hit','hit','swap','pump','mend','tow','rebuild','revive','restart','bet','follow','miss','refill','reload'])
    let args:any[]=[]
    switch(kind){
      case 'credit':args=[Math.floor(rng()*(n%3?1400:9000)),1+Math.floor(rng()*5),pick(stops).id,i];b.credit(args[0],args[1],args[2],args[3]);break
      case 'buy':case 'fit':case 'use':args=[pick(parts),rng()<.6];if(kind==='buy')b.buy(args[0]);else if(kind==='fit')b.fit(args[0],args[1]);else b.use(args[0]);break
      case 'burn':args=[mm(rng()*12)];b.burn(args[0]);break
      case 'nitro':args=[mm(rng()*3)];b.spendNitro(args[0]);break
      case 'hit':args=Array.from({length:1+Math.floor(rng()*3)},()=>[mm(rng()**3*(n%4?.5:1)),mm(rng()*3-1.5),mm(rng()*4-2),rng()<.3]);b.impact(args.map(([energy,localX,localZ,wheel]:any)=>({energy,localX,localZ,wheel})));break
      case 'swap':args=[pick(cars).car];b.swap(args[0]);break
      case 'pump':case 'mend':{
        args=[mm(rng()*3),mm(rng()*4)];const sale=PumpSale.start(b,kind==='mend')
        if(sale){for(const t of args)if(sale.run(t))break;sale.close()}
        break}
      case 'tow':b.tow();break
      case 'rebuild':b.rebuild();break
      case 'revive':b.revive();break
      case 'restart':if(rng()<.5||b.totaled){args=[1];b.restart()}break
      case 'bet':args=[drawRound(b.round).map(()=>rng()<.4?pick(marks):null),pick(stakes)];b.bet(args[0],args[1]);break
      case 'follow':args=[mm(rng()*90)];b.follow(args[0]);break
      case 'miss':b.miss();break
      case 'refill':b.refill();break
      case 'reload':b.read(b.snapshot());break
    }
    const {at:_,awards:__,...snap}=b.snapshot() as any
    steps.push([kind,args,snap,[b.condition,b.repairPrice,b.refillPrice,b.fuelPrice,b.repairOfferPrice,b.tradeIn,+b.canRepair,+b.canRefuel,+b.totaled,b.tankSize,b.nitroSize]])
  }
  return [seed,+b.trial,steps]
})
// ---- Calls, and the quickest way to break every rule ----
const quote=(q:any)=>q&&[q.price,q.duration,mm(q.distance)]
const fareOf=(f:any)=>f?[f.id,f.name,+f.female,f.pickup.id,f.drop.id,f.via?.id??'',+f.urgent,+f.relaxed,+!!f.premium,f.cast??'',quote(f),quote(f.original)??null,quote(f.detour)??null]:null
const calls=Array.from({length:260},(_,i)=>{
  const s=at(pick(stops)),id=i<30?i+2:2+Math.floor(rng()*400),avoid=rng()<.7?pick(stops):undefined,trip=rng()<.4?id:1+Math.floor(rng()*40),tier=Math.floor(rng()*4)
  season.on=rng()<.2
  return [[s.x,s.y,s.z,s.heading],id,avoid?.id??'',trip,tier,+season.on,fareOf(makeFare(roads,s,id,avoid,trip,tiers[tier]))]
})
season.on=false
const dashes=Array.from({length:150},()=>{const a=pick(stops),b=pick(stops);return [a.id,b.id,flatOut(roads,a,b)??null]})
// ---- Passing cars ----
const passes=Array.from({length:120},()=>{
  const p=new CleanPass(),heading=mm(rng()*6-3),sin=Math.sin(heading),cos=Math.cos(heading),put=(a:number,b:number)=>({x:mm(a*sin+b*cos),z:mm(-a*cos+b*sin)})
  const cars=[0,1,2,3].map(i=>({id:i+1,type:pick([0,1,4,15]),d:6+i*24+rng()*12,off:mm(rng()*1.5),v:mm(2+rng()*9),x:0,y:0,z:0,heading:mm(heading+rng()*.2),speed:0,crashed:rng()<.08,parked:rng()<.08}))
  const steps:any[]=[];let d=0,side=0;const v=mm(8+rng()*18),width=mm(1.6+rng()*2.5),ask=rng()<.5
  for(let i=0;i<120;i++){
    d+=v*.1;for(const a of cars){a.d+=a.parked?0:a.v*.1;Object.assign(a,put(a.d,a.off));a.speed=a.parked?0:a.v}
    const near=cars.some(a=>Math.abs(a.d-d)<12);side+=((near?-width:0)-side)*.35
    const s={...put(d,side),y:0,heading,speed:v,boost:!ask&&i%9<6?.5:0,impacts:rng()<.004?[{energy:.05}]:[]},reply=ask&&i%25===3?{kind:rng()<.8?'left':'retort',id:pick(cars).id}:undefined
    steps.push([s.x,s.z,s.boost,s.impacts.length,reply?[reply.kind,reply.id]:null,cars.map(a=>[a.x,a.z]),p.update(.1,s as any,cars as any,reply as any)])
  }
  return [heading,v,cars.map(a=>[a.id,a.type,a.v,a.heading,+a.crashed,+a.parked]),steps]
})
// ---- Whole shifts, driven well and badly ----
/** Speaks at a fixed pace, so that captions follow it the way they follow the recordings. */
class Mouth implements Voice{
  queue:{line:Clip;i:number;start?:(i:number,d:number)=>void}[]=[];active=false;left=0;mouth=undefined;log:string[]
  constructor(log:string[]){this.log=log}
  get talking(){return this.active||this.queue.length>0}
  prepare(_:any,lines:Clip[]){this.log.push('p:'+lines.join(','))}
  say(_:any,lines:Clip[],interrupt=false,start?:(i:number,d:number)=>void){
    this.log.push((interrupt?'S:':'s:')+lines.join(','))
    if(interrupt)this.clear()
    lines.forEach((line,i)=>this.queue.push({line,i,start}))
  }
  clear(){this.queue=[];this.active=false}
  stop(){this.log.push('h');this.clear()}
  update(dt:number){
    if(this.active&&(this.left-=dt)<=0)this.active=false
    const next=!this.active&&this.queue.shift()
    if(!next)return
    this.active=true;this.left=next.line.startsWith('to-')?.8:reading(next.line as Line)*.6
    next.start?.(next.i,this.left)
  }
}
const dt=.2
let last:any
const shifts=Array.from({length:16},(_,n)=>{
  const seed=500+n,log:string[]=[],mouth=n%4===3?undefined:new Mouth(log)
  const t=new TaxiShift(roads,c=>log.push('c:'+c),()=>mouth,random(seed))
  Math.random=random(seed*7)
  const book=t.book=new ShiftBook(false)
  // Some of them have been at it for a while.
  const past=n<3?[0,0,0]:[pick([1,3,4,5,8,12,19]),pick([0,0,12,45,130]),Math.floor(rng()*60)]
  book.rides=past[0];book.reputation=past[1];book.lastFare=past[2];book.dinars=book.gross=past[0]*600
  const car=n%5===4?'giulia':'yugo';if(car!=='yugo')book.car=car as any
  book.read(book.snapshot())
  const charm=n%2?.4:0;t.charm=()=>charm
  const careful=[1,.6,.2][n%3],s:any={...at({x:shiftStart.x,z:shiftStart.z,heading:shiftStart.h}),speed:0,sideSpeed:0,lateralG:0,longitudinalG:0,boost:0,impacts:[]}
  if(past[0])t.resume(s);else t.first()
  const steps:any[]=[],seen:any[]=[],numbers:any[]=[];let text='',radio=false,wait=2,pace=20,g=0,done=0,aside=0
  for(let i=0;i<2600&&done<9;i++){
    const acts:string[]=[],act=(a:string)=>acts.push(a)
    wait-=dt
    s.impacts=[];s.boost=0;s.sideSpeed=0
    const target=t.target,moving=t.active&&!t.locked&&!t.walkout&&target,old=s.speed
    if(t.wrecked){
      if(wait<=0){const a=book.canRevive?'v':book.canRebuild?'b':'r';act(a);if(a==='v')t.revive(s);else if(a==='b')t.rebuild(s);else t.restart(s);wait=2}
    }else if(t.stage==='offer'){
      if(wait<=0){if(rng()<.14){act('s');t.offer(s);wait=1.5}else{act('a');t.accept(s);pace=mm(9+rng()*24);wait=0}}
    }else if(t.stage==='missed'||t.stage==='off'){if(wait<=0){act('s');t.offer(s);wait=2}}
    else if(t.stage==='receipt'){if(wait<=0&&rng()<.03){act('s');t.offer(s);wait=2}}
    else if(moving&&rng()<.0004){act('c');t.cancel();wait=2}
    if(t.stage!=='offer'&&t.stage!=='wrecked'&&t.stage!=='missed'&&t.stage!=='off')wait=Math.max(wait,1.6)
    if(moving&&t.active){
      if(!aside&&rng()<.0015)aside=22
      const step=pace*dt
      if(aside){aside--;s.x=mm(s.x+Math.sin(s.heading)*step);s.z=mm(s.z-Math.cos(s.heading)*step);s.speed=pace}
      else if(dist(s,target)<Math.max(7,step*1.5)){s.x=target.x;s.z=target.z;s.heading=target.heading;s.speed=0}
      else{
        const line=[{x:s.x,z:s.z},...(t.rides.route?t.rides.line!.slice(1):[target])];let to:any=line[line.length-1],left=step
        for(let k=1;k<line.length;k++){const d=dist(line[k],line[k-1]);if(d>=left){const u=left/d;to={x:line[k-1].x+(line[k].x-line[k-1].x)*u,z:line[k-1].z+(line[k].z-line[k-1].z)*u};break}left-=d}
        if(dist(to,s)<.3)to=target
        const h=mm(Math.atan2(to.x-s.x,s.z-to.z));s.lateralG=mm(Math.sin(h-s.heading)*(1.4-careful));s.heading=h
        const long=Math.hypot(to.x-s.x,to.z-s.z),u=Math.min(1,step/Math.max(step,long));s.x=mm(s.x+(to.x-s.x)*u);s.z=mm(s.z+(to.z-s.z)*u);s.speed=pace
      }
      const hit=roads.snap(s.x,s.z,60,undefined,false,s.heading);s.y=mm(s.speed?hit?hit.y:roads.land.at(s.x,s.z):roads.land.at(s.x,s.z))
      if(rng()>.9+.1*careful){s.impacts=[{energy:mm(rng()**3*(rng()<.03?.5:.11)),speed:mm(1+rng()*8),localX:mm(rng()-.5),localZ:mm(rng()*3-1.5),wheel:rng()<.4}]}
      if(rng()<.02)g=8
      if(rng()<.02*(1-careful))s.sideSpeed=3
      if(rng()<.02*(1-careful))s.boost=.8
    }else{s.speed=0;s.lateralG=0}
    g=Math.max(0,g-1)
    s.longitudinalG=mm(g?-(1.6-careful)*.6:(s.speed-old)*.01)
    const wish=t.story.hint,horn=/onk/.test(wish)?i%7===0&&rng()<.8:rng()<.004
    if((wish.startsWith('Radio')&&rng()<.03)||rng()<.0015)radio=!radio
    if(t.act?.open&&rng()<.012){act('p');t.press()}
    if(rng()<.0004){act('d');t.dropTip()}
    if(rng()<.0001){act('w');t.drown();wait=2}
    const signals={radio,horn,collecting:t.collecting&&t.elapsed%7<3,stuck:rng()<.02,retort:rng()<.004,rain:n%4===1,night:n%5===2},near=rng()<.1
    mouth?.update(dt)
    const input=[s.x,s.y,s.z,s.heading,s.speed,s.sideSpeed,s.lateralG,s.longitudinalG,s.boost,s.impacts.length?[s.impacts[0].energy,s.impacts[0].speed,s.impacts[0].localX,s.impacts[0].localZ,+s.impacts[0].wheel]:0,
      +signals.radio|+signals.horn<<1|+signals.collecting<<2|+signals.stuck<<3|+signals.retort<<4|+signals.rain<<5|+signals.night<<6|+near<<7,acts.join('')]
    // Only what changed since the step before.
    steps.push(input.map((v,k)=>k<9&&steps.length&&last[k]===v?0:k<9?[v]:v));last=input
    const rides=book.rides
    t.update(dt,s,near,signals)
    done+=book.rides-rides&&1
    if(t.wrecked&&wait<0)wait=3
    const a=t.act
    const now=[t.stage,t.message,+t.driverSpeaking,t.stopText,t.prompt,t.timeLabel,t.story.label,a?a.hint+'|'+a.detail+'|'+a.result+'|'+a.bonus+'|'+a.extra:'',t.charge,t.tip,t.bakshish,t.promoted,t.standing,book.dinars,book.damage,book.reputation,t.reason,...log.splice(0)].join('~')
    if(now!==text)seen.push([i,text=now])
    if(i%10===0){const f=(v:number)=>Number.isFinite(v)?v:-1;numbers.push([i,t.remaining,t.budget,t.messageFor,f(t.distance),f(t.approachDistance),t.stars,a?.level??0])}
  }
  return {seed,past,car,charm,mute:+!mouth,steps,seen,numbers,rides:book.rides-past[0]}
})
const out=process.argv[2]??fileURLToPath(new URL('taxi.json.gz',import.meta.url))
const bytes=gzipSync(JSON.stringify({fits,rounds,books,calls,dashes,passes,shifts}),{level:9});writeFileSync(out,bytes)
const all=shifts.map(s=>s.seen.map((x:any)=>x[1]).join('\n')).join('\n'),count=(re:RegExp)=>all.match(re)?.length??0
console.log((bytes.length/1e6).toFixed(2),'MB,',shifts.reduce((a,s)=>a+s.steps.length,0),'steps,',shifts.reduce((a,s)=>a+s.rides,0),'rides kept,',
  calls.filter(c=>c[6]).length,'of',calls.length,'calls,',count(/c:(success|bonus)~?/g),'successes or favours,',count(/c:fail/g),'failures,',count(/c:crash/g),'wrecks,',passes.flatMap(p=>p[3] as any[]).filter(s=>s[6]).length,'passes,',
  ['gane','nigel','jovana','lana','marija'].map(w=>w+' '+count(new RegExp('s:'+w+'-(hello|again)','gi'))).join(', '))
