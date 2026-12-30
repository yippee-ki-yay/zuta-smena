import test from 'node:test'
import assert from 'node:assert/strict'
import {CabTalk,characterOf,chats,heldUp,own,remarks,tales,type Character,type Drive} from '../src/taxi/banter'
import words from '../src/taxi/dialogue.json'
import knowhow from '../src/taxi/knowhow.json'
import driving from '../src/taxi/driving-lines.json'
import directions from '../scripts/taxi/driving-voice.json'
import {readFileSync} from 'node:fs'

const calm:Drive={riding:true,alone:false,calm:true,busy:false,urgent:false,hit:false,crash:false,hole:false,passed:false,rain:false,night:false,retort:false,horn:false,stuck:false,wrongTurn:false,late:false}
const seeded=(n=7)=>()=>(n=n*16807%2147483647)/2147483647
function drive(t:CabTalk,seconds:number,state:Partial<Drive>={},speed=9){
  const said:string[][]=[]
  for(let i=0;i<seconds*20;i++){
    const r=t.update(.05,speed,{...calm,...state})
    if(r)said.push(r.lines)
  }
  return said
}

test('a long ride works through every subject at a relaxed pace, and the driver answers',()=>{
  const t=new CabTalk(seeded())
  t.start()
  assert.deepEqual(drive(t,12),[])
  const said=drive(t,40*30)
  assert.ok(said.length>=38&&said.length<=54,String(said.length))
  assert.equal(new Set(said.slice(0,chats.length).map(l=>l[0])).size,chats.length)
  assert.ok(said.every(l=>!l[0].startsWith('d-')&&l.every(k=>k in words)))
  assert.ok(said.filter(l=>l[1]?.startsWith('d-')).length>said.length*.7)
})
test('a crash gets an immediate reaction, but scraping a wall is not a monologue',()=>{
  const t=new CabTalk(seeded()),first=t.update(.05,9,{...calm,busy:true,hit:true})
  assert.equal(first?.urgent,true)
  assert.ok([...remarks.hit,...remarks.dHit].includes(first!.lines[0]))
  assert.ok(drive(t,20,{hit:true,calm:false}).length<=4)
  const alone=new CabTalk(seeded()).update(.05,9,{...calm,riding:false,calm:false,hit:true})
  assert.match(alone!.lines.join(),/^d-[a-z]+$/)
})
test('the passenger comments on speed, a missed turn and the clock',()=>{
  const once=(state:Partial<Drive>,speed=9)=>drive(new CabTalk(seeded()),5,{calm:false,...state},speed)
  const is=(said:string[][],rider:readonly string[],driver:readonly string[])=>
    assert.ok(said.length===1&&rider.includes(said[0][0])&&(!said[0][1]||driver.includes(said[0][1])),JSON.stringify(said))
  is(once({},25),remarks.fast,remarks.dFast)
  is(once({},33),remarks.flying,remarks.dFast)
  is(once({wrongTurn:true}),remarks.turn,remarks.dTurn)
  const rides=Array.from({length:30},(_,i)=>drive(new CabTalk(seeded(i+1)),5,{calm:false,late:true})),spoke=rides.filter(l=>l.length)
  for(const said of spoke)is(said,remarks.hurry,remarks.dHurry)
  assert.ok(spoke.length>9&&spoke.length<27,'usually, but not on every late ride: '+spoke.length)
  assert.deepEqual(once({urgent:true},25),[])
  assert.deepEqual(once({riding:false,late:true,wrongTurn:true},33),[])
})
test('traffic gets on the driver’s nerves with or without a passenger',()=>{
  for(const riding of [true,false]){
    const jam=drive(new CabTalk(seeded()),9,{riding,calm:false,stuck:true},0)
    assert.equal(jam.length,1)
    assert.match(drive(new CabTalk(seeded()),1,{riding,calm:false,retort:true})[0][0],/^d-/)
    assert.match(drive(new CabTalk(seeded()),1,{riding,calm:false,stuck:true,horn:true},0)[0][0],/^d-/)
  }
  assert.deepEqual(drive(new CabTalk(seeded()),30,{riding:false,calm:false}),[])
})
test('nobody talks over someone else',()=>{
  assert.deepEqual(drive(new CabTalk(seeded()),90,{busy:true,stuck:true,retort:true,late:true,wrongTurn:true},25),[])
})
test('every driving reaction has its own passenger recording and matches the recording sheet',()=>{
  const sheet=readFileSync('docs/driving-voices.md','utf8')
  const csv=readFileSync('docs/driving-voices.csv','utf8')
  assert.deepEqual(Object.keys(driving).sort(),Object.keys(directions).sort())
  const recordings=new Set<string>()
  for(const [key,[caption,spoken]] of Object.entries(driving)){
    const clip=readFileSync('public/audio/dialogue/'+key+'.mp3')
    assert.ok(clip.length>2000,key)
    recordings.add(clip.toString('base64'))
    assert.ok(sheet.includes('`'+key+'.mp3` | '+spoken+' | '+directions[key as keyof typeof directions]+' | '+caption))
    assert.ok(csv.includes(key+'.mp3,')&&csv.includes(spoken))
  }
  assert.equal(recordings.size,Object.keys(driving).length)
})
test('driving reactions match the passenger, with silence between rides',()=>{
  for(const who of Object.keys(own) as Character[])for(const feedback of ['smooth','brake','corner'] as const){
    const t=new CabTalk(()=>0)
    t.start(who)
    assert.deepEqual(drive(t,1,{busy:true,feedback}),[])
    assert.deepEqual(drive(t,1,{calm:false,feedback}),[])
    const line=drive(t,1,{feedback})[0][0]
    assert.ok(line.startsWith(who+'-'+feedback+'-')&&line in driving)
    t.start(who)
    assert.ok(!drive(t,15,{feedback}).flat().some(k=>k in driving))
    const more=drive(t,180,{feedback}).flat().filter(k=>k in driving)
    assert.equal(more.length,1)
    assert.notEqual(more[0],line)
  }
})
test('a quiet passenger never rerolls the chance to comment on rough driving',()=>{
  const t=new CabTalk(()=>.8)
  t.start('m2')
  assert.ok(!drive(t,180,{feedback:'corner'}).flat().some(k=>k in driving))
})
test('held up means a slow car right ahead, not a parked one or the next lane',()=>{
  const cab={x:0,y:0,z:0,heading:0,speed:0},car={x:0,y:0,z:-8,heading:0,speed:0,parked:false,crashed:false}
  assert.equal(heldUp(cab,[car]),true)
  for(const other of [{z:8},{z:-30},{x:3.2},{parked:true},{heading:Math.PI},{speed:9},{y:6}])assert.equal(heldUp(cab,[{...car,...other}]),false)
  assert.equal(heldUp({...cab,speed:9},[car]),false)
})
test('each passenger has subjects nobody else brings up, and the driver gets a word in',()=>{
  const casts=[0,1,4,5].map(id=>characterOf({id,female:id%4===0}))
  assert.equal(new Set(casts).size,4)
  for(const who of Object.keys(own) as Character[]){
    const t=new CabTalk(seeded()),firsts=new Set<string>(),mine=new Set(own[who].map(l=>l[0])),lines:string[]=[]
    for(let ride=0;ride<40;ride++){
      t.start(who)
      for(const l of drive(t,160)){firsts.add(l[0]);lines.push(...l)}
    }
    for(const l of mine)assert.ok(firsts.has(l),who+' never says '+l)
    for(const other of Object.keys(own) as Character[])if(other!==who)for(const [l] of own[other])assert.ok(!firsts.has(l),who+' says '+l)
    assert.ok(tales.every(([l])=>firsts.has(l)))
    // Short answers may come back soon. A story or a subject may not.
    const stories=new Set<string>([...mine,...tales.map(l=>l[0])])
    lines.forEach((l,i)=>stories.has(l)&&assert.ok(!lines.slice(Math.max(0,i-10),i).includes(l),l+' twice in a row'))
  }
})
test('a pothole gets a remark at once, but a cratered street does not get one per hole',()=>{
  const t=new CabTalk(seeded())
  assert.ok(t.update(.05,12,{...calm,hole:true})!.lines.length)
  assert.ok(drive(t,60,{hole:true,calm:false}).length<=4)
  assert.equal(new CabTalk(seeded()).update(.05,12,{...calm,busy:true,hole:true}),undefined)
  assert.match(new CabTalk(seeded()).update(.05,12,{...calm,riding:false,alone:true,hole:true})!.lines.join(),/^d-[a-z]+$/)
})
test('a bad crash is not taken like a scrape',()=>{
  const heard=(state:Partial<Drive>)=>new Set(Array.from({length:60},(_,i)=>new CabTalk(seeded(i+1)).update(.05,9,{...calm,...state})!.lines).flat())
  const crash=heard({hit:true,crash:true}),scrape=heard({hit:true})
  assert.ok(crash.has('killus')&&crash.has('d-bumper')&&!crash.has('careful'))
  assert.ok(!scrape.has('killus')&&!scrape.has('d-bumper'))
})
test('the driver welcomes a passenger, brags about a clean pass, and talks to himself between fares',()=>{
  const greeted=Array.from({length:40},(_,i)=>{
    const t=new CabTalk(seeded(i+1));t.start('m',true)
    return drive(t,3)
  })
  assert.ok(greeted.some(l=>!l.length)&&greeted.every(l=>!l.length||/^d-(buckle|notime)$/.test(l[0].join())))
  assert.match(drive(new CabTalk(seeded()),1,{passed:true})[0].join(),/d-proud$/)
  const alone=drive(new CabTalk(seeded()),900,{riding:false,alone:true,calm:false})
  assert.ok(alone.length>=9&&alone.length<=17,String(alone.length))
  assert.ok(alone.every(l=>l.length===1&&l[0].startsWith('d-')))
})
test('rain and night come up while they last, once',()=>{
  const talk=(state:Partial<Drive>)=>{const t=new CabTalk(seeded());t.start('f');return drive(t,180,state).map(l=>l[0])}
  assert.equal(talk({rain:true}).filter(l=>l==='rain').length,1)
  assert.equal(talk({night:true}).filter(l=>l==='longshift').length,1)
  assert.ok(!talk({}).some(l=>l==='rain'||l==='longshift'))
})
test('a fast driver hears a new complaint each time, and only now and then',()=>{
  for(const [speed,list] of [[27,remarks.fast],[35,remarks.flying]] as const){
    const t=new CabTalk(seeded()),said=drive(t,3600,{calm:false},speed).map(l=>l[0])
    assert.ok(said.length>=20&&said.length<=33,said.length+' in an hour')
    // The whole list goes round before any of it is heard again.
    for(let i=0;i+list.length<=said.length;i+=list.length)assert.equal(new Set(said.slice(i,i+list.length)).size,list.length)
    said.forEach((l,i)=>assert.ok(l!==said[i-1]&&(list as readonly string[]).includes(l)))
  }
})
test('one passenger does not complain about every knock',()=>{
  const said=drive(new CabTalk(seeded()),300,{hit:true,calm:false}).filter(l=>!l[0].startsWith('d-'))
  assert.ok(said.length>4&&said.length<=13,String(said.length))
})

test('each subject has a distinct exchange for every passenger and two driver stories',()=>{
  const used=new Set<string>()
  for(const subject of Object.values(knowhow))for(const [who,talk] of Object.entries(subject)){
    assert.equal(talk.length,2)
    for(const line of talk){assert.ok(line in words&&!used.has(line),line);used.add(line)}
    assert.equal(talk[0].startsWith('d-'),who==='tales')
    assert.ok(talk[1].startsWith('d-'))
  }
})
test('each passenger can chat about all seven subjects from the start',()=>{
  const subjects=Object.values(knowhow)
  assert.equal(subjects.length,7)
  const reactions=new Set<string>(remarks.impressed)
  for(const who of Object.keys(own) as Character[]){
    const t=new CabTalk(seeded())
    t.start(who)
    const said=Array.from({length:300},()=>t.update(31,9,calm)!.lines)
    assert.ok(!said.flat().some(line=>line.startsWith('d-dunno')))
    for(const subject of subjects){
      const [question,answer]=subject[who]
      assert.ok(said.some(([q,a,r])=>q===question&&a===answer&&reactions.has(r)),question)
      for(const story of subject.tales){
        assert.ok(said.some(([line,r])=>line===story&&reactions.has(r)),story)
      }
    }
  }
})
