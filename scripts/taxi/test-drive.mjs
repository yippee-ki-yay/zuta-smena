// Plays a build through its start screen: a test drive, its end, and the shift after it.
// node scripts/taxi/test-drive.mjs [url]
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.argv[2]||'http://127.0.0.1:4173/',key='zuta-smena.counter.v2'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl']})
const page=await browser.newPage({viewport:{width:1280,height:760}}),errors=[]
page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
await page.addInitScript(key=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({rides:5,dinars:4210,gross:9000,stars:22,missed:1,damage:900,best:9000,career:21000,capacity:4000,
    nitro:3,fuel:14,lastStop:'skupstina',lastFare:6,reputation:14,parts:['tree'],fitted:['tree'],pantry:{},car:'octavia'}))
  const write=Storage.prototype.setItem
  window.writes=0
  Storage.prototype.setItem=function(k,v){if(k===key)window.writes++;return write.call(this,k,v)}
},key)
const saved=()=>page.evaluate(key=>[localStorage.getItem(key),window.writes],key)
try{
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.locator('.start-choice.shift',{hasText:'Continue your shift'}).waitFor({timeout:60000})
  await page.locator('.start-choice.test').click()
  await page.locator('.shop-go').waitFor({timeout:30000})
  const before=await saved()
  await page.locator('#shop [data-id=car-eclass]').click()
  await page.locator('.shop-buy',{hasText:'Take this one'}).click()
  await page.locator('.shop-buy',{hasText:'This is your car'}).waitFor()
  await page.keyboard.press('KeyJ')
  await page.locator('#testClock').waitFor()
  await page.keyboard.press('Enter')
  await page.keyboard.down('KeyW');await page.waitForTimeout(3000);await page.keyboard.up('KeyW')
  assert.match(await page.locator('#testClock').innerText(),/9:\d\d/)
  await page.keyboard.press('Escape')
  await page.locator('#goHome',{hasText:'End test drive'}).click()
  await page.locator('.start-slip',{hasText:'Mercedes'}).waitFor()
  assert.deepEqual(await saved(),before,'the save was left alone')
  await page.keyboard.press('Enter')
  await page.locator('.vozi-phone[data-state="offer"]').waitFor({timeout:30000})
  assert.equal(await page.locator('#testClock').isVisible(),false)
  await page.waitForFunction(()=>document.querySelector('#money').textContent.replace(/\D/g,'').startsWith('4210'))
  assert.deepEqual(errors,[])
  console.log('Test drive and shift verified')
}finally{await browser.close()}
