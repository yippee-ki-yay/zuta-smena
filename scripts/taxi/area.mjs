// Exercise the actual VOZI screen in both a local build and the guest game.
// node scripts/taxi/area.mjs [url] [folder] [--quick]
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [base='http://127.0.0.1:5173/',tag='map']=process.argv.slice(2)
assert.match(tag,/^[\w-]+$/)
const out='artifacts/zone/'+tag
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--disable-background-timer-throttling','--disable-renderer-backgrounding','--ignore-gpu-blocklist','--enable-webgl'
]})
const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1})
const errors=[],checks=[]
const wait=ms=>page.waitForTimeout(ms)
const screenshot=async name=>{
  await wait(540)
  await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:94})
}
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/INVALID_|GL_INVALID|NaN/.test(m.text()))errors.push(m.text().slice(0,240))})
page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url().slice(-90)])})
const key=code=>page.keyboard.press(code)
const click=s=>page.locator(s).first().click({timeout:4500})
const open=async()=>{
  await key('m')
  await page.locator('#atlas').waitFor({state:'visible',timeout:5000})
  await wait(365)
}
const close=async()=>{
  await click('#mapClose')
  await page.locator('#atlas').waitFor({state:'hidden'})
}
async function search(term,expected,slug,old=false){
  await page.fill('#find',term)
  await page.waitForFunction(()=>!document.getElementById('resultCount').innerText.includes('Searching'),null,{timeout:9000})
  if(old)await page.locator('.place-row').first().waitFor({timeout:9000})
  const matches=await page.locator('.place-row b').allInnerTexts()
  if(!expected){
    assert.equal(matches.length,0,term+': '+matches)
    return
  }
  assert.equal(matches[0],expected,term+': '+matches)
  await click('.place-row')
  await wait(100)
  const info=await page.innerText('#placeInfo')
  assert.equal(/old map/i.test(await page.innerText('#placeType')),old,term)
  assert.match(info,/by road|You’re here/,expected+': '+info)
  assert.equal(await page.locator('#goPlace').count(),0,'the map must not offer to move the taxi')
  checks.push({term,title:expected,info})
  if(slug)await screenshot(slug+'-route')
}
try{
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await page.locator('#splash').waitFor({state:'hidden',timeout:90000})
  await wait(720)
  await screenshot('start')
  await open()
  await screenshot('zone')
  await click('#zoomIn');await click('#zoomIn')
  await screenshot('detail')
  await click('#zoomOut');await click('#zoomOut')
  await search('zzzzzzzz')
  for(const [term,expected,slug] of [
    ['Нови Београд','Novi Beograd'],['Blok 45','Blok 45','west'],['Дорћол','Dorćol'],['Баново брдо','Banovo brdo','south'],
    ['Vracar','Vračar'],['Vozdovac','Voždovac'],['Карабурма','Karaburma','east'],['Hram Svetog Save','Hram Svetog Save'],
    ['Звездара','Zvezdara'],['Cvetkova pijaca','Cvetkova pijaca'],['Mirijevo','Mirijevo'],
    ['Мали Мокри Луг','Mali Mokri Lug'],['Kaludjerica','Kaluđerica','kaludjerica'],
    ['Земун','Zemun','zemun'],['Gardos','Gardoš'],['Medakovic','Medaković'],['Раковица','Rakovica','rakovica'],
    ['Zemunska gimnazija','Zemunska gimnazija'],['Altina','Altina'],['Hala sportova Žarkovo','Hala sportova Žarkovo'],
    ['TC Banjica','TC Banjica'],['Veliki Mokri Lug','Veliki Mokri Lug'],
    ['Васина','Vasina'],['Makedonska','Makedonska'],['Краља Петра','Kralja Petra'],['Нушићева','Nušićeva'],
    ['Bulevar Zorana Djindjica','Bulevar Zorana Đinđića'],['Bulevar Mihajla Pupina','Bulevar Mihajla Pupina']
  ])await search(term,expected,slug)
  for(const q of ['FK BSK Borča','Železnik','Resnik'])await search(q,q,undefined,true)
  await close()
  for(const [width,height] of [[390,844],[844,390],[1280,720]]){
    await page.setViewportSize({width,height})
    await wait(300)
    await open()
    await screenshot('zone-'+width)
    await close()
  }
  if(!process.argv.includes('--quick')){
    await page.setViewportSize({width:1440,height:900})
    for(const [place,slug] of [
      ['Ada Mall','ada-mall'],['Banovo brdo','banovo'],['Bioskop Roda','roda'],['Blok 45','blok45'],
      ['Novi Beograd','genex'],['Dorćol','dorcol'],['Hala Aleksandar Nikolić','pionir'],['Bogoslovija','toblerone'],
      ['Karaburma','karaburma'],['Vračar','vracar'],['Hotel Srbija','hotel'],['Voždovac','vozdovac']
    ]){
      await open()
      await search(place,place)
      // The map has no way to move the taxi. Only the development build can
      // put it at a place, for these captures.
      const spot=await page.evaluate(()=>{
        const p=window.game?.atlas.results[0]
        return p&&{x:p.x,z:p.z,heading:p.heading}
      })
      await close()
      if(!spot){console.log(slug,'not captured: this build cannot place the taxi');continue}
      assert.ok(await page.evaluate(p=>window.game.go(p.x,p.z,p.heading),spot),place)
      await wait(100)
      await page.locator('#splash').waitFor({state:'hidden',timeout:50000})
      await wait(1200)
      await screenshot(slug)
      console.log(slug,checks.at(-1).info)
    }
    // An older shift might have been saved on a street that no longer ships.
    // Only this ephemeral test browser is seeded, through the existing record.
    await page.evaluate(()=>localStorage.setItem('zuta-smena.counter.v2',JSON.stringify({
      rides:3,dinars:1580,gross:1710,stars:14,missed:1,damage:126,best:1710,career:2770,lastStop:'gardos',dents:[]
    })))
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('#splash').waitFor({state:'hidden',timeout:90000})
    await page.waitForFunction(()=>document.querySelector('#money')?.textContent?.replace(/\D/g,'')==='1580',null,{timeout:9000})
    assert.equal(await page.innerText('#health b'),'88%')
    await open()
    assert.equal(await page.locator('#mapAccept').isEnabled(),true)
    await screenshot('returning-shift')
    await click('#mapAccept')
    await page.locator('#atlas').waitFor({state:'hidden',timeout:4000})
    await wait(480)
    await open()
    assert.ok(await page.locator('#atlas.on-duty').count())
    await screenshot('returning-route')
    console.log('Older save retained cash and condition and accepted a new job')
  }
  console.log('Map checks',checks.length,'errors',errors.length)
  assert.deepEqual(errors,[])
} catch(e){
  await screenshot('failure').catch(()=>{})
  console.error(errors.slice(0,4))
  throw e
} finally {
  writeFileSync(out+'/results.json',JSON.stringify({checks,errors},null,2))
  await browser.close()
}
