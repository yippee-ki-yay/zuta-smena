// Test both the map and the filmstrip of the stand-alone guide without a server.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']})
const dir='artifacts/zone/tour'
mkdirSync(dir,{recursive:true})
const issues=[]
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>issues.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('unexpected fetch '+r.url())})
 await page.goto(pathToFileURL('artifacts/Belgrade-tour.html').href)
 page.setDefaultTimeout(2000)
 const title=()=>page.locator('#name').innerText()
 const clicks=page.locator('.dot'),thumbs=page.locator('#roll button'),n=await clicks.count()
 assert(n>=14)
 for(const [width,height] of [[1440,900],[1024,768],[844,390],[390,844],[320,664]]){
  await page.setViewportSize({width,height})
  const labels=new Set()
  const first=await title()
  await page.screenshot({path:dir+'/'+width+'.jpg',fullPage:true,quality:89})
  for(let i=0;i<n;i++){
   await clicks.nth(i).click()
   await page.locator('#photo').evaluate(async pic=>{await pic.decode();if(pic.naturalWidth<720)throw Error('Missing image '+pic.alt)})
   assert.equal(await clicks.nth(i).getAttribute('aria-current'),'true')
   assert.equal(await thumbs.nth(i).getAttribute('aria-current'),'true')
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   labels.add(await title())
  }
  assert.equal(labels.size,n)
  await page.keyboard.press('ArrowRight')
  assert.equal(await title(),first)
  await page.click('#prev')
  await page.click('#next')
  assert.equal(await title(),first)
  await thumbs.nth(4).click()
  assert.equal(await title(),'Hotel Srbija')
  await thumbs.first().click()
  console.log(width,n,'scenes and controls OK')
 }
 assert.deepEqual(issues,[])
}finally{await browser.close()}
