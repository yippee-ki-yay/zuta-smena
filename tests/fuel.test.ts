import assert from 'node:assert/strict'
import {test} from 'node:test'
import {roads} from './roads'
import {d2Seg,dist,inside} from '../src/geo'
import {routeBetween} from '../src/navigation'
import {fuelSites} from '../src/fuel/sites'
import {bay,bayAt,layout,local,nearestSite,pumpGoals,solid,world} from '../src/fuel/bay'
import {burnRate,litrePrice,reserveLitres,slateLitres,tankLitres,towPrice} from '../src/fuel/tank'
import {ShiftBook} from '../src/taxi/ledger'
import {createPhysics} from '../src/physics'

const withStorage=(run:(store:{saved:string})=>void)=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),store={saved:''}
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(_:string,s:string)=>store.saved=s,getItem:()=>store.saved}})
    run(store)
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
}

test('the mapped stations of Belgrade each give one pump bay on a street inside the taxi zone',()=>{
  assert.ok(fuelSites.length>=38)
  assert.equal(new Set(fuelSites.map(s=>s.id)).size,fuelSites.length)
  for(const name of ['NIS Petrol','OMV','MOL','Lukoil','EKO Petrol','Gazprom'])assert.ok(fuelSites.some(s=>s.name===name),name)
  for(const s of fuelSites){
    assert.ok(inside(s.x,s.z,30),s.id)
    const lane=roads.snap(s.x,s.z,6,undefined,false)
    assert.ok(lane&&lane.distance<(s.lane?.2:lane.seg.road.width/2),s.id+' is not on a street')
    for(const q of fuelSites)if(q!==s)assert.ok(dist(s,q)>60,s.id+' crowds '+q.id)
    assert.ok(s.cover===0||s.cover>3.6&&s.cover<7.5,s.id)
  }
  // No part of the city is far from fuel.
  for(const p of [{x:34,z:-764},{x:-3035,z:-1150},{x:-5449,z:734},{x:1600,z:-1400},{x:-1400,z:1750}]){
    assert.ok(nearestSite(fuelSites,p)!.distance<1500)
  }
})
test('pumps, columns and name signs stand clear of the bay and of every proper street',()=>{
  for(const s of fuelSites){
    for(const b of layout(s)){
      if(!solid(b))continue
      const p=world(s,b.along,b.across),q=local(s,p)
      assert.ok(Math.abs(q.along-b.along)<1e-6&&Math.abs(q.across-b.across)<1e-6)
      // Clear of the taxi standing anywhere in the bay.
      assert.ok(Math.abs(b.across)-b.width/2>s.half,s.id+' '+b.part+' is in the lane')
      for(const g of roads.grid.within(p.x,p.z,14)){
        if(g.road.idx<2)continue
        assert.ok(Math.sqrt(d2Seg(g,p.x,p.z))>g.road.width/2+.25,s.id+' '+b.part+' stands in '+g.road.name)
      }
    }
  }
  assert.equal(layout(fuelSites.find(s=>!s.kit)!).length,0)
  const covered=fuelSites.find(s=>s.cover&&s.kit)!,open=fuelSites.find(s=>!s.cover&&s.kit)!
  assert.ok(!layout(covered).some(b=>b.part==='roof')&&layout(open).some(b=>b.part==='roof'))
})
test('the bay is found facing either way and not from the next lane',()=>{
  const s=fuelSites[0]
  assert.equal(bayAt(fuelSites,s),s)
  assert.equal(bayAt(fuelSites,world(s,bay.length/2-.2,0)),s)
  assert.equal(bayAt(fuelSites,world(s,-bay.length/2+.2,s.half-.4)),s)
  assert.equal(bayAt(fuelSites,world(s,bay.length/2+.5,0)),undefined)
  assert.equal(bayAt(fuelSites,world(s,0,s.half+2.2)),undefined)
})
test('the navigator can reach every station from both banks of the Sava',()=>{
  for(const from of [{x:33.76,z:-764.16,h:.8,every:1},{x:-3035,z:-1150,h:0,every:5}]){
    const p=roads.place(from.x,from.z,from.h)!
    for(const s of fuelSites.filter((_,i)=>i%from.every===0)){
      let route:ReturnType<typeof routeBetween>=null
      for(const g of pumpGoals(s))if((route=routeBetween(roads,p,g)))break
      assert.ok(route,s.id)
      const end=route.legs.at(-1)!.end
      assert.ok(dist(end,s)<200,s.id)
    }
  }
})
test('a tank lasts the best part of an hour in town, and idling costs little',async()=>{
  const p=await createPhysics(()=>({y:0,surface:'road',grip:1}),()=>[]),s=p.state,dt=1/120
  const no={steer:0,throttle:0,brake:0,handbrake:false,digitalSteer:true,digitalPedals:true}
  p.setTransmission('auto');p.reset(0,0,0,0,0)
  // Pull away to 50 km/h, cruise, stop at the lights, and again.
  let litres=0,metres=0,phase=0,t=0
  const seconds=300
  for(let i=0;i<seconds*120;i++){
    const v=s.speed*3.6,c={...no}
    if(phase===0){c.throttle=1;if(v>=50){phase=1;t=0}}
    else if(phase===1){c.throttle=v<50?1:0;t+=dt;if(t>12)phase=2}
    else if(phase===2){c.brake=1;if(v<1){phase=3;t=0}}
    else{c.brake=1;t+=dt;if(t>8)phase=0}
    p.step(dt,c,0)
    litres+=burnRate(s)*dt;metres+=Math.abs(s.speed)*dt
  }
  const minutes=tankLitres/litres*seconds/60
  assert.ok(minutes>55&&minutes<110,'a tank lasts '+minutes.toFixed(0)+' min')
  assert.ok(tankLitres/litres*metres>35_000)
  assert.ok(burnRate({rpm:900,engineLoad:0,stalled:false,boost:0})*3600<tankLitres/8)
  assert.equal(burnRate({rpm:0,engineLoad:1,stalled:true,boost:0}),0)
  assert.ok(burnRate({rpm:5500,engineLoad:1,stalled:false,boost:1})>burnRate({rpm:5500,engineLoad:1,stalled:false,boost:0})*1.4)
})
test('the pump sells what fits or what the cash covers, and the tank is saved with the shift',()=>withStorage(store=>{
  const a=new ShiftBook()
  assert.equal(a.fuel,tankLitres)
  assert.ok(!a.canRefuel&&a.refuel()===undefined)
  a.credit(1000,5)
  a.burn(20)
  assert.equal(a.fuelPrice,20*litrePrice)
  const sale=a.refuel()!
  assert.equal(sale.cost,300)
  assert.equal(a.fuel,tankLitres)
  assert.equal(a.dinars,700)
  // Short of cash: every dinar goes in the tank.
  a.burn(30);a.dinars=100
  assert.ok(a.lowFuel&&!a.dry)
  assert.equal(a.refuel()!.cost,100)
  assert.equal(a.dinars,0)
  assert.ok(Math.abs(a.fuel-(2+100/litrePrice))<1e-9)
  // The tank survives a reload, to the last quarter litre while driving.
  a.burn(.1);a.flush()
  assert.ok(Math.abs(new ShiftBook().fuel-(a.fuel+.1))<1e-9)
  a.flush(true)
  assert.ok(Math.abs(new ShiftBook().fuel-a.fuel)<1e-9)
  a.burn(.3);a.flush()
  assert.ok(Math.abs(new ShiftBook().fuel-a.fuel)<1e-9)
  // Saves from before the pumps opened start with a full tank.
  const old=JSON.parse(store.saved)
  delete old.fuel
  store.saved=JSON.stringify(old)
  assert.equal(new ShiftBook().fuel,tankLitres)
  store.saved=JSON.stringify({...old,fuel:-3})
  assert.equal(new ShiftBook().fuel,tankLitres)
}))
test('a dry tank with empty pockets is lent a few litres, and a tow never costs more than the cash in hand',()=>withStorage(()=>{
  const a=new ShiftBook()
  a.burn(tankLitres+1)
  assert.ok(a.dry&&a.fuel===0)
  assert.equal(new ShiftBook().fuel,0)
  assert.equal(a.tow(),0)
  assert.ok(a.fuelOnTheSlate&&a.canRefuel)
  assert.deepEqual(a.refuel(),{litres:slateLitres,cost:0})
  assert.ok(!a.dry&&!a.canRefuel)
  a.burn(slateLitres-reserveLitres+.5)
  assert.ok(a.lowFuel&&!a.canRefuel,'no second helping while there is fuel to drive on')
  a.credit(450,5);a.burn(reserveLitres)
  assert.equal(a.tow(),towPrice)
  assert.equal(a.dinars,150)
  assert.equal(a.refuel()!.cost,150)
  assert.equal(a.fuel,10)
  a.restart()
  assert.equal(a.fuel,tankLitres)
}))
