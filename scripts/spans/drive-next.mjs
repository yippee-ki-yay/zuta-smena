// Drive the improved part of the old map around Medaković with the real car
// physics, against the ground and the walls which the game has loaded.
// Fails where the car gets stuck, falls, or leaves the ground.
//   node --import tsx scripts/spans/drive-next.mjs http://127.0.0.1:5173/ [--photos]
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=process.argv[2]??'http://127.0.0.1:5173/',photos=process.argv.includes('--photos')
// In at Konjarnik, through all of Medaković and Braće Jerković, and out again.
const places=[['Ustanička',3150,2885],['Konjarnik',3790,3030],['Pijaca Konjarnik',3723,3100],['Vladimira Tomanovića',3870,3520],['Ilije Kolarevića',4000,3600],
  ['Medaković III',3640,4080],['okretnica',4180,4310],['crkva',3380,4320],['Pavla Popovića',3700,4330],['Medaković II',2960,3900],['Medaković I',2700,3700],
  ['TC Stadion',2450,3830],['Voronješka',2100,4330],['Braće Jerković',2430,4420],['Kružni put',3270,4790],['Borisavljevićeva',2900,5180],
  ['Dimitrija Puljevića',3665,3814],['Olge Spiridonović',3483,3772],['Sinjska',3600,3529],['Vojislava Ilića',3325,3160],['Brane Ćosića',2330,3490],['Brane Ćosića, east end',2554,3523],['Barajevska',2280,3420],['Šumice',2803,2872]]
const out='artifacts/medakovic/drive/';mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const page=await browser.newPage({viewport:{width:960,height:600}}),errors=[],legs=[]
page.on('pageerror',e=>errors.push(e.message))
await page.routeWebSocket(/^ws:\/\/127/,ws=>ws.send(JSON.stringify({type:'connected'})))
try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.game,null,{timeout:50000})
  await page.evaluate(async()=>{
    const g=game,{createPhysics}=await import('/src/physics.ts'),{routeBetween}=await import('/src/navigation.ts')
    g.command('free')
    const car=await createPhysics(g.roads.ground,(x,z,r)=>{const o=g.city.obstacles(x,z,r);g.props.collide(x,z,r,o);return o})
    window.leg=async(from,to)=>{
      const p=g.roads.place(from.x,from.z,from.heading),route=routeBetween(g.roads,from.driven?from:p,{x:to[1],z:to[2],title:to[0],detail:''})
      if(!route)return {to:to[0],error:'no route'}
      const line=[]
      // The way as the car follows it: a sample for each metre.
      route.points.forEach((p,k,all)=>{const q=all[k+1];if(!q){line.push(p);return}const n=Math.max(1,Math.round(Math.hypot(q.x-p.x,q.z-p.z)));for(let j=0;j<n;j++)line.push({x:p.x+(q.x-p.x)*j/n,z:p.z+(q.z-p.z)*j/n})})
      let s=car.state
      if(!from.driven){await g.go(p.x,p.z,p.heading);car.reset(p.x,g.roads.land.at(p.x,p.z),p.z,p.heading)}
      let at={x:s.x,z:s.z},i=0,still=0,air=0,far=0,metres=0,time=0,worst=0,back=0,reversals=0,side=1,prev=s.y;const hits={},trouble=[]
      while(time<420){
        if(Math.hypot(s.x-at.x,s.z-at.z)>140){at={x:s.x,z:s.z};await g.go(s.x,s.z,s.heading)}
        // The nearest point ahead on the way, then one a second or so further.
        for(let k=i;k<Math.min(line.length,i+9);k++)if(Math.hypot(line[k].x-s.x,line[k].z-s.z)<Math.hypot(line[i].x-s.x,line[i].z-s.z)+.01)i=k
        const reach=3.6+s.speed*.42;let j=i;while(j<line.length-1&&Math.hypot(line[j].x-s.x,line[j].z-s.z)<reach)j++
        if(Math.hypot(line.at(-1).x-s.x,line.at(-1).z-s.z)<9)break
        const t=line[j],turn=a=>Math.atan2(Math.sin(a),Math.cos(a)),ahead=turn(Math.atan2(t.x-s.x,-(t.z-s.z))-s.heading)
        // In the middle of a U-turn, keep to the side it began on.
        if(Math.abs(ahead)<1.9)side=Math.sign(ahead)||1
        const aim=Math.abs(ahead)<1.9?ahead:side*Math.abs(ahead)
        let sharp=Math.abs(aim);for(let k=j;k<Math.min(line.length-1,j+14);k+=3)sharp=Math.max(sharp,Math.abs(turn(Math.atan2(line[k+1].x-line[k].x,-(line[k+1].z-line[k].z))-s.heading)))
        const want=Math.max(3.2,11.5-9*Math.min(1,sharp/1.1)),v=s.speed
        if(back>0){car.step(1/30,{steer:-Math.sign(aim),throttle:0,brake:1,handbrake:false,digitalPedals:true});back-=1/30}
        else car.step(1/30,{steer:Math.max(-1,Math.min(1,Math.abs(aim)>1.5?Math.sign(aim):Math.atan(4.4*Math.sin(aim)/reach)/.55)),throttle:v<want?1:0,brake:v>want+2?.6:0,brakeOnly:true,handbrake:false})
        s=car.state;time+=1/30;metres+=Math.abs(s.speed)/30
        for(const h of s.impacts)hits[h.id]=(hits[h.id]??0)+1
        if(!s.grounded)air+=1/30;else air=0
        if(air>.7){trouble.push({kind:'air',x:s.x|0,z:s.z|0});air=-5}
        worst=Math.max(worst,Math.abs(s.y-prev));prev=s.y
        still=Math.abs(s.speed)<.5&&back<=0?still+1/30:0
        if(still>2.5){still=0;back=1.5+reversals*.5;if(++reversals>6){trouble.push({kind:'stuck',x:+s.x.toFixed(1),z:+s.z.toFixed(1),hits:Object.keys(hits).slice(-3)});break}}
        if(!Number.isFinite(s.x)||s.y<g.roads.land.at(s.x,s.z)-4)far++
        if(far>30){trouble.push({kind:'fell',x:s.x|0,z:s.z|0});break}
      }
      const done=Math.hypot(line.at(-1).x-s.x,line.at(-1).z-s.z)<9
      if(!done&&!trouble.length)trouble.push({kind:'late',x:s.x|0,z:s.z|0})
      return {to:to[0],metres:metres|0,seconds:time|0,step:+worst.toFixed(2),reversals,done,trouble,hits,end:done?{x:s.x,z:s.z,y:s.y,heading:s.heading,driven:true}:null}
    }
  })
  let from={x:places[0][1],z:places[0][2]}
  for(const to of places.slice(1)){
    const r=await page.evaluate(([from,to])=>leg(from,to),[from,to]);legs.push(r)
    console.log(r.to,r.error??'',r.metres,'m',r.seconds,'s step',r.step,'reversals',r.reversals,JSON.stringify(r.trouble),JSON.stringify(r.hits))
    from=r.end??{x:to[1],z:to[2]}
    if(photos){await page.evaluate(([x,z,h])=>game.go(x,z,h),[from.x,from.z,from.heading]);await page.waitForTimeout(700);await page.screenshot({path:out+legs.length+'.jpg',type:'jpeg',quality:80})}
  }
  console.log((legs.reduce((n,r)=>n+(r.metres??0),0)/1000).toFixed(1),'km')
  assert.deepEqual(errors,[]);assert.ok(legs.every(r=>r.done&&!r.trouble.length),'Trouble on the way')
}finally{writeFileSync(out+'legs.json',JSON.stringify({errors,legs},null,1));await browser.close()}
