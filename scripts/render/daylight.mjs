// Run against a Vite dev build. Skip ahead on the lighting clock only.
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl','--mute-audio']})
const page=await browser.newPage({viewport:{width:1280,height:800}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,240))})
page.setDefaultTimeout(90000)
const row=page.locator('#timeChoices')
const key=k=>page.keyboard.press(k)
async function load(){
  await page.goto(process.argv[2]||'http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.game?.view.skies[1])
}
async function select(label){
  await row.getByRole('button',{name:label,exact:true}).click()
  assert.equal(await row.locator('[aria-pressed=true]').textContent(),label)
}
async function fixed(period){
  const state=await page.evaluate(()=>{
    const {view}=game
    view.advanceTime(1360)
    return [view.time,view.palette.night.value,game.prefs.time,JSON.parse(localStorage.getItem('bg45.settings')).time]
  })
  assert.deepEqual(state,[period,[0,.15,1][period],period,period])
}
try{
  await load()
  assert.equal(await page.evaluate(()=>game.prefs.time),'auto')
  await key('Escape')
  await select('Afternoon')
  await fixed(0)
  await load()
  await fixed(0)
  await key('KeyT')
  await fixed(1)
  await key('Escape')
  await select('Night')
  await fixed(2)
  await load()
  await fixed(2)
  await key('Escape')
  await select('Auto')
  assert.equal(await page.evaluate(()=>game.view.time),2)
  // Paused, so real time cannot advance between these samples.
  const levels=await page.evaluate(()=>{
    const {view}=game,frames=[]
    for(const dt of [90,165,22.5,22.5,300,300]){
      view.advanceTime(dt)
      frames.push([view.time,view.palette.night.value])
    }
    return frames
  })
  assert.deepEqual(levels,[[2,1],[2,1],[2,.5],[0,0],[1,.15],[2,1]])
  await key('Escape')
  await key('KeyT')
  assert.deepEqual(await page.evaluate(()=>[game.view.time,game.prefs.time]),[0,'auto'])
  await load()
  assert.deepEqual(await page.evaluate(()=>[game.view.time,game.prefs.time]),[2,'auto'])
  await key('Escape')
  for(const width of [1280,540,390,320]){
    await page.setViewportSize({width,height:800})
    assert.ok(await row.evaluate(el=>el.scrollWidth<=el.clientWidth&&
      [...el.children].every(b=>b.scrollWidth<=b.clientWidth)), 'time choices fit at '+width+'px')
  }
  assert.deepEqual(errors,[])
  console.log('Time of day settings, persistence, shortcut, cycle, fade and layout passed')
}finally{await browser.close()}
