import assert from 'node:assert/strict'
import {test} from 'node:test'
import {leagues} from '../src/betting/clubs'
import {chances,dice,drawRound,fullTime,margin,marks,outcome,playRound,scoreAt} from '../src/betting/match'
import {gamesOf,matchSeconds,prize,readSlip,resultOf,stakes,topPrize,totalOdds,type Picks} from '../src/betting/slip'
import {ShiftBook} from '../src/taxi/ledger'
import {TestDrive} from '../src/taxi/test-drive'

function withStorage(run:()=>void){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),items=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k:string,s:string)=>items.set(k,s),getItem:(k:string)=>items.get(k)??null,removeItem:(k:string)=>items.delete(k)}})
  try{run()}finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
}
const single:Picks=['1',null,null,null,null,null]
/** Fix the slip on the table so that it wins or loses. */
function rig(b:ShiftBook,win:boolean){
  for(let luck=1;;luck++)if(!!resultOf({...b.slip!,luck}).pays===win){b.slip!.luck=luck;return}
}

test('a coupon has six games between twelve sides, the same ones for the same number',()=>{
  for(let seed=1;seed<400;seed++){
    const round=drawRound(seed),names=round.flatMap(m=>[m.home.name,m.away.name])
    assert.equal(round.length,6)
    assert.equal(new Set(names).size,12,'nobody plays twice in a round')
    assert.deepEqual(drawRound(seed),round)
    for(const m of round)for(const k of marks)assert.ok(m.odds[k]>1&&m.odds[k]<40,m.home.name+' '+m.away.name+' '+k+' '+m.odds[k])
  }
  const all=leagues.flatMap(l=>l.clubs.map(c=>c.short))
  assert.equal(new Set(all).size,all.length)
})

test('the bookmaker keeps his share on every price, and never less',()=>{
  for(let seed=1;seed<400;seed++)for(const m of drawRound(seed)){
    const p=chances(m.rates)
    assert.ok(Math.abs(p['1']+p.X+p['2']-1)<1e-9)
    for(const k of marks)assert.ok(p[k]*m.odds[k]<=1-margin+1e-9)
  }
})

test('scores come out as often as the odds say',()=>{
  const roll=dice(7)
  let back=0,draws=0
  const rounds=20000
  for(let i=0;i<rounds;i++){
    const round=drawRound(1+Math.floor(roll()*4e9)),goals=playRound(round,1+Math.floor(roll()*4e9)),pick=marks[i%3]
    const end=outcome(scoreAt(goals[0],fullTime))
    if(end===pick)back+=round[0].odds[pick]
    if(end==='X')draws++
    for(const g of goals.flat())assert.ok(g.minute>=1&&g.minute<=fullTime)
  }
  assert.ok(Math.abs(back/rounds-(1-margin))<.035,'paid back '+back/rounds)
  assert.ok(draws/rounds>.2&&draws/rounds<.3,'draws '+draws/rounds)
})

test('a slip multiplies its odds, up to the top prize',()=>{
  const round=drawRound(5),picks:Picks=['1','X',null,'2',null,null]
  assert.equal(totalOdds(round,picks),Math.floor(100*round[0].odds['1']*round[1].odds.X*round[3].odds['2']+1e-6)/100)
  assert.equal(prize(2.35,200),470)
  assert.equal(prize(900,1000),topPrize)
})

test('a winning slip pays cash that no board counts, and survives a reload',()=>withStorage(()=>{
  const b=new ShiftBook()
  let told=0
  assert.ok(!b.bet(single,50),'an empty pocket buys no slip')
  b.credit(1000,5);b.onEarn=()=>told++
  assert.ok(!b.bet([null,null,null,null,null,null],100));assert.ok(!b.bet(single,137))
  assert.ok(b.bet(single,200));assert.equal(b.dinars,800)
  assert.ok(!b.bet(single,200),'one slip at a time')
  rig(b,true)
  const {round}=b,win=prize(b.slip!.odds,200)
  b.follow(matchSeconds/2);b.flush();b.settle()
  const again=new ShiftBook()
  assert.deepEqual(again.slip,b.slip);assert.equal(again.round,round)
  const {result}=again.follow(matchSeconds)
  assert.equal(result?.pays,win)
  assert.deepEqual([again.dinars,again.won,again.gross,again.best,again.career,told],[800+win,win,1000,1000,1000,0])
  assert.equal(again.slip,undefined);assert.notEqual(again.round,round)
  // More cash than fares ever paid is fine when the bookmaker paid it.
  const rich=new ShiftBook()
  assert.deepEqual([rich.dinars,rich.won],[800+win,win])
}))

test('every goal on the slip is told once, and nothing about the other games',()=>{
  const b=new TestDrive().book
  b.credit(1000,5)
  assert.ok(b.bet(['1','X',null,null,null,null],100))
  const all=gamesOf(b.slip!,fullTime).flatMap(g=>g.goals).length
  let told=0,ends=0
  for(let i=0;i<matchSeconds*30+60;i++){
    const {goals,result}=b.follow(1/30)
    told+=goals.length;if(result)ends++
  }
  assert.deepEqual([told,ends],[all,1])
})

test('starting over neither refunds a stake nor takes back a win',()=>withStorage(()=>{
  const b=new ShiftBook()
  for(let i=0;i<3;i++)b.credit(1000,5)
  assert.equal(b.checkpoint!.dinars,3000)
  b.bet(single,1000);rig(b,false)
  b.restart()
  assert.equal(b.dinars,2000);assert.ok(b.slip,'the slip is still being played')
  assert.equal(b.follow(matchSeconds).result?.pays,0)
  b.restart();assert.equal(b.dinars,2000)
  b.bet(single,1000);rig(b,true)
  const win=b.follow(matchSeconds).result!.pays
  b.restart();assert.deepEqual([b.dinars,b.won],[1000+win,win])
  assert.equal(new ShiftBook().dinars,1000+win,'the save is accepted')
}))

test('bets are free in a test drive, and nothing won there reaches the shift',()=>withStorage(()=>{
  const shift=new ShiftBook()
  shift.credit(400,5)
  const kept=localStorage.getItem('zuta-smena.counter.v2'),b=new TestDrive().book
  assert.equal(b.dinars,0)
  assert.ok(b.bet(single,1000),'an empty pocket is no obstacle');assert.equal(b.dinars,0)
  rig(b,true)
  const win=b.follow(matchSeconds).result!.pays
  assert.ok(win>1000);assert.deepEqual([b.dinars,b.gross],[win,0])
  assert.ok(b.bet(single,1000));rig(b,false);b.follow(matchSeconds)
  assert.equal(b.dinars,win,'a lost free bet costs nothing')
  assert.equal(localStorage.getItem('zuta-smena.counter.v2'),kept)
  assert.equal(new ShiftBook().dinars,400)
}))

test('a save from before the app, or a bent one, still opens',()=>{
  const b=new TestDrive().book,old=JSON.parse(JSON.stringify(b.snapshot()))
  delete old.won;delete old.round;delete old.slip
  assert.ok(b.read(old));assert.ok(b.round>0);assert.equal(b.slip,undefined)
  const good={round:5,luck:9,picks:single,stake:stakes[0],odds:2,time:3}
  assert.deepEqual(readSlip(good),good)
  for(const bad of [{stake:1e6},{picks:['1']},{picks:single.map(()=>null)},{picks:['3',null,null,null,null,null]},{odds:NaN},{time:-1},{round:.5}])assert.equal(readSlip({...good,...bad}),undefined)
})
