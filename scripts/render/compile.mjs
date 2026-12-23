// Measure first-play stalls when the driver compiles a new graphics variant.
// Starts a spare, temporary browser without accessing personal browser data.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [tag='start',url='http://127.0.0.1:5173/']=process.argv.slice(2)
assert.match(tag,/^[a-z0-9-]+$/i)
mkdirSync('.cache/render',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl','--disable-renderer-backgrounding']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
await page.addInitScript((cold)=>{
  window.profile={gl:{},programs:[],delays:[],steps:[],samples:[],tasks:[]}
  const data=window.profile,round=n=>+n.toFixed(2)
  let last,active=true
  const sources=new WeakMap(),programs=new WeakMap()
  const prototype=WebGL2RenderingContext.prototype
  for(const k of ['attachShader','getProgramInfoLog','getAttribLocation','getProgramParameter','createShader','getShaderParameter','getShaderInfoLog','compileShader','linkProgram','getUniformLocation','drawElements','getActiveUniform','checkFramebufferStatus','getError','shaderSource','texImage2D','texStorage2D','texSubImage2D','texImage3D','getParameter','generateMipmap','useProgram','drawBuffers','drawArrays']){
    const func=prototype[k]
    const metrics=data.gl[k]={calls:0,ms:0,max:0}
    prototype[k]=function(...args){
      if(!active)return func.apply(this,args)
      const t=performance.now()
      if(cold&&k==='shaderSource'&&args[1].includes('roadLightSource')){
        // Use a unique, imperceptible change for an uncached Metal program.
        args[1]=args[1].replace(/}\s*$/, 'pc_fragColor.rgb*=1.0000'+cold+';\n}')
      }
      if(k==='shaderSource'&&args[1].includes('pc_fragColor'))sources.set(args[0],args[1])
      if(k==='attachShader'&&sources.has(args[1])){
        const str=sources.get(args[1])
        const info={
          name:str.match(/#define SHADER_NAME (.*)/)?.[1]||str.match(/#define SHADER_TYPE (.*)/)?.[1],
          time:round(t),bytes:str.length,lights:str.includes('roadLightSource'),ready:0,delay:0
        }
        programs.set(args[0],info)
        data.programs.push(info)
      }
      const val=func.apply(this,args)
      const end=performance.now(),delay=round(end-t)
      if(k==='getProgramInfoLog'&&programs.has(args[0]))Object.assign(programs.get(args[0]),{ready:round(t),delay})
      metrics.calls++;metrics.ms+=delay;metrics.max=Math.max(metrics.max,delay)
      if(delay>6)data.delays.push([k,round(t),delay])
      return val
    }
  }
  new PerformanceObserver(entries=>{if(active)for(const e of entries.getEntries())data.tasks.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})
  new MutationObserver(()=>{
    const splash=document.getElementById('splash')
    if(!splash)return
    const step=splash.hidden?'play':document.getElementById('pct')?.textContent
    if(!step||last===step||!active)return
    data.steps.push([step,Math.round(performance.now())])
    last=step
    if(step==='play'){
      const watch=()=>{
        data.samples.push(Math.round(performance.now()))
        if(data.samples.length<20)requestAnimationFrame(watch)
        else active=false
      }
      requestAnimationFrame(watch)
    }
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})
},process.argv.includes('--cold')?String(Math.floor(10000+Math.random()*89000)):'')
try{
  await page.goto(url)
  await page.waitForFunction(()=>profile.samples.length>=20,null,{timeout:60000})
  const report=await page.evaluate(()=>profile)
  writeFileSync('.cache/render/'+tag+'.json',JSON.stringify(report,null,2))
  console.log('Milestones',JSON.stringify(report.steps.slice(-10)),JSON.stringify(report.samples))
  console.log('Main thread',JSON.stringify(report.tasks.filter(t=>t[1]>=100)))
  console.log('GL',JSON.stringify(Object.entries(report.gl).sort((a,b)=>b[1].ms-a[1].ms).slice(0,6)))
  console.log('Slow calls',JSON.stringify(report.delays.sort((a,b)=>b[2]-a[2]).slice(0,8)))
  assert.deepEqual(errors,[])
}finally{await browser.close()}

