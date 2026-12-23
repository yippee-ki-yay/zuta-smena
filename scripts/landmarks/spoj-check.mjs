// Dev verification only. Run with local Vite serving the current map.
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {forecast} from '../render/forecast.mjs'
import {plots,sites as anchors} from './spoj-plots.mjs'

// Test the actual collision tiles as well as the renderer. Vertex order
// matters because the OSM addresses refer to directed edge numbers.
const rings=new Map()
for(const tx of [-1,0]){
  const tile=JSON.parse(gunzipSync(readFileSync('public/map/b/'+tx+'_-3.bg')))
  for(const [id,,,,,poly] of tile){
    const line=Array.isArray(poly[0])?poly[0]:poly
    const signature=line.map((v,i)=>v+(i%2?-3:tx)*5120).join(',')
    rings.set(signature,id)
  }
}
const expectedWays=Object.entries(plots).map(([name,points])=>{
  const id=rings.get(points.flatMap(pair=>pair.map(x=>Math.round(x*10))).join(','))
  assert.ok(id,'Missing or changed footprint for '+name)
  return id
})
assert.equal(new Set(expectedWays).size,19)
const url=process.argv.find(s=>s.startsWith('http'))||'http://127.0.0.1:5173'
const folder='.cache/dusan/'
mkdirSync(folder,{recursive:true})
const a=.645
const p=(u,v,h)=>[291.5+u*Math.cos(a)-v*Math.sin(a),-1269.2+u*Math.sin(a)+v*Math.cos(a),h]
const prefix='sj-'
const frames=[
  ['sj-seat',0,null,null,0,1,[-30.246,-1508.634,2.24798]],
  ['sj-chase',2,null,null,0,0,[172.074,-1368.527,5.359247]],
  ['sj-windshield',2,null,null,0,1,[50.696,-1461.355,5.377782]],
  ['sj-corner',0,p(-378.272,.129,2.374),p(-390.272,11.914,3.952),42,0,p(-360,1.26,2.236)],
  ['sj-pastry',2,p(-387.784,4.939,1.799),p(-391.065,11.125,2.459),39],
  ['sj-baker',0,p(-379.563,20.562,1.931),p(-386.117,15.186,2.234),46],
  ['sj-wine',2,p(-357.902,-10.794,1.787),p(-360.417,-14.885,2.162),53],
  ['sj-vista',0,p(-386.424,-6.342,2.385),p(-354.224,-11.44,5.923),40],
  ['sj-kofilin',0,p(-335.161,-7.343,2.024),p(-327.593,-14.926,2.649),39],
  ['sj-kofi-night',2,p(-322.612,-9.819,1.911),p(-327.583,-14.897,2.236),41],
  ['sj-idea',0,p(-375.241,5.739,1.901),p(-359.623,15.286,3.543),36],
  ['sj-popy',2,p(-374.618,22.368,1.79),p(-367.851,26.094,2.429),39],
  ['sj-tram',2,p(-339.49,2.419,1.752),p(-359.614,15.227,3.216),36],
  ['sj-optik',0,p(-318.438,-3.421,2.182),p(-308.329,-15.127,4.641),39,0,p(-266,3.099,2.236)],
  ['sj-nana',2,p(-297.926,-7.891,1.721),p(-293.952,-15.228,2.155),36],
  ['sj-court',0,p(-308.523,-2.111,3.237),p(-299.418,15.687,5.337),39],
  ['sj-visnja',2,p(-255.227,9.525,2.362),p(-265.421,16.658,3.157),44],
  ['sj-banks',0,p(-216.641,3.483,3.252),p(-249.794,-15.423,8.153),43],
  ['sj-nlb',2,p(-265.317,-5.122,1.838),p(-273.758,-15.548,2.702),41],
  ['sj-intesa',2,p(-249.446,-6.784,1.875),p(-252.679,-15.581,2.519),41],
  ['sj-heritage',0,p(-230.816,-81.212,3.841),p(-249.787,-69.863,5.338),46],
  ['sj-house',0,p(-263.085,-6.317,2.683),p(-238.189,14.748,9.739),49],
  ['sj-chamfer',2,p(-253.715,8.334,2.8),p(-245.241,15.163,5.439),54],
  ['sj-cira',0,p(-218.145,7.088,2.275),p(-213.269,13.711,2.877),40],
  ['sj-otp',2,p(-205.142,-4.032,1.952),p(-194.217,-15.861,3.043),35],
  ['sj-ochre',0,p(-221.009,-10.736,2.934),p(-209.982,-18.991,3.324),38],
  ['sj-car',0,p(-169.381,-4.453,2.617),p(-183.413,-15.81,4.651),41],
  ['sj-karusel',2,p(-198.078,8.342,2.145),p(-193.613,13.181,2.663),36],
  ['sj-mozzart',0,p(-141.824,1.034,2.914),p(-157.661,13.859,5.146),47],
  ['sj-avenue',2,p(-163.394,-4.624,2.017),p(-212.115,3.342,5.227),39],
  ['sj-fish',0,p(-398.756,6.153,1.784),p(-399.784,11.091,2.26),45],
  ['sj-stair',2,p(-263.085,-6.317,2.683),p(-238.189,14.748,9.739),49],
  ['sj-west',0,p(-186.713,-6.126,2.724),p(-208.718,13.69,5.974),36],
  ['sj-corner-night',2,p(-378.272,.129,2.374),p(-390.272,11.914,3.952),42,0,p(-352.19,2.628,2.236)],
  ['sj-overview',0,p(-276.25,75.314,98.114),p(-274.6,-4.213,6.074),65],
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
  const summary=await page.evaluate(async({place:[x,z,h],anchors})=>{
    const {spojSites:sites,spojBoxes:boxes}=await import('/src/landmarks/spoj.sites.ts')
    const {city,roads}=game
    for(const s of sites){
      const [sx,sz]=anchors[s.id.slice(5)]
      if(s.x!==sx||s.z!==sz)throw Error('Misplaced group '+s.id)
    }
    if(!await game.go(x,z,h,false,undefined,true))throw Error('Cannot load Dorćol')
    const ids=sites.flatMap(s=>s.remove)
    const walls=city.obstacles(x,z,296)
    const missing=ids.filter(id=>!walls.some(w=>String(w.id).startsWith('w'+id+'_')))
    const passages=[]
    {
      const ids=[675324014,984713508,984713506,148788173,984713507,23066862,23073157,237080039,574867483]
      for(const n of ids){
        const route=roads.roads.find(r=>r.id===n)
        let minimum=Infinity,closest
        for(const seg of route.segments)for(let j=0;j<seg.length;j+=.1){
          const x=seg.a.x+j*seg.dx,z=seg.a.z+j*seg.dz
          const u=.7991*(x-291.5)+.6012*(z+1269.2),v=-.6012*(x-291.5)+.7991*(z+1269.2)
          if(u< -412.07||u> -150.047||v>34.238||v< -62.347)continue
          for(const w of walls){
            if(w.kind!=='wall')continue
            const a=w.x2-w.x1,b=w.z2-w.z1
            const t=Math.min(1,Math.max(0,((x-w.x1)*a+(z-w.z1)*b)/(a*a+b*b)))
            const d=Math.hypot(w.x1+a*t-x,w.z1+b*t-z)-(w.thickness||0)
            if(d<minimum){minimum=d;closest=w.id}
          }
        }
        passages.push({n,closest,minimum:+minimum.toFixed(3),width:route.width})
      }
    }
    const props=boxes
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
    return {ids,missing,installed,expected:props.length,margin:+min.toFixed(3),closestPole:+closest.toFixed(3),passages}
  },{place:p(-267,1.289,Math.PI/2+a),anchors})
  console.log('Road and collision checks',summary)
  const seen=new Set()
  for(const [slug,period,eye,to,fov,mode=0,place] of frames){
    if(process.argv.some(v=>v.startsWith(prefix))&&!process.argv.includes(slug))continue
    if(place)assert.ok(await page.evaluate(([x,z,h])=>game.go(x,z,h,false,undefined,true),place))
    const result=await page.evaluate(async({period,eye,to,fov,mode})=>{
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
      v.scene.traverseVisible(o=>{if(o.name.startsWith('spoj-'))active.push(o.name)})
      return {picture:v.renderer.domElement.toDataURL('image/jpeg',.924).split(',')[1],gl:v.renderer.getContext().getError(),active}
    },{period,eye,to,fov,mode})
    writeFileSync(folder+slug+'.jpg',Buffer.from(result.picture,'base64'))
    for(const name of result.active)seen.add(name)
    assert.equal(result.gl,0)
  }
  console.log('Captured',frames.filter(([n])=>!process.argv.some(v=>v.startsWith(prefix))||process.argv.includes(n)).length,'frames.',[...seen],errors.slice(-4))
  assert.equal(seen.size,9)
  assert.deepEqual(summary.ids.sort(),expectedWays.sort())
  for(const p of summary.passages){
    assert.ok(p.minimum>p.width/2+1&&Number.isFinite(p.minimum),'Narrow building clearance on '+p.n)
  }
  assert.deepEqual(summary.missing,[])
  assert.equal(summary.installed,summary.expected)
  assert.ok(summary.margin>1.5)
  assert.deepEqual(errors,[])
} finally {await browser.close()}
