// Real browser cold start, then a reload in the same unsigned Chrome profile.
// Pass in a direct game URL. This runs only on demand and records file paths
// and timings without cookies, query strings or local storage.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {beginShift} from '../start.mjs'
const url=new URL(process.argv[2]),id=process.argv[3]||'load'
assert.match(id,/^[a-zA-Z0-9-]+$/)
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--ignore-gpu-blocklist','--enable-webgl','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
const errors=[]
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&m.text().includes('preload'))errors.push(m.text().slice(0,160))})
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),new URL(r.url()).pathname])})
await page.addInitScript(()=>{
  performance.setResourceTimingBufferSize(2000)
  const times=window.stages=[]
  let prev
  new MutationObserver(()=>{
    const el=document.getElementById('splash')
    if(!el)return
    const state=el.hidden?'play':document.getElementById('pct')?.textContent
    if(state&&state!==prev)times.push([state,Math.round(performance.now())])
    prev=state
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})
})
mkdirSync('.cache/bench',{recursive:true})
try{
 for(const step of ['cold','warm']){
   const result=await page.goto(url.toString(),{waitUntil:'domcontentloaded',timeout:45000})
   assert.ok(result.ok())
   await page.locator('#splash').waitFor({state:'hidden',timeout:60000})
   await beginShift(page)
   await page.locator('.vozi-phone[data-state="offer"]').waitFor({state:'visible',timeout:60000})
   const fps=await page.evaluate(async()=>{
     const frames=[]
     for(let i=0;i<=125;i++)frames.push(await new Promise(requestAnimationFrame))
     const diffs=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b)
     return {fps:Math.round(1000*(frames.length-1)/(frames.at(-1)-frames[0])),med:Math.round(diffs[62]),p95:Math.round(diffs[118])}
   })
   const data=await page.evaluate(()=>({
     stages,files:performance.getEntriesByType('resource').filter(e=>e.name.startsWith('http')).map(e=>({
       path:new URL(e.name).pathname,start:Math.round(e.startTime),end:Math.round(e.responseEnd),size:e.transferSize,bytes:e.decodedBodySize,from:e.initiatorType
     }))
   }))
   data.fps=fps
   const ready=data.stages.find(q=>q[0]==='play')[1]
   const mb=Math.round(data.files.filter(e=>e.end<=ready).reduce((a,b)=>a+b.size,0)/1e5)/10
   writeFileSync('.cache/bench/'+id+'-'+step+'.json',JSON.stringify(data,null,2))
   console.log(step,ready+' ms',mb+' MB',JSON.stringify(fps),JSON.stringify(data.stages))
   if(process.argv.includes('--cold'))break
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
