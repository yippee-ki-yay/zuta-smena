// Play two consecutive cab jobs in the actual client at a fixed framerate.
// node scripts/taxi/journey.mjs [--shots] [--resume] [--survey], with Vite on port 5173.
// --resume seeds the real save format at Assembly, following a 590 RSD first fare.
// Input goes through Input.poll, using the standard controller mapping.
// --shots publishes captures and the controls log only on success. --survey
// also samples the driver’s view every 40 m in .cache/journey/survey/.
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const args=new Set(process.argv.slice(2))
const cfg={hz:+(process.env.HZ||30),speed:+(process.env.WISH||10),resume:args.has('--resume'),shots:args.has('--shots'),survey:args.has('--survey'),delay:+(process.env.DELAY||0)}
const out='artifacts/journey'+(cfg.resume?'/resume':''),cache='.cache/journey'
const shots=new Map()
for(const p of [out,cache,cache+'/survey'])fs.mkdirSync(p,{recursive:true})
const start=Date.now()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--no-first-run']})
const page=await browser.newPage({viewport:{width:cfg.shots?1440:960,height:cfg.shots?900:600}})
const errors=[]
page.on('pageerror',e=>errors.push(e.stack))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(({resume})=>{
  if(resume)localStorage.setItem('zuta-smena.counter.v2',JSON.stringify({rides:1,dinars:590,gross:590,stars:5,missed:0,damage:0,best:590,career:590,lastStop:'skupstina',dents:[]}))
  const raf=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'&&window.game?0:raf(fn)
  const pad=window.pad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
},cfg)
const log=[]
let success=false
try{
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>!!window.game)
  await page.waitForTimeout(750)
  await page.evaluate(async cfg=>{
    const {Chauffeur}=await import('/scripts/taxi/pilot.mjs')
    const {inspectQueue}=await import('/scripts/taxi/pilot-queue.mjs')
    const {state:s,tick,view,car,taxi:t,traffic,exchange}=game
    const drive=new Chauffeur(game,cfg)
    const raw=view.draw.bind(view),mirror=car.renderMirror.bind(car)
    // Every game system, including streamed map data and NPCs, ticks at
    // real simulation dt. Skip only GPU submissions between sampled frames.
    let render=false
    view.draw=()=>{if(render)raw()}
    car.renderMirror=(r,scene)=>{if(render)mirror(r,scene)}
    const {hz}=cfg,dt=1/hz
    let frame=0,idle=0,last='',done='',key=0,stuck=0,shifts=0,peak=0,maxGap=0,offroad=0
    const hits=[],events=[],paid=[],roads=[]
    let topCars=0,topTrams=0,topPeople=0,maxJump=0,contacts=0
    const initial=t.book.dinars
    const maxRouteError={metres:0}
    let median
    let cruiseTime=0,curbTime=0,held=0,wrongWay=0
    let pending='',due=0,honked=false,gotKeys=false,reached=false,survey=0
    const padValue=n=>Math.sign(n)*(.124+.876*Math.min(1,Math.abs(n)))
    const set=(i,n)=>{pad.buttons[i].value=+n;pad.buttons[i].pressed=!!n}
    const summary=controls=>[
      frame/hz,s.x,s.z,s.heading,s.speed,s.gear,
      controls.steer,controls.throttle,controls.brake,t.stage,t.target?.id||'',
      t.remaining,drive.left||0,drive.gap,drive.desired||0,drive.report,drive.road,s.surface,
      +pad.buttons[3].pressed,+pad.buttons[10].pressed,+pad.buttons[12].pressed-+pad.buttons[13].pressed,
      pad.axes[2],pad.axes[3],t.book.dinars,t.book.damage,
      t.active?t.distance:'',t.active?t.approachDistance:'',t.rides.step?.remaining??''
    ].map(v=>typeof v==='number'?+v.toFixed(3):v)
    window.block=count=>{
      const rows=[]
      let shot=''
      for(let j=0;j<count;j++){
        const controls=drive.pedals(dt)
        pad.axes[0]=padValue(controls.steer)
        // Look through the passenger window for the handoff, then look ahead.
        const looking=t.collecting
        pad.axes[2]=padValue((view.orbit-(looking?1.44:0))/(dt*400*.006))
        pad.axes[3]=padValue(((looking?-.16:0)-view.tilt)/(dt*300*.004))
        set(7,controls.throttle);set(6,controls.brake)
        const offer=t.stage==='offer'&&t.elapsed>=.6+(t.book.rides===Number(cfg.resume)?cfg.delay:0)
        const next=t.stage==='receipt'&&t.book.rides===1&&t.elapsed>=1.6
        set(3,offer||next);set(4,offer||next)
        set(10,t.stage==='riding'&&t.story.active&&t.story.name==='hello')
        set(12,s.gear===1&&s.speed>7&&!s.shifting)
        set(13,s.gear===2&&s.speed<3.3&&!s.shifting)
        if(pad.buttons[12].pressed||pad.buttons[13].pressed)shifts++
        render=j===count-1
        const {x,z}=s
        tick(dt);frame++
        if(s.transmission!=='manual')throw Error('Manual transmission required')
        maxJump=Math.max(maxJump,Math.hypot(s.x-x,s.z-z))
        contacts+=s.impacts.length
        if(s.impacts.length){events.push([frame,'contact',...s.impacts.map(e=>[e.id,e.energy,e.speed,s.x,s.z])])}
        if(frame%hz===0){
          topCars=Math.max(topCars,traffic.cars.filter(c=>c.route).length)
          topTrams=Math.max(topTrams,game.trams.vehicles.length)
          topPeople=Math.max(topPeople,game.people.crossingUsers.length)
        }
        const place=t.collecting?'keys':t.target?.id
        const id=t.fare.id+'-'+t.stage+(place?'-'+place:'')
        if(id!==last){
          last=id;events.push([frame,id,t.fare.name,t.fare.price,Math.round(t.remaining)])
          if(t.stage==='receipt')paid.push([t.charge,t.tip,t.book.dinars])
          pending=id
          due=frame+Math.ceil((t.stage==='receipt'?1.25:t.stage==='offer'?.5:.74)*hz)
        }
        if(t.collecting){
          key+=dt
          if(exchange.reach>.97&&!reached){shot='exchange';reached=true}
        }
        if(t.locked)held+=dt
        if(t.active&&!t.locked){
          const left=t.rides.step?.remaining
          if(left!==undefined&&t.rides.route===drive.plan&&drive.left!==undefined){
            const difference=left-drive.left
            if(Math.abs(difference)>Math.abs(maxRouteError.metres)){
              Object.assign(maxRouteError,{metres:Math.round(difference),frame,x:s.x,z:s.z})
            }
          }
          // Stari dvor is just across the median on the outbound side of
          // the street. The app must still guide the driver around the block.
          if(!median&&t.pickup&&t.target.id==='dvor'&&t.distance<39&&drive.left>610&&s.x<308){
            median={frame,direct:t.distance,display:t.approachDistance,left:drive.left}
            shot='2-across-median'
          }
          if(Math.abs(s.speed)<.25)curbTime+=dt;else cruiseTime+=dt
          if(t.rides.step?.direction==='uTurn')wrongWay+=dt
        }
        if(t.stage==='riding'&&t.story.name==='hello'&&t.story.bonus>0&&car.arms.honking&&!honked){shot='1-honk';honked=true}
        if(t.stage==='riding'&&t.target?.id==='republika'&&key>0&&!gotKeys){pending='2-return';gotKeys=true}
        if(!shot&&pending&&frame>=due){shot=pending;pending=''}
        if(cfg.survey&&!shot&&drive.distance>=survey){shot='survey/'+String(survey).padStart(4,'0');survey+=40}
        if(drive.road&&roads.at(-1)!==drive.road)roads.push(drive.road)
        if(s.surface!=='road')offroad+=dt
        peak=Math.max(peak,s.speed);maxGap=Math.max(maxGap,drive.gap)
        for(const e of s.impacts)if(e.energy>0)hits.push([e.id,e.energy,s.x,s.z])
        if(t.stage==='receipt'&&t.book.rides===2&&t.elapsed>1.6)done='paid'
        if(t.stage==='missed'||t.wrecked)done=t.reason||'wrecked'
        if(t.active&&!t.locked&&Math.abs(s.speed)<.25)idle+=dt;else idle=0
        if(idle>40)done='stuck'
        stuck=Math.max(idle,stuck)
        rows.push(summary(controls))
        if(done||(cfg.shots||cfg.survey)&&shot){if(!render)raw();break}
      }
      return {rows,frame,done,shot,events,paid,key,hits,contacts,initial,topCars,topPeople,topTrams,maxJump,
        metres:Math.round(drive.distance),damage:t.book.damage,peak,shifts,stuck,offroad,maxGap,roads,near:drive.highest,
        maxRouteError,median,cruiseTime,curbTime,held,wrongWay,honked,reached,gotKeys,pedestrianGap:drive.pedestrianGap}
    }
    window.queue=()=>inspectQueue(game)
  },cfg)
  let result,nextLog=0
  while(true){
    result=await page.evaluate(n=>window.block(n),Math.floor(cfg.hz*(cfg.shots?.42:1.5)))
    log.push(...result.rows)
    if(result.frame>=nextLog||result.shot||result.done){console.log(result.rows.at(-1).join(' '));nextLog=result.frame+cfg.hz*14}
    if(result.shot.startsWith('survey/'))await page.screenshot({path:cache+'/'+result.shot+'.jpg',quality:85})
    else if(result.shot&&cfg.shots)shots.set(result.shot,await page.screenshot({type:'jpeg',quality:94}))
    if(result.done||result.frame>cfg.hz*(910+cfg.delay))break
  }
  delete result.rows
  console.log(JSON.stringify({...result,ms:Date.now()-start}))
  if(result.done!=='paid'||result.contacts){
    const queue=await page.evaluate(()=>window.queue())
    console.log('Near',JSON.stringify(queue.pairs),'see '+cache+'/queue.json')
    fs.writeFileSync(cache+'/queue.json',JSON.stringify(queue,null,2)+'\n')
    await page.screenshot({path:cache+'/failure.jpg',quality:93})
  }
  fs.writeFileSync(cache+'/report.json',JSON.stringify({cfg,...result},null,2)+'\n')
  assert.deepEqual(errors,[])
  assert.equal(result.done,'paid')
  assert.ok(result.median?.display>600,'Follow the legal approach around the median')
  assert.ok(result.key>1.74&&result.key<11&&result.reached&&result.gotKeys)
  assert.ok(cfg.resume||result.honked)
  assert.ok(result.maxJump<.1+(cfg.speed+2)/cfg.hz)
  assert.ok(result.topCars>0&&result.topPeople>0)
  assert.ok(result.shifts>0)
  assert.ok(result.topTrams>0)
  assert.equal(result.contacts,0)
  const stages=result.events.map(e=>e[1])
  const mila=['1-offer','1-pickup-madera','1-boarding-madera','1-riding-skupstina','1-leaving-skupstina','1-receipt']
  const dusan=['2-offer','2-pickup-dvor','2-boarding-dvor','2-riding-republika','2-riding-skadarlija','2-riding-keys','2-riding-republika','2-leaving-republika','2-receipt']
  assert.deepEqual(stages,cfg.resume?dusan:[...mila,...dusan])
  assert.equal(result.paid.length,cfg.resume?1:2)
  assert.equal(result.paid.at(-1)[0],790)
  assert.equal(result.paid.at(-1)[2],result.initial+result.paid.reduce((sum,[fare,tip])=>sum+fare+tip,0))
  assert.ok(result.near>2)
  assert.equal(result.damage,0)
  assert.equal(result.offroad,0)
  assert.ok(result.pedestrianGap>.2)
  assert.equal(result.hits.length,0)
  assert.equal(cfg.resume?result.initial:result.paid[0][2],590)
  success=true
}finally{
  if(errors.length)console.log(errors)
  fs.writeFileSync(cache+'/controls.csv','seconds,x,z,heading,speed,gear,steer,throttle,brake,stage,target,remaining,left,gap,desired,report,road,surface,accept,horn,shift,lookX,lookY,dinars,damage,directMetres,displayMetres,routeMetres\n'+log.map(a=>a.join(',')).join('\n')+'\n')
  if(cfg.shots&&success){
    for(const [name,data] of shots)fs.writeFileSync(out+'/'+name+'.jpg',data)
    for(const file of ['controls.csv','report.json'])fs.copyFileSync(cache+'/'+file,out+'/'+file)
  }
  await browser.close()
}
