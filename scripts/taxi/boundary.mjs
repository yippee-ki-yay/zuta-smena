// Drive over the edge of the taxi zone and on into the old map, with traffic and collisions enabled.
import {loadRoads} from '../roads.mjs'
import {clearance} from '../../src/area.ts'
import {onSeg,angle,laneOffset} from '../../src/geo.ts'
import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const roads=loadRoads()
const folder='artifacts/zone/limits'
mkdirSync(folder,{recursive:true})
const app=process.env.GAME_URL||'http://127.0.0.1:5173/'
const samples=[]
for(const id of [672713928,37859009,1275505107,23428586,23926932,1278176725]){
  const r=roads.byId.get(id)
  const s=r.segments.find(q=>(clearance(q.a.x,q.a.z)>0)!==(clearance(q.b.x,q.b.z)>0))
  const rev=clearance(s.a.x,s.a.z)<0
  assert.ok(!rev||!r.one)
  const heading=angle({seg:s,rev})
  let lo=rev?1:0,hi=1-lo
  for(let k=0;k<17;k++){
    const t=(lo+hi)/2,p=onSeg(s,t)
    if(clearance(p.x,p.z)>0)lo=t
    else hi=t
  }
  const {x,z}=onSeg(s,lo,(rev?-1:1)*laneOffset(r,rev))
  samples.push({name:r.name,x,z,heading,y:roads.height(s,lo),id})
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--disable-renderer-backgrounding']})
const page=await browser.newPage({viewport:{width:1280,height:800}})
const errors=[],results=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'&&window.game?0:raf(fn)
})
try{
  await page.goto(app,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game,null,{timeout:65000})
  await page.evaluate(()=>{
    const g=window.game
    const notify=g.hud.notify.bind(g.hud)
    g.notes=[]
    g.hud.notify=(message,...args)=>{g.notes.push(message);notify(message,...args)}
  })
  for(const q of samples){
    const result=await page.evaluate(async q=>{
      const g=game,s=g.state,dx=Math.sin(q.heading),dz=-Math.cos(q.heading)
      const frame=()=>new Promise(requestAnimationFrame)
      const initial=g.taxi.book.dinars,startDamage=g.taxi.book.damage,impacts=[]
      if(!await g.go(q.x-dx*75,q.z-dz*75,q.heading,true,q.y))throw Error('Approach '+q.name)
      g.notes.length=0
      // Approach a few metres before the surveyed limit with no steering.
      // The taxi should coast over it and stay where it is, balance unchanged.
      g.physics.reset(q.x-dx*9,q.y,q.z-dz*9,q.heading,10)
      // Reserve the actual approach for the player, as a normal new spawn does.
      g.traffic.reset(s)
      for(let i=0;i<100;i++){
        g.tick(.04)
        for(const {id,energy,wheel} of s.impacts)if(energy>.014)impacts.push([i,id,energy,s.x,s.z,!!wheel])
        if(i%4===0||i>36)await frame()
      }
      const recovered=g.taxi.book.damage
      for(let i=0;i<22;i++)g.tick(.016)
      return {x:s.x,z:s.z,y:s.y,heading:s.heading,surface:s.surface,name:q.name,notes:g.notes.slice(),credit:g.taxi.book.dinars-initial,impacts,approach:recovered-startDamage,after:g.taxi.book.damage-recovered,err:g.view.renderer.getContext().getError()}
    },q)
    const a=clearance(result.x,result.z)
    const b=clearance(result.x+35*Math.sin(result.heading),result.z-35*Math.cos(result.heading))
    results.push({...result,before:a,ahead:b})
    await page.screenshot({path:folder+'/'+q.id+'.jpg',quality:88})
    console.log(q.name,result.surface,Math.round(a),Math.round(b),result.notes)
    assert.ok(a<0&&b<a,JSON.stringify(result))
    assert.ok(result.notes.some(m=>m.startsWith('Old map')),JSON.stringify(result.notes))
    assert.equal(result.err,0)
    assert.equal(result.credit,0)
    // Cars and potholes beyond the border are normal hazards. Still reject
    // fixed obstacles, hard landings and wheel impacts on the boundary.
    assert.deepEqual(result.impacts.filter(([,id,,x,z,wheel])=>
      typeof id!=='number'&&!(wheel&&id==='@ground'&&clearance(x,z)<-10)),[])
    assert.equal(result.after,0)
    assert.deepEqual(errors,[])
  }
}finally{
  writeFileSync(folder+'/results.json',JSON.stringify({errors,results},null,2))
  await browser.close()
}
