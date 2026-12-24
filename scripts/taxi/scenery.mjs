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
  ['usce-towers','usce',-1654,-545,3,-1794,-680,50],
  ['partizan-street','partizan',4,2480,2.3,-20,2440,8,75],
  ['partizan-tribine','partizan',-42,2483,2.3,-46,2466,5.5,75],
  ['partizan-ulaz','partizan',-124,2443,2.1,-142,2410,5,75],
  ['partizan-pylon','partizan',-113,2486,2.3,-86,2440,12,75],
  ['partizan-humska','partizan',-30,2252,2.3,-72,2275,8,75],
  ['partizan-teren','partizan',-110,2378,9,-30,2375,8,75],
  ['partizan-aerial','partizan',-205,2520,105,-66,2366,2,55],
  ['hala-boulevard','sajam',-2021,1689,2.3,-2050,1592,14,65],
  ['hala-east','sajam',-1925,1518,6,-2053,1591,15,60],
  ['hala-aerial','sajam',-1890,1495,70,-2053,1591,12,50],
  ['bajloni-dzordza','bajloni',531,-962,2.1,556,-982,3,75],
  ['bajloni-aerial','bajloni',500,-890,48,585,-980,1,60],
  ['bajloni-sebilj','bajloni',513,-974,2.1,507,-984,2.4,70],
  ['tasmajdan-aerial','tasmajdan',960,-10,60,1020,85,3,60],
  ['tasmajdan-bazen','tasmajdan',984,48,3.2,1024,92,5,75],
  ['tasmajdan-staza','tasmajdan',908,138,2.1,870,98,0,75],
  ['djeram-bulevar','djeram',2104,1019,2.1,2128,1012,3,75],
  ['djeram-aerial','djeram',2100,1080,50,2150,970,1,60],
  ['autokomanda-aerial','autokomanda',600,2380,70,540,2260,3,60],
  ['autokomanda-most','autokomanda',598,2130,2.1,580,2138,2.5,75],
  ['bajloni-dvor','bajloni',607,-1006,2.1,612,-1040,2,75],
  ['tasmajdan-ulaz','tasmajdan',1108,82,2.1,1070,75,8,75],
  ['tasmajdan-fontana','tasmajdan',970,186,2.1,952,171,1,75],
  ['bajloni-tezge','bajloni',603,-944,2.1,625,-956,2,75],
  ['tasmajdan-tribine','tasmajdan',1026,58,5,970,60,3,75],
  ['tasmajdan-kihot','tasmajdan',853,60,2.1,848,54.5,2.6,65],
  ['djeram-prolaz','djeram',2155,1002,2.1,2168,979,2,75],
  ['djeram-tezge','djeram',2133.5,1012,2.1,2140,985,2,75],
  ['autokomanda-gore','autokomanda',541,2222,9,552,2175,11,65],
  ['zeleni-dvor','zeleni',-181,-378,2.1,-196,-390,7,75],
  ['tehnicki-stubovi','vuk',1259,517,2.1,1268,502,8,75],
  ['tehnicki-tesla','vuk',1238,500,1.8,1247,489,3,65],
  ['vuk-figura','vuk',1386,578,3,1395,570,8,50],
  ['metropol-ulaz','metropol',1058,382,2.1,1074,366,6,75],
  ['konak-doksat','konak',-603,-803,2.1,-608,-796,7,70],
  ['zeleni-ulica','zeleni',-156,-388,2.1,-197,-388,7,75],
  ['zeleni-donja','zeleni',-238,-338,2.1,-222,-372,5,75],
  ['zeleni-aerial','zeleni',-140,-345,30,-205,-380,3,60],
  ['metropol-front','metropol',1046,400,2.1,1076,362,14,80],
  ['metropol-bulevar','metropol',1010,372,2.1,1085,384,14,70],
  ['metropol-aerial','metropol',1020,440,55,1085,360,12,55],
  ['tehnicki-portal','vuk',1249,536,2.1,1267,502,9,75],
  ['tehnicki-bulevar','vuk',1192,484,2.1,1262,500,9,70],
  ['tehnicki-aerial','vuk',1235,585,50,1280,490,5,55],
  ['vuk-spomenik','vuk',1378,582,2.1,1395,570,6,60],
  ['vuk-raskrsnica','vuk',1356,584,2.1,1400,566,6,65],
  ['konak-ulica','konak',-591,-815,2.1,-607,-797,6,75],
  ['konak-front','konak',-599,-810,1.8,-607.7,-797,6,75],
  ['konak-aerial','konak',-575,-830,26,-612,-792,4,55],
  ['groblje-kapela','groblje',2023,-28,2.1,2020,5,6.5,75],
  ['groblje-kapija','groblje',2061,-62,2.1,2058,-18,5,75],
  ['groblje-zid','groblje',1942,47,2.1,1975,37,4,70],
  ['groblje-luk','groblje',2050,-41,2.1,2061,-22,3.4,70],
  ['groblje-crkva','groblje',2064,-88,2.1,2092,-62,5,75],
  ['groblje-spomen','groblje',2034,-62,2.1,2010,-80,3.6,75],
  ['groblje-aerial','groblje',1985,-75,48,2045,-10,3,55]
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
