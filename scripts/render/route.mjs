// Run against the dev build. No private hooks or QA controls in a release.
// node scripts/render/route.mjs http://127.0.0.1:5173 after drone
import {chromium} from 'playwright-core'
import {forecast} from './forecast.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const [host='http://127.0.0.1:5173',tag='current',...args]=process.argv.slice(2)
assert.match(tag,/^[\w-]+$/)
const out='artifacts/render/'+tag
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--ignore-gpu-blocklist','--enable-webgl','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
const page=await browser.newPage({viewport:{width:+process.env.WIDTH||1440,height:+process.env.HEIGHT||900},deviceScaleFactor:+process.env.DPR||1})
const errors=[],report={}
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
page.on('console',msg=>{
  const what=msg.text()
  if(msg.type()==='error'||/INVALID_|Invalid framebuffer|too many active|unrenderable|GL_INVALID|NaN/.test(what))errors.push(what)
  if(!what.startsWith('[vite]')&&!what.includes('GPU stall')&&errors.length<10)console.log(msg.type(),what.slice(0,4000))
})
page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(({q,freeze,ldr})=>{
  localStorage.setItem('bg45.settings',JSON.stringify({quality:q,muted:true}))
  if(ldr){
    const old=WebGL2RenderingContext.prototype.getExtension
    WebGL2RenderingContext.prototype.getExtension=function(k){return /color_buffer_(half_)?float/i.test(k)?null:old.call(this,k)}
  }
  if(freeze){
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>f.name==='frame'&&window.game?0:raf(f)
  }
},{q:+process.env.QUALITY||(+process.env.QUALITY===0?0:1),freeze:args.includes('freeze'),ldr:args.includes('ldr')})
async function record(name){
  const count=+process.env.FRAMES||130
  const info=await page.evaluate(async({count,perf,freeze})=>{
    const {view:v,state,city}=game
    const {renderer:r}=v
    const gl=r.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const gpu=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
    const times=[]
    const samples=perf?count:0
    for(let i=0;i<samples+20;i++){
      const t=await new Promise(requestAnimationFrame)
      if(freeze)game.tick(1/60)
      if(i>=19)times.push(t)
    }
    const diffs=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    const round=n=>+n.toFixed(2)
    const fps=diffs.length?{hz:round(1000*samples/(times.at(-1)-times[0])),median:round(diffs[samples>>1]),p95:round(diffs[Math.floor(samples*.95)])}:{}
    const {x,y,z,heading}=state
    return {gpu,err:gl.getError(),...fps,size:[r.domElement.width,r.domElement.height],...r.info.render,geometry:r.info.memory.geometries,textures:r.info.memory.textures,programs:r.info.programs.length,tiles:city.tiles.size,x,y,z,heading,details:v.pipeline?.stats}
  },{count,perf:args.includes('perf'),freeze:args.includes('freeze')})
  report[name]=info
  console.log(name,JSON.stringify(info))
  writeFileSync(out+'/timing.json',JSON.stringify(report,null,2))
  if(!args.includes('noshot'))await page.screenshot({path:out+'/'+name+'.png'})
  assert.equal(info.err,0)
  assert.equal(errors.length,0)
}
const control=k=>page.evaluate(k=>game.command(k),k)
try{
  const start=Date.now()
  await page.goto(host,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game||document.querySelector('#splash button'),null,{timeout:48000})
  report.load=Date.now()-start
  console.log('Ready',report.load,'ms')
  await page.waitForTimeout(1200)
  if(args.includes('inspect')){
    console.log(JSON.stringify(await page.evaluate(()=>{
      const mats=new Map(),groups=[],dynamic=[],geos=new Map()
      const add=(set,k,obj)=>{if(!set.has(k))set.set(k,[]);set.get(k).push(obj)}
      for(const root of game.view.scene.children){
        let n=0
        root.traverse(m=>{
          if(!m.geometry)return
          n++
          const o={id:m.id,name:m.name||m.parent.name||root.name,root:root.name,mat:m.material?.type,
            attrs:Object.keys(m.geometry.attributes).join(','),inst:m.count,auto:m.matrixAutoUpdate}
          add(mats,m.material,o);add(geos,m.geometry,o)
          if(m.matrixAutoUpdate||m.isInstancedMesh)dynamic.push(o)
        })
        groups.push([root.name,root.type,n])
      }
      return {groups,shared:[...mats.values()].filter(k=>k.length>1).map(k=>[k.length,k.slice(0,4).map(m=>m.name)]),
        geometry:[...geos.values()].filter(k=>k.length>1).map(k=>[k.length,k.slice(0,4).map(m=>m.name)]),dynamic}
    })))
  }
  if(args.includes('clean'))await control('hud')
  const initial=await page.evaluate(()=>[game.view.time,game.view.lights,game.view.inCabin])
  if(args.includes('default'))assert.deepEqual(initial,[2,true,true])
  else if(initial[0]!==0)await page.evaluate(()=>game.view.setTime(0))
  await record('cabin')
  if(!args.includes('quick')){
    await control('camera');await page.waitForTimeout(280);await record('chase')
    if(!args.includes('pair')){
      if(args.includes('default'))await control('time')
      await control('time');await record('dusk')
      await control('time');await record('night')
      await page.evaluate(forecast,true);await record('rain')
      await control('camera');await record('rain-cabin')
      await control('time');await record('wet-day')
      await page.evaluate(forecast,false)
      await page.evaluate(async()=>{
        const {start}=await import('/scripts/slavija/route.ts')
        await game.go(start.x,start.z,start.h,true,undefined,true)
      })
      await page.waitForFunction(()=>Math.abs(game.state.z-922)<60&&Math.abs(game.state.x-496)<20)
      await page.waitForTimeout(1100)
      await record('slavija')
      await control('camera');await record('slavija-chase')
    }
  }
  assert.deepEqual(errors,[])
}catch(e){
  writeFileSync(out+'/errors.json',JSON.stringify(errors,null,2))
  await page.screenshot({path:out+'/error.png'}).catch(()=>{})
  throw e
}finally{await browser.close()}
