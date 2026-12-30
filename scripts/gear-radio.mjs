import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {beginShift} from './start.mjs'

const base=process.env.GAME_URL||'http://127.0.0.1:4173'
const flags=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
const errors=[]
fs.mkdirSync('artifacts',{recursive:true})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
page.setDefaultTimeout(12000)
const remote=new Set()
const press=key=>page.keyboard.press(key)
const gear=g=>page.waitForFunction(expected=>document.getElementById('gear').textContent.startsWith(expected),g,{timeout:3000})
const click=id=>page.locator('#'+id).click()
const read=id=>page.locator('#'+id).textContent()
const shot=name=>page.screenshot({path:'artifacts/'+name+'.jpg',quality:94})
page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base))remote.add(new URL(r.url()).hostname)})
page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url().slice(0,144))})
page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,180))})
const playing=async(label)=>{
  await page.waitForFunction(()=>document.querySelector('#rx-stream')?.currentTime>.28&&!document.querySelector('#rx-stream')?.paused&&document.querySelector('#rx-status').textContent!=='Tuning…'||/signal|error|power/.test(document.querySelector('#rx-status')?.textContent),null,{timeout:22000})
  const v=await page.evaluate(()=>document.querySelector('#rx-stream')?.currentTime)
  const info=[await read('rx-title'),await read('rx-status'),v,Array.from(remote)]
  console.log(label,...info)
  if(!v){errors.push('Playback failed '+label);return false}
  return true
}
try{
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await page.locator('#splash').waitFor({state:'hidden',timeout:28000})
  await beginShift(page)
  await page.locator('#speed').waitFor()
  await page.waitForTimeout(330)
  if(!flags.includes('--live-only')){
    await gear('A1')
    await press('KeyG');await gear('M1')
    await press('KeyQ');await gear('MN')
    await press('KeyQ');await gear('MR')
    await press('Digit1')
    await page.keyboard.down('w')
    await page.waitForTimeout(2200)
    await press('KeyE')
    await page.waitForTimeout(420)
    await page.keyboard.up('w')
    await gear('M2')
    assert.ok(+(await read('speed'))>7)
    await shot('manual-shift')
    await page.keyboard.down('s')
    await page.waitForFunction(()=>document.getElementById('speed').textContent==='0')
    await page.keyboard.up('s')
    await press('KeyG')
    await page.waitForTimeout(150)
    await gear('MN')
    await press('Digit1')
    await page.waitForTimeout(80)
    await gear('MN')
    await press('Shift+Digit1')
    await page.locator('#ignition').waitFor()
    await shot('manual-stall')
    await press('Shift+KeyI')
    await page.keyboard.down('Shift')
    await page.waitForTimeout(150)
    assert.ok(await page.locator('#ignition').isHidden())
    await press('Digit0')
    await page.keyboard.up('Shift')
    await press('KeyG')
    await gear('A')
    await press('KeyG')
    console.log('manual shifts, clutch lockout, stall, restart, automatic OK')
  }
  // The radio is on from the start, tuned to Turbo.
  await press('KeyV')
  await page.locator('#receiver').waitFor()
  assert.equal(remote.size,0)
  if(!flags.includes('--live-only')){
    await playing('turbo')
    assert.equal(await read('rx-title'),'Prati onaj auto')
    await click('rx-narodna')
    await playing('folk')
    assert.equal(await read('rx-title'),'Majstor Žika')
    await press('BracketLeft')
    await playing('folk')
    assert.equal(await read('rx-title'),'Harmonikaš ćuti')
    await press('BracketRight')
    await playing('folk')
    await page.locator('#rx-stream').evaluate(m=>{m.currentTime=m.duration-.14})
    // The hosts talk between songs, then the next one starts by itself.
    await page.waitForFunction(()=>document.querySelector('#rx-status').textContent==='On air')
    await playing('hosts')
    assert.match(await read('rx-title'),/^(Kafanski telefon|Mali oglasi|Narodni lek)$/)
    await shot('radio-hosts')
    await page.locator('#rx-stream').evaluate(m=>{m.currentTime=m.duration-.3})
    await page.waitForFunction(()=>document.querySelector('#rx-title').textContent==='Inspektorov bećarac')
    await playing('bećarac')
    await shot('radio-narodna')
    // Every song on the two newer stations has to load and wrap back to the first.
    for(const [band,songs] of [['turbo',['Prati onaj auto','Svrha uplate','Odbijena','Nisi na spisku','Dok grad spava','Nedostupan','Kraljica splava','Lažno ime','Razglednica s mora','Tetovaža','Sve na crveno']],
      ['rap',['Žuti jugo','Kućni savet','Dostava','Ništa nisam video','Između blokova','Poternica','Čist posao','Treća smena','Dva brata','Baka sa prozora','Po propisima']]]){
      await click('rx-'+band)
      for(const song of [...songs,songs[0]]){
        assert.equal(await read('rx-title'),song)
        assert.ok(await playing(band))
        if(song===songs[2])await shot('radio-'+band)
        await press('BracketRight')
      }
    }
    await click('rx-narodna')
    await playing('band memory')
    assert.equal(await read('rx-title'),'Inspektorov bećarac')
    await click('rx-tape')
    await playing('tape1')
    await shot('radio-tape')
    if(!flags.includes('--short')){
    await press('BracketRight')
    await playing('tape2')
    await press('BracketRight')
    await playing('tape3')
    await press('BracketRight')
    await playing('tape1b')
    assert.equal(remote.size,0)
    await page.locator('#rx-stream').evaluate(m=>{m.currentTime=m.duration-.14})
    await page.waitForFunction(()=>document.querySelector('#rx-title').textContent==='Dorćol 7')
    await playing('autoplay')
    }
    await press('KeyO')
    assert.ok(await page.locator('#rx-stream').evaluate(m=>m.muted))
    await press('KeyO')
    await press('Escape')
    assert.ok(await page.locator('#playing').isVisible())
    await press('Escape')
    assert.equal(await page.locator('#rx-stream').count(),0)
    await press('Escape')
    await playing('resumed')
    await press('KeyV')
    await page.locator('#rx-load').setInputFiles('public/audio/borca.mp3')
    await playing('local file')
    assert.equal(remote.size,0)
    await click('rx-tape')
    await playing('tape')
  }
  if(flags.includes('--live')||flags.includes('--live-only')){
    await page.locator('.rx-more summary').click()
    for(let i=0;i<4;i++){
      await click('rx-fm-'+i)
      await playing('live'+i)
      await shot('radio-fm-'+i)
    }
  }
  await press('Escape')
  // The game starts in the driver's seat.
  // The view follows a held mouse, so drag right to look right.
  await page.mouse.move(875,168)
  await page.mouse.down()
  await page.mouse.move(1002,373,{steps:8})
  await page.mouse.up()
  await page.waitForTimeout(570)
  await shot('manual-cockpit')
  if(await page.locator('#rx-stream').count())await press('KeyK')
  assert.equal(await page.locator('#rx-stream').count(),0)
  console.log('errors',errors.length)
  if(errors.length)process.exitCode=1
}catch(e){
  await shot('gear-error')
  console.error(e)
  process.exitCode=1
}finally{await browser.close()}
