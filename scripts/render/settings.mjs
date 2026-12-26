// node scripts/render/settings.mjs [http://127.0.0.1:5173]
// Exercise the actual game settings, inputs, reloads and PNG download on a dev build.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'

const host=process.argv[2]||'http://127.0.0.1:5173'
const out='artifacts/render/settings'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--ignore-gpu-blocklist','--enable-webgl','--mute-audio','--disable-renderer-backgrounding',
  '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1,
  reducedMotion:'no-preference',acceptDownloads:true})
const errors=[],report={}
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
page.on('console',msg=>{
  const what=msg.text()
  if(msg.type()==='error'||/INVALID_|Invalid framebuffer|too many active|unrenderable|GL_INVALID|NaN|CONTEXT_LOST/.test(what)){
    errors.push(what)
    console.error(what.slice(0,4000))
  }
})
page.on('response',r=>{if(r.status()>=400)errors.push(`HTTP ${r.status()} ${r.url()}`)})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))

async function load(){
  if(page.url()==='about:blank')await page.goto(host,{waitUntil:'domcontentloaded'})
  else await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game||document.querySelector('#splash button'),null,{timeout:48000})
  assert.ok(await page.evaluate(()=>!!window.game),'Dev game did not load')
  assert.ok(await page.evaluate(()=>game.view.pipeline.hdr),'These checks need an HDR-capable WebGL2 device')
}
const key=code=>page.keyboard.press(code)
async function check(label,want={}){
  // Give resize/input events a draw, including the single redraw when paused.
  const s=await page.evaluate(async()=>{
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
    const {view:v,menu,prefs,car}=game,{renderer:r,pipeline:p}=v,gl=r.getContext()
    const {width,height,shutter,cuts}=p.stats
    const saved=JSON.parse(localStorage.getItem('bg45.settings')||'{}')
    return {
      paused:!menu.root.hidden,cabin:v.inCabin,orbit:v.orbit,time:v.time,auto:v.automaticLights,
      lights:v.lights,beams:v.headlights.map(h=>h.intensity>0),lit:car.root.getObjectByName('Headlamps').material.emissiveIntensity>1,
      quality:v.sun.shadow.camera.right<79?-1:v.quality,profile:p.quality,pref:prefs.quality,savedQuality:saved.quality,
      beamMaps:v.headlights.map(h=>[h.shadow.intensity>0,h.shadow.map?.width||0]),
      reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
      blur:p.motionBlur,prefBlur:prefs.motionBlur,savedBlur:saved.motionBlur,shutter,cuts,
      size:[innerWidth,innerHeight],aspect:v.camera.aspect,canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      render:[width,height],scale:p.budget.scale,lost:gl.isContextLost(),error:gl.getError()
    }
  })
  report[label]=s
  assert.deepEqual(errors,[],label)
  assert.equal(s.lost,false,label)
  assert.equal(s.error,0,label)
  for(const [k,val] of Object.entries(want))assert.deepEqual(s[k],val,label+' '+k)
  assert.deepEqual(s.beams,[s.lights,s.lights],label+' headlights')
  assert.equal(s.lit,s.lights,label+' lamp material')
  assert.equal(s.quality,s.pref,label+' quality preference')
  assert.equal(s.profile,Math.max(0,s.quality),label+' render profile')
  assert.equal(s.prefBlur,s.blur,label+' blur preference')
  assert.equal(s.aspect,s.size[0]/s.size[1],label+' camera aspect')
  assert.ok(s.canvas.every(n=>n>0),label+' drawing buffer')
  assert.deepEqual(s.render,s.canvas.map(n=>Math.round(n*s.scale)),label+' render dimensions')
  if(s.paused||!s.blur)assert.equal(s.shutter,0,label+' shutter')
  console.log(label,s.canvas.join('x'),s.paused?'paused':'live','quality',s.quality,'shutter',s.shutter)
  return s
}
async function quality(paused){
  let cuts=await page.evaluate(()=>game.view.pipeline.stats.cuts)
  // Low is the first button and -1 in the settings.
  for(const q of [0,-1,2,1]){
    const button=page.locator(`#qualityChoices [data-index="${q+1}"]`)
    // The menu is hidden during a live drive. Dispatch its ordinary handler
    // without opening the menu or touching renderer state directly.
    if(paused)await button.click()
    else await button.evaluate(el=>el.click())
    const s=await check((paused?'paused-':'live-')+q,{paused,quality:q,savedQuality:q})
    assert.equal(await button.getAttribute('aria-pressed'),'true')
    assert.ok(s.cuts>cuts,'Changing quality should invalidate temporal history')
    for(const [shadow,width] of s.beamMaps){
      assert.equal(shadow,q>0)
      assert.equal(width,[0,640,1024][Math.max(0,q)])
    }
    cuts=s.cuts
    assert.deepEqual(s.canvas,s.size.map(n=>Math.floor(n*(q<0?.62:[.76,1,1.18][q]))))
  }
}
async function photo(canvas){
  const [file]=await Promise.all([page.waitForEvent('download'),key('KeyX')])
  assert.match(file.suggestedFilename(),/^Beograd-.*\.png$/)
  const path=out+'/photo.png'
  await file.saveAs(path)
  const image=sharp(path),{format,width,height}=await image.metadata()
  assert.equal(format,'png')
  assert.deepEqual([width,height],canvas,'Photo should resolve at full canvas size')
  const channels=(await image.stats()).channels.slice(0,3)
  report.photo={width,height,channels:channels.map(({mean,stdev})=>({mean,stdev}))}
  assert.ok(channels.every(c=>c.mean>5&&c.stdev>8),'Saved photo was blank or flat')
}
try{
  await load()
  const first=await check('night',{paused:false,cabin:true,time:2,auto:true,lights:true,quality:1,reduced:false,blur:true})
  assert.ok(first.shutter>0,'Normal motion should activate the shutter')
  await key('KeyT');await check('day',{time:0,lights:false,auto:true})
  await key('KeyT');await check('dusk',{time:1,lights:true,auto:true})
  await key('KeyL');await check('override',{time:1,lights:false,auto:false})
  await key('KeyT');await check('night-again',{time:2,lights:true,auto:true})
  await key('KeyC');await check('chase',{cabin:false})
  // A held drag turns the view the way the mouse travels. Hovering does not.
  await page.mouse.move(520,272);await page.mouse.down();await page.mouse.move(920,272,{steps:8});await page.mouse.up()
  await page.waitForFunction(()=>game.view.orbit>.5,null,{timeout:5000})
  await check('chase-look',{cabin:false})
  await key('KeyC')
  await page.mouse.move(920,276);await page.mouse.down();await page.mouse.move(520,276,{steps:8});await page.mouse.up()
  await page.waitForFunction(()=>game.view.orbit<-.5,null,{timeout:5000})
  await check('driver-look',{cabin:true})
  await key('KeyZ')
  await page.waitForFunction(()=>Math.abs(game.view.orbit)<.005,null,{timeout:5000})
  await quality(false)
  await key('Escape')
  await quality(true)
  const blur=page.locator('#motionBlur')
  assert.ok(await blur.isEnabled()&&await blur.isChecked())
  await blur.uncheck()
  await check('blur-off',{paused:true,blur:false,savedBlur:false})
  await page.setViewportSize({width:853,height:607})
  await check('paused-resize',{paused:true,canvas:[853,607]})
  await key('Escape')
  await page.setViewportSize({width:1280,height:720})
  const resized=await check('live-resize',{paused:false,canvas:[1280,720],blur:false})
  await photo(resized.canvas)
  await check('after-photo',{paused:false,blur:false})
  await load()
  await check('saved-off',{reduced:false,blur:false,savedBlur:false})
  await page.evaluate(()=>localStorage.removeItem('bg45.settings'))
  await page.emulateMedia({reducedMotion:'reduce'})
  await load()
  await check('reduced-default',{reduced:true,blur:false})
  await key('Escape')
  assert.equal(await blur.isChecked(),false)
  await blur.check()
  await check('blur-on',{paused:true,reduced:true,blur:true,savedBlur:true})
  await key('Escape')
  assert.ok((await check('resumed',{paused:false,blur:true})).shutter>0)
  await load()
  assert.ok((await check('saved-on',{reduced:true,blur:true,savedBlur:true})).shutter>0)
  assert.deepEqual(errors,[])
  console.log('Render settings checks passed')
}catch(e){
  await page.screenshot({path:out+'/error.png'}).catch(()=>{})
  throw e
}finally{
  writeFileSync(out+'/report.json',JSON.stringify({report,errors},null,2))
  await browser.close()
}
