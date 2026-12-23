// Dev verification only. Run with local Vite serving the current map.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {forecast} from '../render/forecast.mjs'
const url=process.argv.find(s=>s.startsWith('http'))||'http://127.0.0.1:5173'
const west=process.argv.includes('--west')
const folder='.cache/dusan/'
mkdirSync(folder,{recursive:true})
const a=.645
const p=(u,v,h)=>[291.5+u*Math.cos(a)-v*Math.sin(a),-1269.2+u*Math.sin(a)+v*Math.cos(a),h]
const frames=west?(await import('./dorstreet-views.mjs')).views(a,p):[
  ['seat-am',0,null,null,0,1,p(-9,3.963,Math.PI/2+a)],
  ['chase-pm',2,null,null,0,0,p(69,-3.82,a-Math.PI/2)],
  ['greenet',0,p(-4.573,11.519,1.683),p(-14.121,19.673,2.362),44],
  ['max',0,p(5.937,10.497,1.827),p(11.412,16.4,2.553),44],
  ['prva',0,p(41,-4,2.063),p(31.1,16.3,3.311),34],
  ['zitarski',0,p(88.1,1,2.316),p(72.1,19,6.82),37],
  ['pharmacy',2,p(75,1.31,1.941),p(64.91,16.7,3.724),35],
  ['planet',0,p(4.226,5,2.063),p(24,-15,5.522),43],
  ['pediment',0,p(41.12,6.1,2.616),p(64,-15,3.517),40],
  ['bikes',2,p(14,1.3,2.147),p(22,-15,2.883),32],
  ['banks',0,p(82,1,2.681),p(111,18.7,4.616),43],
  ['galerija',0,p(3.889,5.199,2.432),p(-24,-17,2.611),36],
  ['books',2,p(-27.393,-1.317,1.843),p(-26,16.63,2.783),35],
  ['knez',0,p(-3.011,-34,1.633),p(14.661,-30.754,3.611),47],
  ['overview',0,p(92,-47,48),p(23,2,6),55],
]
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'
]})
try{
  const page=await browser.newPage({viewport:{width:1140,height:690}})
  const errors=[]
  await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/INVALID_|Invalid framebuffer|too many active|unrenderable|GL_INVALID|NaN/.test(m.text()))errors.push(m.text().slice(0,350))
  })
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url().slice(0,120)+' '+r.status())})
  await page.addInitScript(()=>{
    localStorage.setItem('bg45.settings',JSON.stringify({quality:1,muted:true}))
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>fn.name==='frame'&&window.game?0:raf(fn)
  })
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game?.view?.skies?.[1]!==undefined,null,{timeout:82000})
  await page.evaluate(()=>game.command('hud'))
  await page.evaluate(forecast,false)
  const summary=await page.evaluate(async({place:[x,z,h],west})=>{
    const data=west?await import('/src/landmarks/dorstreet.sites.ts'):await import('/src/landmarks/dusan.sites.ts')
    const id=west?'dorstreet':'dusan'
    const sites=data[id+'Sites'],trees=data[id+'Trees'],boxes=data[id+'Boxes']
    const {city,roads}=game
    if(!await game.go(x,z,h,false,undefined,true))throw Error('Cannot load Dorćol')
    const ids=sites.flatMap(s=>s.remove)
    const walls=city.obstacles(x,z,296)
    const missing=ids.filter(id=>id!==1279739583&&!walls.some(w=>String(w.id).startsWith('w'+id+'_')))
    const passages=[]
    if(west){
      const {Raycaster,Vector3}=await import('/node_modules/three/build/three.module.js')
      const caster=new Raycaster(),up=new Vector3(0,1,0)
      const meshes=[]
      for(const site of sites){
        const root=city.places.get(site.name)
        root.updateWorldMatrix(true,true)
        root.levels[0].object.traverse(o=>{if(o.isMesh)meshes.push(o)})
      }
      for(const n of [1279739569,1279739571,1279739584]){
        const route=roads.roads.find(r=>r.id===n)
        let minimum=Infinity,height=Infinity,closest
        for(const seg of route.segments)for(let j=0;j<seg.length;j+=.1){
          const x=seg.a.x+j*seg.dx,z=seg.a.z+j*seg.dz
          if(n!==1279739584){
            caster.set(new Vector3(x,roads.land.at(x,z)+.137,z),up)
            const hit=caster.intersectObjects(meshes,false).find(q=>q.distance>.53)
            if(hit)height=Math.min(height,hit.distance)
          }
          for(const w of walls){
            if(w.kind!=='wall')continue
            const a=w.x2-w.x1,b=w.z2-w.z1
            const t=Math.min(1,Math.max(0,((x-w.x1)*a+(z-w.z1)*b)/(a*a+b*b)))
            const d=Math.hypot(w.x1+a*t-x,w.z1+b*t-z)-(w.thickness||0)
            if(d<minimum){minimum=d;closest=w.id}
          }
        }
        passages.push({n,closest,minimum:+minimum.toFixed(3),height:+height.toFixed(3)})
      }
    }
    const props=[...boxes,...trees.map(([x,z,h])=>[x,z,0,.6,.6,h])]
    let min=Infinity,closest=Infinity
    for(const [x,z,a,w,d] of props){
      const c=Math.cos(a),s=Math.sin(a)
      for(const l of roads.grid.within(x,z,22)){
        if(l.elevated)continue
        for(let t=0;t<=l.length+.099;t+=.1){
          const u=l.a.x+l.dx*Math.min(l.length,t)-x,v=l.a.z+l.dz*Math.min(l.length,t)-z
          const p=Math.max(0,Math.abs(c*u+s*v)-w/2),q=Math.max(0,Math.abs(c*v-s*u)-d/2)
          min=Math.min(min,Math.hypot(p,q)-l.road.width/2)
        }
      }
      for(const k of walls)if(k.kind==='pole'&&!String(k.id).startsWith('garden-tree'))
        closest=Math.min(closest,Math.hypot(k.x-x,k.z-z))
    }
    const installed=props.filter(([x,z])=>walls.some(w=>Math.hypot(w.x-x,w.z-z)<.012)).length
    return {count:ids.length,missing,installed,expected:props.length,margin:+min.toFixed(3),closestPole:+closest.toFixed(3),passages}
  },{place:p(west?-97:46,4.518,Math.PI/2+a),west})
  console.log('Road and collision checks',summary)
  const seen=new Set()
  for(const [slug,period,eye,to,fov,mode=0,place] of frames){
    if(place)assert.ok(await page.evaluate(([x,z,h])=>game.go(x,z,h,false,undefined,true),place))
    const result=await page.evaluate(async({period,eye,to,fov,mode,west})=>{
      const {view:v,roads,car,tick}=game
      v.setTime(period);v.mode=mode;v.reset()
      for(let i=0;i<10;i++){tick(.016);if(i%3===2)await new Promise(requestAnimationFrame)}
      if(eye){
        const visible=car.root.visible
        car.root.visible=false
        v.camera.position.set(eye[0],roads.land.at(eye[0],eye[1])+eye[2],eye[1])
        v.camera.fov=fov
        v.camera.updateProjectionMatrix()
        v.camera.lookAt(to[0],roads.land.at(to[0],to[1])+to[2],to[1])
        v.camera.updateMatrixWorld()
        v.pipeline.reset(true)
        for(let i=0;i<7;i++)v.draw()
        car.root.visible=visible
      }
      const active=[]
      v.scene.traverseVisible(o=>{if(o.name.startsWith(west?'dorstreet-':'dusan-'))active.push(o.name)})
      return {picture:v.renderer.domElement.toDataURL('image/jpeg',.924).split(',')[1],gl:v.renderer.getContext().getError(),active}
    },{period,eye,to,fov,mode,west})
    writeFileSync(folder+slug+'.jpg',Buffer.from(result.picture,'base64'))
    for(const name of result.active)seen.add(name)
    assert.equal(result.gl,0)
  }
  console.log('Captured',frames.length,'frames.',[...seen],errors.slice(-4))
  assert.equal(seen.size,5)
  assert.equal(summary.count,west?16:15)
  for(const p of summary.passages){
    assert.ok(p.minimum>1.97,'Narrow building clearance on '+p.n)
    if(p.n!==1279739584)assert.ok(p.height>4.19&&Number.isFinite(p.height),'Missing overhead or inadequate clearance on '+p.n)
  }
  assert.deepEqual(summary.missing,[])
  assert.equal(summary.installed,summary.expected)
  assert.ok(summary.margin>1.5)
  assert.deepEqual(errors,[])
} finally {await browser.close()}
