// Run with a dev server: node scripts/airport/drive.mjs http://127.0.0.1:5173
// Use the same route and steering as the game and its taxi tests. Isolate fixed
// street obstacles from traffic. The test car is never reset between tiles.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='artifacts/airport/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
try{
  const page=await browser.newPage({viewport:{width:960,height:600}}),errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.text().startsWith('Drive '))console.log(m.text())})
  await page.routeWebSocket(/^ws:\/\/127/,ws=>ws.send(JSON.stringify({type:'connected'})))
  await page.goto(process.argv[2]||'http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game,null,{timeout:60000})
  const result=await page.evaluate(async()=>{
    const g=window.game,{roads}=g
    const {createPhysics}=await import('/src/physics.ts')
    const {routeBetween}=await import('/src/navigation.ts')
    const {airport}=await import('/src/places.ts')
    const {Chauffeur}=await import('/scripts/taxi/pilot.mjs')
    const {shiftStart}=await import('/src/taxi/dispatch.ts')
    const {dist}=await import('/src/geo.ts')
    g.command('free')
    const from=roads.place(shiftStart.x,shiftStart.z,shiftStart.h)
    const route=routeBetween(roads,from,airport)
    if(!route?.end.seg.elevated)throw Error('Expected upper departures road')
    const car=await createPhysics(roads.ground,(x,z,r)=>{
      const all=g.city.obstacles(x,z,r)
      g.props.collide(x,z,r,all)
      return all
    })
    car.reset(from.x,from.y,from.z,from.heading)
    const s=car.state,empty={colliders(){},clock:0}
    const driver=new Chauffeur({state:s,traffic:empty,trams:empty,people:{crossingUsers:[]},
      taxi:{active:true,target:airport,rides:{route}}},{speed:100/3.6})
    const samples=[],hits=[],dt=1/30
    let at,stuck=0,air=0,longestAir=0,furthest=0,tick=0,next=0
    for(;tick<2700/dt;tick++){
      if(!at||dist(s,at)>150){
        at={x:s.x,z:s.z}
        // Refresh the map and prop colliders around the independent physics car.
        if(!await g.go(s.x,s.z,s.heading,false,s.y,true))throw Error('Map failed to load')
      }
      empty.clock=tick*dt
      const input=driver.pedals(dt)
      car.step(dt,{...input,brakeOnly:true,handbrake:false})
      air=s.grounded?0:air+dt
      longestAir=Math.max(longestAir,air)
      furthest=Math.max(furthest,driver.gap)
      const d=driver.distance
      if(tick%6===0||s.impacts.length){
        samples.push([d,s.x,s.z,s.y,s.heading,s.speed,s.vy,s.lateralG,driver.gap,s.surface,driver.track.points[driver.track.current].road.id,s.wheelSurfaces.join(',')])
      }
      for(const h of s.impacts){
        hits.push({d,...h})
        if(hits.length<12)console.log('Drive contact',Math.round(d),h.id,h.x,h.z,h.speed)
      }
      if(d>=next){console.log('Drive progress',Math.round(d),driver.road,s.x|0,s.z|0);next+=1000}
      if(dist(s,airport)<6||!Number.isFinite(s.x)||driver.gap>16||s.overturned)break
      stuck=s.speed<.35&&driver.report!=='signal'?stuck+dt:0
      if(stuck>6)break
    }
    return {heightError:Math.abs(s.y-roads.height(route.end.seg,route.end.t)),distance:driver.distance,time:tick*dt,left:dist(s,airport),x:s.x,z:s.z,longestAir,furthest,hits,samples}
  })
  writeFileSync(out+'drive.json',JSON.stringify(result))
  const {hits,samples,...summary}=result
  console.log({...summary,contacts:hits.length})
  assert.deepEqual(errors,[])
  assert.ok(result.left<6,'Could not reach the terminal')
  assert.ok(result.heightError<1.5,'Wrong terminal level')
  assert.ok(result.longestAir<.1,'Lost contact with the road')
  assert.ok(samples.every(row=>row[11]==='road,road,road,road'),'Left the road')
  assert.equal(hits.length,0)
}finally{await browser.close()}
