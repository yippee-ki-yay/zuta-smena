// Exercise the actual mouse, buttons and keyboard with the same game code players use.
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const prod=process.argv.includes('--prod')
const dir='artifacts/cabin'+(prod?'-prod':'')
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-webgl','--ignore-gpu-blocklist','--no-first-run']})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
const shot=async n=>{
  await page.waitForTimeout(415)
  await page.screenshot({path:dir+'/'+n+'.jpg',quality:94})
  console.log(n,await page.evaluate(()=>{
    const {x,y,width,height}=document.querySelector('.vozi-phone').getBoundingClientRect()
    const k=window.game?.view
    return [x,y,width,height,k?.orbit||0,k?.tilt||0].map(v=>+v.toFixed(2))
  }))
}
const key=code=>page.keyboard.press(code)
const move=async (x,y,s=9)=>{await page.mouse.move(x,y,{steps:s});await page.waitForTimeout(330)}
// Hold a button and the view turns the way the mouse travels. The first step only leaves the click slop.
const drag=async (x,y,dx,button='left')=>{
  await page.mouse.move(x,y)
  await page.mouse.down({button})
  await page.mouse.move(x+dx,y,{steps:9})
  await page.mouse.up({button})
  await page.waitForTimeout(330)
}
const gaze=()=>page.evaluate(()=>[game.view.orbit,game.view.tilt])
const state=async name=>page.waitForSelector('.vozi-phone[data-state="'+name+'"]',{state:'attached',timeout:30000})
try{
  await page.goto('http://127.0.0.1:'+(prod?4173:5173))
  await state('offer')
  await page.waitForTimeout(850)
  await shot('offer')
  // The pointer is a free cursor: neither a hover nor a click turns the view.
  await move(720,402)
  await move(1226,425);await move(100,380);await move(720,330)
  await page.mouse.down();await page.mouse.move(723,331);await page.mouse.up()
  if(!prod)assert.equal(await page.evaluate(()=>Math.abs(game.view.orbit)+Math.abs(game.view.tilt)),0)
  await drag(720,330,171);await shot('right')
  if(!prod)assert.ok(await page.evaluate(()=>game.view.orbit>.78))
  await drag(720,330,-360);await shot('left')
  if(!prod)assert.ok(await page.evaluate(()=>game.view.orbit<-.92))
  if(!prod)assert.equal(await page.evaluate(()=>document.querySelector('#world').classList.contains('panning')),false)
  await key('z');await shot('center')
  if(!prod)assert.ok(await page.evaluate(()=>Math.abs(game.view.orbit)<.03))
  for(const [width,height] of [[1366,768],[1280,800],[1440,960],[1120,800],[1024,768],[860,660],[715,900],[530,780],[1920,1080],[1440,900]]){
    await page.setViewportSize({width,height})
    await shot(width+'x'+height)
  }
  const b=await page.locator('#ride-yes').boundingBox()
  const rest=prod?[]:await gaze()
  await move(b.x+b.width*.5,b.y+b.height*.5)
  await page.locator('#ride-yes').click()
  if(!prod)assert.deepEqual(await gaze(),rest)
  await state('pickup');await shot('pickup')
  await page.locator('.drive-minimap').click()
  await page.locator('#atlas').waitFor({state:'visible'})
  await shot('map')
  await key('Escape')
  await key('y')
  await move(1357,692)
  await shot('console')
  if(!prod)assert.equal(await page.evaluate(()=>game.view.consoleView),true)
  await key('y')
  await key('c')
  await move(322,300)
  if(!prod)assert.equal(await page.evaluate(()=>Math.abs(game.view.orbit)),0)
  await drag(720,300,-160,'right');await shot('chase')
  if(!prod)assert.ok(await page.evaluate(()=>game.view.orbit<-.72&&!game.view.inCabin))
  await key('z');await shot('chase-front')
  await key('c');await key('r')
  await state('pickup')
  await key('Backspace');await state('missed')
  await key('Backspace');await state('off')
  await key('Enter');await state('offer');await shot('new')
  await key('Enter');await state('pickup');await shot('second')
  assert.deepEqual(errors,[])
} catch(e){
  console.error(errors)
  await shot('failed')
  throw e
}finally{await browser.close()}
