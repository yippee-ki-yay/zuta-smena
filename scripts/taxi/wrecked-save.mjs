// Opens a build on a shift that ended in a wreck, and starts again from the save with the mouse, then without one.
// node scripts/taxi/wrecked-save.mjs [url]
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.argv[2]||'http://127.0.0.1:4173/',key='zuta-smena.counter.v2'
const point={rides:3,dinars:1500,gross:2600,stars:13,missed:0,sold:0,car:'yugo',parts:[],fitted:[],pantry:{},lastStop:'skupstina',lastFare:3}
const wreck={...point,rides:4,dinars:1050,gross:2570,damage:4000,capacity:4000,best:2570,career:4420,nitro:3,fuel:14,reputation:10}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl']})
const errors=[]
try{
  for(const [checkpoint,label,cash] of [[point,'Start again from the save',1500],[undefined,'Start a new shift',0]]){
    const page=await browser.newPage({viewport:{width:1280,height:760}})
    page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
    await page.addInitScript(([key,save])=>{
      // The dev server skips the start screen for scripts.
      Object.defineProperty(navigator,'webdriver',{get:()=>false})
      if(!localStorage.getItem(key))localStorage.setItem(key,save)
    },[key,JSON.stringify({...wreck,checkpoint})])
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.locator('.start-choice.shift',{hasText:'Continue your shift'}).waitFor({timeout:60000})
    await page.locator('#splash').waitFor({state:'hidden',timeout:60000})
    await page.waitForTimeout(600)
    assert.equal(await page.locator('#totaled').isVisible(),false,'the slip waits behind the start screen')
    await page.locator('.start-choice.shift').click()
    await page.locator('#totaled').waitFor({timeout:30000})
    assert.equal(await page.locator('#start').isVisible(),false)
    await page.locator('#newShift',{hasText:label}).click()
    await page.locator('#totaled').waitFor({state:'hidden',timeout:30000})
    await page.locator('.vozi-phone[data-state="offer"]').waitFor({state:'attached',timeout:30000})
    const book=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
    assert.deepEqual([book.damage,book.dinars,book.rides],[0,cash,checkpoint?.rides??0])
    await page.close()
  }
  assert.deepEqual(errors,[])
  console.log('A wrecked shift starts again')
}finally{await browser.close()}
