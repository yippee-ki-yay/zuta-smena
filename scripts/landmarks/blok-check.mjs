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
    const {blokSites:[site]}=await import('/src/landmarks/blok.sites.ts')
    const {view,city}=game
    game.command('camera')
    const ok=await game.go(-5639.59,892.08,6.11099,false,undefined,true)
    if(!ok)return {ok}
    const root=city.places.get(site.name)
    const update=view.update.bind(view)
    view.update=(...args)=>{
      update(...args)
      if(!window.sample)return
      const {pos,to,fov}=window.sample
      const point=([x,y,z])=>{
        const a=-Math.PI/12,c=Math.cos(a),s=Math.sin(a)
        return root.position.clone().set(c*x-s*z,y,s*x+c*z).add(root.position)
      }
      const c=view.camera
      c.fov=fov;c.position.copy(point(pos));c.lookAt(point(to));c.updateProjectionMatrix()
    }
    return {ok,name:root.name,removed:site.remove.filter(x=>city.exclude.has(x)).length,levels:root.levels.length}
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(loaded,{ok:true,name:'blok-piramida',removed:12,levels:2})
  await page.addStyleTag({content:'#hud{display:none!important}'})
  async function shot(name,pos,to,fov){
    await page.evaluate(data=>{
      window.sample=data
      game.view.pipeline.reset(true)
    },{pos,to,fov})
    await page.evaluate(async()=>{for(let i=0;i<20;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:folder+'blok-live-'+name+'.jpg',quality:94})
    assert.equal(await page.evaluate(()=>game.view.renderer.getContext().getError()),0)
    assert.deepEqual(errors,[])
    console.log(name)
  }
  await shot('stop-night',[164,2.4,53],[129,4,68],42)
  await shot('north-night',[0,4.4,-88],[-3,5,-34],42)
  await shot('stair-night',[-8,2.6,-6],[-8,4,20],41)
  await page.evaluate(()=>game.view.setTime(0))
  await shot('stair-day',[-12,2.6,.3],[-8,4,20],41)
  await shot('north-day',[-27,2.53,-81],[-57,3,-40],37)
  await shot('stop-day',[164,2.4,53],[129,4,68],42)
  await shot('overview',[130,61,-117],[0,6,1],52)
}finally{
  await browser.close()
}
