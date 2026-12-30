// Headless smoke test against the published game, in an empty guest context.
// Only controller inputs and the visible page are used. Current speed comes
// from the assistive speedometer, heading from the VOZI compass pixels.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {beginShift} from '../start.mjs'
const url=new URL(process.argv[2])
const out='artifacts/patch/fare',cache='.cache/patch-fare'
for(const dir of [out,cache])mkdirSync(dir,{recursive:true})
const start=Date.now()
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--ignore-gpu-blocklist','--enable-webgl','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:'reduce'})
const page=await context.newPage()
page.setDefaultTimeout(50000)
const alerts=[],consoleErrors=[],origins=new Set(),marks=[],records=[]
const now=()=>Date.now()-start
const summary=()=>({url:url.origin,guest:true,elapsedMs:now(),marks,alerts,consoleErrors,origins:[...origins]})
const save=()=>writeFileSync(out+'/results.json',JSON.stringify(summary(),null,2)+'\n')
page.on('pageerror',e=>alerts.push(e.message))
page.on('console',e=>{if(e.type()==='error')consoleErrors.push(e.text().slice(0,240))})
page.on('response',r=>{
  if(r.status()>=400)alerts.push([r.status(),r.url().split('?')[0]])
  if(r.url().startsWith('http'))origins.add(new URL(r.url()).origin)
})
const waitStage=s=>page.locator('.vozi-phone[data-state="'+s+'"]').waitFor({state:'attached'})
const read=()=>page.evaluate(()=>{
  const text=s=>document.querySelector(s)?.textContent
  return {stage:document.querySelector('.vozi-phone')?.dataset.state,ride:text('#ride-state'),money:text('#money'),condition:text('#health b'),
    label:text('#fareNote b'),detail:text('#fareNote small'),speed:text('#speed'),gear:text('#gear'),
    boost:text('#boostGauge b'),health:document.querySelector('#health')?.title,
    clock:text('#time span'),rain:document.querySelector('#time')?.classList.contains('wet')}
})
const mark=async name=>{
  const checkpoint={name,ms:now(),...await read()}
  marks.push(checkpoint);console.log(JSON.stringify(checkpoint));save()
  const phone=await page.locator('.vozi-phone canvas').evaluate(c=>c.toDataURL())
  writeFileSync(out+'/'+name+'-vozi.png',Buffer.from(phone.split(',')[1],'base64'))
  await page.screenshot({path:out+'/'+name+'.jpg',quality:93})
  return checkpoint
}
const frame=ms=>page.waitForTimeout(ms)
// Fifty seconds are too few to wait out a red light, and every light on the
// boulevard is green at once: 12.8 s of every 32 s, first 16 s into the
// shift. The ride starts as they change, takes three of them flat out
// before they go red, creeps up the through lane to the last one and
// crosses it behind the queue on the next green.
// Seconds on shift, speeds in m/s, metres along and to the right of the line.
const env=(name,value)=>+(process.env[name]??value)
const plan={
  start:env('START',15.3),pickup:env('PICKUP',10.6),cruise:env('WISH',24),
  curb:env('CURB',7.5),reach:env('REACH',22),
  gates:[{from:env('FROM',225),d:env('GATE',346),at:env('AT',50.3),v:env('PACE',9),slow:env('SLOW',4)}],
  side:[[0,0],[225,0],[250,env('SIDE',1.9)],[350,env('SIDE',1.9)],[385,0]]}
await page.addInitScript(()=>{
  const pad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
  // Seconds on shift. The traffic lights run on the game's clock, which
  // starts with the shift and counts frames the same way.
  let then=0
  window.shiftSeconds=0
  const count=stamp=>{
    const hud=document.querySelector('#hud'),splash=document.querySelector('#splash')
    if(then&&hud&&!hud.hidden&&splash?.hidden)window.shiftSeconds+=Math.min(.065,Math.max(.0001,(stamp-then)*.001))
    then=stamp
    requestAnimationFrame(count)
  }
  requestAnimationFrame(count)
})
const shiftSeconds=()=>page.evaluate(()=>window.shiftSeconds)

// Bulevar kralja Aleksandra towards the Assembly, in metres. Steering
// corrects for the bend at the far end of the boulevard.
function drive({cruise,gates,side,curb,reach}){
  const pad=navigator.getGamepads()[0],button=(i,n)=>{pad.buttons[i].value=+n;pad.buttons[i].pressed=!!n}
  const $=s=>document.querySelector(s)
  const phone=$('.vozi-phone'),ctx=phone.querySelector('canvas').getContext('2d')
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
  const P=[[771.31,186.94],[759,177.7],[708.2,134.4],[680.4,110.8],[637.8,76.6],
           [598,42.6],[556.32,8.11],[535.3,-11.2],[510.12,-33.69],[490.95,-49.86],[478.68,-61.42],[469.7,-72.2],[459.5,-86.5],[447.55,-98.13]]
  const line=P.map(([x,z])=>({x,z}))
  line[0].d=0
  for(let i=1;i<line.length;i++){
    const p=line[i],q=line[i-1]
    p.d=q.d+Math.hypot(p.x-q.x,p.z-q.z)
  }
  const target=d=>{
    let i=1;while(i<line.length-1&&line[i].d<d)i++
    const a=line[i-1],b=line[i],u=clamp((d-a.d)/(b.d-a.d))
    return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u}
  }
  // Match the white outline of the north marker. Its centre moves along
  // an arc as the heading changes. Sample only the visible part above
  // the area where the passenger's speech bubble can appear.
  const samples=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)])
  function compass(previous){
    const data=ctx.getImageData(0,250,420,230).data
    const bright=(x,y)=>data[4*(Math.floor(x)+420*(Math.floor(y)-250))+1]
    let confidence=0,best=previous
    for(let h=Math.max(-1.75,previous-.31);h<Math.min(-.2,previous+.31);h+=.003){
      const x=210-103.2*Math.sin(h),y=448.28-103.2*Math.cos(h)
      let score=0,count=0
      for(const [u,v] of samples){
        if(y+21*v>=392)continue
        score+=bright(x+20.9*u,y+20.9*v)-bright(x+16*u,y+16*v)
        count++
      }
      if(count>=6&&score/count>confidence){confidence=score/count;best=h}
    }
    return {h:confidence>84?best:previous,confidence}
  }
  const log=[],state={log,done:false}
  let x=773.25,z=188.56,d=-2.5,h=-.8755,then=0,time=0,previousSpeed=0,last=-1
  const step=stamp=>{
    const dt=then?clamp((stamp-then)*.001,0,.065):0
    then=stamp;time+=dt
    const stage=phone.dataset.state
    if(stage!=='riding'||time>60){
      pad.axes[0]=0
      for(const i of [6,7,12,13])button(i,0)
      state.done=true
      return
    }
    const {h:angle,confidence}=compass(h)
    h=angle
    const speed=+$('#speed').textContent/3.6
    const ds=(speed+previousSpeed)*dt*.5
    previousSpeed=speed
    d+=ds;x+=Math.sin(h)*ds;z-=Math.cos(h)*ds
    const note=$('#fareNote'),label=note.hidden?'':note.querySelector('small').textContent
    const remaining=label.match(/(\d+) m$/)
    const left=remaining?+remaining[1]:Math.max(35,line.at(-1).d-d)
    if(remaining&&left<70){
      // Use the centre of the VOZI destination marker to correct accumulated
      // speedometer rounding and line up with the actual pavement stop.
      const pixels=ctx.getImageData(0,210,420,220).data
      let ax=0,ay=0,n=0
      for(let k=0;k<pixels.length;k+=4){
        if(pixels[k]===255&&pixels[k+1]===211&&pixels[k+2]===60){
          ax+=k/4%420+.5;ay+=Math.floor(k/1680)+210.5;n++
        }
      }
      if(n>70){
        const right=(ax/n-210)*158/420,forward=(448.28-37-ay/n)*158/420
        if(Math.abs(Math.hypot(right,forward)-left)<1.5){
          x=447.55-right*Math.cos(h)-forward*Math.sin(h)
          z=-98.13-right*Math.sin(h)+forward*Math.cos(h)
          d=line.at(-1).d-forward
        }
      }
    }
    const look=clamp(6.3+.55*speed,5,12)
    const aim=target(d+look)
    const ahead=target(d+look+1),ux=ahead.x-aim.x,uz=ahead.z-aim.z,unit=Math.hypot(ux,uz)||1
    const s0=d+look,j=Math.max(1,side.findIndex(k=>k[0]>s0)),[d0,m0]=side.at(j-1),[d1,m1]=side.at(j)
    const shift=m0+(m1-m0)*clamp((s0-d0)/(d1-d0))
    aim.x-=shift*uz/unit;aim.z+=shift*ux/unit
    const dh=Math.atan2(aim.x-x,z-aim.z)-h
    const u=clamp((Math.abs(speed)-1.8)/6)
    const lock=.029+.497/(1+.0177*speed*speed*u*u*(3-2*u))
    const steer=clamp(4.2*Math.sin(dh)/Math.max(look,Math.hypot(aim.x-x,aim.z-z))/lock,-.6,.6)
    pad.axes[0]=Math.sign(steer)*(.124+.876*Math.abs(steer))
    // Never stand at a gate. Creep towards it, then fall in behind an
    // imagined car that is timed to cross it at speed once the queue has
    // pulled away.
    const clock=window.shiftSeconds
    let room=left-2,wish=Math.min(cruise,Math.sqrt(curb*curb+4.6*Math.max(0,left-reach)))
    for(const g of gates){
      if(clock>=g.at||d>=g.d||d<g.from)continue
      const lead=g.d-g.v*(g.at-clock)-d
      wish=Math.min(wish,lead>0?Math.sqrt(g.v*g.v+4.3*lead):g.slow)
      room=Math.min(room,g.d-d)
    }
    wish=Math.min(wish,Math.sqrt(Math.max(0,room)*4.3))
    const error=wish-speed
    const brake=room<=1?.99:clamp(-.23*error-.03)
    const gas=brake>0?0:clamp(.108+.52*error)
    button(7,gas);button(6,brake)
    const gear=$('#gear').textContent
    button(12,gear==='M1'&&speed>7||gear==='M2'&&speed>17)
    button(13,gear==='M2'&&speed<3.5||gear==='M3'&&speed<11)
    if(time-last>.18){
      log.push([time,d,x,z,h,confidence,speed,gear,steer,gas,brake,left,clock,label].map(v=>typeof v==='number'?+v.toFixed(3):v))
      last=time
    }
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
  return state
}

try{
  assert.equal((await context.cookies()).length,0)
  const result=await page.goto(url.href,{waitUntil:'domcontentloaded'})
  assert.ok(result?.ok(),'HTTP '+result?.status())
  await page.locator('#splash').waitFor({state:'hidden'})
  await beginShift(page)
  await waitStage('offer')
  console.log('Ready in',now(),'ms')
  await frame(520)
  const offer=await mark('01-offer')
  assert.match(offer.money,/^0 RSD$/)
  assert.match(offer.ride,/Mila/)
  assert.equal(offer.clock,'22:00')
  assert.equal(offer.rain,false)
  const switches=await page.locator('.switches button').evaluateAll(list=>list.map(el=>el.id))
  assert.deepEqual(switches,['atlasButton','radio','camera','shopButton','newYear','settings'])
  // The pilot holds the brake at the lights, which selects reverse in
  // automatic. It shifts for itself in manual instead.
  await page.keyboard.press('g')
  await page.waitForFunction(()=>document.querySelector('#gear').textContent.startsWith('M'))
  // Picking Mila up takes about ten seconds from here.
  while(await shiftSeconds()<plan.start-plan.pickup)await frame(50)
  await page.locator('#ride-yes').click()
  await waitStage('pickup')
  await frame(720)
  await mark('02-pickup')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>{
    const m=document.querySelector('#fareNote small').textContent.match(/(\d+) m$/)
    return m&&+m[1]<=8
  },null,{timeout:17000})
  await page.keyboard.up('w');await page.keyboard.down('s')
  await waitStage('boarding')
  await frame(800);await mark('03-boarding')
  await waitStage('riding')
  await page.keyboard.up('s')
  const pilot=await page.evaluateHandle(drive,plan)
  let flashed=false,honk=false,shot=0,count=0,prior=-3,rainSince=0,shower=false
  while(now()<250000){
    const {rows,done}=await pilot.evaluate((p,n)=>({rows:p.log.slice(n),done:p.done}),count)
    records.push(...rows);count+=rows.length
    const p=records.at(-1)
    if(p&&p[0]-prior>2){console.log(p.join(' '));prior=p[0]}
    if(done)break
    const hud=await read()
    if(hud.rain&&!rainSince)rainSince=now()
    if(hud.rain&&!shower&&now()-rainSince>15000){
      shower=true
      await mark('06-shower')
    }
    if(!honk&&hud.label?.toLowerCase().includes('honk')){
      await page.keyboard.press('h');honk=true
      await frame(190);await mark('04-honk')
    }
    // Couriers can be on the curb approach. Signal early and let the
    // normal traffic simulation choose whether there is room to yield.
    if(!flashed&&p&&p[1]>386){
      await page.keyboard.press('f')
      flashed=true
    }
    if(p&&p[1]>[145,320,398][shot])await mark(['05-boulevard','06-square','07-curb'][shot++])
    await frame(220)
  }
  const end=await mark('08-arrival')
  assert.ok(['leaving','receipt'].includes(end.stage),end.ride)
  await waitStage('receipt')
  await frame(1250)
  const receipt=await mark('09-receipt')
  const paid=+receipt.money.replace(/\D/g,'')
  assert.ok(paid>=450)
  assert.equal(receipt.label,'+'+receipt.money)
  assert.ok(honk)
  // The first shower starts 45 to 65 s into the shift and the ride is over
  // after about 60 s, so the rain may only arrive once Mila has paid.
  if(!rainSince){
    await page.locator('#time.wet').waitFor({state:'attached',timeout:40000}).catch(()=>{})
    if((await read()).rain){rainSince=now();await mark('09-shower')}
  }
  assert.ok(rainSince,'No automatic shower observed on the guest shift')
  assert.ok(records.some(r=>r[7]==='M2'))
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('#splash').waitFor({state:'hidden'})
  await beginShift(page)
  await waitStage('offer')
  await frame(570)
  const second=await mark('10-reloaded')
  assert.equal(second.money,receipt.money)
  assert.match(second.ride,/Dušan.*Stari dvor.*Trg republike/)
  if(process.argv.includes('--boost')){
    // Spend the earned fare through the same screen a player uses. No save
    // setup, direct game calls, or access to the running simulation.
    // Traffic can scrape the car on the way, so only its capacity is fixed.
    assert.match(second.health,/\/ 4000$/)
    assert.equal(second.boost,'6.0 s')
    await page.keyboard.down('f')
    await page.locator('#keytips.flashing').waitFor({state:'attached',timeout:4000})
    await frame(190)
    await mark('11-high-beams')
    await page.keyboard.up('f')
    await page.keyboard.down('w')
    await page.keyboard.down('n')
    await page.locator('#boostGauge.flow').waitFor({state:'attached',timeout:4000})
    await frame(440)
    await page.keyboard.up('n')
    await page.keyboard.up('w')
    await page.keyboard.down('s')
    await frame(900)
    await page.keyboard.up('s')
    const used=await mark('12-spent')
    assert.ok(parseFloat(used.boost)<6)
    await page.keyboard.press('j')
    await page.locator('[data-tab=engine]').click()
    await page.locator('[data-id=nitro-fill]').click()
    const buy=page.locator('#shop .shop-buy')
    await buy.waitFor({state:'visible'})
    const cost=+(await buy.locator('b').textContent()).replace(/\D/g,'')
    const seconds=6-parseFloat(used.boost)
    assert.ok(cost>0&&cost<=240&&Math.abs(cost-40*seconds)<4.01)
    await frame(390)
    await mark('13-refill')
    await buy.click()
    await page.keyboard.press('j')
    await frame(780)
    const full=await mark('14-full')
    assert.equal(full.boost,'6.0 s')
    assert.equal(+full.money.replace(/\D/g,''),paid-cost)
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('#splash').waitFor({state:'hidden'})
    await beginShift(page)
    await waitStage('offer')
    await frame(1000)
    const saved=await mark('15-saved')
    assert.equal(saved.money,full.money)
    assert.equal(saved.boost,full.boost)
    console.log('Saved refill',cost,'RSD, balance',saved.money)
  }
  assert.deepEqual(alerts,[])
  assert.deepEqual(consoleErrors,[])
  console.log('Verified',paid,'RSD and',second.ride)
}catch(e){
  console.log('Failed at',now(),e.message)
  await mark('failure').catch(()=>{})
  throw e
}finally{
  save()
  writeFileSync(out+'/controls.csv','seconds,metres,xEstimate,zEstimate,compass,confidence,speed,gear,steer,throttle,brake,left,shiftSeconds,status\n'+records.map(r=>r.join(',')).join('\n')+'\n')
  await browser.close()
}
