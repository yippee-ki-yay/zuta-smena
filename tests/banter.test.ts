import test from 'node:test'
import assert from 'node:assert/strict'
import {CabTalk,chats,heldUp,type Drive} from '../src/taxi/banter'
import words from '../src/taxi/dialogue.json'

const calm:Drive={riding:true,calm:true,busy:false,urgent:false,hit:false,retort:false,horn:false,stuck:false,wrongTurn:false,late:false}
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
  const said=drive(t,24*42)
  assert.ok(said.length>=24&&said.length<=42,String(said.length))
  assert.equal(new Set(said.slice(0,chats.length).map(l=>l[0])).size,chats.length)
  assert.ok(said.every(l=>!l[0].startsWith('d-')&&l.every(k=>k in words)))
  assert.ok(said.filter(l=>l[1]?.startsWith('d-')).length>said.length*.7)
})
test('a crash gets an immediate reaction, but scraping a wall is not a monologue',()=>{
  const t=new CabTalk(seeded()),first=t.update(.05,9,{...calm,busy:true,hit:true})
  assert.equal(first?.urgent,true)
  assert.ok(['watch','careful','alive'].includes(first!.lines[0]))
  assert.ok(drive(t,20,{hit:true,calm:false}).length<=4)
  const alone=new CabTalk(seeded()).update(.05,9,{...calm,riding:false,calm:false,hit:true})
  assert.match(alone!.lines.join(),/^d-(damn|idiot)$/)
})
test('the passenger comments on speed, a missed turn and the clock',()=>{
  const once=(state:Partial<Drive>,speed=9)=>drive(new CabTalk(seeded()),5,{calm:false,...state},speed)
  assert.deepEqual(once({},25),[['slower']])
  assert.deepEqual(once({},33),[['mama']])
  assert.deepEqual(once({wrongTurn:true}),[['turn']])
  assert.deepEqual(once({late:true}),[['hurry']])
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
test('held up means a slow car right ahead, not a parked one or the next lane',()=>{
  const cab={x:0,y:0,z:0,heading:0,speed:0},car={x:0,y:0,z:-8,heading:0,speed:0,parked:false,crashed:false}
  assert.equal(heldUp(cab,[car]),true)
  for(const other of [{z:8},{z:-30},{x:3.2},{parked:true},{heading:Math.PI},{speed:9},{y:6}])assert.equal(heldUp(cab,[{...car,...other}]),false)
  assert.equal(heldUp({...cab,speed:9},[car]),false)
})
