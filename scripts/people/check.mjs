import {chromium} from 'playwright-core'
import fs from 'node:fs'
fs.mkdirSync('.cache/people',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--no-first-run']})
const page=await browser.newPage({viewport:{width:1480,height:824},deviceScaleFactor:1})
page.on('pageerror',e=>console.log(String(e).slice(0,280)))
page.on('requestfailed',r=>console.log('request failed',r.url().slice(0,150),r.failure()?.errorText))
page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
page.on('console',async m=>{
  if(m.type()!=='error')return
  for(const arg of m.args())try{
    const stack=await arg.evaluate(e=>e?.stack)
    if(stack)console.log(String(stack).slice(0,580))
  }catch{}
})
page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('spawn'))console.log(m.text().slice(0,350))})
try {
  await page.goto((process.env.GAME_URL||'http://127.0.0.1:5173')+'/')
  await page.waitForFunction(()=>!!window.game,null,{timeout:45000})
  await page.evaluate(async()=>{
    const {city,people,view}=window.game
    const {loadPeople}=await import('/src/people.ts')
    const {lightPhase}=await import('/src/pavement.ts')
    const {tileAt,d2Seg}=await import('/src/geo.ts')
    const {fleetDimensions}=await import('/src/fleet.ts')
    const crowd=await loadPeople(city)
    view.scene.add(crowd.root)
    if(people)people.root.removeFromParent()
    Object.assign(window,{crowd,lightPhase,tileAt,d2Seg,fleetDimensions})
  })
  const points=process.argv[2]?JSON.parse(process.argv[2]):[null,[55,-680],[816,1037]]
  let index=0
  for(const coords of points) {
    if(coords)await page.evaluate(c=>game.go(...c),coords)
    const result=await page.evaluate(({secs,mobile})=>{
      const {city,state:s,traffic}=game
      if(mobile)traffic.reset(s)
      let cars=traffic.cars
      const t0=performance.now()
      crowd.reset(s)
      const t1=performance.now()
      crowd.update(1/60,s,cars,0,false)
      const t2=performance.now()
      const near=()=>crowd.walkers.filter(a=>Math.hypot(a.x-s.x,a.z-s.z)<30)
      const initial=near().length
      const routes=crowd.routes.paths.reduce((r,p)=>(r[p.kind]=(r[p.kind]||0)+1,r),{})
      const pathLength=crowd.routes.paths.reduce((r,p)=>r+p.length,0)
      let walking=0,errors=0,samples=0,crossings=0,badLight=0,onRoad=0,onWater=0,onBuilding=0,inCar=0,stuck=0,overlap=0
      let trace=[],idle=0,wait=0,entry=0,turn=0,blocked=0,other=0,waitingAtZebra=0
      const crossed=new Set(), begin=performance.now(),startPos=crowd.walkers.map(a=>({x:a.x,z:a.z}))
      const times=[]
      for(let t=0;t<secs*30;t++){
        if(mobile){traffic.update(1/30,s);cars=traffic.cars}
        const b=performance.now()
        crowd.update(1/30,s,cars,t/30,t===Math.floor(10*30))
        times.push(performance.now()-b)
        for(const a of crowd.walkers){
          if(a.crossing&&!crossed.has(a)){
            crossings++
            if(a.p.signal!==undefined&&lightPhase(t/30,a.p.signal)!=='red')badLight++
            crossed.add(a)
          }else if(!a.crossing&&crossed.has(a))crossed.delete(a)
        }
        if(t%15===0)for(const [i,a] of crowd.walkers.entries()){
          const {x,y,z}=a
          samples++
          if(!Number.isFinite(x+y+z+a.heading))errors++
          const tile=city.tiles.get(tileAt(x,z))
          const surface=tile?.sample(x,z)
          if(surface===4)onBuilding++
          if(surface===3)onWater++
          if(!a.crossing&&city.roads.grid.at(x,z).some(g=>!g.elevated&&d2Seg(g,x,z)<(g.road.width/2)**2)){
            onRoad++
            if(trace.length<3)trace.push({x,z,kind:a.p.kind,entry:a.entry})
          }
          for(const c of cars){
            if(Math.abs(c.y-y)>2.6||Math.abs(x-c.x)>8||Math.abs(z-c.z)>8)continue
            const dx=x-c.x,dz=z-c.z,o=Math.cos(c.heading),k=Math.sin(c.heading),dim=fleetDimensions[c.type]
            if(Math.abs(dx*o+dz*k)<dim.width/2&&Math.abs(dx*k-dz*o)<dim.length/2)inCar++
          }
          for(let j=i+1;j<crowd.walkers.length;j++){
            const p=crowd.walkers[j]
            if((x-p.x)**2+(z-p.z)**2<.34**2)overlap++
          }
          if(a.pace>.4)walking++
          else if(a.idle>0)idle++
          else if(a.p.kind==='zebra'&&!a.entry&&!a.crossing)waitingAtZebra++
          else if(a.stop)wait++
          else if(a.entry)entry++
          else if(a.turn>0)turn++
          else if(a.blocked>0)blocked++
          else other++
        }
      }
      for(const [j,a] of crowd.walkers.entries()){
        const d=startPos[j]
        if(Math.hypot(a.x-d.x,a.z-d.z)<1.3)stuck++
      }
      const total=times.reduce((a,b)=>a+b,0)
      times.sort((a,b)=>a-b)
      const histogram=crowd.walkers.reduce((r,a)=>(r[a.p.kind]=(r[a.p.kind]||0)+1,r),{})
      const metrics={actors:crowd.walkers.length,initial,near:near().length,histogram,routes,pathLength:pathLength|0,
        samples,errors,walking,stuck,crossings,badLight,onWater,onBuilding,onRoad,inCar,overlap,trace,
        idle,wait,waitingAtZebra,entry,turn,blocked,other,
        timings:{reset:t1-t0,first:t2-t1,average:total/times.length,p99:times[Math.floor(times.length*.99)],max:times.at(-1)}}
      return metrics
    },{secs:Number(process.env.PEOPLE_SECONDS||28),mobile:process.env.PEOPLE_TRAFFIC!=='0'})
    console.log(JSON.stringify(result))
    await page.waitForTimeout(250)
    await page.screenshot({path:'.cache/people/world'+index+'.jpg',quality:94})
    index++
    if(result.errors||result.onWater||result.onBuilding||result.badLight||result.overlap||result.inCar||result.onRoad||!result.actors)process.exitCode=1
  }
}finally{await browser.close()}
