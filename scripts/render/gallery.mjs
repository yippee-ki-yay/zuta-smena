// Capture the same in-engine camera sequence on two builds, without HUD chrome.
// Usage node scripts/render/gallery.mjs http://127.0.0.1:5187/ previous
import {chromium} from 'playwright-core'
import {forecast} from './forecast.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const [url='http://127.0.0.1:5173/',label='updated']=process.argv.slice(2)
assert.match(label,/^[\w-]+$/)
const folder='artifacts/render/gallery/'+label
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--ignore-gpu-blocklist','--enable-webgl','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'
]})
const page=await browser.newPage({viewport:{width:1920,height:1200},deviceScaleFactor:1})
const errors=[],frames={}
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/INVALID_|Invalid framebuffer|too many active|unrenderable|GL_INVALID|NaN/.test(m.text()))errors.push(m.text().slice(0,360))})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(()=>{
  localStorage.setItem('bg45.settings',JSON.stringify({quality:1,muted:true}))
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'&&window.game?0:raf(fn)
})
const wait=ms=>page.waitForTimeout(ms)
async function capture(name,period,inside=false,rain=false,orbit=0,tilt=0,frames=40){
  await page.evaluate(forecast,rain)
  const result=await page.evaluate(async({period,inside,orbit,tilt,frames})=>{
    const {view:v,tick,state:s}=game
    v.setTime(period)
    v.mode=inside?1:0
    v.reset()
    v.orbit=orbit;v.tilt=tilt;v.hold=50
    for(let i=0;i<frames;i++){
      tick(1/60)
      if(i%4===3&&i+1<frames)await new Promise(requestAnimationFrame)
    }
    const r=v.renderer,gl=r.getContext()
    return {picture:r.domElement.toDataURL('image/png').split(',')[1],name:document.title,period:v.time,
      position:[s.x,s.y,s.z],view:[...v.camera.position.toArray(),...v.camera.quaternion.toArray()],error:gl.getError()}
  },{period,inside,orbit,tilt,frames})
  const {picture,...meta}=result
  assert.equal(meta.error,0)
  assert.deepEqual(errors,[])
  assert.ok(picture.length>150000)
  writeFileSync(folder+'/'+name+'.png',Buffer.from(picture,'base64'))
  console.log(name,meta.period,meta.view.map(n=>n.toFixed(3)).join(' '),picture.length)
  return meta
}
try{
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game&&!!window.game.view.skies[1],null,{timeout:55000})
  await page.evaluate(()=>game.command('hud'))
  await wait(1150)
  frames.cabin=await capture('cabin',2,true)
  frames.curb=await capture('curb',2,false,false,-.49,.036)
  frames.street=await capture('street',0,false,false,-.27,.041)
  frames.golden=await capture('golden',1,false,false,.33,.09)
  frames.rain=await capture('rain',2,false,true,.36,.05)
  frames.shelter=await capture('shelter',2,true,true,0,0,110)
  await page.evaluate(forecast,false)
  await page.evaluate(async()=>{
    if(!await game.go(500,877,0))throw Error('Unable to reach Slavija')
  })
  await wait(900)
  frames.square=await capture('square',2,false,false,-.235,-.025)
  frames.jet=await capture('jet',2,false,false,-.48,.05)
  frames.centre=await capture('centre',0,false,false,-.29,.01)
  frames.late=await capture('late',1,false,false,-.32,.015)
  frames.wet=await capture('wet',2,false,true,-.18,.016)
  writeFileSync(folder+'/frames.json',JSON.stringify(frames,null,2))
}finally{
  if(errors.length)console.log('Errors',errors.slice(0,3))
  await browser.close()
}

