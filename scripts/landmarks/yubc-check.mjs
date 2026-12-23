// QA for the Mihajla Pupina and Trešnjinog cveta corridor.
// The Vite development build exposes game.go; no production switches.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {MeshBook} from './kit.mjs'
import {atSite,footprint} from './yubc-kit.mjs'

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
    const {yubcSites:sites}=await import('/src/landmarks/yubc.sites.ts')
    const {view,city,roads}=game
    const yaw=Math.atan2(.533,.846),c=Math.cos(yaw),s=Math.sin(yaw)
    const point=([u,h,v])=>{
      const x=-3500+c*u-s*v,z=-1180+s*u+c*v
      return view.camera.position.clone().set(x,roads.land.at(x,z)+h,z)
    }
    // The corridor crosses three 512 m tiles. Preload the municipal end
    // before parking at Trešnjinog cveta to test both far corners together.
    await city.prepare(point([-237,0,-222.8]))
    const start=point([2.44,0,-299.4])
    const ok=await game.go(start.x,start.z,Math.PI+yaw,false,undefined,true)
    if(!ok)return {ok}
    await city.prepare(point([178,0,-222.3]))
    const walls={}
    const groups=sites.map(site=>{
      const root=city.places.get(site.name),ids=site.remove
      for(const wall of city.obstacles(site.x,site.z,175)){
        if(wall.kind==='wall'&&ids.includes(Number(String(wall.id).slice(1).split('_')[0])))walls[wall.id]=wall
      }
      const lod=root?.levels?.map(l=>l.object.children.reduce((s,m)=>s+m.geometry.index.count/3,0))
      return {id:site.id,name:root?.name,x:site.x,z:site.z,ids,lod,removed:ids.filter(x=>city.exclude.has(x)).length}
    })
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
    // Sample actual centre lines on both divided roads at <= 1 m intervals.
    let clearance=Infinity,samples=0
    const segments=roads.grid.within(start.x,start.z,455)
    const edges=Object.values(walls)
    for(const seg of segments){
      if(!/^(Bulevar Mihajla Pupina|Trešnjinog cveta)$/.test(seg.road.name)||seg.road.width<6.3)continue
      for(let t=0;t<=seg.length;t++){
        const x=seg.a.x+t*seg.dx,z=seg.a.z+t*seg.dz
        const u=(x+3500)*c+(z+1180)*s,v=-(x+3500)*s+(z+1180)*c
        if(u>297||u< -364||v< -558||v> -215)continue
        samples++
        for(const w of edges){
          const dx=w.x2-w.x1,dz=w.z2-w.z1
          const d=Math.max(0,Math.min(1,((x-w.x1)*dx+(z-w.z1)*dz)/(dx*dx+dz*dz)))
          clearance=Math.min(clearance,Math.hypot(w.x1+d*dx-x,w.z1+d*dz-z)-(w.thickness||0))
        }
      }
    }
    return {ok,groups,walls,clearance,samples}
  })
  assert.ok(result.ok)
  const {groups,walls,clearance,samples}=result
  console.log('Sampled',samples,'minimum horizontal façade clearance',clearance.toFixed(2),'m, walls',Object.keys(walls).length)
  assert.deepEqual(errors,[])
  assert.ok(samples>1500)
  assert.equal(groups.length,7)
  assert.equal(groups.reduce((n,b)=>n+b.ids.length,0),16)
  assert.ok(clearance>5&&Number.isFinite(clearance))
  let checked=0
  for(const g of groups){
    console.log(g.id,g.name,g.lod,g.ids.map(id=>Object.keys(walls).filter(k=>k.startsWith('w'+id+'_')).length).join(','))
    assert.equal(g.id,g.name)
    assert.equal(g.lod.length,2)
    assert.ok(g.lod[0]>g.lod[1]&&g.lod[1]>125)
    assert.equal(g.removed,g.ids.length)
    const model=new MeshBook(false)
    atSite(model,g.x,g.z,()=>{
      for(const id of g.ids){
        const b=footprint(model,id)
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
    await page.screenshot({path:folder+'north-'+name+'.jpg',quality:94})
    assert.equal(await page.evaluate(()=>game.view.renderer.getContext().getError()),0)
    assert.deepEqual(errors,[])
    console.log(name)
  }
  const views=[
    ['crvenkapa',[24,5,-218],[74,12,-261],47],
    ['eastern',[255,6,-212],[232,12,-259],49],
    ['eliscaffe',[42,3,-234],[54,5,-268],43],
    ['redroof',[133,5,-234],[145,14,-299],44],
    ['shops',[159,3,-323],[154,4,-346],52],
    ['square',[111,5,-337],[159,6,-355],43],
    ['apartments',[24,6,-327],[56,7,-365],43],
    ['central',[157,3,-403],[151,4,-428],52],
    ['dobro',[20,3,-349],[45,4,-357],43],
    ['vig',[3,5,-337],[-60,19,-387],44],
    ['wiener',[7,4,-443],[-60,18,-399],45],
    ['zik',[8,4,-477],[-60,12,-511],45],
    ['culture',[20,5,-514],[-61,12,-518],43],
    ['panels',[-25,3,-513],[-54,7,-514],54],
    ['hotel',[-98,6,-258],[-147,18,-321],43],
    ['danube',[-159,7,-221],[-152,17,-324],43],
    ['zim',[-122,3,-287],[-152,8,-311],47],
    ['opstina',[-323,4,-190],[-281,7,-166],43],
    ['hall',[-349,3,-161],[-305,7,-128],42],
    ['assembly',[-381,5,-96],[-331,6,-118],43],
    ['energy',[-258,6,-269],[-257,10,-338],46],
    ['ep',[-224,5,-294],[-263,9,-336],48],
    ['bows',[89,7,-201],[69,14,-271],45],
    ['west',[5,4,-267],[53,10,-293],51],
    ['entrance',[11,5,-302],[47,6,-287],46],
    ['elis',[118,2.3,-277],[99,3.4,-292],44],
    ['camino',[240,3,-239],[234,4,-256],46],
    ['roof',[208,5,-222],[242,13,-258],53],
    ['adresa',[137,3,-479],[144,4,-462],48],
    ['toto',[20,2.32,-286],[44,4,-295],49],
    ['alcove',[117,2.7,-375],[99,3.4,-381],44],
    ['arcade',[114,3,-306],[128,4,-315],46],
    ['crown',[11,7,-229],[61,14,-281],45],
    ['serbia',[41,11,-200],[69,12,-269],45],
    ['glass',[-4,8,-490],[-56,12,-518],46],
    ['bank',[-14,7,-435],[-62,16,-400],46],
    ['overview',[276,210,-74],[23,9,-320],58]
  ]
  await shot('cabin-night')
  for(const [label,t] of [['night',2],['day',0]]){
    await page.evaluate(v=>game.view.setTime(v),t)
    for(const [key,...args] of views)await shot(key+'-'+label,...args)
  }
}finally{
  await browser.close()
}
