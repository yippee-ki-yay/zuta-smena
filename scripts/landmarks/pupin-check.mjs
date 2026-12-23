// Live dev integration. Optional second argument filters the saved viewpoints.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {MeshBook} from './kit.mjs'
import {record,atSite} from './pupin-kit.mjs'

const url=process.argv[2]||'http://127.0.0.1:5173'
const show=new RegExp(process.argv[3]||'.')
const folder='.cache/pupin/'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling'
]})
try{
  const page=await browser.newPage({viewport:{width:1152,height:668}})
  const errors=[]
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|WebGL: INVALID/.test(m.text()))errors.push(m.text().slice(0,300))
  })
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push([r.status(),r.url()])})
  // Keep hot reloads by other landmark bakes out of an in-progress sweep.
  await page.routeWebSocket(/^ws:\/\/(?:127\.0\.0\.1|localhost):\d+\//,ws=>ws.send(JSON.stringify({type:'connected'})))
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game,null,{timeout:100000})
  const result=await page.evaluate(async()=>{
    const {pupinSites:sites}=await import('/src/landmarks/pupin.sites.ts')
    const {stops}=await import('/src/taxi/stops.ts')
    const {view,city,passenger,state,roads}=game
    const stop=stops.find(s=>s.id==='novi-merkator')
    const ok=await game.go(stop.x,stop.z,stop.heading,false,undefined,true)
    if(!ok)return {ok}
    const block=city.obstacles(stop.x,stop.z,24)
    function clearance(p){
      function distance(b){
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
    const curb=[false,true].map(drop=>{
      const pos=passenger.curb(stop,state,drop)
      let minimum=Infinity
      for(let i=0;i<=40;i++){
        const t=i/40
        minimum=Math.min(minimum,clearance({x:stop.x*(1-t)+pos.x*t,z:stop.z*(1-t)+pos.z*t}))
      }
      return {minimum:minimum.toFixed(2),surface:roads.ground(pos.x,pos.z,state.y).surface}
    })
    const walls={}
    const groups=sites.map(site=>{
      const root=city.places.get(site.name),ids=site.remove
      for(const wall of city.obstacles(site.x,site.z,230)){
        if(wall.kind==='wall'&&ids.includes(Number(String(wall.id).slice(1).split('_')[0])))walls[wall.id]=wall
      }
      const lod=root?.levels.map(l=>l.object.children.reduce((s,m)=>s+m.geometry.index.count/3,0))
      return {id:site.id,name:root?.name,x:site.x,z:site.z,ids,lod,removed:ids.filter(x=>city.exclude.has(x)).length}
    })
    const update=view.update.bind(view)
    view.update=(...args)=>{
      update(...args)
      if(!window.sample?.pos)return
      const {pos,to,fov}=window.sample
      const point=([u,h,v])=>{
        const a=Math.atan2(.533,.846),c=Math.cos(a),s=Math.sin(a)
        const x=-3500+c*u-s*v,z=-1180+s*u+c*v
        return view.camera.position.clone().set(x,roads.land.at(x,z)+h,z)
      }
      const c=view.camera
      c.fov=fov;c.position.copy(point(pos));c.lookAt(point(to));c.updateProjectionMatrix()
    }
    return {ok,groups,walls,curb,stop,clearance:clearance(stop).toFixed(2)}
  })
  const {groups,walls,stop,clearance,curb}=result
  assert.ok(result.ok)
  console.log({stop:stop.id,clearance,curb,walls:Object.keys(walls).length})
  assert.deepEqual(errors,[])
  assert.equal(groups.length,5)
  assert.equal(groups.reduce((n,b)=>n+b.ids.length,0),30)
  for(const g of groups){
    console.log(g.id,g.name,g.lod)
    assert.equal(g.id,g.name)
    assert.equal(g.lod.length,2)
    assert.ok(g.lod[0]>g.lod[1]&&g.lod[1]>125)
    assert.equal(g.removed,g.ids.length)
    const model=new MeshBook(false)
    atSite(model,g.x,g.z,()=>{
      for(const id of g.ids){
        const {p}=record(model,id)
        for(const [i,[x,z]] of p.entries()){
          const [u,v]=p[(i+1)%p.length]
          const wall=walls['w'+id+'_0_'+i]
          assert.ok(wall&&Math.hypot(wall.x1-x,wall.z1-z,wall.x2-u,wall.z2-v)<.02,'Wall '+id+' at '+i)
        }
      }
    })
  }
  assert.ok(+clearance>2.15)
  for(const approach of curb)assert.ok(+approach.minimum>.7)
  await page.addStyleTag({content:'#hud{display:none!important}'})
  async function shot(name,pos,to,fov=54){
    if(!show.test(name))return
    await page.evaluate(data=>{
      if(data.pos&&game.view.inCabin)game.command('camera')
      window.sample=data
      game.view.pipeline.reset(true)
    },{pos,to,fov})
    await page.evaluate(async()=>{for(let i=0;i<13;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:folder+'live-'+name+'.jpg',quality:94})
    assert.equal(await page.evaluate(()=>game.view.renderer.getContext().getError()),0)
    assert.deepEqual(errors,[])
    console.log(name)
  }
  const views=[
    ['stop',[-3,3.45,47],[-28,7,60],58],
    ['mercator',[17,4.5,122],[-28,7,64],53],
    ['logos',[-5,4,14],[-28,7,45],44],
    ['standards',[-4,4,-5],[-29,6,4],58],
    ['restaurants',[-14,2.48,70],[-27,2.513,85],48],
    ['campus',[-8,2.921,-81],[-27,7,-124],48],
    ['corner',[14,6,-197],[-37,10,-169],48],
    ['bank',[-56,3.132,-214],[-46,4,-188],48],
    ['offices',[-101,14,-244],[-100,11,-176],46],
    ['towers',[32,13.12,-119],[80,25,-157],57],
    ['lobby',[50,3.421,-140],[69,4,-161],46],
    ['terraces',[38,3.923,59],[64,9,-14],43],
    ['frontage',[28,11.3,-16],[72,9,-47],42],
    ['lamela',[82,10,164],[155,16,97],46],
    ['east',[226,18,165],[171,16,95],39],
    ['maxi',[82,3.771,122],[77,3.981,100],51],
    ['aerial',[35,175,290],[0,10,-60],59]
  ]
  await shot('cabin-night')
  for(const [label,t] of [['night',2],['day',0]]){
    await page.evaluate(v=>game.view.setTime(v),t)
    for(const [key,...args] of views)await shot(key+'-'+label,...args)
  }
}finally{
  await browser.close()
}
