// QA for the six towers and the first turn of the Meandar.
// The Vite development build exposes game.go; no production switches.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {kaplariFootings} from '../../src/landmarks/kaplari-footings.ts'
import {Ray,Vector3} from 'three'
import svod from './kaplari-svod.mjs'
import {MeshBook} from './kit.mjs'
import {atSite,footprint} from './kaplari-kit.mjs'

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
  // The game has no start on a chosen street. The development build places
  // the taxi at the guide's curb point for this check.
  assert.ok(await page.evaluate(async()=>{
    const {streetStarts}=await import('/src/places.ts')
    const p=streetStarts.get('kaplari'),g=window.game
    if(!await g.go(p.x,p.z,p.heading))return false
    g.taxi.resume(g.state)
    return true
  }),'the taxi could not be placed on Šest kaplara')
  const result=await page.evaluate(async()=>{
    const {kaplariSites:sites,kaplariTrees:trees}=await import('/src/landmarks/kaplari.sites.ts')
    const {view,city,roads,state}=game
    const yaw=32.86*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw)
    const point=([u,h,v])=>{
      const x=-1800+c*u-s*v,z=-595+s*u+c*v
      return view.camera.position.clone().set(x,roads.land.at(x,z)+h,z)
    }
    const {streetStarts}=await import('/src/places.ts')
    const input=streetStarts.get('kaplari')
    const p=roads.place(input.x,input.z,input.heading)
    const start=point([-139.9,0,197.34])
    const delta=Math.hypot(state.x-p.x,state.z-p.z)
    const ok=p.road.name==='Milentija Popovića'&&delta<.45&&view.inCabin
    if(!ok)return {ok,delta,name:p.road.name}
    await city.prepare(point([-267,0,368]))
    const walls={}
    const groups=sites.map(site=>{
      const root=city.places.get(site.name),ids=site.remove
      for(const wall of city.obstacles(site.x,site.z,175)){
        if(wall.kind==='wall'&&ids.includes(Number(String(wall.id).slice(1).split('_')[0])))walls[wall.id]=wall
      }
      const lod=root?.levels?.map(l=>l.object.children.reduce((s,m)=>s+m.geometry.index.count/3,0))
      return {id:site.id,name:root?.name,x:site.x,z:site.z,ids,lod,removed:ids.filter(x=>city.exclude.has(x)).length}
    })
    const trunks=city.obstacles(-2175,-455,260).filter(s=>s.kind==='pole'&&String(s.id).startsWith('garden-tree'))
    const planted=trees.filter(([x,z])=>trunks.some(t=>Math.hypot(x-t.x,z-t.z)<.02)).length
    const paved=trees.filter(([x,z])=>city.cover(x,z)!=='grass')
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
    let roadDistance=Infinity
    for(const [x,z]of trees)for(const seg of segments){
      const t=Math.min(seg.length,Math.max(0,(x-seg.a.x)*seg.dx+(z-seg.a.z)*seg.dz))
      roadDistance=Math.min(roadDistance,Math.hypot(x-seg.a.x-seg.dx*t,z-seg.a.z-seg.dz*t)-seg.road.width*.5)
    }
    for(const seg of segments){
      if(!/^(Bulevar Mihajla Pupina|Milentija Popovića)$/.test(seg.road.name)||seg.road.width<6.3)continue
      for(let t=0;t<=seg.length;t++){
        const x=seg.a.x+t*seg.dx,z=seg.a.z+t*seg.dz
        const u=(x+1800)*c+(z+595)*s,v=-(x+1800)*s+(z+595)*c
        if(u> -89||u< -418||v<129||v>468)continue
        samples++
        for(const w of edges){
          const dx=w.x2-w.x1,dz=w.z2-w.z1
          const d=Math.max(0,Math.min(1,((x-w.x1)*dx+(z-w.z1)*dz)/(dx*dx+dz*dz)))
          clearance=Math.min(clearance,Math.hypot(w.x1+d*dx-x,w.z1+d*dz-z)-(w.thickness||0))
        }
      }
    }
    // Drive the access roads in both directions through the actual wall,
    // pole and parked-car colliders. Use the same car as streets-clearance.
    const {onLane}=await import('/src/geo.ts')
    const service=[],tunnel=[],ways=[508955384,508955386,196603604,196603659]
    for(const road of roads.roads){
      if(!ways.includes(road.id))continue
      let min=Infinity,item,count=0
      for(const seg of road.segments)for(const rev of road.one?[false]:[false,true]){
        const n=Math.ceil(seg.length/.25),h=seg.angle+(rev?Math.PI:0),co=Math.cos(h),si=Math.sin(h)
        const lanes=Math.max(1,rev?road.lanes-road.forward:road.forward)
        for(let lane=0;lane<lanes;lane++)for(let j=0;j<n;j++){
          const {x,z}=onLane({seg,rev},(j+.5)*seg.length/n,lane),y=roads.land.at(x,z)
          if(road.id===508955384){
            for(const r of [-.79,0,.79])tunnel.push([x+co*r,y,z+si*r])
          }
          count++
          for(const w of city.obstacles(x,z,5)){
            if(w.y>=y+1.56||w.y+w.height<=y+.14)continue
            for(let i=-4;i<=4;i++)for(const r of [-.59,0,.59]){
              const f=i*.391,u=x+co*r+si*f,v=z+si*r-co*f
              let d
              if(w.kind==='pole')d=Math.hypot(u-w.x,v-w.z)-w.radius
              else if(w.kind==='wall'){
                const dx=w.x2-w.x1,dz=w.z2-w.z1
                const t=Math.min(1,Math.max(0,((u-w.x1)*dx+(v-w.z1)*dz)/(dx*dx+dz*dz||1)))
                d=Math.hypot(u-w.x1-dx*t,v-w.z1-dz*t)-(w.thickness??.08)
              }else{
                const dx=u-w.x,dz=v-w.z,a=Math.cos(w.heading),b=Math.sin(w.heading)
                d=Math.hypot(Math.max(0,Math.abs(dx*a+dz*b)-w.width/2),Math.max(0,Math.abs(dx*b-dz*a)-w.length/2))
              }
              if(d-.2<min){min=d-.2;item=w.id}
            }
          }
        }
      }
      service.push({way:road.id,count,min,item})
    }
    return {ok,groups,walls,clearance,samples,service,tunnel,planted,paved,trees,roadDistance,spawn:[p.x,p.z,p.heading],delta}
  })
  assert.ok(result.ok,JSON.stringify([result.delta,result.name]))
  console.log('Milentija Popovića',result.spawn,'start delta',result.delta)
  const {groups,walls,clearance,samples}=result
  console.log('Sampled',samples,'minimum horizontal façade clearance',clearance.toFixed(2),'m, walls',Object.keys(walls).length)
  assert.deepEqual(errors,[])
  assert.ok(samples>1100)
  console.log('Access lanes',result.service)
  assert.equal(new Set(result.service.map(p=>p.way)).size,4)
  for(const p of result.service)assert.ok(p.count>0&&p.min>0&&Number.isFinite(p.min))
  // Cast upwards from the asphalt, along the centre and both mirrors.
  // Include downlights, mezzanines and beams in both levels of detail.
  for(const near of [true,false]){
    const book=new MeshBook(near)
    svod(book)
    const [cx,cy,cz]=book.ref
    const triangles=book.buckets.flat().map(t=>t.slice(1,4).map(p=>new Vector3(...p)))
    const ray=new Ray(new Vector3(),new Vector3(0,1,0)),hit=new Vector3()
    let headroom=Infinity,covered=0
    for(const [x,y,z] of result.tunnel){
      ray.origin.set(x-cx,y-cy,z-cz)
      let dy=Infinity
      for(const [a,b,c] of triangles){
        if(ray.intersectTriangle(a,b,c,false,hit))dy=Math.min(dy,hit.y-ray.origin.y)
      }
      if(Number.isFinite(dy))covered++
      headroom=Math.min(headroom,dy)
    }
    console.log('Passage',near?'near':'far','covered',covered,'/',result.tunnel.length,'headroom',headroom.toFixed(2),'m')
    assert.ok(result.tunnel.length>100&&covered>=result.tunnel.length*.94&&headroom>3.02&&headroom<4.13)
  }
  assert.equal(groups.length,8)
  assert.equal(groups.reduce((n,b)=>n+b.ids.length,0),31)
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
        for(const [j,p] of (kaplariFootings[id]??[b.p,...(b.holes||[])]).entries())for(const [i,[x,z]] of p.entries()){
          const [u,v]=p[(i+1)%p.length]
          const wall=walls['w'+id+'_'+j+'_'+i]
          assert.ok(wall&&Math.hypot(wall.x1-x,wall.z1-z,wall.x2-u,wall.z2-v)<.02,'Wall '+id+' at '+j+'/'+i)
          checked++
        }
      }
    })
  }
  assert.equal(checked,Object.keys(walls).length)
  const distance=([x,z],ax,az,bx,bz)=>{
    const u=bx-ax,v=bz-az,t=Math.min(1,Math.max(0,((x-ax)*u+(z-az)*v)/(u*u+v*v||1)))
    return Math.hypot(x-ax-u*t,z-az-v*t)
  }
  let paths=Infinity,facades=Infinity
  for(const j of [-2,-1])for(const i of [-5,-4]){
    const src=new URL(`../../public/map/s/${i}_${j}.bg`,import.meta.url)
    for(const [kind,width,points]of JSON.parse(gunzipSync(readFileSync(src)))[3]){
      if(kind>3)continue
      for(let k=2;k<points.length;k+=2)for(const tree of result.trees){
        const d=distance(tree,i*512+points[k-2]*.1,j*512+points[k-1]*.1,i*512+points[k]*.1,j*512+points[k+1]*.1)
        paths=Math.min(paths,d-.05*width)
      }
    }
  }
  for(const tree of result.trees)for(const {x1,z1,x2,z2} of Object.values(walls)){
    facades=Math.min(facades,distance(tree,x1,z1,x2,z2))
  }
  console.log('Trunks',result.planted,'off-lawn',result.paved.length,'road',result.roadDistance.toFixed(2),'paths',paths.toFixed(2),'buildings',facades.toFixed(2))
  assert.equal(result.planted,48)
  assert.deepEqual(result.paved,[])
  assert.ok(result.roadDistance>3.5&&paths>3&&facades>4.9&&Number.isFinite(paths))
  await page.addStyleTag({content:'#hud{display:none!important}'})
  async function shot(name,pos,to,fov=54){
    if(!show.test(name))return
    await page.evaluate(data=>{
      if(data.pos&&game.view.inCabin)game.command('camera')
      window.sample=data
      game.view.pipeline.reset(true)
    },{pos,to,fov})
    await page.evaluate(async()=>{for(let i=0;i<13;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:folder+'kaplari-'+name+'.jpg',quality:94})
    assert.equal(await page.evaluate(()=>game.view.renderer.getContext().getError()),0)
    assert.deepEqual(errors,[])
    console.log(name)
  }
  const views=[
    ['svod',[-355,2.2,484],[-355,3.8,451],44],
    ['ulaz',[-355.2,1.61,465],[-355,1.64,446],60],
    ['izlaz',[-355,1.66,438],[-355,1.75,460],60],
    ['ispod',[-355,1.41,455],[-355,1.75,442],69],
    ['ugao',[-148,3.3,490],[-171,12,526],46],
    ['okvir',[-156.86,1.52,512],[-156.86,1.63,535],51],
    ['kraj',[-157.21,1.89,539],[-156.75,2.22,511],46],
    ['garaza',[-151,2.22,546],[-168,6,525],53],
    ['corner',[-93,5,144],[-203,21,261],40],
    ['crossing',[-137,3,167],[-200,18,276],43],
    ['bulevar',[-238,5,156],[-224,21,262],48],
    ['approach',[-171,8,159],[-256,16,271],43],
    ['trio',[-225,9,135],[-243,18,268],49],
    ['facing',[-355,4,179],[-260,20,273],46],
    ['west',[-411,5,196],[-298,14,264],41],
    ['maxi',[-285,3,215],[-252,10,257],45],
    ['korzo',[-149,2.4,224],[-173,3,254],44],
    ['bank',[-208,2.3,238],[-172,4,246],45],
    ['cafe',[-211,2.74,287],[-252,3,315],41],
    ['sac',[-151,2.6,276],[-174,3.2,251],44],
    ['dunav',[-134,3,305],[-180,5,320],41],
    ['bread',[-145,2.4,339],[-174,4,313],44],
    ['meandar',[-141,4,312],[-208,7,377],42],
    ['home',[-137,3,406],[-191,5,402],42],
    ['port',[-195,3,343],[-224,5,362],43],
    ['atrium',[-243,5,422],[-212,6,373],45],
    ['brick',[-214,4,210],[-178,18,285],49],
    ['pair',[-94,8,398],[-175,19,272],43],
    ['south',[-125,5,360],[-175,16,281],48],
    ['upper',[-81,48,155],[-257,31,277],45],
    ['profile',[-58,47,250],[-243,36,291],39],
    ['aerial',[-23,127,187],[-231,24,309],55],
    ['high',[-238,96,521],[-239,17,289],52]
  ]
  await shot('cabin-night')
  await page.evaluate(()=>{if(game.view.inCabin)game.command('camera')})
  await shot('chase-night')
  for(const [label,t] of [['night',2],['day',0]]){
    await page.evaluate(v=>game.view.setTime(v),t)
    for(const [key,...args] of views)await shot(key+'-'+label,...args)
  }
}finally{
  await browser.close()
}
