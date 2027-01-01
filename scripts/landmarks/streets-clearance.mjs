// Sweep the Yugo chassis along each mapped lane, using the collision
// objects actually attached by the game. Run against the development build.
// node --import tsx scripts/landmarks/streets-clearance.mjs [url] [--near site,site | --next | --inner-gray]
// With --near, every mapped lane within 190 m of the named sites is swept,
// yard and service ways included. With --next, so is every lane in the Medaković survey.
// --inner-gray covers surface traffic lanes outside the service area within 6.5 km.
import {innerRoads} from '../../src/area.ts'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {roads} from '../../tests/roads.ts'
import {onLane,onSeg,inside,inRing} from '../../src/geo.ts'
import survey from '../spans/medakovic.json' with {type:'json'}
import {landmarks} from '../../src/landmarks.ts'
import {streetStarts} from '../../src/places.ts'

const medakovic=survey.flat()
const roadsOfInterest=new Set(['Vase Čarapića','Milentija Popovića','Terazije','Dečanska','Bulevar despota Stefana','Sremska','Braće Jugovića',
 'Zmaja od Noćaja','Gospodar Jevremova','Strahinjića Bana','Dobračina','Kralja Petra','Gospodar Jovanova','Kapetan Mišina','Cara Uroša',
 'Omladinskih brigada','Trešnjinog cveta','Pariska','Bulevar umetnosti',...Array.from(streetStarts.values(),v=>v.title)])
const args=process.argv.slice(2),flag=args.indexOf('--near')
const last=args.indexOf('--next'),next=last>=0&&!!args.splice(last,1)
const gray=args.indexOf('--inner-gray'),inner=gray>=0&&!!args.splice(gray,1)
const wide=inner?'inner-gray':next?'next':flag<0?'':args.splice(flag,2)[1]
const covered=(x,z,pad=0)=>inner?innerRoads(x,z)&&!inside(x,z):next?inRing(x,z,medakovic):inside(x,z,pad)
assert.ok(flag<0||wide,'--near takes site ids, e.g. --near bajloni,tasmajdan')
const districts=wide?new RegExp('^('+wide.replaceAll(',','|')+')$'):/^(vasina|kolar|press|nusic|francuska|petar|drapsin|spoj|dusan|dorstreet|pupin|blok30|yubc|kaplari)-/
const sites=landmarks.filter(l=>districts.test(l.id))
for(const id of wide&&!next&&!inner?wide.split(','):[])assert.ok(sites.some(l=>l.id===id),'No site called '+id)
const near=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const clusters=new Map(),lengths=new Map(),cellSize=inner?380:220
// How far the chassis may reach past the last node of a service way. A lane
// that stops at a door or a yard wall ends there, and at a tee the car turns
// within half its width. Any way that carries straight on keeps the full box.
const reach=(road,node,seg)=>{
  if(road.idx>1||node!==road.points[0]&&node!==road.points.at(-1))return 99
  let tee=false
  for(const l of node.links){
    if(l===seg)continue
    if(l.road===road||Math.abs(Math.cos(l.angle-seg.angle))>=Math.SQRT1_2)return 99
    tee=true
  }
  return tee?.77:0
}
for(const road of roads.roads){
  if(road.tunnel||road.bridge||inner&&road.idx<2||!wide&&(!roadsOfInterest.has(road.name)||road.idx<2))continue
  // No traffic enters a service way, so a lone car keeps to the middle of a
  // single two-way lane.
  const middle=road.idx<2&&road.lanes===1&&!road.one
  for(const seg of road.segments){
    if(inner){
      if(!covered(seg.a.x,seg.a.z)&&!covered(seg.b.x,seg.b.z))continue
    }else if(next?!inRing(seg.a.x,seg.a.z,medakovic):!sites.some(p=>near(p,seg.a)<(wide?200:140)+seg.length))continue
    const n=Math.ceil(seg.length/.85)
    for(const rev of road.one?[false]:[false,true]){
      const lanes=Math.max(1,rev?road.lanes-road.forward:road.forward)
      for(let lane=0;lane<lanes;lane++)for(let i=0;i<n;i++){
        const d=(i+.5)*seg.length/n
        const p=middle?onSeg(seg,(rev?seg.length-d:d)/seg.length):onLane({seg,rev},d,lane)
        if(inner?!covered(p.x,p.z):!next&&!sites.some(q=>near(q,p)<(wide?190:114)))continue
        const h=seg.angle+(rev?Math.PI:0),group=Math.round(p.x/cellSize)+'_'+Math.round(p.z/cellSize)
        if(!clusters.has(group))clusters.set(group,{...p,h,samples:[]})
        clusters.get(group).samples.push([p.x,p.z,h,road.id,road.name,lane,seg.length/n,
          seg.length-d+reach(road,rev?seg.a:seg.b,seg),d+reach(road,rev?seg.b:seg.a,seg)])
        lengths.set(road.name,(lengths.get(road.name)||0)+seg.length/n)
      }
    }
  }
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling'
]})
const page=await browser.newPage({viewport:{width:1200,height:750}})
const errors=[],collisions=[],closest=[],url=args[0]||'http://127.0.0.1:5173/'
let count=0
try{
  await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url().slice(-110)])})
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game,null,{timeout:inner?150000:50000})
  await page.evaluate(()=>game.command('free'))
  for(const [cell,chunk] of clusters){
    // Part of a wide sweep can lie beyond the driving zone.
    const starts=wide?chunk.samples.filter(r=>covered(r[0],r[1],24.5)):[]
    if(wide&&!chunk.samples.some(r=>covered(r[0],r[1],24))){console.log('outside the driving zone',cell);continue}
    const rows=await page.evaluate(async({x,z,h,samples,starts})=>{
      // Start near the centre of the loaded collision tiles for this group.
      const center=samples.reduce((p,r)=>[p[0]+r[0]/samples.length,p[1]+r[1]/samples.length],[0,0])
      const dist=r=>Math.hypot(center[0]-r[0],center[1]-r[1])
      const start=samples.reduce((p,r)=>dist(p)<dist(r)?p:r)
      let placed=false
      for(const q of [start,...starts.sort((a,b)=>dist(a)-dist(b)).slice(0,400)]){
        if(placed=await game.go(q[0],q[1],q[2],false,undefined,true))break
      }
      if(!placed)throw Error('Invalid lane')
      const hits=new Map()
      for(const [x,z,h,way,name,lane,step,ahead,behind] of samples){
        const c=Math.cos(h),s=Math.sin(h),y=game.roads.land.at(x,z)
        const items=game.city.obstacles(x,z,5).filter(w=>w.y<y+1.56&&w.y+w.height>y+.14)
        // The rounded chassis extends 1.703+.06 m forward, 1.667+.06 m
        // back and .71+.06 m to either side. Its centre is .018 m ahead
        // of the origin. Extending by half the step at both ends covers
        // the interval between samples. Each segment has constant yaw.
        // The end of a service way can cut either reach short.
        const front=Math.min(1.763+step/2,ahead),back=Math.min(1.727+step/2,behind)
        const width=.77,length=(front+back)/2,shift=(front-back)/2
        const ox=x+shift*s,oz=z-shift*c
        function box(cx,cz,ax,az,along,across){
          // Separating axes of the two boxes. A positive result is a
          // lower bound on the gap. Keep the full corners of the car.
          const r=(cx-ox)*c+(cz-oz)*s,f=(cx-ox)*s-(cz-oz)*c
          const a=ax*c+az*s,b=ax*s-az*c,ar=Math.abs(a),af=Math.abs(b)
          return Math.max(Math.abs(r)-width-ar*along-af*across,
            Math.abs(f)-length-af*along-ar*across,
            Math.abs(r*a+f*b)-ar*width-af*length-along,
            Math.abs(f*a-r*b)-af*width-ar*length-across)
        }
        let gap=Infinity,what
        for(const w of items){
          let d
          if(w.kind==='wall'){
            const dx=w.x2-w.x1,dz=w.z2-w.z1,len=Math.hypot(dx,dz)
            const half=Math.max(.02,(w.thickness??.12)*.5)
            d=box(w.x1+dx*.5,w.z1+dz*.5,len?dx/len:1,len?dz/len:0,len*.5+.001+.8*half,half)
          }else if(w.kind==='pole'){
            const r=(w.x-ox)*c+(w.z-oz)*s,f=(w.x-ox)*s-(w.z-oz)*c
            d=Math.hypot(Math.max(0,Math.abs(r)-width),Math.max(0,Math.abs(f)-length))-w.radius
          }else d=box(w.x,w.z,Math.cos(w.heading),Math.sin(w.heading),w.width*.5,w.length*.5)
          if(d<gap){gap=d;what=w.id}
        }
        if(!Number.isFinite(gap))continue
        const key=way+'_'+what
        if(!hits.has(key)||hits.get(key).gap>gap)hits.set(key,{gap,x,z,way,name,lane,what})
      }
      return [...hits.values()].sort((a,b)=>a.gap-b.gap)
    },{...chunk,starts})
    count+=chunk.samples.length
    if(rows[0])closest.push({cell,...rows[0]})
    collisions.push(...rows.filter(p=>p.gap<=0))
  }
  console.log({sites:sites.length,samples:count,streets:lengths.size,laneMetres:Math.round([...lengths.values()].reduce((a,b)=>a+b,0)),hits:collisions.length})
  for(const {gap,way,x,z,name,what,lane} of collisions.slice(0,26))console.log(name,way,what,lane,gap.toFixed(3),x.toFixed(1),z.toFixed(1))
  assert.ok(count,'No lane samples')
  // In the improved part a corner may reach a hand's breadth into a street.
  // Yard and service ways are listed above, but the car is not sent there.
  assert.equal(collisions.filter(p=>!next||p.gap<-.2&&roads.byId.get(p.way).idx>1&&roads.byId.get(p.way).name).length,0)
  assert.deepEqual(errors,[])
}finally{
  mkdirSync('artifacts/streets',{recursive:true})
  writeFileSync('artifacts/streets/clearance'+(wide&&'-'+wide.replaceAll(',','-'))+'.json',JSON.stringify({errors,count,metresByStreet:Object.fromEntries(lengths),closest,collisions},null,2))
  await browser.close()
}
