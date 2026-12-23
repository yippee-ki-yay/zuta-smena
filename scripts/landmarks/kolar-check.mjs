// Run from the project root with the Vite dev server running.
// node --import tsx scripts/landmarks/kolar-check.mjs [dev URL] [name filter]
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {kolarSites} from '../../src/landmarks/kolar.sites.ts'
import {forecast} from '../render/forecast.mjs'

const url=process.argv[2]||'http://127.0.0.1:5173/'
const match=new RegExp(process.argv[3]||'.')
const out='.cache/kolar/qa'
mkdirSync(out,{recursive:true})
// Scene, site, taxi x/z, camera x/z/height and target x/z/height in metres.
const views=[
  ['clock','trg',70.53,-650.35,70.53,-650.35,1.67,91.58,-659.19,4.25],
  ['junction','trg',102.21,-653.58,90.15,-680.52,2.04,91.58,-659.19,4.33],
  ['hotel','centar',58.67,-641.82,54.84,-650.113,2.68,70.91,-632.46,11.07],
  ['chocolate','centar',52.66,-633.83,52.66,-633.83,1.84,63.46,-627.6,3.16],
  ['press','dom',68.51,-700.33,13.2,-688.07,2.75,3.84,-636.13,12.721],
  ['rock','dom',58.67,-641.82,40.57,-646.862,2.03,20.312,-636.81,6.311],
  ['cinema','dom',40.75,-602.11,40.75,-602.11,1.847,30.649,-603.195,3.626],
  ['makedonska','makedonska',128.02,-643.2,125.48,-643.117,2.232,148.624,-629.375,5.84],
  ['tehnomedia','odd',30.4,-572.86,30.4,-572.86,2.138,40.285,-565,3.428],
  ['odd','odd',49.76,-625.98,49.76,-625.98,2.256,47.915,-580.244,9.183],
  ['naumovic','zaduzbina',20.38,-542.94,11.941,-533.41,2.08,35.867,-541.195,10.191],
  ['izvozna','izvozna',24.46,-490.42,17.507,-502.461,1.87,43.69,-489.64,9.841],
  ['evropa','evropa',26.49,-522.79,27.6,-532.808,1.94,-2,-516,8.207],
  ['batinjol','batinjol',51.08,-409.33,50.99,-418.427,1.853,23.271,-437.49,8.675],
  ['riunione','riunione',68.51,-700.33,24.388,-687.177,2.56,-24.41,-688.812,11.47],
  ['sremska','sremska',20.38,-542.94,6.512,-541.656,1.81,-24.398,-558.295,9.381]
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
      const eye=args[2],pts=window.kolarCamera
      if(pts){eye.position.set(...pts.slice(0,3));eye.lookAt(...pts.slice(3))}
      return original.apply(this,args)
    }
  })
  await page.evaluate(forecast,false)
  for(const [name,group,...camera] of views){
    const target=kolarSites.find(s=>s.id==='kolar-'+group).name
    const loaded=await page.evaluate(async([target,x,z,px,pz,py,u,v,w])=>{
      const {roads,view,city}=game
      await game.go(x,z,0,false,roads.land.at(x,z))
      view.mode=0
      view.reset()
      window.kolarCamera=[px,roads.land.at(px,pz)+py,pz,u,roads.land.at(u,v)+w,v]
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
