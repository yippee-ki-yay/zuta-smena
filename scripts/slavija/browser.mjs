// End-to-end acceptance ride on the real loaded map. The robot only operates
// normal driver controls. Camera, NPCs, props, audio and rendering use game.tick.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {forecast} from '../render/forecast.mjs'

const hz=+(process.env.HZ||30)
const taxi=process.argv.includes('--taxi')
const shots=process.argv.includes('--shots')
const simulate=process.argv.includes('--simulate')&&taxi
const film=(simulate||process.argv.includes('--film'))&&taxi
const record=film&&!simulate||process.argv.includes('--record')
const proof=film&&process.argv.includes('--proof')
const movie=process.env.CAPTURE||'.cache/ride'
const width=+(process.env.WIDTH||1440),height=+(process.env.HEIGHT||900)
const wish=+(process.env.WISH||8)
const lag=+(process.env.DELAY||(film?2.45:0))
const dry=!process.argv.includes('--rain')
const night=!process.argv.includes('--day')
const frameRate=proof?6:record?1:shots?Math.ceil(hz/5):Math.ceil(hz/2)
const dir=taxi?'artifacts/taxi':'artifacts/ride'
if(record)fs.mkdirSync(movie,{recursive:true})
if(shots)fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--disable-background-timer-throttling','--disable-renderer-backgrounding','--ignore-gpu-blocklist','--enable-webgl',
  '--disable-backgrounding-occluded-windows','--no-first-run','--autoplay-policy=no-user-gesture-required',
]})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
const errors=[]
page.on('pageerror',e=>errors.push(e.stack))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'&&window.game?0:raf(fn)
})
try{
  const now=Date.now()
  await page.goto(process.env.DEV_URL||'http://127.0.0.1:5173')
  await page.waitForFunction(()=>!!window.game)
  if(film&&record){
    await page.evaluate(async()=>{
      await document.fonts.ready
      const splash=document.querySelector('#splash')
      splash.hidden=false
      document.getElementById('load-stats').style.visibility='hidden'
      await splash.querySelector('img').decode()
    })
    await page.screenshot({path:movie+'/title.jpg',quality:97})
    await page.evaluate(()=>document.getElementById('splash').hidden=true)
  }
  await page.waitForTimeout(970)
  await page.evaluate(forecast,!dry)
  await page.evaluate(async({hz,wish,lag,night,frameRate,record,taxi,shots,film,proof})=>{
    const {pilot}=await import('/scripts/slavija/pilot.mjs')
    const {start,SlavijaRun}=await import('/scripts/slavija/route.ts')
    const {shiftStart}=await import('/src/taxi/dispatch.ts')
    const {angle,laneOffset}=await import('/src/geo.ts')
    const {state:s,traffic,trams,view,command,car,input,tick,taxi:shift,passenger}=game
    const run=new SlavijaRun()
    if(view.time!==(night?2:0))view.setTime(night?2:0)
    const a=taxi?shiftStart:start
    const ok=await game.go(a.x,a.z,a.h,true,undefined,true)
    if(!ok)throw Error('Start failed')
    if(taxi)shift.first()
    else run.start()
    let animate,action,chauffeur
    if(film){
      const {soundtrack,passengerRide}=await import('/scripts/taxi/take.mjs')
      if(record)await soundtrack(game,hz)
      animate=passengerRide(game,hz)
      const {Chauffeur}=await import('/scripts/taxi/pilot.mjs')
      chauffeur=new Chauffeur(game,{speed:wish})
    }
    const initMoney=shift.book.dinars
    const stages=new Set(),bay={path:[],elapsed:0,along:58}
    const waiting={steer:0,throttle:0,brake:1,handbrake:false,brakeOnly:true}
    const curb=(nearby)=>{
      const target=shift.target
      if(!target)return waiting
      const d=Math.hypot(target.x-s.x,target.z-s.z)
      if(d<1.55)return waiting
      const speed=Math.min(shift.pickup?4.45:wish,Math.sqrt(3.75*(d-1.55)))
      const pt=(a,offset=0)=>({x:target.x+a*Math.sin(target.heading)+offset*Math.cos(target.heading),
        z:target.z-a*Math.cos(target.heading)+offset*Math.sin(target.heading)})
      const route=shift.rides.route
      if(!shift.pickup&&d>28&&route){
        const along=route.distance-(shift.rides.step?.remaining??route.distance)
        const line=route.legs.filter(l=>l.along+l.distance>along+5&&l.along<along+68)
          .map(l=>{
            const h=angle(l),offset=laneOffset(l.seg.road,l.rev,1)
            return {x:l.end.x+offset*Math.cos(h),z:l.end.z+offset*Math.sin(h)}
          })
        bay.path=[s,...line,pt(0),pt(8)]
      }else bay.path=[s,...(d>14?[pt(-7,-.4)]:[]),pt(0),pt(8)]
      bay.elapsed+=1/hz
      return pilot(s,bay,nearby,speed)
    }
    let door=0
    let i=0,render=true,passing=0,highest=0,shifts=0,done=0
    const hits=[]
    const draw=view.draw.bind(view),mirror=car.renderMirror.bind(car)
    view.draw=()=>{if(render)draw()}
    car.renderMirror=(r,scene)=>{if(render){if(record&&car.rearView&&i%2===0)car.rearView.updated=-Infinity;mirror(r,scene)}}
    let controls
    input.poll=()=>{
      const nearby=[]
      traffic.colliders(s.x,s.z,26,nearby)
      trams.colliders(s.x,s.z,26,nearby)
      passing=Math.max(passing,nearby.length)
      let pedals=waiting
      if(i>=lag*hz){
        if(taxi){
          if(shift.stage==='offer')command('accept')
          if(!action?.waiting&&shift.active&&!shift.locked)pedals=chauffeur?{...waiting,...chauffeur.pedals(1/hz)}:curb(nearby)
        }else if(run.active)pedals=pilot(s,run,nearby,wish)
      }
      return controls={...pedals,horn:action?.horn??(taxi&&shift.story.active&&shift.story.name==='hello'),lookBack:false,clutch:0}
    }
    window.ride=n=>{
      const events=[]
      for(let j=0;j<n;j++){
        if(s.gear===1&&s.speed>7&&!s.shifting){command('upshift');shifts++}
        if(s.gear===2&&s.speed<3.3&&!s.shifting){command('downshift');shifts++}
        render=i%frameRate===0||!proof&&j===n-1||(!taxi&&!run.active)
        if(film)action=animate(i)
        else if(record&&i===Math.floor(hz*.67))command('power')
        tick(1/hz)
        if(!taxi)run.update(1/hz,s)
        for(const e of s.impacts)if(e.energy>0)hits.push([e.id,e.energy,+s.x.toFixed(1),+s.z.toFixed(1)])
        highest=Math.max(highest,Math.abs(s.speed))
        stages.add(shift.stage)
        door=Math.max(door,passenger.doorOpen)
        if(taxi?shift.stage==='receipt'||shift.stage==='missed'||shift.wrecked:!run.active)done++
        i++
        if(done&&(!record||done>=hz*2.8)){
          if(taxi&&!record&&shots){
            for(let a=0;a<hz;a++){render=a===hz-1;tick(1/hz)}
          }else if(!render){render=true;draw()}
          break
        }
      }
      return {i,stage:shift.stage,stages:[...stages],door:+door.toFixed(2),reason:shift.reason,earned:shift.book.dinars-initMoney,
        fare:shift.charge,tip:shift.tip,stars:shift.stars,remain:Math.round(shift.remaining),x:+s.x.toFixed(1),z:+s.z.toFixed(1),gate:run.gate,status:run.status,
        speed:+(s.speed*3.6).toFixed(1),gear:s.gear,max:+(highest*3.6).toFixed(1),
        rain:game.weather.rain,wet:game.weather.wet,hits,damage:shift.book.severity/1000,passing,shifts,info:run.info,done,events}
    }
  },{hz,wish,lag,night,frameRate,record,taxi,shots,film,proof})
  const step=record?1:frameRate
  let result,stage='',gate=-1,stop=0,lastLog=-1,shot=0
  const jpg=(file,quality=93)=>page.screenshot({path:file,quality,timeout:45000})
  for(let f=0;f<hz*((taxi?190:84)+lag);f+=step){
    const p=result=await page.evaluate(n=>window.ride(n),step)
    if(film&&record)await page.evaluate(()=>window.audioFrame())
    if(record&&(!proof||f%frameRate===0))await jpg(movie+'/frame-'+String(f).padStart(5,'0')+'.jpg',96)
    if(shots&&(p.stage!==stage||p.gate!==gate||shot++%10===0||p.done||((p.stage==='boarding'||p.stage==='leaving')&&shot%3===0)))await jpg(dir+'/'+String(p.i).padStart(4,'0')+'-'+p.gate+'.jpg')
    const log=Math.floor(p.i/(5*hz))
    if(log!==lastLog||gate!==p.gate||p.stage!==stage||p.done===1){
      console.log((p.i/hz).toFixed(2),p.gate,p.status,p.stage,p.x,p.z,p.speed,'km/h',p.gear,p.info,'rain',p.rain.toFixed(2),'wet',p.wet.toFixed(2))
      lastLog=log
    }
    gate=p.gate;stage=p.stage
    if(p.done&&(!record||p.done>=hz*2.8))break
    if(!p.speed&&f/hz>lag+3)stop+=step;else stop=0
    if(stop>hz*(film?36:22))break
  }
  console.log(JSON.stringify({...result,ms:Date.now()-now}))
  if(film&&result.stage!=='receipt'){
    fs.mkdirSync(movie,{recursive:true})
    const actors=await page.evaluate(async()=>{
      const {inspectQueue}=await import('/scripts/taxi/pilot-queue.mjs')
      return inspectQueue(game)
    })
    fs.writeFileSync(movie+'/cars.queue.json',JSON.stringify(actors,null,2))
  }
  if(film&&record){
    const bytes=await page.evaluate(()=>window.finishAudio())
    const fd=fs.openSync(movie+'/drive.s16le','w')
    const size=1024*768
    for(let offset=0;offset<bytes;offset+=size){
      const raw=await page.evaluate(([a,b])=>window.pcm(a,b),[offset,size])
      fs.writeSync(fd,Buffer.from(raw,'base64'))
    }
    fs.closeSync(fd)
    fs.writeFileSync(movie+'/meta.json',JSON.stringify({hz,width,height,proof,frames:result.i,frameRate,bytes,seconds:result.i/hz},null,2))
  }
  assert.equal(errors.length,0)
  if(taxi){
    assert.equal(result.stage,'receipt')
    assert.ok(result.door>.9)
    assert.deepEqual(result.stages.filter(v=>v!=='offer'),['pickup','boarding','riding','leaving','receipt'])
    assert.ok(result.earned===result.fare+result.tip&&result.fare===450)
    assert.equal(result.gate,0)
    assert.equal(result.tip,140)
  }else {assert.equal(result.status,'won');assert.equal(result.gate,6)}
  assert.equal(result.damage,0)
  assert.equal(result.hits.length,0)
  assert.ok(result.passing>2&&result.shifts>=1)
} catch(e) {
  console.error(errors.join('\n'))
  await page.screenshot({path:'artifacts/slavija-ride-error.jpg',quality:92,timeout:30000})
  throw e
} finally {
  await browser.close()
}
