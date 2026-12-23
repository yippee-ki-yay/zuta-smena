// QA for the continuation across Zorana Đinđića.
// The Vite development build exposes game.go; no production switches.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {MeshBook} from './kit.mjs'
import {atSite,record,complex} from './blok30-kit.mjs'

const url=process.argv[2]||'http://127.0.0.1:5173'
const show=new RegExp(process.argv[3]||'.'),folder='.cache/pupin/'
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
  await page.routeWebSocket(/^ws:\/\/(?:127\.0\.0\.1|localhost):\d+\//,ws=>ws.send(JSON.stringify({type:'connected'})))
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game,null,{timeout:95000})
  const result=await page.evaluate(async()=>{
    const {blok30Sites:sites,blok30Boxes:fence,blok30Trees:trees}=await import('/src/landmarks/blok30.sites.ts')
    const {view,city,roads}=game
    const yaw=Math.atan2(.533,.846),c=Math.cos(yaw),s=Math.sin(yaw)
    const point=([u,h,v])=>{
      const x=-3500+c*u-s*v,z=-1180+s*u+c*v
      return view.camera.position.clone().set(x,roads.land.at(x,z)+h,z)
    }
    const start=point([-2.8,0,305.5])
    const ok=await game.go(start.x,start.z,Math.PI+yaw,false,undefined,true)
    if(!ok)return {ok}
    const walls={}
    const groups=sites.map(site=>{
      const root=city.places.get(site.name),ids=site.remove
      for(const wall of city.obstacles(site.x,site.z,175)){
        if(wall.kind==='wall'&&ids.includes(Number(String(wall.id).slice(1).split('_')[0])))walls[wall.id]=wall
      }
      const lod=root?.levels?.map(l=>l.object.children.reduce((s,m)=>s+m.geometry.index.count/3,0))
      return {id:site.id,name:root?.name,x:site.x,z:site.z,ids,lod,removed:ids.filter(x=>city.exclude.has(x)).length}
    })
    const trunks=city.obstacles(-3895,-1130,124).filter(c=>c.kind==='pole'&&String(c.id).startsWith('garden-tree'))
    const planted=trees.filter(([x,z])=>trunks.some(t=>Math.hypot(t.x-x,t.z-z)<.02)).length
    const actual=city.obstacles(-3895,-1130,124).filter(c=>c.kind==='box'&&String(c.id).startsWith('landmark:'))
    const installed=fence.filter(([x,z,a,w,d,h])=>actual.some(b=>
      Math.hypot(b.x-x,b.z-z,b.heading-a,b.width-w,b.length-d,b.height-h)<.0001)).length
    const roadsNear=roads.grid.within(-3895,-1130,150)
    let gateClearance=Infinity,roadClearance=Infinity
    for(const [x,z,a,w,d] of fence){
      const c=Math.cos(a),s=Math.sin(a)
      for(const [u,v] of [[-3858.30,-1164.38],[-3922.65,-1160.40]]){
        const dx=u-x,dz=v-z
        const q=Math.hypot(Math.max(0,Math.abs(dx*c+dz*s)-w*.5),Math.max(0,Math.abs(dz*c-dx*s)-d*.5))
        gateClearance=Math.min(gateClearance,q)
      }
      // Include every mapped driveway as well as the two arterial roads.
      // Sample the full span at <= 0.20 m and allow half a step of error.
      const n=Math.ceil(w*5)
      for(let i=0;i<=n;i++)for(const seg of roadsNear){
        const u=x+c*w*(i/n-.5),v=z+s*w*(i/n-.5)
        const t=Math.min(seg.length,Math.max(0,(u-seg.a.x)*seg.dx+(v-seg.a.z)*seg.dz))
        const distance=Math.hypot(seg.a.x+seg.dx*t-u,seg.a.z+seg.dz*t-v)
        roadClearance=Math.min(roadClearance,distance-.5*(d+seg.road.width)-.1)
      }
    }
    const update=view.update.bind(view)
    view.update=(...args)=>{
      update(...args)
      if(!window.sample?.pos)return
      const {pos,to,fov}=window.sample,camera=view.camera
      camera.fov=fov
      camera.position.copy(point(pos))
      camera.lookAt(point(to))
      camera.updateProjectionMatrix()
    }
    // Both lanes of the boulevard and the westbound shopping frontage.
    let clearance=Infinity,samples=0
    for(let i=0;i<=100;i++)for(const p of [
      point([-1.7-.036*i,0,236+i*2.41]),
      point([12.05-.009*i,0,236+i*2.41]),
      point([-56-2.819*i,0,174.83-.033*i])
    ]){
      samples++
      for(const w of Object.values(walls)){
        const dx=w.x2-w.x1,dz=w.z2-w.z1
        const t=Math.max(0,Math.min(1,((p.x-w.x1)*dx+(p.z-w.z1)*dz)/(dx*dx+dz*dz)))
        clearance=Math.min(clearance,Math.hypot(w.x1+t*dx-p.x,w.z1+t*dz-p.z)-(w.thickness||0))
      }
    }
    return {ok,groups,walls,clearance,samples,planted,installed,gateClearance,roadClearance}
  })
  assert.ok(result.ok)
  const {groups,walls,clearance,samples}=result
  console.log('Sampled',samples,'minimum horizontal façade clearance',clearance.toFixed(2),'m, walls',Object.keys(walls).length)
  assert.deepEqual(errors,[])
  console.log('Fence segments',result.installed,'path clearance',result.gateClearance.toFixed(2),'m, minimum distance to road edges',result.roadClearance.toFixed(2),'m')
  assert.equal(result.installed,7)
  assert.equal(result.planted,6)
  assert.ok(result.gateClearance>1.6)
  assert.ok(result.roadClearance>1&&Number.isFinite(result.roadClearance))
  assert.equal(groups.length,7)
  assert.equal(groups.reduce((n,b)=>n+b.ids.length,0),33)
  assert.ok(clearance>5&&Number.isFinite(clearance))
  let checked=0
  for(const g of groups){
    console.log(g.id,g.name,g.lod)
    assert.equal(g.id,g.name)
    assert.equal(g.lod.length,2)
    assert.ok(g.lod[0]>g.lod[1]&&g.lod[1]>125)
    assert.equal(g.removed,g.ids.length)
    const model=new MeshBook(false)
    atSite(model,g.x,g.z,()=>{
      for(const id of g.ids){
        const b=id<0?complex(model,id):record(model,id)
        for(const [j,p] of [b.p,...(b.holes||[])].entries())for(const [i,[x,z]] of p.entries()){
          const [u,v]=p[(i+1)%p.length]
          const wall=walls['w'+id+'_'+j+'_'+i]
          assert.ok(wall&&Math.hypot(wall.x1-x,wall.z1-z,wall.x2-u,wall.z2-v)<.02,'Wall '+id+' at '+j+'/'+i)
          checked++
        }
      }
    })
  }
  assert.equal(checked,Object.keys(walls).length)
  await page.addStyleTag({content:'#hud{display:none!important}'})
  async function shot(name,pos,to,fov=54){
    if(!show.test(name))return
    await page.evaluate(data=>{
      if(data.pos&&game.view.inCabin)game.command('camera')
      window.sample=data
      game.view.pipeline.reset(true)
    },{pos,to,fov})
    await page.evaluate(async()=>{for(let i=0;i<13;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:folder+'south-'+name+'.jpg',quality:94})
    assert.equal(await page.evaluate(()=>game.view.renderer.getContext().getError()),0)
    assert.deepEqual(errors,[])
    console.log(name)
  }
  const views=[
    ['belvedere',[-115,6,208],[-160,12,239],51],
    ['west',[-196,3.37,185],[-246,12,248],48],
    ['piazza',[-181,2.65,213],[-164,5.842,238],53],
    ['pharmacy',[-178,2.693,232],[-177,3.794,256],47],
    ['cross',[-316,3.972,191],[-298,12,244],45],
    ['dome',[-265,4,216],[-298,12,250],45],
    ['alta',[-21,5.251,227],[-74,8.056,254],46],
    ['pio',[-8,2.816,287],[-49,7,326],46],
    ['eps',[-5,3.968,359],[-42,7,342],43],
    ['post',[2,7.883,427],[-52,10.852,397],44],
    ['telekom',[12,5.522,492],[-68,9,431],43],
    ['red',[4,8.633,282],[60,12,357],43],
    ['gable',[48,6,439],[71,13,391],42],
    ['pasaz',[29,3.24,461],[55,4,472],44],
    ['kiosks',[11,3,395],[51,3.44,431],43],
    ['court',[-112,5.3,278],[-166,10,334],46],
    ['atrium',[-202,62,416],[-171,8,355],58],
    ['overview',[88,176,505],[-111,14,272],54]
  ]
  await shot('cabin-night')
  for(const [label,t] of [['night',2],['day',0]]){
    await page.evaluate(v=>game.view.setTime(v),t)
    for(const [key,...args] of views)await shot(key+'-'+label,...args)
  }
}finally{
  await browser.close()
}
