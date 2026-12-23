// node scripts/render/weather.mjs [http://127.0.0.1:5173] [--quick] [--complete]
// Observe the first rain in real time by default. --quick advances only the
// dev weather clock to the approach. --complete waits for natural drying too.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {forecast} from './forecast.mjs'
const host=process.argv.slice(2).find(a=>!a.startsWith('--'))||'http://127.0.0.1:5173'
const quick=process.argv.includes('--quick'),whole=process.argv.includes('--complete')
const out='artifacts/render/weather'+(quick?'-quick':'')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--ignore-gpu-blocklist','--enable-webgl','--mute-audio','--disable-renderer-backgrounding',
  '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
const errors=[],report={}
page.on('pageerror',e=>errors.push(e.message))
page.on('console',msg=>{
  const text=msg.text()
  if(msg.type()==='error'||/INVALID_|Invalid framebuffer|too many active|unrenderable|GL_INVALID|NaN|CONTEXT_LOST/.test(text)){
    errors.push(text);console.error(text.slice(0,1000))
  }
})
page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url())})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
// A returning player's obsolete wet-weather preference must be ignored.
await page.addInitScript(()=>localStorage.setItem('bg45.settings',JSON.stringify({rain:true,muted:true})))
const key=code=>page.keyboard.press(code)
const wait=(fn,timeout=30000)=>page.waitForFunction(fn,null,{timeout})
const state=()=>page.evaluate(()=>{
  const {weather:w,view:v,car,effects,roads,state:s}=game
  const gl=v.renderer.getContext(),tips=[...document.querySelectorAll('#keytips kbd')].map(el=>el.textContent)
  return {clock:v.palette.time.value,time:v.time,rain:w.rain,clouds:w.clouds,wet:w.wet,surface:v.palette.rain.value,road:roads.wet,
    lights:v.lights,beams:v.headlights.map(l=>l.intensity>0),sun:v.sun.intensity,fog:v.fog.density,
    glass:car.rain.level,wiper:car.wiperPosition,streaks:effects.rain.visible,grip:roads.ground(s.x,s.z,s.y).grip,
    mirror:v.palette.mirror.uniforms.reflectionReady.value,cuts:v.pipeline.stats.cuts,
    tips,paused:!game.menu.root.hidden,error:gl.getError(),lost:gl.isContextLost()}
})
async function shot(name){
  const s=report[name]=await state()
  console.log(name,...[s.clock,s.rain,s.wet,s.grip,s.wiper].map(n=>n.toFixed(3)),'lights',s.lights)
  assert.equal(s.error,0);assert.equal(s.lost,false);assert.deepEqual(errors,[])
  assert.equal(s.surface,s.wet);assert.equal(s.road,s.wet)
  assert.deepEqual(s.beams,[s.lights,s.lights])
  await page.screenshot({path:out+'/'+name+'.jpg',quality:94})
  return s
}
try{
  await page.goto(host,{waitUntil:'domcontentloaded'})
  await wait(()=>!!window.game,50000)
  const start=await shot('start')
  assert.deepEqual([start.time,start.rain,start.wet,start.lights],[2,0,0,true])
  assert.deepEqual(start.tips,['Enter','W','S','A','D','Q','E','H'])
  assert.equal(await page.locator('.switches button').count(),4)
  assert.equal(await page.locator('#toggleRain').count(),0)
  assert.equal(await page.evaluate(()=>'rain' in game.prefs),false)
  await key('KeyO')
  await key('KeyT')
  await wait(()=>game.view.time===0&&!game.view.lights)
  const dry=await shot('day')
  assert.equal(dry.rain,0)
  if(quick)await page.evaluate(()=>{while(game.weather.clouds<.18)game.weather.advance(1)})
  await wait(()=>game.weather.clouds>.24&&!game.weather.rain,120000)
  const front=await shot('clouds')
  assert.ok(front.sun<dry.sun&&front.fog>dry.fog&&!front.wet)
  await wait(()=>game.weather.rain>.125,60000)
  const onset=await shot('onset')
  if(!quick)assert.ok(onset.clock>=45&&onset.clock<72)
  assert.ok(onset.lights&&onset.streaks&&onset.rain>onset.wet)
  await key('Escape')
  await page.locator('#resume').waitFor({state:'visible'})
  const pause=await shot('pause')
  await page.waitForTimeout(450)
  const later=await state()
  for(const k of ['clock','rain','wet','wiper'])assert.equal(pause[k],later[k],k+' while paused')
  await page.getByRole('button',{name:'Controls',exact:true}).click()
  await shot('controls')
  await key('Escape')
  await wait(()=>game.weather.wet>.85&&game.weather.rain>.58,60000)
  const soaking=await shot('rain')
  assert.ok(soaking.glass>.56&&soaking.grip<dry.grip-.2&&soaking.lights)
  assert.ok(soaking.cuts-dry.cuts<12,'frequent temporal resets during the weather transition')
  await wait(()=>game.car.wiperPosition>.2&&game.car.wiperPosition<.49)
  const first=await state()
  await wait(()=>game.car.wiperPosition>.81&&game.car.wiperPosition<1.47)
  assert.ok((await state()).wiper>first.wiper)
  await key('KeyC')
  await wait(()=>!game.view.inCabin)
  await shot('chase')
  await key('KeyC')
  if(!whole)await page.evaluate(()=>{while(game.weather.rain>0)game.weather.advance(.5)})
  await wait(()=>game.weather.rain===0&&!game.effects.rain.visible&&game.car.wiperPosition===0,170000)
  const end=await shot('after')
  assert.ok(end.wet>.62&&end.grip<dry.grip-.14)
  if(!whole)await page.evaluate(()=>game.weather.advance(39))
  await wait(()=>!game.view.lights&&!game.car.rain.level&&game.weather.wet<.6,130000)
  const clearing=await shot('clearing')
  assert.ok(clearing.wet>0&&clearing.grip>end.grip)
  if(!whole)await page.evaluate(()=>{while(game.weather.wet>0)game.weather.advance(.5)})
  await wait(()=>!game.weather.wet&&!game.roads.wet,120000)
  const clear=await shot('dry')
  assert.equal(clear.grip,dry.grip);assert.equal(clear.lights,false)
  await key('Enter')
  await wait(()=>game.taxi.stage==='pickup'&&!document.querySelector('#keytips [data-key=Enter]'))
  await shot('pickup')
  // Advance through a second shower. Check the signal stalk and an actual
  // stalled-engine restart before crossing between sheltered and open roads.
  await page.evaluate(forecast,true)
  await wait(()=>game.effects.rain.visible&&game.car.wiperPosition>.12)
  await key('Comma')
  await wait(()=>game.car.switches.signal===-1&&game.car.switches.stalk.rotation.z>.1,3000)
  await key('Comma')
  await key('KeyG')
  await wait(()=>game.state.transmission==='clutch'&&game.state.gear===0)
  await page.keyboard.down('ShiftLeft')
  await key('Digit1')
  await page.keyboard.up('ShiftLeft')
  await wait(()=>game.state.stalled,5000)
  await page.keyboard.down('ShiftLeft')
  await key('KeyI')
  await wait(()=>!game.state.stalled&&game.car.switches.start>.5,3000)
  const ignition=await shot('ignition')
  assert.ok(ignition.streaks&&ignition.rain>.45&&ignition.tips.includes('H'))
  await key('Digit0')
  await page.keyboard.up('ShiftLeft')
  await key('KeyG')
  await key('KeyG')
  await page.keyboard.down('KeyH')
  await wait(()=>game.car.arms.honking&&document.querySelector('#keytips.honking'),3000)
  await page.keyboard.up('KeyH')
  async function driveTo(x,z,y){
    assert.ok(await page.evaluate(([x,z,y])=>game.go(x,z,undefined,false,y),[x,z,y]))
  }
  await driveTo(40.057,-470.272,107.42)
  await wait(()=>!game.effects.rain.visible&&game.car.wiperPosition===0,8000)
  const tunnel=await shot('tunnel')
  assert.ok(tunnel.wet>.8&&tunnel.grip===1&&tunnel.lights)
  await driveTo(-1153.02,-522.355,85.12)
  await wait(()=>game.effects.rain.visible&&game.car.wiperPosition>.2,8000)
  const bridge=await shot('bridge')
  assert.ok(bridge.grip<.8&&bridge.wet>.8&&bridge.lights)
  assert.deepEqual(errors,[])
  console.log('Automatic weather and control checks passed')
}catch(e){
  await page.screenshot({path:out+'/error.png'}).catch(()=>{})
  throw e
}finally{
  writeFileSync(out+'/report.json',JSON.stringify({report,errors},null,2))
  await browser.close()
}
