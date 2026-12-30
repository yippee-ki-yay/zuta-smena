// Run as a guest using only UI input, including on a published version.
// node scripts/patch/play.mjs URL [--covers] [--guest]
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {beginShift} from '../start.mjs'
const url=new URL(process.argv[2])
const guest=process.argv.includes('--guest')
const cover=!guest&&process.argv.includes('--covers')
const out=guest?'artifacts/patch/guest':'artifacts/patch/preview'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--ignore-gpu-blocklist','--enable-webgl','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce'})
page.setDefaultTimeout(48000)
const failures=[],consoleErrors=[],requests=new Set(),assets=new Set()
page.on('pageerror',e=>failures.push(e.message))
page.on('console',e=>{if(e.type()==='error')consoleErrors.push(e.text().slice(0,240))})
page.on('response',r=>{
  if(r.status()>=400)failures.push([r.status(),r.url().split('?')[0]])
  if(r.url().startsWith('http')){const u=new URL(r.url());requests.add(u.origin);assets.add(u.pathname)}
})
const shot=async name=>await page.screenshot({path:out+'/'+name+'.jpg',quality:95,timeout:30000})
const key=code=>page.keyboard.press(code)
const stage=s=>page.locator('.vozi-phone[data-state="'+s+'"]').waitFor({state:'attached'})
const sleep=ms=>page.waitForTimeout(ms)
try{
  const start=Date.now()
  const result=await page.goto(url.href,{waitUntil:'domcontentloaded'})
  assert.ok(result?.ok(),'HTTP '+result?.status())
  await page.locator('#splash').waitFor({state:'hidden'})
  // No radio downloads on the start screen.
  assert.ok(![...assets].some(url=>/\/(narodna|radio)\//.test(url)))
  await beginShift(page)
  await stage('offer')
  const ready=Date.now()-start
  assert.equal(await page.locator('#time span').textContent(),'22:00')
  await sleep(920)
  await shot('offer')
  if(cover){
    await page.evaluate(async()=>{
      await document.fonts.ready
      document.querySelector('#load-stats').style.visibility='hidden'
      document.querySelector('#splash').hidden=false
      await document.querySelector('.art').decode()
    })
    for(const [width,height,tag] of [[2560,1440,'cover'],[1200,1800,'tall-cover']]){
      await page.setViewportSize({width,height})
      await sleep(200);await shot(tag)
    }
    await page.setViewportSize({width:1440,height:900})
    await page.evaluate(()=>document.querySelector('#splash').hidden=true)
  }
  // Turbo comes on with the shift. Check the Narodna instrumentals from the
  // guest origin, plus the original cassette and band memory.
  const radioTrack=async (title,suffix)=>{
    await page.waitForFunction(([title,suffix])=>{
      const a=document.querySelector('#rx-stream')
      return a&&!a.paused&&a.currentTime>.14&&a.currentSrc.endsWith(suffix)&&
        document.querySelector('#rx-title').textContent===title
    },[title,suffix],{timeout:20000})
    assert.ok([...assets].some(url=>url.endsWith(suffix)),suffix)
  }
  await radioTrack('Dok grad spava','turbo/dzip.mp3')
  await key('v')
  await page.locator('#rx-narodna').click()
  await radioTrack('Gagarinovo kolo','gagarinovo-kolo.mp3')
  await page.locator('#rx-next').click()
  await radioTrack('Do zore na Savi','do-zore-na-savi.mp3')
  await shot('radio')
  await key('BracketRight')
  await radioTrack('Žuti taksi','zuti-taksi.mp3')
  await page.locator('#rx-tape').click()
  await radioTrack('Most na Savi','tape-1.mp3')
  await page.locator('#rx-next').click()
  await radioTrack('Dorćol 7','tape-2.mp3')
  await page.locator('#rx-turbo').click()
  await radioTrack('Dok grad spava','turbo/dzip.mp3')
  await page.locator('#rx-prev').click()
  await radioTrack('Sve na crveno','turbo/crveno.mp3')
  await page.locator('#rx-rap').click()
  await radioTrack('Između blokova','rap/blokovi.mp3')
  await shot('radio-rap')
  await page.locator('#rx-narodna').click()
  await radioTrack('Žuti taksi','zuti-taksi.mp3')
  await key('v')
  await key('m')
  await page.locator('#atlas').waitFor({state:'visible'})
  await sleep(250);await shot('map')
  await key('Escape')
  await page.locator('#ride-yes').click()
  await stage('pickup')
  await sleep(850)
  await shot('pickup')
  await key('c')
  await sleep(600);await shot('chase')
  await key('c');await sleep(310)
  // The opening pickup is on our side of the road, roughly 27 m ahead.
  await page.keyboard.down('w')
  await page.waitForFunction(()=>{
    const l=document.querySelector('#fareNote small').textContent
    const m=l.match(/(\d+) m$/)
    return m&&Number(m[1])<=8
  },null,{timeout:16000})
  await page.keyboard.up('w');await page.keyboard.down('s')
  await stage('boarding')
  // Hold a button and drag to watch the passenger's door.
  await page.mouse.move(720,300);await page.mouse.down()
  await page.mouse.move(1240,290,{steps:12});await page.mouse.up()
  await sleep(2000);await shot('boarding')
  await stage('riding')
  await page.keyboard.up('s')
  await sleep(560);await shot('mila')
  await key('z');await sleep(480)
  await shot('destination')
  await key('t')
  await sleep(630);await shot('day')
  await key('t');await sleep(630);await shot('evening')
  await key('t')
  await sleep(1300);await shot('night')
  const profiles=[]
  if(process.argv.includes('--profiles')){
    await key('Escape')
    await page.locator('#resume').waitFor({state:'visible'})
    assert.equal(await page.locator('#toggleRain').count(),0)
    assert.equal(await page.locator('#motionBlur').isChecked(),false)
    // Low is the first button, with a saved quality of -1.
    for(const level of [-1,0,2,1]){
      const choice=page.locator('#qualityChoices button[data-index="'+(level+1)+'"]')
      const started=Date.now()
      await choice.click()
      await page.evaluate(async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)})
      assert.equal(await choice.getAttribute('aria-pressed'),'true')
      const size=await page.locator('#world').evaluate(canvas=>[canvas.width,canvas.height])
      const scale=level<0?.62:[.76,1,1.18][level]
      assert.deepEqual(size,[1440,900].map(n=>Math.floor(n*scale)))
      profiles.push({level,size,ms:Date.now()-started})
    }
    await shot('graphics')
    await page.locator('#resume').click()
    await stage('riding')
    await sleep(480)
    await shot('resumed')
  }
  const primary=[...assets].filter(k=>/vehicles\.bin\.gz|narodna\/.*\.mp3|yugo45\.glb|hands\.yg|forearms\.webp|\.hdr(\.gz)?$|terrain\.bin|(?:city|novi|quarter)-surfaces\.webp|novi-leaves\.webp|surfaces\.bin\.gz|asphalt_surface\.webp/.test(k))
  if(process.env.EXPECT_RELEASE)for(const path of primary)assert.ok(path.startsWith('/_patch/r/'+process.env.EXPECT_RELEASE+'/'),path)
  const report={ready,profiles,origins:[...requests],assets:primary,stage:await page.locator('.vozi-phone').getAttribute('data-state'),failures,consoleErrors}
  console.log(JSON.stringify(report))
  writeFileSync(out+'/results.json',JSON.stringify(report,null,2))
  assert.deepEqual(failures,[]);assert.deepEqual(consoleErrors,[])
  assert.deepEqual([...requests],[url.origin])
  assert.ok(primary.some(p=>p.endsWith('yugo45.glb.gz')),'Expected the compressed Yugo')
  assert.equal(primary.filter(p=>p.endsWith('.hdr.gz')).length,2)
  for(const f of ['fleet/vehicles.bin.gz','hands.yg','forearms.webp','city-surfaces.webp','novi-surfaces.webp','quarter-surfaces.webp','novi-leaves.webp','asphalt_surface.webp','surfaces.bin.gz']){
    assert.ok(primary.some(p=>p.endsWith(f)),f+' did not load')
  }
} catch(e){
  await shot('error')
  console.error('Check',await page.locator('#fareNote').textContent({timeout:500}).catch(()=>''),failures.slice(0,4),consoleErrors.slice(0,4))
  throw e
}finally{await browser.close()}
