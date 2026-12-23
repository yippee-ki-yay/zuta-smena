// Integration views in the dev game. Pass a local Vite URL as argument.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const url=process.argv[2]||'http://127.0.0.1:5173'
const folder='.cache/landmarks/'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling'
]})
try{
  const page=await browser.newPage({viewport:{width:1200,height:716}})
  const errors=[]
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|WebGL: INVALID/.test(m.text()))errors.push(m.text().slice(0,300))
  })
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push([r.status(),r.url()])})
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game,null,{timeout:60000})
  const loaded=await page.evaluate(async()=>{
    const {kalenicSites:[site],kalenicBoxes}=await import('/src/landmarks/kalenic.sites.ts')
    const {stops}=await import('/src/taxi/stops.ts')
    const {view,city,passenger,state,roads}=game
    const stop=stops.find(s=>s.id==='kalenic')
    game.command('camera')
    const ok=await game.go(stop.x,stop.z,stop.heading,false,undefined,true)
    if(!ok)return {ok}
    const root=city.places.get(site.name)
    const block=city.obstacles(stop.x,stop.z,20)
    // Use the actual passenger approach, including the drop-off side.
    const at=p=>{
      const distance=b=>{
        if(b.kind==='pole')return Math.hypot(p.x-b.x,p.z-b.z)-b.radius
        if(b.kind==='wall'){
          const dx=b.x2-b.x1,dz=b.z2-b.z1
          const t=Math.max(0,Math.min(1,((p.x-b.x1)*dx+(p.z-b.z1)*dz)/(dx*dx+dz*dz)))
          return Math.hypot(b.x1+t*dx-p.x,b.z1+t*dz-p.z)-(b.thickness||0)
        }
        const c=Math.cos(b.heading),s=Math.sin(b.heading),x=p.x-b.x,z=p.z-b.z
        return Math.hypot(Math.max(0,Math.abs(x*c+z*s)-b.width*.5),Math.max(0,Math.abs(z*c-x*s)-b.length*.5))
      }
      return Math.min(...block.map(distance))
    }
    const approaches=[false,true].map(drop=>{
      const pos=passenger.curb(stop,state,drop)
      let minimum=Infinity
      for(let i=0;i<=20;i++){
        const t=i/20
        minimum=Math.min(minimum,at({x:stop.x*(1-t)+pos.x*t,z:stop.z*(1-t)+pos.z*t}))
      }
      return {minimum:minimum.toFixed(2),surface:roads.ground(pos.x,pos.z,state.y).surface}
    })
    const installed=block.filter(b=>String(b.id).startsWith('landmark:')).length
    const update=view.update.bind(view)
    view.update=(...args)=>{
      update(...args)
      if(!window.sample)return
      const {pos,to,fov}=window.sample
      const point=([x,y,z])=>root.position.clone().set(x,root.position.y+y,z)
      const c=view.camera
      c.fov=fov;c.position.copy(point(pos));c.lookAt(point(to));c.updateProjectionMatrix()
    }
    return {ok,name:root.name,removed:site.remove.filter(x=>city.exclude.has(x)).length,
      levels:root.levels.length,installed,boxes:kalenicBoxes.length,clearance:at(stop).toFixed(2),approaches,stop}
  })
  console.log(loaded)
  assert.deepEqual(errors,[])
  assert.equal(loaded.name,'kalenic')
  assert.equal(loaded.removed,24)
  assert.equal(loaded.levels,2)
  assert.ok(loaded.installed>=2)
  assert.ok(+loaded.clearance>2.15)
  for(const approach of loaded.approaches)assert.ok(+approach.minimum>.7)
  await page.addStyleTag({content:'#hud{display:none!important}'})
  async function shot(name,pos,to,fov){
    await page.evaluate(data=>{
      window.sample=data
      game.view.pipeline.reset(true)
    },{pos,to,fov})
    await page.evaluate(async()=>{for(let i=0;i<20;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:folder+'kalenic-live-'+name+'.jpg',quality:94})
    assert.equal(await page.evaluate(()=>game.view.renderer.getContext().getError()),0)
    assert.deepEqual(errors,[])
    console.log(name)
  }
  const {x,z}=loaded.stop
  await shot('stop-night',[x,2.451,z],[1252,2.17,1036.48],57)
  await shot('gate-night',[1276,3.038,1085.3],[1264,3.065,1089],39)
  await shot('kiosks-night',[1269.37,3.87,1048],[1252,2.5,1045],45)
  await page.evaluate(()=>game.view.setTime(0))
  await shot('stop-day',[x,2.451,z],[1252,2.17,1036.48],57)
  await shot('gate-day',[1201,2.376,1138],[1209,2.716,1129],39)
  await shot('flowers',[1204,2.16,1026],[1209,2.04,1039],45)
  await shot('aisle',[1199.7,1.943,1059.9],[1225.8,2.066,1095.6],51)
  await shot('overview',[1370,105,1031],[1225,3,1091],51)
}finally{
  await browser.close()
}
