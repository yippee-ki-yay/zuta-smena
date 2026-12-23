// Run against the dev server. Exercise the actual dispatch, window, animated
// visitor, rider and camera at fixed simulation times from several viewpoints.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/exchange'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:960,height:600},deviceScaleFactor:1})
  await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
  await page.addInitScript(()=>{
    const frame=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=cb=>cb.name==='frame'?0:frame(cb)
  })
  await page.goto('http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game?.exchange,null,{timeout:46000})
  await page.waitForTimeout(650)
  await page.addStyleTag({content:'body > *:not(canvas){display:none!important}'})
  const location=await page.evaluate(async()=>{
    const {stops}=await import('/src/taxi/stops.ts')
    const via=stops.find(s=>s.id==='skadarlija')
    const {view,roads,physics,taxi,car}=game
    await game.go(via.x,via.z,via.heading)
    taxi.book.rides=1
    taxi.fare={...taxi.fare,name:'Dušan',female:false,id:2,intro:false,via,
      pickup:stops.find(s=>s.id==='dvor'),drop:stops.find(s=>s.id==='slavija')??taxi.fare.drop}
    taxi.enter('riding')
    taxi.asked=true
    taxi.viaDone=false
    taxi.remaining=taxi.budget=130
    window.pin=()=>physics.reset(via.x,roads.land.at(via.x,via.z),via.z,via.heading)
    window.pin()
    view.mode=1
    window.paint=view.draw.bind(view)
    view.draw=()=>{}
    car.renderMirror=()=>{}
    return [taxi.exchange,via.heading]
  })
  assert.equal(location[0].id,2)
  await page.waitForTimeout(990)
  await page.evaluate(()=>{
    const {view,exchange:ex,taxi,car,passenger}=game
    window.step=(time,angle)=>{
      const limit=260
      const seat=['driver','close'].includes(angle)
      view.mode=seat?1:0
      const dt=1/30
      let n=0
      if(time===null){
        for(let j=0;j<6;j++)game.tick(dt)
      }else if(time==='clear'){
        while(taxi.exchange&&n++<310)game.tick(dt)
      }else if(time==='gone'){
        for(let j=0;j<112;j++)game.tick(dt)
      }else{
        do{game.tick(dt)}while(taxi.exchange&&(taxi.handoff<0||taxi.handoff<ex.approach+time)&&n++<limit)
      }
      const q=view.camera
      car.root.updateWorldMatrix(true,true)
      const l=(x,y,z)=>car.root.localToWorld(q.position.clone().set(x,y,z))
      const [a,b,c,u,v,w,fov]={
        driver:[-.344,1.114,.17,.436,1.09,-.051,53],
        close:[-.337,1.113,.104,.656,1.108,-.101,26],
        street:[4.018,1.941,-2.721,1.037,1.016,0,35],
        outside:[2.121,1.502,-1.881,.729,1.105,-.088,33],
        hail:[5.743,2.362,-5.399,1.756,1.147,-.081,33],
        away:[4.144,2.094,5.812,1.977,1.107,.196,39]
      }[angle]
      q.position.copy(l(a,b,c))
      q.lookAt(l(u,v,w))
      q.fov=fov
      q.updateProjectionMatrix()
      window.paint()
      return {time:taxi.handoff,approach:ex.approach,lock:taxi.locked,key:taxi.keys,busy:ex.busy,window:car.windowFraction,reach:ex.reach,remaining:taxi.remaining,
        visitor:ex.frame.visible,ring:ex.ring?.position.toArray(),hand:passenger.grip(q.position.clone())?.toArray(),
        friendHand:ex.rig?.grip(1,q.position.clone()).toArray(),
        curls:[passenger.rig?.mesh.morphTargetInfluences?.[3],ex.rig?.mesh.morphTargetInfluences?.[3]]}
    }
  })
  const frames=[
    ['hail',null,'hail'],['walking',-.352,'street'],['arrived',.04,'outside'],
    ['offer',.495,'driver'],['handoff',.862,'driver'],['detail',.862,'close'],
    ['outside',.862,'outside'],['receive',1.375,'driver'],['return',2.013,'street'],
    ['clear','clear','away'],['gone','gone','away']
  ]
  const records={}
  for(const [label,time,angle]of frames){
    const data=await page.evaluate(([time,angle])=>window.step(time,angle),[time,angle])
    records[label]=data
    console.log(label,JSON.stringify(data))
    await page.screenshot({path:dir+'/'+label+'.jpg',quality:94})
  }
  const {hail,walking,handoff,clear,gone}=records
  assert(hail.key&&!hail.busy&&hail.visitor)
  assert(walking.lock&&handoff.lock&&handoff.busy)
  assert(handoff.window>.992&&handoff.reach>.992)
  assert(Math.abs(handoff.remaining-walking.remaining)<.001)
  const [x,y,z]=handoff.ring
  assert(Math.hypot(x-.67,y-1.126,z+.094)<.016)
  const [hx,hy,hz]=handoff.hand,[fx,fy,fz]=handoff.friendHand
  assert(Math.hypot(hx-x,hy-y+.037,hz-z)<.017,'rider misses the bottom of the loop')
  assert(Math.hypot(fx-x,fy-y-.037,fz-z)<.017,'giver misses the top of the loop')
  assert(handoff.curls.every(v=>v>.96),'unclosed fingers at contact')
  assert(!clear.key&&!clear.lock&&!clear.busy)
  assert(gone.window<.006&&!gone.visitor)
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.error(errors)
  await browser.close()
}
