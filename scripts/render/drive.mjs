// Wall-clock benchmark. A virtual gamepad accepts the offer, picks up Mila
// and drives the first leg. No simulation or rendering calls are overridden.
import {chromium} from 'playwright-core'
import {forecast} from './forecast.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const [tag='drive',q='1',dpr='1',weather='dry',duration='35']=process.argv.slice(2)
assert.match(tag,/^[\w-]+$/)
const out='artifacts/render/'+tag
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl','--ignore-gpu-blocklist','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling','--disable-renderer-backgrounding'
]})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:+dpr})
const problems=[]
page.on('pageerror',e=>problems.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/INVALID_|NaN|CONTEXT_LOST|unrenderable/.test(m.text()))problems.push(m.text().slice(0,260))})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(q=>{
  localStorage.setItem('bg45.settings',JSON.stringify({quality:+q,muted:true}))
  const pad=window.pad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
},q)
try{
  const now=Date.now()
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game,null,{timeout:45000})
  if(weather==='storm'){
    // Put the entire sample inside the same peak-strength weather cycle.
    // The normal gusts, lights, tyre grip and wiper motor continue to run.
    await page.evaluate(async()=>{
      const {Weather}=await import('/src/weather.ts')
      Object.assign(game.weather,new Weather(()=>1))
      game.weather.advance(95)
    })
  }else await page.evaluate(forecast,weather==='rain')
  console.log('Ready',Date.now()-now,'ms')
  await page.waitForTimeout(1700)
  const record=await page.evaluate(async seconds=>{
    const {Chauffeur}=await import('/scripts/taxi/pilot.mjs')
    const {state:s,taxi:t,view:v}=game
    const drive=new Chauffeur(game,{speed:10}),p=v.pipeline
    const button=(i,n)=>{pad.buttons[i].value=+n;pad.buttons[i].pressed=!!n}
    const start=await new Promise(requestAnimationFrame)
    let previous=start,lastStage='',metres=0,max=0,g=0
    const list=[],events=[]
    for(;;){
      const at=await new Promise(requestAnimationFrame)
      const ms=at-previous,elapsed=(at-start)/1000
      previous=at
      const dt=Math.min(ms/1000,.065),a=drive.pedals(dt)
      pad.axes[0]=Math.sign(a.steer)*(.124+.876*Math.min(1,Math.abs(a.steer)))
      button(7,a.throttle);button(6,a.brake)
      const offer=t.stage==='offer'&&t.elapsed>.6
      button(3,offer);button(4,offer)
      button(10,t.stage==='riding'&&t.story.active&&t.story.name==='hello')
      button(12,s.gear===1&&s.speed>7&&!s.shifting)
      button(13,s.gear===2&&s.speed<3.3&&!s.shifting)
      if(lastStage!==t.stage){
        events.push([elapsed,t.stage,metres])
        lastStage=t.stage
      }
      g=Math.max(g,s.gear)
      metres+=Math.abs(s.speed)*dt;max=Math.max(max,s.speed)
      list.push([+elapsed.toFixed(4),+ms.toFixed(2),+s.speed.toFixed(3),p.stats.width,p.stats.height,p.budget.scale])
      if(elapsed>=seconds)break
    }
    const gl=v.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {events,metres,peakKmh:max*3.6,gear:g,condition:t.book.condition,gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      wet:game.weather.wet,
      renderer:p.stats,draw:[gl.drawingBufferWidth,gl.drawingBufferHeight],rain:game.weather.rain,night:v.time===2,quality:v.quality,
      error:gl.getError(),list}
  },+duration)
  const {list,...meta}=record
  function metrics(rows){
    const ms=rows.map(r=>r[1]).sort((a,b)=>a-b)
    const total=ms.reduce((a,b)=>a+b,0)
    return {count:ms.length,hz:+(ms.length/total*1e3).toFixed(2),median:ms[ms.length>>1],p95:ms[Math.floor(ms.length*.95)],p99:ms[Math.floor(ms.length*.99)],worst:ms.at(-1)}
  }
  const data={...meta,all:metrics(list),moving:metrics(list.filter(row=>row[2]>1.5)),scale:[...new Set(list.map(row=>row.at(-1)))],problems}
  writeFileSync(out+'/frames.csv','seconds,ms,metresPerSecond,width,height,scale\n'+list.map(r=>r.join(',')).join('\n'))
  writeFileSync(out+'/stats.json',JSON.stringify(data,null,2))
  console.log(JSON.stringify(data))
  await page.screenshot({path:out+'/driving.jpg',quality:95})
  assert.deepEqual(problems,[])
  assert.equal(meta.error,0);assert.ok(meta.night)
  if(weather==='storm')assert.equal(meta.wet,1)
  if(+duration>=26){
    assert.ok(meta.events.some(row=>row[1]==='riding'))
    assert.equal(meta.gear,2);assert.ok(meta.metres>51);assert.equal(meta.condition,100)
  }
}finally{await browser.close()}

