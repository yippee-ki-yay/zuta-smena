import {chromium} from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
const cases=process.argv.slice(2)
const browser=await chromium.launch({
  channel:process.env.CHROME_CHANNEL||'chrome',headless:true,
  args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--enable-webgl','--ignore-gpu-blocklist','--no-first-run']
})
fs.mkdirSync('artifacts',{recursive:true})
const page=await browser.newPage({viewport:{width:Number(process.env.WIDTH||1440),height:Number(process.env.HEIGHT||900)},deviceScaleFactor:Number(process.env.DPR||1)})
// Keep the exact module set loaded at the start during long route tests.
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.stack)})
page.on('console',m=>{
 if(m.type()==='error')errors.push(m.text())
 if(!m.text().startsWith('[vite]')&&!m.text().includes('GPU stall'))console.log(m.type(),m.text().slice(0,4200))
})
page.on('requestfailed',r=>console.log('failed',r.url(),r.failure()?.errorText))
page.on('response',r=>{if(r.status()>=400)console.log('bad response',r.status(),r.url())})
const url=process.env.GAME_URL||'http://127.0.0.1:5173'
const print=async label=>{
  await page.screenshot({path:path.join('artifacts',label+'.jpg'),quality:93})
  console.log(label,await page.evaluate(()=>{
    const {state:s,city,view}=window.game
    const gl=view.renderer.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const result={x:s.x.toFixed(1),z:s.z.toFixed(1),h:s.heading.toFixed(2),y:s.y.toFixed(1),speed:(s.speed*3.6).toFixed(2),ground:s.surface,tiles:city.tiles.size,models:city.places.size,...view.renderer.info.render}
    if(ext&&view.renderer.info.render.frame<100)result.gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
    return result
  }))
}
try{
 const start=Date.now()
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>!!window.game,{},{timeout:25000})
 console.log('ready',Date.now()-start)
 await page.waitForTimeout(1550)
 await print('opening')
 for(const c of cases){
   if(c==='cockpit'||c==='chase'){
     await page.evaluate(c=>{game.view.mode=['chase','cockpit'].indexOf(c);game.view.reset()},c)
   }else if(c==='perf'){
     const fps=await page.evaluate(async()=>{
       let prev=performance.now(),all=[]
       for(let i=0;i<75;i++){await new Promise(requestAnimationFrame);let t=performance.now();all.push(t-prev);prev=t}
       all.sort((a,b)=>a-b)
       return [1000*all.length/all.reduce((a,b)=>a+b),all[37],all[70]]
     })
     console.log('fps / median ms / 95th',fps)
   }else if(c==='drive'){
     await page.keyboard.down('w')
     await page.waitForTimeout(4100)
     await page.keyboard.up('w')
   }else if(c.startsWith('go,')){
     await page.evaluate(async args=>window.game.go(...args),c.slice(3).split(',').map(Number))
   }else if(c.startsWith('yaw,')){
     await page.evaluate(([yaw,tilt])=>{const v=game.view;v.intro=false;v.orbit=yaw-game.state.heading;v.tilt=tilt??0;v.hold=100},c.slice(4).split(',').map(Number))
   }else if(c.startsWith('key,')){
     await page.keyboard.press(c.slice(4))
   }else if(c.startsWith('wait,'))await page.waitForTimeout(Number(c.slice(5)))
   await page.waitForTimeout(560)
   await print(c.replaceAll(',','_'))
 }
 if(errors.length)process.exitCode=1
} catch(e) {
 console.log('test failed',e)
 await page.screenshot({path:'artifacts/error.jpg'})
 process.exitCode=1
} finally {await browser.close()}
