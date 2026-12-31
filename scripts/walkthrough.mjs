import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {beginShift} from './start.mjs'
const chrome=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
const url=process.env.GAME_URL||'http://127.0.0.1:4173'
const failures=[]
async function run(mobile=false,landscape=false){
 const label=landscape?'small':mobile?'mobile':'release'
 const page=await chrome.newPage({viewport:landscape?{width:812,height:375}:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1})
 page.setDefaultTimeout(12000)
 await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
 const check=msg=>console.log(label,msg)
 page.on('pageerror',e=>{failures.push(e.stack);check(e.stack)})
 page.on('console',m=>{if(m.type()==='error'){failures.push(m.text());check(m.text().slice(0,600))}})
 page.on('response',r=>{if(r.status()>=400){failures.push(r.url());check(r.url())}})
 const shot=async name=>{await page.screenshot({path:'artifacts/'+label+'-'+name+'.jpg',quality:94})}
 const press=k=>page.keyboard.press(k)
 const click=async s=>{await page.locator(s).first().click()}
 const start=Date.now()
 await page.goto(url,{waitUntil:'domcontentloaded'})
 if(mobile)await page.locator('#desktopTip button').tap()
 await page.locator('#splash').waitFor({state:'hidden',timeout:29000})
 await beginShift(page)
 await page.locator('.vozi-phone[data-state="offer"]').waitFor({state:'visible'})
 assert.equal(await page.locator('#speed').getAttribute('aria-label'),'Speed in kilometres per hour')
 assert.ok(await page.locator('#speed').evaluate(el=>el.classList.contains('assistive'))) 
 check('ready in '+(Date.now()-start)+'ms')
 await page.waitForTimeout(1350)
 await shot('opening')
 if(mobile){
   if(process.env.DRIVE_DEBUG)await page.evaluate(()=>{
     for(const name of ['pointerdown','pointerup','click'])window.addEventListener(name,ev=>{
       const t=ev.target.closest('button')
       if(t)console.log('touch',name,t.id,ev.pointerId,ev.isPrimary,ev.button,window.game?.state?.stalled)
     },true)
   })
   page.on('console',msg=>{if(msg.text().startsWith('touch'))check(msg.text())})
   const tap=s=>page.locator(s).tap()
   const gear=g=>page.waitForFunction(g=>document.querySelector('#gear').textContent===g,g)
   await gear('A1')
   await tap('#gear');await gear('M1')
   await tap('#downshift');await gear('MN')
   await tap('#downshift');await gear('MR')
   await tap('#upshift');await tap('#upshift');await gear('M1')
   await tap('#gear');await gear('MN')
   await shot('clutch')
   const cs=await page.context().newCDPSession(page)
   const finger=async(sel,id)=>{
     const box=await page.locator(sel).boundingBox()
     assert.ok(box.width>25&&box.height>25)
     return {x:box.x+box.width*.5,y:box.y+box.height*.5,id}
   }
   const clutch=await finger('#clutch',1),up=await finger('#upshift',2)
   await cs.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[clutch]})
   await page.waitForTimeout(150)
   await cs.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[clutch,up]})
   await cs.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await page.waitForTimeout(100)
   check('clutch shift '+await page.locator('#gear').textContent())
   if((await page.locator('#gear').textContent())==='M1'){
     await page.locator('#ignition').waitFor()
     await tap('#ignition')
     await gear('MN')
   }else failures.push('touch clutch failed')
   await tap('#gear')
   await page.waitForFunction(()=>document.querySelector('#gear').textContent.startsWith('A'))
   await tap('#gear')
   await gear('M1')
   await tap('#radio')
   await page.waitForFunction(()=>document.querySelector('#rx-stream')?.currentTime>.2)
   await shot('tape')
   await tap('#rx-next')
   await page.waitForFunction(()=>document.querySelector('#rx-title').textContent==='Nedostupan')
   await tap('#rx-power');await tap('#rx-close')
 }
 await click('#atlasButton')
 await page.waitForTimeout(440)
 await shot('map')
 await page.fill('#find','Храм Светог Саве')
 await page.getByText('Hram Svetog Save',{exact:true}).first().waitFor()
 await press('Enter')
 await page.waitForTimeout(290)
 await shot('route')
 assert.ok(await page.locator('#setRoute').isEnabled())
 await click('#setRoute')
 await page.locator('#guidance').waitFor({state:'visible'})
 await shot('guidance')
 check('navigation '+await page.locator('#guidance').innerText())
 if(!mobile){
   await page.keyboard.down('w')
   await page.waitForTimeout(1970)
   await page.keyboard.up('w')
 }else{
   const cs=await page.context().newCDPSession(page)
   const control=await page.locator('[data-hold="KeyW"]').boundingBox()
   const point={x:control.x+control.width/2,y:control.y+control.height/2}
   await cs.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
   await page.waitForTimeout(1820)
   await cs.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 check('speed after acceleration '+await page.locator('#speed').textContent())
 assert.ok(Number(await page.locator('#speed').textContent())>3)
 await click('#settings')
 await page.locator('#resume').waitFor()
 await shot('menu')
 assert.deepEqual(await page.locator('#viewChoices button').allTextContents(),['Chase','Driver’s seat'])
 await click('#viewChoices button[data-index="0"]')
 await click('#viewChoices button[data-index="1"]')
 await click('#resume')
 await page.waitForTimeout(620)
 await shot('cockpit')
 await click('#atlasButton')
 await click('#clearRoute')
 await page.fill('#find','Terazije')
 await page.waitForTimeout(380)
 await page.keyboard.press('Enter')
 // The map plans a route to the place. It has no control that moves the taxi there.
 const actions=await page.locator('#selection button:not(#deselect)').allInnerTexts()
 check('map actions '+actions)
 assert.deepEqual(actions.map(s=>s.trim()),['Set route'])
 await shot('place')
 await click('#mapClose')
 await page.locator('#atlas').waitFor({state:'hidden'})
 if(!mobile){
   await press('KeyC')
   await page.waitForFunction(()=>document.getElementById('notices').textContent==='Chase')
   await shot('chase')
   await press('KeyC')
   await page.waitForFunction(()=>document.getElementById('notices').textContent==='Driver’s seat')
   await press('KeyT');await page.waitForTimeout(400)
   await shot('day')
   await press('KeyT');await page.waitForTimeout(500)
   await shot('sunset')
   await press('KeyT');await page.waitForTimeout(310)
   await shot('night')
   const download=page.waitForEvent('download')
   await press('KeyX')
   const f=await download
   assert.equal(await f.failure(),null)
   check('photo '+f.suggestedFilename())
 }
 await page.close()
}
fs.mkdirSync('artifacts',{recursive:true})
try{
 for(const mode of process.argv.length>2?process.argv.slice(2):['desktop','mobile','landscape']){
   await run(mode!=='desktop',mode==='landscape')
 }
 assert.deepEqual(failures,[])
} catch(e){
 console.error(e)
 const page=chrome.contexts().at(-1)?.pages().at(-1)
 if(page)await page.screenshot({path:'artifacts/walkthrough-error.jpg'})
 process.exitCode=1
} finally{await chrome.close()}
