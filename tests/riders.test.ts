import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roads} from './roads'
import {createPhysics,type VehicleState} from '../src/physics'
import {castFor,fees,inCast,isEffect,perform,roles,type Act,type CastId,type CastLine,type Scene} from '../src/taxi/cast'
import cast from '../src/taxi/cast.json'
import words from '../src/taxi/dialogue.json'
import {TaxiShift,makeFare,shiftStart} from '../src/taxi/dispatch'
import {stops} from '../src/taxi/stops'
import type {Clip,Voice} from '../src/audio/voices'

const ids=Object.keys(roles) as CastId[]
const quiet:Scene={busy:false,calm:false,hit:false,hole:false,passed:false,wrongTurn:false,horn:false,radio:false,ahead:900}
const car=(speed=12,g=0,more:Partial<VehicleState>={})=>({x:0,y:0,z:0,heading:0,speed,sideSpeed:0,lateralG:g,longitudinalG:0,boost:0,impacts:[],...more}) as unknown as VehicleState
function ride(act:Act,seconds:number,s=car(),scene:Partial<Scene>={}){
  const said:CastLine[]=[]
  for(let i=0;i<seconds*20;i++)said.push(...act.update(.05,s,{...quiet,...scene})?.lines??[])
  return said
}

test('the five take turns on every third call, and never on the first three rides',()=>{
  const calls=Array.from({length:40},(_,i)=>castFor(i+1,i+1))
  assert.deepEqual(calls.slice(0,4),[undefined,undefined,undefined,undefined])
  assert.deepEqual(calls.filter(Boolean).slice(0,6),[...ids,'gane'])
  for(let id=2;id<40;id+=3)assert.equal(castFor(id,3),undefined)
})
test('every line has a caption and a text to say, and belongs to one rider',()=>{
  for(const [line,[caption,spoken]] of Object.entries(cast)){
    assert.ok(caption.length>3&&(isEffect(line)||caption.length<76),line+' · '+caption.length)
    assert.equal(!spoken,isEffect(line),line)
    assert.ok(ids.some(id=>new RegExp('^(d-|fx-)?'+id+'-').test(line)),line)
    assert.ok(!(line in words),line)
    // A line still has to be over before the door shuts behind them.
    if(/^[a-z]+-bye/.test(line))assert.ok(spoken.length<62,line)
  }
})
test('no rider can come out with a line that is not in the script',()=>{
  const code=readFileSync('src/taxi/cast.ts','utf8')
  for(const id of ids){
    for(const name of ['hello','again','hit','late','bye','bye-bad'])assert.ok(inCast(id+'-'+name),id+'-'+name)
    if(id!=='nigel')assert.ok(inCast(id+'-bump'))
    const act=perform(id)
    for(const spoiled of [false,true]){
      act.spoiled=spoiled
      for(const line of [...act.hello(false),...act.hello(true),...act.tooLate,...act.farewell,...act.after])assert.ok(inCast(line),line)
    }
  }
  // And none is left over that nobody ever says.
  const built=new Set(ids.flatMap(id=>['hello','again','hit','bump','late','bye','bye-bad'].map(n=>id+'-'+n).concat(['hello','again','after','after-bad'].map(n=>'d-'+id+'-'+n))))
  for(const line of Object.keys(cast))assert.ok(built.has(line)||code.includes("'"+line+"'"),line+' is never said')
})
test('each of them gets through the conversation on a quiet road, one subject at a time',()=>{
  for(const id of ids){
    const act=perform(id),said=ride(act,75,car(12),{calm:true}),chats=said.filter(l=>l.startsWith('d-'))
    assert.ok(chats.length>=4,id+' '+chats.length)
    const own=said.filter(l=>l.startsWith(id)&&!/coming|eased|ouch|bored/.test(l))
    assert.equal(new Set(own).size,own.length,id+' repeats')
  }
  assert.deepEqual(ride(perform('gane'),30,car(12),{calm:true,busy:true}),[])
})
test('Gane keeps it down with a gentle driver, and pays for it',()=>{
  const act=perform('gane')
  ride(act,90,car(12,.12))
  assert.deepEqual([act.spoiled,act.bonus,act.extra],[false,350,0])
})
test('Gane tolerates a city launch and short keyboard inputs at 50 km/h',async t=>{
  const taxi=await createPhysics(()=>({y:0,surface:'road'}),()=>[])
  t.after(()=>taxi.dispose())
  for(const hz of [20,60]){
    taxi.reset(0,0,0,0)
    const act=perform('gane')
    let peak=0
    function drive(seconds:number,throttle=0,brake=0,steer=0){
      for(let i=0;i<Math.round(hz*seconds);i++){
        const s=taxi.step(1/hz,{throttle,brake,steer,digitalPedals:true,handbrake:false})
        act.update(1/hz,s,quiet)
        peak=Math.max(peak,act.level)
      }
    }
    drive(6,1)
    assert.ok(taxi.state.speed*3.6>50)
    drive(.15,0,0,1)
    drive(.6)
    drive(.2,0,1)
    drive(1)
    assert.equal(peak,0)
  }
})
test('Gane recovers on gentle bends and recovers faster with the radio',()=>{
  const levels=[false,true].map(radio=>{
    const act=perform('gane')
    ride(act,3,car(14,.7))
    const peak=act.level
    ride(act,4,car(14,.25,{longitudinalG:.15}),{radio})
    assert.ok(act.level>0&&act.level<peak)
    return act.level
  })
  assert.ok(levels[1]<levels[0])
})
test('Gane warns, then feels better by the roadside, or else ruins the seat',()=>{
  const act=perform('gane')
  let said:CastLine[]=[]
  for(let i=0;i<25&&!said.includes('gane-stop');i++)said=said.concat(ride(act,1,car(14,.6)))
  assert.ok(said.includes('gane-stop'))
  assert.ok(said.includes('gane-queasy'))
  assert.equal(act.alarm,true)
  assert.ok(ride(act,6,car(0)).includes('gane-air'))
  assert.deepEqual([act.alarm,act.spoiled,act.bonus],[false,false,250])
  const rough=perform('gane')
  assert.ok(ride(rough,25,car(14,.7)).includes('gane-sick'))
  assert.deepEqual([rough.spoiled,rough.extra,rough.bonus],[true,-300,50])
  assert.deepEqual(rough.farewell,['gane-bye-bad'])
})
test('Nigel pays for whatever he is told, unless it comes too thick and fast',()=>{
  const greedy=perform('nigel')
  let pressed=0
  for(let i=0;i<40&&!greedy.spoiled;i++){if(greedy.press())pressed++;ride(greedy,1)}
  assert.ok(greedy.spoiled&&pressed>=3&&pressed<=5,String(pressed))
  assert.deepEqual([greedy.extra,greedy.open,greedy.press()],[0,false,false])
  const patient=perform('nigel'),said:CastLine[]=[]
  for(let i=0;i<fees.length;i++){assert.ok(patient.press());assert.equal(patient.press(),false);said.push(...ride(patient,18))}
  assert.equal(patient.spoiled,false)
  assert.equal(patient.extra,fees.reduce((n,f)=>n+f.price,0))
  for(const fee of fees)for(const line of fee.talk)assert.ok(said.includes(line),line)
  const honest=perform('nigel')
  ride(honest,40)
  assert.deepEqual([honest.extra,honest.bonus,honest.farewell],[0,200,['nigel-bye-honest']])
})
test('Jovana gets away from a moving car and is caught in a standing one',()=>{
  const fast=perform('jovana')
  assert.ok(ride(fast,60,car(18)).includes('jovana-lost'))
  assert.deepEqual([fast.spoiled,fast.bonus],[false,450])
  const slow=perform('jovana'),said=ride(slow,40,car(2))
  assert.ok(said.includes('jovana-near')&&said.includes('jovana-caught'))
  assert.deepEqual([slow.spoiled,slow.bonus],[true,0])
  // Pulling in for the drop-off does not lose the ride.
  const near=perform('jovana')
  ride(near,40,car(0),{ahead:20})
  assert.equal(near.spoiled,false)
})
test('Lana’s viewers like variety, and leave a dull drive',()=>{
  const dull=perform('lana')
  assert.ok(ride(dull,60).includes('lana-bored'))
  assert.deepEqual([dull.spoiled,dull.bonus],[true,0])
  const honk=perform('lana')
  for(let i=0;i<20;i++){ride(honk,.2,car(),{horn:true});ride(honk,4.5)}
  const show=perform('lana'),said:CastLine[]=[]
  for(let i=0;i<2;i++){
    said.push(...ride(show,4,car(26)),...ride(show,.1,car(),{passed:true}),...ride(show,3))
    said.push(...ride(show,.2,car(),{horn:true}),...ride(show,3,car(14,.7,{sideSpeed:3})),...ride(show,3,car(20,0,{boost:1})))
  }
  assert.ok(said.includes('lana-thousand'))
  assert.ok(show.bonus>honk.bonus+200,show.bonus+' against '+honk.bonus)
})
test('Marija wants speed, but not while it hurts',()=>{
  const kind=perform('marija'),said:CastLine[]=[]
  for(let i=0;i<90*20;i++)said.push(...kind.update(.05,kind.alarm?car(9,.1):car(25,.8),quiet)?.lines??[])
  assert.ok(said.includes('marija-eased')&&said.includes('marija-eased2')&&!said.includes('marija-ouch'))
  assert.ok(kind.bonus>=300&&!kind.spoiled)
  const rough=perform('marija')
  assert.ok(ride(rough,60,car(25,.8)).includes('marija-ouch'))
  assert.deepEqual([rough.spoiled,rough.bonus],[true,0])
})
test('from any stop there is a fare for each of them, to where they would go',()=>{
  const at=(p:{x:number,z:number,heading?:number,h?:number})=>({...car(0),x:p.x,z:p.z,y:roads.land.at(p.x,p.z),heading:p.heading??p.h??0})
  for(const p of [shiftStart,...stops.filter((_,i)=>i%21===4)])ids.forEach((id,i)=>{
    const job=makeFare(roads,at(p),5+3*i,undefined,5+3*i)!
    assert.ok(job,id)
    assert.deepEqual([job.cast,job.name,job.female,job.via,job.urgent],[id,roles[id].name,roles[id].female,undefined,false])
    const {drops}=roles[id]
    if(drops)assert.ok(drops.includes(job.drop.id),id+' to '+job.drop.id)
    assert.ok(job.duration>=30&&job.price>0)
  })
})
test('a whole ride with Nigel: greeting, a fee on the meter, a farewell, and the driver’s last word',()=>{
  const spoken:Clip[][]=[]
  const actor:Voice={say:(_,line)=>spoken.push(line),prepare:()=>{},stop:()=>{},mouth:undefined,talking:undefined}
  const t=new TaxiShift(roads,undefined,()=>actor,()=>.5)
  const at=(p:{x:number,z:number,heading:number})=>({...car(0),x:p.x,z:p.z,y:roads.land.at(p.x,p.z),heading:p.heading}) as VehicleState
  const run=(s:VehicleState,seconds:number)=>{for(let i=0;i<seconds*20;i++)t.update(.05,s)}
  const start=at({...shiftStart,heading:shiftStart.h})
  const again=(first:boolean)=>{
    spoken.length=0
    t.fare=makeFare(roads,start,8,undefined,8)!
    t.stage='offer'
    assert.equal(t.press(),false)
    assert.ok(t.accept(start))
    run(at(t.fare.pickup),4.3)
    assert.equal(t.stage,'riding')
    assert.deepEqual(spoken[0],first?['nigel-hello','d-nigel-hello']:['nigel-again','d-nigel-again'])
    assert.equal(t.message,cast[first?'nigel-hello':'nigel-again'][0])
    run(at(t.fare.pickup),10)
    assert.equal(t.press(),true)
    run(at(t.fare.pickup),.1)
    assert.deepEqual(spoken.at(-1),['fx-nigel-meter','d-nigel-today','nigel-today'])
    // The sound has no caption.
    assert.deepEqual([t.message,t.driverSpeaking],[cast['d-nigel-today'][0],true])
    const price=t.fare.price
    run(at(t.fare.drop),.6)
    assert.equal(t.stage,'leaving')
    assert.deepEqual(spoken.at(-1),['nigel-bye'])
    run(at(t.fare.drop),3.7)
    assert.equal(t.stage,'receipt')
    assert.equal(t.charge,price+150)
    run(at(t.fare.drop),3)
    assert.deepEqual(spoken.at(-1),['d-nigel-after'])
    // Nobody speaks for him in another rider's voice.
    assert.ok(spoken.flat().every(l=>inCast(l)||l.startsWith('d-')),JSON.stringify(spoken))
    t.off()
  }
  again(true);again(false)
})

test('the audio script lists every line and sound exactly as the game asks for it',()=>{
  const doc=readFileSync(new URL('../docs/new-riders.md',import.meta.url),'utf8');
  for(const [line,[,spoken]] of Object.entries(cast)){
    const row=doc.split('\n').find(r=>r.startsWith('| `'+line+'.mp3` |'));
    assert.ok(row,line);
    if(!line.startsWith('fx-'))assert.ok(row.includes(spoken),line);
  }
});
