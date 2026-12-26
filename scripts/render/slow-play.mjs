// Slow the page down on purpose and check that Low is offered, never chosen, by the game.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=process.argv[2]||'http://127.0.0.1:5173/',out='artifacts/render/slow-play'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl']})
const page=await browser.newPage({viewport:{width:1280,height:800}})
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
await page.addInitScript(()=>{if(!localStorage.getItem('bg45.settings'))localStorage.setItem('bg45.settings',JSON.stringify({muted:true}))})
const state=()=>page.evaluate(()=>({offer:game.slowPlay.offer,slow:game.slowPlay.slow,scale:game.view.pipeline.budget.scale,quality:game.prefs.quality,low:game.view.sun.shadow.camera.right<79,asked:game.prefs.lowAsked,
  picked:game.prefs.graphicsPicked,saved:JSON.parse(localStorage.getItem('bg45.settings')),shown:!!document.querySelector('#graphicsOffer button')}))
try{
  await page.goto(url)
  await page.waitForFunction(()=>window.game&&document.querySelector('#splash')?.hidden!==false,null,{timeout:60000})
  await page.evaluate(()=>{
    window.spin=0
    const block=()=>{const t=performance.now();while(performance.now()-t<spin);requestAnimationFrame(block)}
    block()
    game.slowPlay.driven=30000   // the loading allowance has its own test
    spin=36
  })
  await page.waitForTimeout(12000)
  let s=await state()
  console.log('about 25 fps',s)
  assert.ok(!s.offer&&!s.shown&&s.slow===0)
  await page.evaluate(()=>{spin=190})
  const start=Date.now()
  await page.waitForSelector('#graphicsOffer button',{timeout:60000})
  s=await state()
  console.log('about 5 fps: asked after',(Date.now()-start)/1000,'s',s)
  assert.ok(Date.now()-start>19000)
  assert.equal(s.quality,1,'Nothing changes before the driver answers')
  assert.equal(s.picked,false)
  await page.evaluate(()=>{spin=0})
  await page.screenshot({path:out+'/desktop.png'})
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500)
  await page.screenshot({path:out+'/narrow.png'})
  await page.setViewportSize({width:1280,height:800})
  const keep=process.argv.includes('keep')
  await page.click(keep?'#graphicsOffer button:not(.yes)':'#graphicsOffer .yes')
  await page.waitForTimeout(700)
  s=await state()
  console.log(keep?'kept':'accepted',s)
  assert.equal(s.quality,keep?1:-1);assert.equal(s.saved.quality,keep?1:-1);assert.equal(s.low,!keep)
  assert.ok(s.picked&&s.saved.graphicsPicked&&s.saved.lowAsked&&!s.shown)
  await page.screenshot({path:out+'/after.png'})
  assert.deepEqual(errors,[])
}finally{await browser.close()}
