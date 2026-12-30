// Exercise the browser's real audio graph and animated rider. Positions are
// staged to keep this separate from the full driving replay.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/dialogue'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--disable-background-timer-throttling','--disable-renderer-backgrounding','--ignore-gpu-blocklist','--enable-webgl',
  '--disable-backgrounding-occluded-windows','--no-first-run']})
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1})
const errors=[],voices=[]
page.on('pageerror',e=>errors.push(e.stack))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
page.on('response',r=>{if(r.url().includes('/audio/dialogue/'))voices.push([r.status(),r.url().split('/').at(-1)])})
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'&&window.game?0:raf(fn)
})
const shot=async name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:94})
try{
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>!!window.game)
  await page.waitForTimeout(670)
  // Hold the greeting until after boarding. The phone must not print it early.
  let release
  const held=new Promise(resolve=>{release=resolve})
  await page.route('**/audio/dialogue/f-intro.mp3',async route=>{await held;await route.continue()})
  await page.keyboard.press('k')
  await page.keyboard.press('Enter')
  await page.evaluate(async()=>{
    const {taxi:t,physics,audio,view,car,tick}=game
    await audio.unlock()
    if(!audio.voices)throw Error('Missing voice player')
    const ctx=audio.context,a=audio.voices
    const meter=ctx.createAnalyser()
    meter.fftSize=1024
    a.out.connect(meter)
    window.meter=meter
    window.amplitude=()=>{
      const data=new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(data)
      return Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length)
    }
    const draw=view.draw.bind(view),mirror=car.renderMirror.bind(car)
    window.jumpTicks=(n,dt=.05)=>{
      view.draw=()=>{};car.renderMirror=()=>{}
      for(let i=0;i<n-1;i++)tick(dt)
      view.draw=draw;car.renderMirror=mirror
      tick(dt)
    }
    window.jumpTicks(15)
    const p=t.fare.pickup
    physics.reset(p.x,t.roads.land.at(p.x,p.z),p.z,p.heading)
    view.reset()
    window.jumpTicks(85)
    view.orbit=1.32;view.tilt=-.115;view.hold=100
    if(t.stage!=='riding')throw Error(t.stage+' at '+t.distance)
  })
  assert.ok(await page.evaluate(()=>game.audio.voices.talking&&!game.taxi.messageFor&&!game.taxi.message))
  release()
  await page.waitForFunction(()=>game.audio.voices.mouth>.21&&window.amplitude()>.013,null,{timeout:6000})
  const result=await page.evaluate(async()=>{
    const {audio,taxi,radio,passenger,tick}=game
    const actor=audio.voices,samples=[]
    for(let i=0;i<10;i++){
      tick(.043)
      samples.push([actor.mouth,window.amplitude(),passenger.rig.mesh.morphTargetInfluences[0],radio.attenuation])
      await new Promise(resolve=>setTimeout(resolve,17))
    }
    return {samples,scene:taxi.message,busy:actor.talking}
  })
  await shot('mila')
  assert.ok(result.busy&&result.scene)
  assert.ok(result.samples.some(([x,y])=>x>.28&&y>.006))
  assert.ok(result.samples.every(([x,_,lip])=>Math.abs(x-lip)<.46))
  assert.ok(result.samples.at(-1)[3]<.33)
  console.log('First line and synced mouth',JSON.stringify(result.samples.slice(2,5)))
  await page.keyboard.press('m')
  await page.waitForTimeout(220)
  assert.ok(await page.evaluate(()=>game.audio.voices.paused&&!game.audio.voices.active&&window.amplitude()<.01))
  await page.keyboard.press('m')
  await page.waitForFunction(()=>game.audio.voices.talking&&window.amplitude()>.02)
  await page.waitForFunction(()=>!game.audio.voices.talking)
  await page.evaluate(()=>{
    game.view.reset()
    window.jumpTicks(295)
  })
  await page.waitForFunction(()=>game.audio.voices.talking&&game.taxi.story.active&&window.amplitude()>.015)
  await shot('ask')
  await page.keyboard.down('h')
  await page.evaluate(()=>window.jumpTicks(5))
  await page.keyboard.up('h')
  await shot('reply')
  assert.equal(await page.evaluate(()=>game.taxi.story.bonus),60)
  await page.keyboard.press('o')
  await page.waitForTimeout(145)
  assert.ok(await page.evaluate(()=>game.prefs.muted&&!!game.taxi.message&&!game.audio.voices.talking&&window.amplitude()<.01))
  await page.keyboard.press('o')
  await page.evaluate(()=>{
    const {taxi:t,physics,view}=game
    const q=t.fare.drop
    physics.reset(q.x,t.roads.land.at(q.x,q.z),q.z,q.heading)
    view.reset();window.jumpTicks(13)
  })
  await page.waitForFunction(()=>game.audio.voices.talking&&game.taxi.stage==='leaving'&&window.amplitude()>.01)
  console.log('Audio responses',JSON.stringify(voices))
  assert.ok(voices.every(([status])=>status===200))
  assert.ok(voices.some(([,file])=>file==='f-intro.mp3'))
  assert.ok(voices.some(([,file])=>file==='f-hello.mp3'))
  assert.ok(voices.some(([,file])=>file==='f-thanks.mp3'))
  console.log('Pause, mute, recovery, radio attenuation, honk bonus and farewell OK')
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.log(errors)
  await browser.close()
}
