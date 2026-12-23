// Dev verification only. Run with local Vite serving the current map.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {forecast} from '../render/forecast.mjs'
const url=process.argv.find(s=>s.startsWith('http'))||'http://127.0.0.1:5173'
const folder='.cache/dusan/'
mkdirSync(folder,{recursive:true})
const a=-.8114
const p=(u,v,h)=>[-194.6+u*Math.cos(a)-v*Math.sin(a),-1299.1+u*Math.sin(a)+v*Math.cos(a),h]
const za=Math.atan2(60.6,48.9)
const zmaj=(u,v,h)=>[-333.3+u*Math.cos(za)-v*Math.sin(za),-1265.3+u*Math.sin(za)+v*Math.cos(za),h]
const extended=process.argv.includes('--drapsin')
const prefix=extended?'dp-':'pk-'
const frames=extended?(await import('./drapsin-views.mjs')).views(a,p):[
  ['pk-seat',0,null,null,0,1,p(-73,1.38,Math.PI/2+a)],
  ['pk-chase',2,null,null,0,0,p(51,-1.32,a-Math.PI/2)],
  ['pk-merchants',0,p(-71.31,1.839,2.203),p(-83.7,-6.15,3.138),44],
  ['pk-hamel',2,p(-80.62,2.357,1.825),p(-67.41,-6.209,2.906),36],
  ['pk-arches',0,p(-15.719,4.319,3.272),p(-36.31,-6.676,9.577),58],
  ['pk-portal',0,p(-44.1,3.17,1.678),p(-37.822,-6.519,3.082),39],
  ['pk-smokvica',2,p(-24.151,2.319,2.14),p(-14.582,-5.821,3.118),38],
  ['pk-sava',0,p(4.118,5.661,2.416),p(19.119,-8.613,7.813),55],
  ['pk-perfume',0,p(30.337,-1.419,1.886),p(33.91,-8.21,2.014),34],
  ['pk-rose',2,p(23.812,1.64,1.661),p(30.588,-8.11,2.371),39],
  ['pk-turret',2,p(44.512,-1.366,2.272),p(27.134,-8.104,3.693),41],
  ['pk-hardware',0,p(44.713,2.62,2.101),p(55.115,-7.653,3.131),42],
  ['pk-pasteli',0,p(-105.42,9.846,1.816),p(-96.4,24.776,2.462),36],
  ['pk-aroma',2,p(-95.311,-2.617,2.101),p(-80.51,7.344,3.114),41],
  ['pk-hotel',0,p(-51.41,-3.36,2.026),p(-61.91,7.568,5.111),49],
  ['pk-royal',2,p(-77.401,-1.457,2.351),p(-61.947,7.58,4.825),42],
  ['pk-ice',0,p(-45.917,.51,1.619),p(-43.582,7.734,2.101),42],
  ['pk-ice-night',2,p(-38.874,.417,1.751),p(-43.582,7.734,2.152),42],
  ['pk-costes',0,p(-27.97,-2.276,2.603),p(-15.147,8.172,3.726),42],
  ['pk-lane',0,p(54.728,24.136,1.894),p(51.407,17.936,1.956),53],
  ['pk-suvo',2,p(53.414,-1.842,1.865),p(44.462,7.307,2.964),41],
  ['pk-afifa',0,p(18.487,1.441,1.783),p(25.418,8.732,2.532),37],
  ['pk-vista',0,p(-73.761,2.036,3.811),p(-43.61,-1.969,5.416),36],
  ['pk-overview',0,p(-20,53.69,73.84),p(-26,-4,6),64],
  ['pk-zmaj-seat',0,null,null,0,1,zmaj(-13.751,0,za-Math.PI/2)],
  ['pk-zmaj-chase',2,null,null,0,0,zmaj(-23.607,0,za-Math.PI/2)],
  ['pk-zmaj-four',0,zmaj(-33.912,-2.604,1.811),zmaj(-40.973,2.21,3.098),54],
  ['pk-zmaj-six',2,zmaj(-19.59,-2.317,2.147),zmaj(-26.537,2.187,3.051),56],
  ['pk-zmaj-both',0,zmaj(-52.112,-1.482,2.047),zmaj(-35.69,2.191,4.066),49],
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
  const summary=await page.evaluate(async({place:[x,z,h],extended})=>{
    const data=extended?await import('/src/landmarks/drapsin.sites.ts'):await import('/src/landmarks/petar.sites.ts')
    const id=extended?'drapsin':'petar'
    const sites=data[id+'Sites'],trees=data[id+'Trees'],boxes=data[id+'Boxes']
    const {city,roads}=game
    if(!await game.go(x,z,h,false,undefined,true))throw Error('Cannot load Dorćol')
    const ids=sites.flatMap(s=>s.remove)
    const walls=city.obstacles(x,z,296)
    const missing=ids.filter(id=>!walls.some(w=>String(w.id).startsWith('w'+id+'_')))
    const passages=[]
    {
      const {Raycaster,Vector3}=await import('/node_modules/three/build/three.module.js')
      const caster=new Raycaster(),up=new Vector3(0,1,0)
      const meshes=[]
      for(const site of sites){
        const root=city.places.get(site.name)
        root.updateWorldMatrix(true,true)
        root.levels[0].object.traverse(o=>{if(o.isMesh)meshes.push(o)})
      }
      const ids=extended?[237080039,23066900,545260384,545260386,545260387]:[865469062,237080039]
      for(const n of ids){
        const route=roads.roads.find(r=>r.id===n)
        let minimum=Infinity,height=Infinity,closest
        for(const seg of route.segments)for(let j=0;j<seg.length;j+=.1){
          const x=seg.a.x+j*seg.dx,z=seg.a.z+j*seg.dz
          if(extended){
            const u=.6885*(x+194.6)-.7252*(z+1299.1),v=.7252*(x+194.6)+.6885*(z+1299.1)
            if(u<63.23||u>229.72||Math.abs(v)>32.2)continue
          }else if(n===237080039&&Math.hypot(x+207,z+1286)>80)continue
          if(n===865469062){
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
    let outline=Infinity,detail=Infinity
    if(!extended){
      // Signed distance to the long straight segment of one-way 23066927.
      const {Vector3}=await import('/node_modules/three/build/three.module.js')
      const seg=roads.roads.find(r=>r.id===23066927).segments.find(s=>s.length>76&&s.a.x< -333&&s.a.x> -334)
      const side=(x,z)=>(x-seg.a.x)*seg.dz-(z-seg.a.z)*seg.dx
      for(const w of walls)if(/^w3857554[12]_/.test(w.id)){
        outline=Math.min(outline,Math.min(side(w.x1,w.z1),side(w.x2,w.z2))-w.thickness)
      }
      const row=city.places.get(sites.find(s=>s.id==='petar-zmaj').name)
      const p=new Vector3()
      row.traverse(mesh=>{
        if(!mesh.isMesh)return
        const pos=mesh.geometry.attributes.position
        for(let i=0;i<pos.count;i++){
          p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
          detail=Math.min(detail,side(p.x,p.z))
        }
      })
    }
    return {count:ids.length,missing,installed,expected:props.length,margin:+min.toFixed(3),closestPole:+closest.toFixed(3),passages,outline,detail}
  },{place:p(extended?145:-33,1.289,Math.PI/2+a),extended})
  console.log('Road and collision checks',summary)
  const seen=new Set()
  for(const [slug,period,eye,to,fov,mode=0,place] of frames){
    if(process.argv.some(v=>v.startsWith(prefix))&&!process.argv.includes(slug))continue
    if(place)assert.ok(await page.evaluate(([x,z,h])=>game.go(x,z,h,false,undefined,true),place))
    const result=await page.evaluate(async({period,eye,to,fov,mode,extended})=>{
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
      v.scene.traverseVisible(o=>{if(o.name.startsWith(extended?'drapsin-':'petar-'))active.push(o.name)})
      return {picture:v.renderer.domElement.toDataURL('image/jpeg',.924).split(',')[1],gl:v.renderer.getContext().getError(),active}
    },{period,eye,to,fov,mode,extended})
    writeFileSync(folder+slug+'.jpg',Buffer.from(result.picture,'base64'))
    for(const name of result.active)seen.add(name)
    assert.equal(result.gl,0)
  }
  console.log('Captured',frames.filter(([n])=>!process.argv.some(v=>v.startsWith(prefix))||process.argv.includes(n)).length,'frames.',[...seen],errors.slice(-4))
  assert.equal(seen.size,extended?6:7)
  assert.equal(summary.count,extended?10:17)
  if(!extended)for(const v of [summary.outline,summary.detail])assert.ok(v>=1.3&&Number.isFinite(v))
  for(const p of summary.passages){
    assert.ok(p.minimum>1.97&&Number.isFinite(p.minimum),'Narrow building clearance on '+p.n)
    if(p.n===865469062)assert.ok(p.height>4.19,'Missing overhead or inadequate clearance on '+p.n)
  }
  assert.deepEqual(summary.missing,[])
  assert.equal(summary.installed,summary.expected)
  assert.ok(summary.margin>1.5)
  assert.deepEqual(errors,[])
} finally {await browser.close()}
