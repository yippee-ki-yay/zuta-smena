// Optional development smoke pass. Start npm run dev before invoking this.
// node --import tsx scripts/taxi/stops-drive.mjs [republika ada banovo ...]
// Pass --all for the entire catalogue, --photos to save the views in artifacts/zone/curbs.
// --depart also tests a loaded first-gear launch and stop in dry and wet conditions.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {stops} from '../../src/taxi/stops.ts'
const options=process.argv.slice(2)
const ids=options.some(x=>!x.startsWith('--'))?options:['hram','tesla','pelivan','republika','kalemegdan','banovo','arena','ada','pionir','bogoslovija','vozdovac']
const targets=stops.filter(s=>options.includes('--all')||ids.includes(s.id))
if(!targets.length)throw Error('No stop IDs selected.')
const list=[]
while(targets.length){
  const p=list.at(-1)??{x:500,z:886}
  const distance=q=>Math.hypot(q.x-p.x,q.z-p.z)
  targets.sort((a,b)=>distance(a)-distance(b))
  list.push(targets.shift())
}
const dir='artifacts/zone/curbs/'
mkdirSync(dir,{recursive:true})
const url=process.env.GAME_URL??'http://127.0.0.1:5173'
const browser=await chromium.launch({
  channel:process.env.CHROME_CHANNEL??'chrome',headless:true,
  args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--ignore-gpu-blocklist']
})
const page=await browser.newPage({viewport:{width:960,height:610},deviceScaleFactor:1})
const faults=[],results=[]
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
page.on('pageerror',err=>faults.push(err.message))
page.on('console',message=>{
  if(message.type()==='error'){
    faults.push(message.text())
    console.error(message.text().slice(0,520))
  }
})
page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(-84))})
try{
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game,{},{timeout:50000})
  await page.evaluate(async depart=>{
    const g=window.game
    g.command('free')
    g.traffic.density=1
    g.view.mode=0
    if(!depart)return
    // Use the live ground, kerbs, buildings and street furniture. Leave
    // moving traffic to the journey tests so both surfaces get the same run.
    const {createPhysics}=await import('/src/physics.ts')
    const taxi=await createPhysics(g.roads.ground,(x,z,r)=>{
      const obstacles=g.city.obstacles(x,z,r)
      g.props.collide(x,z,r,obstacles)
      return obstacles
    })
    taxi.setTransmission('manual')
    window.departures=q=>{
      const {x,z,heading:h}=q,wet=g.roads.wet
      const y=g.roads.land.at(x,z)
      const run=rain=>{
        g.roads.wet=rain
        taxi.setPassenger(0)
        taxi.reset(x,y,z,h)
        let creep=0,rollback=0,peak=0,side=0,air=0,hold=0,last=0,drift=0,stopX=0,stopZ=0
        const hits=new Set(),s=taxi.state
        for(let k=0;k<210;k++){
          const loading=k<60,gas=k>=60&&k<120
          if(loading)taxi.setPassenger(Math.min(1,k/18))
          taxi.step(1/30,{steer:0,throttle:+gas,brake:+!gas,brakeOnly:true,handbrake:false,
            digitalPedals:true,digitalSteer:true})
          const f=(s.x-x)*Math.sin(h)-(s.z-z)*Math.cos(h)
          if(loading)creep=Math.max(creep,Math.hypot(s.x-x,s.z-z))
          if(gas)rollback=Math.max(rollback,-f)
          if(k===119)last=f
          for(const hit of s.impacts)hits.add(hit.id)
          if(!s.grounded)air++
          peak=Math.max(peak,s.speed)
          side=Math.max(side,Math.abs((s.x-x)*Math.cos(h)+(s.z-z)*Math.sin(h)))
          // The sprung centre of mass still moves while the nose rises
          // after stopping. Measure drift of the axle midpoint from 1.33 s,
          // and also require the body to settle during the next second.
          if(k===159){stopX=s.x;stopZ=s.z}
          if(k>159)drift=Math.max(drift,Math.hypot(s.x-stopX,s.z-stopZ))
          if(k>=180)hold=Math.max(hold,Math.hypot(s.vx,s.vz))
        }
        const pass=creep<.08&&rollback<.08&&peak>1.5&&side<.35&&!air&&drift<.005&&hold<.02&&!hits.size
        return {rain,pass,creep,rollback,peak,side,hold,drift,air,hits:[...hits],advance:last,
          stop:Math.hypot(s.x-x,s.z-z)-last}
      }
      try{return [run(0),run(1)]}finally{g.roads.wet=wet}
    }
  },options.includes('--depart'))
  for(const stop of list){
    const row=await page.evaluate(async q=>{
      const g=window.game
      const {x,z,heading:h}=q
      if(!await g.go(x,z,h))throw Error('No road at '+q.id)
      const y=g.roads.land.at(x,z)
      g.physics.reset(x,y,z,h)
      g.view.reset()
      // Geometry and physics use the same local axes as the taxi rig.
      const offset=(right,forward)=>({x:x+right*Math.cos(h)+forward*Math.sin(h),z:z+right*Math.sin(h)-forward*Math.cos(h)})
      const wait=offset(2.4,1.3),exit=offset(2.413,-.938)
      const obstacles=g.city.obstacles(x,z,12).filter(w=>w.y<y+2.2&&w.y+w.height>y-.4)
      const gap=(p,w)=>{
        if(w.kind==='wall'){
          const u=w.x2-w.x1,v=w.z2-w.z1
          const f=Math.max(0,Math.min(1,((p.x-w.x1)*u+(p.z-w.z1)*v)/(u*u+v*v||1)))
          return Math.hypot(w.x1+u*f-p.x,w.z1+v*f-p.z)-(w.thickness||.08)
        }
        const dx=p.x-w.x,dz=p.z-w.z
        if(w.kind==='pole')return Math.hypot(dx,dz)-w.radius
        const c=Math.cos(w.heading),s=Math.sin(w.heading)
        return Math.hypot(Math.max(0,Math.abs(dx*c+dz*s)-w.width/2),Math.max(0,Math.abs(dx*s-dz*c)-w.length/2))
      }
      const nearest=p=>{
        let distance=100,id=''
        for(const w of obstacles){
          const d=gap(p,w)
          if(d<distance){distance=d;id=w.id}
        }
        return {distance:+distance.toFixed(2),id}
      }
      const body=[]
      for(const f of [-1.76,-.88,0,.88,1.76])for(const r of [-.78,0,.78])body.push(nearest(offset(r,f)))
      const skin=body.sort((a,b)=>a.distance-b.distance)[0]
      const rider=nearest(wait),leaving=nearest(exit)
      const surface=g.roads.ground(wait.x,wait.z,y).surface
      const park=Math.min(100,...g.traffic.cars.filter(a=>a.parked).map(a=>Math.hypot(a.x-wait.x,a.z-wait.z)))
      const pass=skin.distance>.28&&rider.distance>.5&&leaving.distance>.45&&park>2.5&&surface!=='water'&&surface!=='road'
      const departures=window.departures?.(q)
      return {id:q.id,pass:pass&&(!departures||departures.every(r=>r.pass)),skin,rider,leaving,surface,park:+park.toFixed(2),departures}
    },stop)
    results.push(row)
    if(!row.pass)console.warn(row)
    if(options.includes('--photos')){
      await page.waitForTimeout(390)
      await page.screenshot({path:dir+stop.id+'.jpg',quality:92})
    }
  }
}finally{
  await browser.close()
  const passed=results.filter(q=>q.pass).length
  writeFileSync(dir+'report.json',JSON.stringify({results,faults},null,2))
  console.log(passed+'/'+list.length+' curbs tested OK, '+faults.length+' page errors.')
  if(faults.length)console.error(faults.slice(0,4))
  if(passed!==list.length||faults.length)process.exitCode=1
}

