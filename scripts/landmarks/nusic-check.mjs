// Run from the project root with the Vite dev server running.
// node --import tsx scripts/landmarks/nusic-check.mjs [dev URL] [name filter]
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {nusicSites} from '../../src/landmarks/nusic.sites.ts'
import {forecast} from '../render/forecast.mjs'

const url=process.argv[2]||'http://127.0.0.1:5173/'
const match=new RegExp(process.argv[3]||'.')
const out='.cache/kolar/nusic/qa'
mkdirSync(out,{recursive:true})
// Scene, site, taxi x/z, camera x/z/height and target x/z/height in metres.
const views=[
  ['centre','centre',217.07,-499.92,208.626,-504.107,2.722,239.672,-528.631,13.101],
  ['decanska','centre',217.07,-499.92,206.117,-525.773,2.018,225.129,-541.046,9.653],
  ['prima','centre',240.4,-509.41,220.612,-511.061,1.961,237.087,-524.074,5.618],
  ['beteks','passage',250.22,-515.5,252.845,-517.127,1.891,272.564,-535.031,7.258],
  ['passage','passage',293.73,-544.91,296.891,-539.591,1.749,289.614,-551.318,4.91],
  ['burgos','sun',293.73,-544.91,291.103,-539.793,2.289,304.141,-556.719,6.118],
  ['jeweller','sun',313,-557.45,316.37,-557.56,1.973,323.211,-567.634,5.572],
  ['corner','sun',318.93,-561.3,304.79,-556.16,2.59,328.348,-556.71,8.917],
  ['post','post',293.73,-544.91,280.946,-540.296,1.975,292.328,-531.151,6.916],
  ['pharmacy','post',313,-557.45,311.579,-556.143,2.271,307.59,-543.316,5.112],
  ['aroma','aroma',227.25,-502.84,224.187,-507.131,2.81,256.837,-504.219,9.917],
  ['east','aroma',250.22,-515.5,250.617,-519.183,1.861,279.67,-527.713,5.882],
  ['hostel','aroma',217.07,-499.92,215.063,-512.442,2.713,235.721,-484.313,8.938]
].filter(([name])=>match.test(name))
assert.ok(views.length)
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding'
]})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{
    if(m.type()==='error'||/INVALID_|unrenderable|too many active|incomplete framebuffer/i.test(m.text()))errors.push(m.text().slice(0,340))
  })
  await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
  await page.addInitScript(()=>localStorage.setItem('bg45.settings',JSON.stringify({quality:1,muted:true})))
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game,null,{timeout:60000})
  await page.evaluate(()=>{
    game.command('hud')
    const mirror=game.view.palette.mirror,original=mirror.update
    mirror.update=function(...args){
      const eye=args[2],pts=window.nusicCamera
      if(pts){eye.position.set(...pts.slice(0,3));eye.lookAt(...pts.slice(3))}
      return original.apply(this,args)
    }
  })
  await page.evaluate(forecast,false)
  for(const [name,group,...camera] of views){
    const target=nusicSites.find(s=>s.id==='nusic-'+group).name
    const loaded=await page.evaluate(async([target,x,z,px,pz,py,u,v,w])=>{
      const {roads,view,city}=game
      await game.go(x,z,0,false,roads.land.at(x,z))
      view.mode=0
      view.reset()
      window.nusicCamera=[px,roads.land.at(px,pz)+py,pz,u,roads.land.at(u,v)+w,v]
      return city.models.detail.has(target)
    },[target,...camera])
    assert.ok(loaded,'Missing near mesh for '+target)
    if(name==='passage'){
      const clearance=await page.evaluate(()=>{
        const {city}=game, close=city.obstacles(289.37,-551.625,19)
        const ids=new Set()
        let min=Infinity,nearest
        // Include all actual streamed colliders, including tree pits and
        // street props, through the undercroft and its street approach.
        for(let j=-60;j<=100;j++){
          const x=291.74-4.74*j/100,z=-547.97-7.31*j/100
          for(const c of close){
            let distance
            if(c.kind==='wall'){
              const ax=x-c.x1,az=z-c.z1,dx=c.x2-c.x1,dz=c.z2-c.z1
              const k=Math.max(0,Math.min(1,(ax*dx+az*dz)/(dx*dx+dz*dz)))
              distance=Math.hypot(ax-dx*k,az-dz*k)-(c.thickness||0)*.5
              if(String(c.id).startsWith('w393068171_'))ids.add(c.id)
            }else if(c.kind==='pole')distance=Math.hypot(x-c.x,z-c.z)-c.radius
            else if(c.kind==='box'){
              const ca=Math.cos(c.heading),sa=Math.sin(c.heading),dx=x-c.x,dz=z-c.z
              distance=Math.hypot(Math.max(0,Math.abs(ca*dx+sa*dz)-c.width*.5),Math.max(0,Math.abs(ca*dz-sa*dx)-c.length*.5))
            }
            if(distance<min){min=distance;nearest=c.id}
          }
        }
        return {min,nearest,segments:ids.size}
      })
      console.log('Driveway clearance',clearance)
      assert.ok(clearance.segments>=8,'Missing driveway wall returns')
      assert.ok(clearance.min>1.61,'Approach or undercroft blocked by '+clearance.nearest)
    }
    for(const [light,time] of [['day',0],['night',2]]){
      const error=await page.evaluate(async t=>{
        game.view.setTime(t)
        for(let i=0;i<18;i++)await new Promise(requestAnimationFrame)
        return game.view.renderer.getContext().getError()
      },time)
      assert.equal(error,0,name+' '+light)
      await page.screenshot({path:out+'/'+name+'-'+light+'.jpg',quality:94})
      console.log(name,light)
    }
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
