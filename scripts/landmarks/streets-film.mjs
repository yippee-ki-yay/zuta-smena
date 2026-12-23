// Record short, independent drives along the routes in the street tour.
// Dev only. Each shot is a continuous drive at 30 simulation ticks per second.
// node --import tsx scripts/landmarks/streets-film.mjs [--proof]
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {streetStarts} from '../../src/places.ts'
import {forecast} from '../render/forecast.mjs'

const hz=30,proof=process.argv.includes('--proof')
const width=proof?960:1600,height=Math.round(width*9/16)
const dir='.cache/streets/'+(proof?'takes':'film')
const only=new RegExp(process.env.ONLY||'.')
// Slug, district, camera, light, shower, speed, duration, gaze in screen fractions.
const shots=[
  ['vasina','Stari grad',0,2,false,8.1,5,[[.268,.593],[.415,.483],[.634,.436]],.6],
  ['prolaz','Studentski trg',1,2,false,8.6,8.4,[[.53,.314],[.50,.36],[.5,.399]],2.1],
  ['petar','Dorćol',1,0,false,5.6,4.6,[[.586,.311],[.708,.298],[.874,.304]],1.3,[-242,-1246.6]],
  ['dusan','Dorćol',0,2,false,3.6,3.5,[[.594,.482],[.724,.517],[.768,.449]],.38],
  ['kaplari','Novi Beograd',0,0,false,7.8,5,[[.641,.466],[.758,.396],[.812,.408]],1.1,[-2042,-483]],
  ['merkator','Novi Beograd',1,2,false,8.4,4.6,[[.536,.336],[.247,.343],[.338,.311]],1.3],
  ['nusiceva','Stari grad',1,2,true,6.2,5.6,[[.607,.396],[.701,.334],[.52,.384]],1.6]
].filter(([id])=>only.test(id))
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--enable-webgl','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/INVALID_|NaN/.test(m.text()))errors.push(m.text().slice(0,200))})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'&&window.game?0:raf(fn)
  localStorage.setItem('bg45.settings',JSON.stringify({quality:1}))
})
const report=[]
let n=0
try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/')
  await page.waitForFunction(()=>!!window.game)
  await page.evaluate(async({hz,proof})=>{
    const g=window.game
    if(!proof){
      const {soundtrack}=await import('/scripts/taxi/take.mjs')
      await soundtrack(g,hz)
    }
    g.command('free')
    g.command('hud')
    const title=document.createElement('div')
    title.id='reel'
    title.innerHTML='<div class="borough"><i></i><span></span></div><strong></strong>'
    document.body.appendChild(title)
    const source=document.createElement('div')
    source.id='reel-source'
    source.innerText='© OpenStreetMap contributors'
    document.body.appendChild(source)
    const style=document.createElement('style')
    style.textContent=`
      #notices{display:none!important}
      #reel,#reel-source{pointer-events:none;position:fixed;z-index:1000;color:white}
      #reel{left:0;top:0;padding:2.7vw 0 0 3.05vw;width:54vw;height:28vh;
        text-shadow:0 1px 6px #080a12a1;background:radial-gradient(ellipse at left top,#0c0e16ce 0%,transparent 71%)}
      #reel .borough{color:#ffcf56;text-transform:uppercase;font:800 .87vw/1 "Manrope Variable",Arial,sans-serif;letter-spacing:.175em;display:flex;align-items:center;gap:.67vw}
      #reel i{width:1.92vw;height:1.07vw;margin-left:.13vw;background:conic-gradient(#ffca46 25%,transparent 0 50%,#ffca46 0 75%,transparent 0) 0 0/.73vw .73vw;transform:skewX(-16deg)}
      #reel strong{display:block;font:italic 800 2.85vw/1.08 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:-.016em;margin-top:.36vw}
      #reel-source{right:.78vw;bottom:.68vw;font:600 .69vw/1 Manrope,Arial,sans-serif;color:#ffffffbb;text-shadow:0 1px 3px #111;background:#0c0c133d;padding:.2vw .34vw;border-radius:.18vw}
    `
    document.head.appendChild(style)
    const draw=g.view.draw.bind(g.view),mirror=g.car.renderMirror.bind(g.car)
    let render
    g.view.draw=()=>{if(render)draw()}
    g.car.renderMirror=(r,scene)=>{if(render){if(g.car.rearView)g.car.rearView.updated=-Infinity;mirror(r,scene)}}
    window.startShot=async({shot,point})=>{
      const [id,area,mode,period,wet,goal,duration,looks,runUp,position]=shot
      if(g.view.time!==period)g.view.setTime(period)
      const [u,v]=position||[point.x,point.z]
      if(!await g.go(u,v,point.heading))throw Error(id+' failed')
      g.view.mode=mode
      g.view.reset()
      g.trams.prime(g.state,period===2||wet)
      title.querySelector('span').textContent=area
      title.querySelector('strong').textContent=point.title
      const s=g.state,events=[],x=s.x,z=s.z,h=s.heading
      const c=Math.cos(h),si=Math.sin(h)
      let steer=0,throttle=0,brake=0,shifts=0
      g.input.poll=()=>({steer,throttle,brake,horn:false,lookBack:false,clutch:0,handbrake:false,brakeOnly:true})
      const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b))
      const smooth=x=>x*x*(3-2*x)
      const lerp=(a,b,t)=>a+(b-a)*t
      window.moveShot=async(index,paint)=>{
        const t=index/hz,p=clamp(t/duration),i=p<.5?0:1,k=smooth(p*2-i)
        const gaze=looks[i].map((v,j)=>lerp(v,looks[i+1][j],k))
        g.view.look(...gaze)
        const error=goal-s.speed
        throttle=t < -runUp?0:clamp(.13+.45*error,0,.949)
        brake=t < -runUp?0:clamp(-.3*error)
        const lateral=(s.x-x)*c+(s.z-z)*si
        steer=clamp(-1.4*(s.heading-h)-.188*lateral,-.372,.372)
        if(s.gear===1&&s.speed>6.18&&!s.shifting){g.command('upshift');shifts++}
        render=paint
        title.style.opacity=String(clamp(1-(t-2.69)/.69))
        g.tick(1/hz)
        for(const v of s.impacts)if(v.energy>0)events.push([v.id,+v.energy.toFixed(3),index])
        if(!proof&&index>=0)await window.audioFrame()
        return {id,frames:index+1,shifts,events,distance:+Math.hypot(s.x-x,s.z-z).toFixed(2),speed:+s.speed.toFixed(2),lateral:+lateral.toFixed(2),gear:s.gear,at:[s.x,s.z]}
      }
      await document.fonts.ready
    }
  },{hz,proof})
  for(const shot of shots){
    const id=shot[0],point=streetStarts.get(id)
    await page.evaluate(p=>window.startShot(p),{shot,point})
    await page.evaluate(forecast,shot[4])
    await page.waitForTimeout(290)
    await page.evaluate(async n=>{for(let i=-n;i<0;i++)await window.moveShot(i,i>=-9)},18+Math.round(hz*shot[8]))
    let row
    const count=Math.round(shot[6]*hz),snap=new Set([0,Math.floor(count*.25),Math.floor(count*.5),Math.floor(count*.75),count-1])
    let a=0
    for(let i=0;i<count;i++){
      const capture=!proof||snap.has(i)
      row=await page.evaluate(([i,paint])=>window.moveShot(i,paint),[i,capture])
      if(capture)await page.screenshot({path:dir+'/'+(proof?id+'-'+a++:'f'+String(n).padStart(5,'0'))+'.jpg',quality:proof?90:95})
      n++
    }
    console.log(id,row.frames,row.shifts,row.distance,row.speed,row.lateral,row.events.length,JSON.stringify(row.events.slice(0,2)))
    report.push(row)
    fs.writeFileSync(dir+'/results.json',JSON.stringify({hz,width,height,n,report,errors},null,2))
  }
  if(!proof){
    const bytes=await page.evaluate(()=>window.finishAudio())
    const fd=fs.openSync(dir+'/drive.s16le','w'),size=1024*768
    for(let offset=0;offset<bytes;offset+=size){
      const raw=await page.evaluate(([a,b])=>window.pcm(a,b),[offset,size])
      fs.writeSync(fd,Buffer.from(raw,'base64'))
    }
    fs.closeSync(fd)
    assert.equal(bytes,Math.round(48000*n/hz)*4)
  }
  assert.deepEqual(errors,[])
  assert.ok(report.every(r=>r.events.length===0&&r.distance>8))
  console.log(n+' frames recorded at '+hz+' fps')
}finally{await browser.close()}

