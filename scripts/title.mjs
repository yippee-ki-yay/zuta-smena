import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {beginShift} from './start.mjs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>errors.push(e))
try{
  // Delay one large file, making the real loading state visible long enough
  // to check cropping at multiple viewport sizes even on localhost.
  let resume
  const hold=new Promise(r=>{resume=r})
  await page.route('**/yugo45.glb',async r=>{await hold;await r.continue()})
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.getElementById('pct').textContent!=='3%')
  await page.evaluate(async()=>{
    await Promise.all([...document.querySelectorAll('.art')].map(img=>img.decode()))
    await document.fonts.ready
  })
  assert.equal(await page.locator('.art').count(),3)
  assert.equal(await page.locator('.art').evaluateAll(images=>images.flatMap(i=>i.getAnimations()).length),0)
  const shot=name=>page.screenshot({path:'artifacts/title-'+name+'.jpg',quality:95})
  for(const [w,h] of [[1440,900],[390,844],[840,390],[1920,1080]]){
    await page.setViewportSize({width:w,height:h})
    await page.waitForTimeout(120)
    await shot(w)
  }
  await page.setViewportSize({width:1440,height:900})
  await page.emulateMedia({reducedMotion:'no-preference'})
  // Check the real loop and verify the portrait returns after the crossing.
  for(const [scene,visible] of [['fare','1,0'],['bridge','0,1'],['return','0,0']]){
    await page.waitForFunction(expected=>[...document.querySelectorAll('#splash .fare,#splash .bridge')]
      .map(el=>getComputedStyle(el).opacity).join()===expected,visible,{timeout:9000})
    await shot(scene)
  }
  resume()
  await page.locator('#splash').waitFor({state:'hidden'})
  await beginShift(page)
  assert.equal(await page.locator('#pct').textContent(),'100%')
  await page.waitForTimeout(710)
  await shot('cab')
  await page.keyboard.press('KeyC')
  await page.waitForTimeout(470)
  await shot('taxi')
  console.log('Title, cockpit and chase verified',await page.title())
  assert.equal(errors.length,0)
}finally{await browser.close()}
