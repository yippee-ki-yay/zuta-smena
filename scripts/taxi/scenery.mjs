// Street-level quality and clearance probes for the retained neighbourhoods.
// Development server only. These camera stops never ship to players.
// node --import tsx scripts/taxi/scenery.mjs [filter] [output folder]
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {forecast} from '../render/forecast.mjs'
import {stops} from '../../src/taxi/stops.ts'

const shots=process.env.STREETS?(await import('../landmarks/streets-views.mjs')).views:[
  // Each sightline uses metres above the actual streets at both endpoints.
  ['hotel','srbija',2802,2877.4,2.72,2803.52,2862,3.075],
  ['hotel-west','srbija',2748,2874,2.1,2804,2844,24],
  ['hotel-curb','srbija',2811,2873.1,1.64,2803.76,2862.8,3],
  ['hotel-roof','srbija',2720,2891,32,2804,2844,28],
  ['pionir','pionir',1939,-722.5,2.2,1980,-639,9],
  ['ledena','pionir',1851,-688,2.75,1882,-650,5.8],
  ['kula','bogoslovija',2402,-553,2.2,2457,-617,21],
  ['bogoslovija','bogoslovija',2495,-593,2.2,2549,-647,8],
  ['gale','gale',-402,-2124,2.4,-426,-2235,7.46],
  ['gale-north','gale',-327,-2329,2.3,-337,-2291,6.2],
  ['bazeni','gale',-621,-2158,14,-557,-2247,3.9],
  ['piramida','piramida',-5637,891,2.35,-5677,883,3.474],
  ['piramida-block','piramida',-5819,1015,9,-5808,893,5.5],
  ['ada','ada-mall',-3300,2439,2.14,-3318,2475,6.12],
  ['roda','roda',-3611,4034,3.2,-3598,4012,4.186],
  ['beteks','banovo',-3310,3112,2.21,-3343,3091,6.419],
  ['marakana','marakana',245,3040,3,280,3020,8],
  ['tesla','tesla',830.92,559.23,2.21,843.53,547.04,5.74],
  ['tesla-krunska','tesla',825.8,553.46,1.67,845.34,544.48,4.11],
  ['tesla-corner','tesla',830.41,546.52,1.773,843.21,543.44,4.04],
  ['kalenic','kalenic',1269.37,1048,3.87,1252,1045,2.5],
  ['slavija','hilton',500,888,2.8,499,836,5.5],
  ['slavija-ring','hilton',551,818,4,499,836,5],
  ['slavija-square','hilton',532,874,21,499,830,4],
  ['genex','genex',-4275,-1027,8,-4353,-1147,64],
  ['genex-west','genex',-4506,-1165,3,-4353,-1147,56],
  ['palata','palata',-2650,-972,16,-2584,-1127,7],
  ['palata-steps','palata',-2651,-971,1.8,-2584,-1127,8],
  ['sava','sava-centar',-2308,17,3,-2224,93,12],
  ['sava-hall','sava-centar',-2110,68,3,-2222,90,12],
  ['usce','usce',-1810,-474,2.6,-1801,-587,13],
  ['usce-towers','usce',-1654,-545,3,-1794,-680,50]
]
const filter=new RegExp(process.argv[2]||'.')
const out=process.argv[3]||'artifacts/zone/streets'
mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:[
  '--disable-background-timer-throttling','--disable-renderer-backgrounding','--ignore-gpu-blocklist','--enable-webgl'
]})
const width=Number(process.env.WIDTH||1520)
const page=await b.newPage({viewport:{width,height:Math.round(width*.625)},deviceScaleFactor:1})
const errors=[],results=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{
  if(m.type()==='error'||/INVALID_|GL_INVALID|NaN/.test(m.text()))errors.push(m.text().slice(0,220))
})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(()=>{
  localStorage.setItem('bg45.settings',JSON.stringify({quality:1,muted:true}))
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'&&window.game?0:raf(fn)
})
try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game,null,{timeout:60000})
  await page.evaluate(()=>{
    game.command('free');game.command('hud')
    const {mirror}=game.view.palette,update=mirror.update
    mirror.update=function(...args){
      const eye=args[2],p=window.sightline
      if(p){
        eye.position.set(...p.slice(0,3));eye.lookAt(...p.slice(3))
        if(window.streetFov){eye.fov=window.streetFov;eye.updateProjectionMatrix()}
      }
      return update.apply(this,args)
    }
  })
  let current=''
  for(const [name,id,...sight] of shots){
    if(!filter.test(name))continue
    if(current!==id){
      const arrived=await page.evaluate(async stop=>{
        const {x,z,heading}=stop
        if(!await game.go(x,z,heading,false,undefined,true))return false
        game.view.mode=0
        game.view.reset()
        return true
      },typeof id==='string'?stops.find(p=>p.id===id):id)
      assert.ok(arrived,id)
      await page.waitForTimeout(370)
      current=id
    }
    for(const cond of (process.env.LIGHT||'day night').split(' ')){
      await page.evaluate(forecast,cond==='wet')
      const captured=await page.evaluate(async({sight,cond})=>{
        const {roads,view,city}=game
        const [x,z,h,u,v,w]=sight
        window.sightline=[x,roads.land.at(x,z)+h,z,u,roads.land.at(u,v)+w,v]
        window.streetFov=sight[6]??45.7
        view.setTime(cond==='day'?0:cond==='dusk'?1:2)
        view.pipeline.reset(true)
        for(let i=0;i<26;i++){
          game.tick(1/60)
          if(i%3===0)await new Promise(requestAnimationFrame)
        }
        const r=view.renderer
        return {sight:window.sightline,fov:view.camera.fov,error:r.getContext().getError(),hdr:view.pipeline.hdr,
          calls:r.info.render.calls,triangles:r.info.render.triangles,
          data:r.domElement.toDataURL('image/jpeg',.957).split(',')[1]}
      },{sight,cond})
      const {data,...meta}=captured
      writeFileSync(out+'/'+name+'-'+cond+'.jpg',Buffer.from(data,'base64'))
      results.push({name,cond,...meta})
      console.log(name,cond,meta.error,data.length)
      assert.equal(meta.error,0)
      assert.ok(data.length>20000)
      assert.deepEqual(errors,[])
    }
  }
}finally{
  writeFileSync(out+'/results.json',JSON.stringify({errors,results},null,2))
  await b.close()
}
