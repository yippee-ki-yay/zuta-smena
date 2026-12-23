// Run from the project root with the Vite dev server running.
// node --import tsx scripts/landmarks/francuska-check.mjs [dev URL] [name filter]
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {francuskaSites,francuskaBoxes,francuskaTrees} from '../../src/landmarks/francuska.sites.ts'
import {forecast} from '../render/forecast.mjs'

const url=process.argv[2]||'http://127.0.0.1:5173/'
const match=new RegExp(process.argv[3]||'.')
const out='.cache/kolar/francuska/qa'
mkdirSync(out,{recursive:true})
// Scene, site, taxi x/z, camera x/z/height and target x/z/height in metres.
const views=[
  ['bioskop','balkan',151.2,-745.4,195.491,-752.32,3.776,163.21,-728.63,7.96],
  ['bulevar','balkan',145.3,-747.1,179.936,-753.172,1.991,151.551,-734.928,8.639],
  ['kupola','kupola',170.4,-741.32,169.763,-740.363,2.289,219.457,-746.514,15.419],
  ['cveta','kupola',190.2,-754.13,190.054,-750.796,3.386,221.054,-751.51,12.163],
  ['vasa','vasa',105.2,-762.3,116.12,-758.219,1.746,124.55,-764.21,2.146],
  ['start','vasa',104.82455,-761.83034,104.91,-761.9,1.692,155.627,-803.637,7.949],
  ['sat','dom',143.1,-799.8,137.147,-793.447,2.524,172.761,-793.89,15.188],
  ['dom','dom',179.3,-768.3,175.878,-746.113,3.416,184.374,-783.379,10.816],
  ['galerija','dom',152.1,-804.44,160.901,-797.009,2.451,184.73,-783.419,6.773],
  ['arkade','dom',189.68,-756.41,183.607,-763.576,2.017,182.335,-784.756,6.147],
  ['jugovica','jugovica',165.41,-788.1,163.113,-801.832,2.839,146.871,-827.396,9.381],
  ['idea','jugovica',116.377,-842.245,119.491,-827.728,2.796,136.698,-837.111,6.112],
  ['maxi','jugovica',134.141,-819.537,140.061,-809.146,1.861,141.119,-826.231,5.117],
  ['wok','jugovica',171.583,-825.397,174.51,-828.816,2.488,163.528,-833.224,3.427],
  ['klub','klub',159.87,-814.61,170.871,-823.632,1.874,178.431,-846.007,6.088],
  ['kapija','klub',185.457,-836.855,179.965,-835.971,1.856,170.117,-839.08,3.165],
  ['simina','klub',196.154,-846.461,188.673,-873.13,2.451,175.44,-854.658,5.965],
  ['plovput','plovput',201.9,-853.15,199.631,-852.619,1.821,214.421,-878.565,7.311],
  ['voda','plovput',226.65,-873.75,224.597,-863.053,2.333,207.355,-872.256,7.917],
  ['bank','plovput',199.75,-849.126,200.944,-862.847,2.823,222.251,-852.543,8.334],
  ['inn','inn',227.431,-874.486,238.227,-877.634,2.761,218.438,-884.021,7.356],
  ['lumiere','inn',226.65,-873.75,221.598,-872.141,1.637,223.315,-887.491,5.973],
  ['townhouses','jevremova',240.65,-885.248,236.954,-882.579,1.955,241.502,-901.153,6.298],
  ['rudo','jevremova',258.457,-900.637,265.785,-905.429,2.315,247.961,-907.324,5.357],
  ['end','jevremova',241.2,-886.37,240.46,-887.061,2.141,268.431,-921.672,6.391]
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
      const eye=args[2],pts=window.francuskaCamera
      if(pts){eye.position.set(...pts.slice(0,3));eye.lookAt(...pts.slice(3))}
      return original.apply(this,args)
    }
  })
  await page.evaluate(forecast,false)
  await page.waitForFunction(()=>!document.getElementById('notices')?.classList.contains('show'))
  for(const [name,group,...camera] of views){
    const target=francuskaSites.find(s=>s.id==='francuska-'+group).name
    const loaded=await page.evaluate(async([target,x,z,px,pz,py,u,v,w])=>{
      const {roads,view,city}=game
      await game.go(x,z,.85,false,roads.land.at(x,z))
      view.mode=0
      view.reset()
      window.francuskaCamera=[px,roads.land.at(px,pz)+py,pz,u,roads.land.at(u,v)+w,v]
      return city.models.detail.has(target)
    },[target,...camera])
    assert.ok(loaded,'Missing near mesh for '+target)
    if(name==='start'){
      const results=await page.evaluate(({boxes,trees})=>{
        const {city,state,people}=game
        const list=city.obstacles(157,-787,128),ids=new Set(list.map(w=>w.id))
        const missing=boxes.filter(([x,z])=>!ids.has('landmark:'+x+':'+z))
        const unplanted=trees.filter(([x,z])=>!ids.has('garden-tree'+x+'-'+z))
        people.routes.refresh(state,true)
        // Check a walking envelope along the full mapped footpath.
        const points=[[132.06,-753.93],[132.15,-756.35],[133.23,-760.87],[140.86,-769.39],[146.4,-774.78],[146.54,-780.25],[152.92,-786.21],[153.3,-786.97]]
        let checks=0,blocked=0
        for(let i=1;i<points.length;i++){
          const [x,z]=points[i-1],[u,v]=points[i],l=Math.hypot(x-u,z-v)
          const n=Math.ceil(l/.212)
          for(let j=0;j<=n;j++)for(const off of [-.422,0,.422]){
            const a=x+(u-x)*j/n-(v-z)*off/l,b=z+(v-z)*j/n+(u-x)*off/l
            if(!people.routes.clear(a,b,false,.351))blocked++
            checks++
          }
        }
        return {landing:[state.x,state.z,state.heading],missing,unplanted,checks,blocked}
      },{boxes:francuskaBoxes,trees:francuskaTrees})
      console.log('Park and footway',JSON.stringify(results))
      assert.deepEqual(results.missing,[],'Detached collider missing')
      assert.deepEqual(results.unplanted,[],'Park tree missing')
      assert.equal(results.blocked,0,'Footway blocked')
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
