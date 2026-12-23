import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(pathToFileURL('artifacts/Render-comparison.html').href)
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
  const s=page.locator('#stage')
  const box=await s.boundingBox()
  await page.screenshot({path:'artifacts/render/gallery/compare.jpg',quality:92})
  await page.mouse.move(box.x+box.width*.47,box.y+56)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.75,box.y+56,{steps:7})
  await page.mouse.up()
  assert.equal(await s.getAttribute('aria-valuenow'),'75')
  for(let i=1;i<=6;i++){
    await page.keyboard.press(String(i))
    assert.equal(await page.locator('nav button').nth(i-1).getAttribute('aria-pressed'),'true')
    await page.evaluate(()=>Promise.all([document.querySelector('#new').decode(),document.querySelector('#earlier').decode()]))
  }
  await page.getByRole('button',{name:'After',exact:true}).click()
  assert.equal(await s.getAttribute('aria-valuenow'),'0')
  await page.keyboard.press('ArrowRight')
  assert.equal(await s.getAttribute('aria-valuenow'),'5')
  await page.getByRole('button',{name:'Compare',exact:true}).click()
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:'artifacts/render/gallery/phone.jpg',quality:93})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('All six aligned pairs are decodable. Pointer, keyboard and 390 px layout passed.')
}finally{await browser.close()}

