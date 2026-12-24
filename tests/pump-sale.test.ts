import assert from 'node:assert/strict'
import {test} from 'node:test'
import {PumpSale} from '../src/fuel/sale'
import {litrePrice,slateLitres,tankLitres} from '../src/fuel/tank'
import {ShiftBook} from '../src/taxi/ledger'

const dt=1/60
function book(dinars:number,fuel=tankLitres,damage=0){
  const b=new ShiftBook()
  return Object.assign(b,{dinars,gross:dinars,fuel,damage})
}
const run=(s:PumpSale,seconds=60)=>{
  let t=0
  while(t<seconds){t+=dt;if(s.run(dt))break}
  return t
}
test('stopping the pump early charges only for the litres in the tank',()=>{
  const b=book(1000,10),s=PumpSale.start(b,false)!
  run(s,1);s.close()
  const litres=b.fuel-10
  assert.ok(litres>4&&litres<10,'pumped '+litres)
  assert.equal(b.dinars,1000-Math.ceil(litres*litrePrice-1e-6))
  assert.equal(s.paid,1000-b.dinars)
  // Carrying on later costs the same in all as one full tank, to the dinar.
  const rest=PumpSale.start(b,false)!
  run(rest);rest.close()
  assert.ok(Math.abs(b.fuel-tankLitres)<1e-9)
  assert.ok(Math.abs(s.paid+rest.paid-22*litrePrice)<=1)
})
test('a job left running ends at the price quoted, in whole dinars all the way',()=>{
  const b=book(1000,10),price=b.fuelPrice,s=PumpSale.start(b,false)!
  let last=b.dinars
  for(let i=0;i<600&&!s.run(dt);i++){
    assert.ok(Number.isSafeInteger(b.dinars)&&b.dinars<=last);last=b.dinars
  }
  assert.equal(s.paid,price)
  assert.equal(s.done,1)
  const c=book(5000,tankLitres,2000),quote=c.repairPrice,r=PumpSale.start(c,true)!
  const time=run(r);r.close()
  assert.deepEqual([c.damage,c.dinars,c.condition],[0,5000-quote,100])
  assert.ok(time>1.5&&time<6,'half the body took '+time)
})
test('a repair stopped halfway keeps what was mended, half the price and the newest dents',()=>{
  const b=book(5000,tankLitres,2000),quote=b.repairPrice
  b.dents=[[0,2,.1],[1,2,.2],[-1,2,.3],[0,-2,.4]]
  const s=PumpSale.start(b,true)!
  while(s.done<.5)s.run(dt)
  s.close()
  assert.ok(Math.abs(b.damage-1000)<=15&&Number.isSafeInteger(b.damage))
  assert.ok(Math.abs(s.paid-quote/2)<=6)
  assert.deepEqual(b.dents,[[-1,2,.3],[0,-2,.4]])
  // Splitting a repair is never cheaper than having it done at once.
  const rest=PumpSale.start(b,true)!
  run(rest);rest.close()
  assert.ok(s.paid+rest.paid>=quote)
  assert.deepEqual([b.damage,b.dents.length],[0,0])
})
test('a driver short of cash can have part of the damage mended',()=>{
  const b=book(200,tankLitres,2000)
  assert.ok(b.repairPrice>200&&b.canRepair)
  assert.equal(b.repairOfferPrice,200)
  assert.equal(b.repair(),true)
  assert.equal(b.dinars,0)
  assert.ok(b.damage>0&&b.damage<2000)
  assert.equal(b.canRepair,false)
  assert.equal(PumpSale.start(book(3,tankLitres,2000),true),undefined)
})
test('stopping at once costs nothing, the slate is free and a wreck is not brought back',()=>{
  const b=book(1000,10),s=PumpSale.start(b,false)!
  s.close()
  assert.deepEqual([b.fuel,b.dinars],[10,1000])
  const broke=book(0,0),lent=PumpSale.start(broke,false)!
  run(lent);lent.close()
  assert.equal(lent.paid,0)
  assert.ok(Math.abs(broke.fuel-slateLitres)<1e-9)
  // Hit by a lorry at the pump.
  const c=book(5000,tankLitres,2000),r=PumpSale.start(c,true)!
  r.run(dt)
  const paid=c.dinars
  c.writeOff()
  assert.equal(r.run(dt),true);r.close()
  assert.ok(c.totaled&&c.dinars===paid)
})
