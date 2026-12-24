// Start on each guide street in a fresh guest session and drive off. The game
// has no start on a chosen street, so the development build places the taxi.
// This check needs a local Vite server and cannot run against a release.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {streetStarts} from '../../src/places.ts'
import {roads} from '../../tests/roads.ts'
import assert from 'node:assert/strict'

const [base='http://127.0.0.1:5173/',name='local-cabs',pattern='.']=process.argv.slice(2)
assert.match(name,/^[\w-]+$/)
const matches=new RegExp(pattern),out='artifacts/streets/'+name
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--disable-background-timer-throttling','--disable-renderer-backgrounding','--ignore-gpu-blocklist','--enable-webgl'
]})
const results=[],errors=[]
const save=()=>writeFileSync(out+'/drive.json',JSON.stringify({results,errors},null,2))
try{
  const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})
  const page=await context.newPage()
  page.setDefaultTimeout(65000)
  await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
  let slug
  page.on('pageerror',e=>errors.push([slug,e.message]))
  page.on('console',m=>{
    if(m.type()==='error'||/INVALID_|GL_INVALID|NaN|[Ff]ailed to load/.test(m.text()))errors.push([slug,m.text().slice(0,135)])
  })
  page.on('response',r=>{if(r.status()>=400)errors.push([slug,r.status(),r.url().slice(-99)])})
  const wait=s=>page.locator('.vozi-phone[data-state="'+s+'"]').waitFor({state:'attached'})
  for(const [id,point] of streetStarts){
    if(!matches.test(id))continue
    slug=id
    const time=Date.now()
    console.log('Loading',slug)
    const response=await page.goto(base,{waitUntil:'domcontentloaded'})
    assert.ok(response?.ok(),'HTTP '+response?.status())
    await page.locator('#splash').waitFor({state:'hidden'})
    await wait('offer')
    assert.ok(await page.evaluate(async p=>{
      const g=window.game
      if(!g||!await g.go(p.x,p.z,p.heading))return false
      g.taxi.resume(g.state)
      return true
    },{x:point.x,z:point.z,heading:point.heading}),'only a development build can place the taxi on '+slug)
    await page.locator('#splash').waitFor({state:'hidden'})
    await wait('offer')
    await page.waitForTimeout(830)
    const p=roads.place(point.x,point.z,point.heading)
    const probe=()=>page.evaluate(()=>{
      const text=s=>document.querySelector(s)?.textContent
      const g=window.game
      return {street:text('.drive-minimap-street'),ride:text('#ride-state'),condition:text('#health b'),
        money:text('#money'),time:text('#time span'),speed:+text('#speed'),mode:document.querySelector('.vozi-phone').className,
        pos:g&&[g.state.x,g.state.z,g.state.heading],cabin:g?.view.inCabin}
    })
    const start=await probe()
    const ready=Date.now()-time
    await page.screenshot({path:out+'/'+id+'.jpg',quality:92})
    assert.equal(start.street,p.road.name,JSON.stringify(start))
    assert.equal(start.time,'22:00')
    assert.equal(start.condition,'100%')
    assert.match(start.ride,/^offer · .+ · .+ · .+ · /)
    if(start.pos){
      assert.ok(Math.hypot(start.pos[0]-p.x,start.pos[1]-p.z)<.8)
      assert.ok(Math.cos(start.pos[2]-p.heading)>.98)
      assert.equal(start.cabin,true)
    }
    await page.keyboard.press('Enter')
    await wait('pickup')
    await page.keyboard.down('w')
    await page.waitForFunction(()=>+document.querySelector('#speed').textContent>=9,null,{timeout:4700})
    await page.waitForTimeout(360)
    await page.keyboard.up('w')
    const moving=await probe()
    await page.keyboard.down('s')
    await page.waitForTimeout(390)
    await page.keyboard.up('s')
    assert.equal(moving.condition,'100%')
    assert.match(moving.ride,/^(pickup|boarding) · /)
    if(moving.pos)assert.ok(Math.hypot(moving.pos[0]-p.x,moving.pos[1]-p.z)>1)
    console.log(id,start.street,start.ride,moving.speed+'km/h',ready+'ms')
    results.push({id,start,moving,ready})
    save()
  }
  assert.ok(results.length)
  assert.deepEqual(errors,[])
  console.log('Passed',results.length,'street launches, fares and initial driving.')
}finally{save();await browser.close()}
