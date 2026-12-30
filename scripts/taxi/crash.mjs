// Run a real Rapier impact, start again from the same street and hit another
// obstacle until the gauge reaches zero. No writes to the cash or damage.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-webgl','--ignore-gpu-blocklist','--no-first-run']})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='frame'&&window.game?0:raf(f)
})
fs.mkdirSync('artifacts/impact',{recursive:true})
const shot=async name=>page.screenshot({path:'artifacts/impact/'+name+'.jpg',quality:94})
try{
  await page.goto('http://127.0.0.1:5173')
  await page.waitForFunction(()=>!!window.game)
  await page.keyboard.press('Enter')
  const next=async n=>page.evaluate(n=>{
    const {view,car,state:s,taxi,command,keys,tick}=game
    const h=taxi.book.condition,startS=[s.x,s.z]
    const draw=view.draw.bind(view),mirror=car.renderMirror.bind(car)
    view.draw=()=>{};car.renderMirror=()=>{}
    keys.add('KeyW')
    let i=0
    const impacts=[]
    for(;i<50*18;i++){
      if(i>Math.round(n%3*18+175))keys.add(n%4===2?'KeyA':'KeyD')
      if(s.gear===1&&s.speed>7&&!s.shifting)command('upshift')
      if(s.gear===2&&s.speed>14&&!s.shifting)command('upshift')
      tick(1/50)
      for(const p of s.impacts)if(p.energy>.01)impacts.push([p.id,p.energy.toFixed(3)])
      if(taxi.wrecked||taxi.book.condition!==h)break
    }
    view.draw=draw;car.renderMirror=mirror
    keys.clear()
    tick(.02)
    draw()
    return {i,startS,x:s.x,z:s.z,impacts,health:taxi.book.condition,stage:taxi.stage,old:h}
  },n)
  const body=()=>page.evaluate(()=>{
    const {car,taxi}=game
    let bent=0,displacement=0
    for(const part of car.body.surfaces??[]){
      const before=part.positions.array,now=part.part.geometry.getAttribute('position').array
      for(let i=0;i<before.length;i++)if(before[i]!==now[i]){
        bent++
        displacement+=Math.abs(before[i]-now[i])
      }
    }
    return {condition:taxi.book.condition,dents:taxi.book.dents.length,bent,displacement}
  })
  const refresh=async()=>{
    await page.reload()
    await page.waitForFunction(()=>!!window.game)
    await page.evaluate(()=>game.tick(1/30))
  }
  let last=100
  // A full shift now has 4,000 durability points.
  for(let i=0;i<22;i++){
    const p=await next(i)
    console.log(i,JSON.stringify(p))
    assert.ok(p.old<=last,'a new start cannot restore condition')
    last=p.health
    if(!p.health)break
    await page.evaluate(()=>{for(let n=0;n<7;n++)game.tick(.016)})
    await shot('bump'+i)
    if(!i){
      const d=await body()
      console.log('impact',d)
      assert.ok(d.dents&&d.bent&&d.displacement)
      await refresh()
      assert.deepEqual(await body(),d)
      await shot('reloaded')
      await page.keyboard.press('Enter')
      continue
    }
    await page.evaluate(()=>{const {x,z,heading,y}=game.state;return game.go(x,z,heading,false,y,false,true)})
  }
  // The scene plays first: gray, pulling back, with the slip still to come.
  const scene=()=>page.evaluate(()=>{
    const {view,car,wreck}=game
    return {playing:wreck.playing,inside:view.inCabin,gray:getComputedStyle(document.querySelector('#world')).filter,
      away:view.camera.position.distanceTo(car.root.position),slip:!document.querySelector('#totaled').hidden}
  })
  const run=async seconds=>{
    await page.evaluate(n=>{for(let i=0;i<n;i++)game.tick(1/60)},Math.round(seconds*60))
    await page.waitForTimeout(seconds*1000)
  }
  await run(.4);const early=await scene();await shot('rekt-early')
  await run(1.6);const middle=await scene();await shot('rekt-middle')
  await run(2);const late=await scene();await shot('rekt-late')
  console.log('scene',early,middle,late)
  for(const s of [early,middle,late])assert.ok(s.playing&&!s.inside&&!s.slip&&s.gray.includes('grayscale'))
  assert.ok(late.away>early.away+3)
  await run(1.2)
  await page.locator('#totaled').waitFor({state:'visible',timeout:3200})
  await page.waitForTimeout(560)
  await shot('totaled')
  assert.match(await page.locator('#ride-state').textContent(),/Shift over/)
  assert.ok(await page.locator('.vozi-phone').evaluate(el=>el.inert))
  await page.locator('.vozi-phone canvas').evaluate(el=>el.toDataURL()).then(data=>{
    fs.writeFileSync('artifacts/impact/totaled-phone.png',Buffer.from(data.split(',')[1],'base64'))
  })
  assert.equal(last,0)
  await refresh()
  assert.equal((await body()).condition,0)
  await page.locator('#totaled').waitFor({state:'visible',timeout:4100})
  await page.keyboard.press('w')
  await page.keyboard.press('c')
  await page.keyboard.press('r')
  assert.equal(await page.evaluate(()=>game.taxi.wrecked),true)
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>game.taxi.stage==='offer')
  await page.evaluate(()=>game.tick(1/30))
  assert.deepEqual(await page.evaluate(()=>[game.taxi.book.condition,game.taxi.book.dinars,game.view.inCabin,game.taxi.fare.name]),[100,0,true,'Mila'])
  await page.locator('#totaled').waitFor({state:'hidden',timeout:2500})
  await shot('restarted')
  assert.ok(await page.locator('.vozi-phone').evaluate(el=>!el.inert))
  assert.deepEqual(await body(),{condition:100,dents:0,bent:0,displacement:0})
  assert.deepEqual(errors,[])
} catch(e){
  console.log(errors)
  await shot('failed')
  throw e
}finally{await browser.close()}
