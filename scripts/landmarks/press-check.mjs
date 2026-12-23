// Run from the project root with the Vite dev server running.
// node --import tsx scripts/landmarks/press-check.mjs [dev URL] [name filter]
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pressSites} from '../../src/landmarks/press.sites.ts'
import {forecast} from '../render/forecast.mjs'

const url=process.argv[2]||'http://127.0.0.1:5173/'
const match=new RegExp(process.argv[3]||'.')
const out='.cache/kolar/press/qa'
mkdirSync(out,{recursive:true})
// Scene, site, taxi x/z, camera x/z/height and target x/z/height in metres.
const views=[
  ['opera','mornar',182.36,-636.43,181.14,-632.71,2.287,160.74,-651.36,6.96],
  ['boledo','mornar',182.36,-636.43,188.731,-625.312,1.809,171.246,-622.878,4.776],
  ['mornar','mornar',182.36,-636.43,192.11,-626.93,1.843,165.02,-615.41,6.86],
  ['mokranjac','mornar',186.15,-580.21,205.492,-558.421,2.377,183.715,-551.11,7.723],
  ['dom','dom',182.36,-636.43,182.36,-636.43,2.331,215.13,-617.16,11.673],
  ['jugovica','skadarska',182.36,-636.43,167.88,-629.93,2.241,203.87,-646.24,7.187],
  ['skadarska','skadarska',239.38,-627.84,222.37,-626.23,2.636,242.37,-638.88,7.581],
  ['petar','petar',303.51,-617.5,294.41,-615.49,2.188,307.24,-630.65,6.807],
  ['metropolis','petar',281.35,-621.78,270.31,-622.11,2.152,290.192,-632.936,5.152],
  ['euro','euro',281.35,-621.78,309.11,-619.84,2.568,277.03,-611.51,9.073],
  ['grmec','grmec',337.58,-609.79,330.948,-613.947,1.95,319.55,-603.48,4.269],
  ['smederevac','grmec',374.2,-599.79,384.473,-603.558,2.533,354.569,-593.887,8.586],
  ['politika','politika',374.2,-599.79,397.48,-590.92,2.721,368.57,-630.166,21.81],
  ['pijade','politika',388.08,-595.59,381.35,-606.53,1.937,386.35,-611.47,2.884],
  ['grad','grad',388.08,-595.59,380.82,-605.96,2.126,376.334,-581.73,9.752],
  ['m44','grad',412.19,-588.3,397.22,-592.88,2.773,414.86,-574.44,8.937],
  ['sumatovac','sumatovac',412.19,-588.3,405.633,-592.53,2.223,413.14,-618.49,7.574],
  ['cesma','sumatovac',425.92,-584.15,426.89,-600.71,1.768,425.52,-608.23,1.872],
  ['radio','radio',412.19,-588.3,403.73,-591.22,2.777,455.368,-588.41,16.581],
  ['studio','radio',440.51,-579.74,433.191,-590.763,1.991,447.738,-591.99,6.499],
  ['kiki','kiki',442.28,-585.17,434.948,-585.839,2.723,457.44,-615.469,11.521],
  ['kondina','kondina',440.51,-579.74,430.25,-588.69,2.303,441.63,-565.861,8.851],
  ['svetogorska','kondina',450.85,-573.96,449.531,-576.291,2.389,468.056,-552.898,6.844]
].filter(([name])=>match.test(name))
assert.ok(views.length)
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding'
]})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{
    if(m.type()==='error'||/INVALID_|unrenderable|too many active|incomplete framebuffer/i.test(m.text()))errors.push(m.text().slice(0,340))
  })
  await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
  await page.addInitScript(()=>localStorage.setItem('bg45.settings',JSON.stringify({quality:1,muted:true})))
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game,null,{timeout:60000})
  await page.evaluate(()=>{
    game.command('hud')
    const mirror=game.view.palette.mirror,original=mirror.update
    mirror.update=function(...args){
      const eye=args[2],pts=window.pressCamera
      if(pts){eye.position.set(...pts.slice(0,3));eye.lookAt(...pts.slice(3))}
      return original.apply(this,args)
    }
  })
  await page.evaluate(forecast,false)
  for(const [name,group,...camera] of views){
    const target=pressSites.find(s=>s.id==='press-'+group).name
    const loaded=await page.evaluate(async([target,x,z,px,pz,py,u,v,w])=>{
      const {roads,view,city}=game
      await game.go(x,z,0,false,roads.land.at(x,z))
      view.mode=0
      view.reset()
      window.pressCamera=[px,roads.land.at(px,pz)+py,pz,u,roads.land.at(u,v)+w,v]
      return city.models.detail.has(target)
    },[target,...camera])
    assert.ok(loaded,'Missing near mesh for '+target)
    for(const [light,time] of [['day',0],['night',2]]){
      const error=await page.evaluate(async t=>{
        game.view.setTime(t)
        for(let i=0;i<18;i++)await new Promise(requestAnimationFrame)
        return game.view.renderer.getContext().getError()
      },time)
      assert.equal(error,0,name+' '+light)
      await page.screenshot({path:out+'/'+name+'-'+light+'.jpg',quality:94})
      console.log(name,light)
    }
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
