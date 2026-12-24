// Beginner-fare balance sweep. Exercise the same first trip from different
// points in the 32 s signal cycle. No writes to the clock, route or payment.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='.cache/first-fare'
mkdirSync(out,{recursive:true})
const delays=process.env.DELAYS?.split(',').map(Number)??[1,9,17,25]
const speeds=process.env.SPEEDS?.split(',').map(Number)??[10,13]
const hz=30
const chrome=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--ignore-gpu-blocklist','--enable-webgl','--no-first-run']})
const page=await chrome.newPage({viewport:{width:960,height:600}})
const errors=[],report=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))})
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='frame'&&window.game?0:raf(f)
})
try{
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>!!window.game)
  await page.waitForTimeout(900)
  await page.evaluate(async()=>{
    const {Chauffeur}=await import('/scripts/taxi/pilot.mjs')
    const {inspectQueue}=await import('/scripts/taxi/pilot-queue.mjs')
    const {tick,taxi,state:s,view,car,input,command,physics}=game
    // Continue simulating everything between observations, skipping GPU calls.
    const draw=view.draw.bind(view)
    view.draw=()=>{}
    car.renderMirror=()=>{}
    window.restart=()=>command('restartShift')
    window.balance=async({delay,speed,hz})=>{
      const drive=new Chauffeur(game,{speed})
      const brake={steer:0,throttle:0,brake:1}
      let seconds=0,longest=0,idle=0,used=0,shifts=0,impacts=0,last='offer',lost=0
      let loading=0,unloading=0,rideKg=0
      const events=[]
      input.poll=()=>{
        const wait=taxi.locked||!taxi.active||(taxi.stage==='riding'&&taxi.elapsed<2.1)
        const pedals=wait?brake:drive.pedals(1/hz)
        return {...pedals,clutch:0,handbrake:false,brakeOnly:true,lookBack:false,horn:taxi.story.name==='hello'&&taxi.story.active}
      }
      for(let k=0;k<(220+delay)*hz;k++){
        if(taxi.stage==='offer'&&seconds>=delay)command('accept')
        if(s.gear===1&&s.speed>7&&!s.shifting){command('upshift');shifts++}
        if(s.gear===2&&s.speed<3.3&&!s.shifting){command('downshift');shifts++}
        tick(1/hz)
        const mass=physics.mass
        if(mass>775&&mass<845){
          if(taxi.stage==='boarding')loading++
          if(taxi.stage==='leaving')unloading++
        }
        seconds+=1/hz
        if(taxi.stage!==last){events.push([taxi.stage,+seconds.toFixed(1)]);last=taxi.stage}
        if(taxi.stage==='riding'){
          if(rideKg&&rideKg!==mass)throw Error('Passenger load changed during the ride')
          rideKg=mass
          used+=1/hz
          if(Math.abs(s.speed)<.26)idle+=1/hz
          else idle=0
          longest=Math.max(idle,longest)
        }
        impacts+=s.impacts.length
        lost=Math.max(lost,taxi.book.damage)
        if(taxi.stage==='receipt'||taxi.stage==='missed'||taxi.wrecked)break
        if(k%45===0)await new Promise(r=>setTimeout(r,1))
      }
      const ok=taxi.stage==='receipt'
      if(!ok)draw()
      return {delay,kmh:Math.round(3.6*speed),ok,reason:ok?'':taxi.reason,earned:taxi.book.dinars,used:+used.toFixed(1),
        spare:+taxi.remaining.toFixed(1),wait:+longest.toFixed(1),shifts,impacts,lost,dist:Math.round(drive.distance),
        loading,unloading,rideKg,emptyKg:physics.mass,events,queue:ok?undefined:inspectQueue(game)}
    }
  })
  for(const speed of speeds)for(const delay of delays){
    await page.evaluate(()=>window.restart())
    await page.waitForFunction(()=>game.taxi.stage==='offer'&&game.taxi.book.rides===0)
    const {queue,events,...result}=await page.evaluate(options=>window.balance(options),{speed,delay,hz})
    report.push({...result,events})
    console.log(JSON.stringify(result))
    if(queue){
      const path=out+'/s'+speed+'-d'+delay
      writeFileSync(path+'.json',JSON.stringify(queue,null,2))
      await page.screenshot({path:path+'.jpg',quality:92})
    }
    writeFileSync(out+'/report.json',JSON.stringify(report,null,2)+'\n')
  }
  assert.deepEqual(errors,[])
  assert.ok(report.every(r=>r.ok&&!r.impacts&&!r.lost&&r.dist>430&&r.earned>=450))
  assert.ok(report.every(r=>r.loading>10&&r.unloading>10&&r.rideKg===845&&r.emptyKg===775))
}finally{await chrome.close()}
