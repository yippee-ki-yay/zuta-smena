// Sends cars, buses and two-wheelers along the streets of the real map with the
// Course of the web game, and writes down where they were and how fast they
// were allowed to go. tests/course.rs repeats it on the Rust port.
//   node --import tsx native/sim/golden/course.mts [output file]
// from the root of the repository. Nobody is in anybody's way, but some of the
// cars change lanes, make room, wait at signals and are knocked aside.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {Heights,random,Roads,type Road,type Segment} from '../../../src/geo'
import {decodeHeightfield} from '../../../src/heightfield'
import {grid} from '../../../src/area'
import {stopLine} from '../../../src/crossings'
import {lanesOf} from '../../../src/lanes'
import {Course,type Agent} from '../../../src/traffic'
import {BusTrip,busNetwork} from '../../../src/traffic/buses'
import {exits,flow,stopGap,type Flow} from '../../../src/traffic/single-file'
import {BICYCLE,SCOOTER} from '../../../src/traffic/kinds'

const gz=(file:string)=>gunzipSync(readFileSync('public/'+file)),raw=(name:string)=>JSON.parse(gz(name+'.bg').toString())
const cells=((grid.east-grid.west)/16+1)*((grid.south-grid.north)/16+1)
const roads=new Roads(new Heights(decodeHeightfield(new Uint8Array(gz('map/terrain.bin')),cells),raw('map/levels')),raw('map/roads'),raw('map/outline'),raw('map/turns'))
const lanes=lanesOf(roads)
/** Tenths of a micrometre are plenty for a comparison to a micrometre. */
const n7=(v:number)=>Math.round(v*1e7)/1e7

// Every way whose lanes move over, and every bend in that.
const asides:unknown[]=[]
for(const r of roads.roads){
  if(!r.one||!r.segments.length)continue
  for(let i=0;i<r.lanes;i++){
    const bends=lanes.bends(r,i).map(n7),by:number[]=[]
    for(let d=0;d<=r.length;d+=5.3)by.push(n7(lanes.aside(r,i,d)))
    if(bends.length||by.some(o=>o))asides.push([r.id,i,bends,by])
  }
}
/** Way, number of the segment, whether at its end, and metres. */
const stops:number[][]=[]
for(const n of roads.controls)for(const s of n.links)if(s.road.idx>=2)stops.push([s.road.id,s.road.segments.indexOf(s),+(n===s.b),n7(stopLine(n,s))])

// Where to start.
interface Start {seg:Segment;rev:boolean;lane:number;kind:number}
const starts:Start[]=[],CAR=0,VAN=5,BUS=4
const pick=random(20261228)
const add=(r:Road,kinds:number[],at?:Segment)=>{
  for(const rev of r.one?[false]:[false,true]){
    const n=Math.max(1,rev?r.lanes-r.forward:r.forward)
    for(let lane=0;lane<n;lane++)for(const kind of kinds)
      starts.push({seg:at??r.segments[Math.floor(pick()*r.segments.length)],rev,lane,kind})
  }
}
// The streets that src/traffic.ts knows by number, with those that lead there.
const known=[23168082,1426682763,1426682762,1426682765,1426682761,23078542,721794451,676055081,1157414120,768501209,676885138,1149953247,
  150899570,473409310,1268420080,1268420081,1290437974,834023363,1268420086,1268420083,23786175]
for(const id of known){const r=roads.byId.get(id);if(r?.segments.length)add(r,[CAR,BUS])}
const middle=(r:Road)=>r.segments[r.segments.length>>1]
const near=(r:Road,x:number,z:number,d:number)=>!!r.segments.length&&Math.hypot(middle(r).a.x-x,middle(r).a.z-z)<d
// The ring of Slavija and the one of Trg republike.
for(const r of roads.roads)if(r.bits&8&&(near(r,499,836,60)||near(r,30,-330,260)))add(r,near(r,499,836,60)?[VAN]:[CAR,BUS,SCOOTER])
const named=(pattern:RegExp,most:number,kinds:number[])=>{
  const all=roads.roads.filter(r=>r.idx>=4&&pattern.test(r.name)&&near(r,0,0,1800))
  const step=Math.max(1,Math.floor(all.length/most))
  for(let i=0;i<all.length&&i<most*step;i+=step)add(all[i],kinds)
}
named(/Terazij|Теразиј/i,5,[VAN,SCOOTER])
named(/Brankov|Бранков/i,7,[CAR,SCOOTER])
named(/Bulevar kralja Aleksandra|Булевар краља Александра/i,6,[CAR,BICYCLE])
// Halves of a street that run together, side streets with everything, and fast roads.
const byId=[...new Set(asides.map(a=>(a as number[])[0]))].map(id=>roads.byId.get(id)!).filter(r=>near(r,300,300,3500))
for(let i=0;i<byId.length;i+=Math.max(1,Math.floor(byId.length/22)))add(byId[i],i%2?[CAR]:[SCOOTER])
const side=roads.roads.filter(r=>r.idx>=2&&r.idx<=5&&near(r,300,0,1700)&&r.length>30)
for(let i=0;i<side.length;i+=Math.max(1,Math.floor(side.length/36)))add(side[i],[[CAR],[BICYCLE],[VAN],[SCOOTER]][i%4])
const wide=roads.roads.filter(r=>r.idx>=6&&near(r,0,0,6000)&&r.length>90&&r.forward>1&&!(r.bits&8))
for(let i=0;i<wide.length;i+=Math.max(1,Math.floor(wide.length/28)))add(wide[i],[CAR])

/** Seconds between two frames, again and again. */
const frames=[.05,.04,.061,.05,.033]
const TICKS=900,ROW=30
const aims=[6,18,-3,41,9.5]
const count={lanes:0,tried:0,room:0,asked:0,rejoined:0,bumped:0,waited:0,ended:0,metres:0,streets:new Set<number>(),pairs:new Set<string>()}
const out=starts.map(({seg,rev,lane,kind},k)=>{
  const t=n7(.1+.8*pick()),seed=1000+k*37,bus=kind===BUS
  const pace=n7(.72+pick()*.4),bold=k%3===1,rushUntil=k%4===2?30:0
  let route=new Course(roads,seg,t,rev,lane,random(seed),bus,kind)
  const car={id:k,type:kind,color:'',x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,speed:4,braking:false,vx:0,vz:0,omega:0,stuck:0,route,crashed:false,pace,target:0,parked:false,
    driver:{rushUntil,bold}} as unknown as Agent
  // Way, direction, lane, signal and knees of the first streets it picked.
  const line=route.line.map(p=>[p.path.seg.road.id,+p.path.rev,p.lane,p.stop,p.knees?.length??0,...[p.x,p.z,p.y,p.d,p.clearance,p.sharpness].map(n7)])
  const rows:number[][]=[],events:number[][]=[]
  let clock=(k*7.3)%32
  route.place(car,0)
  for(let i=0;i<TICKS;i++){
    const dt=frames[i%frames.length]
    clock+=dt
    if(i%70===40){
      const way=(i+k)%2?1:-1,next=route.changeLane(way,car.speed,k*2119+i,i%3===0)
      count.tried++
      if(next){route=next;count.lanes++}
      events.push([i,1,+!!next,n7(route.s)])
    }
    if(i%90===65){
      let asked=0
      const made=route.keepRight(kind,car.speed,(p,h,d)=>{asked++;return k%5>0||d<20||p.x*1000%7<3})
      count.asked++;if(made)count.room++
      events.push([i,2,+made,asked])
    }
    if(i%50===5){
      // Wait at the next signal whatever it shows, start early, or neither.
      const q=route.line.slice(route.current+1).find(q=>q.stop&1),mode=(i/5+k|0)%3
      route.blocked=mode===1?q:undefined;route.early=mode===2?q:undefined
      if(q&&mode)count.waited++
    }
    if(i%210===150){
      const f=(k%7)/4-.75
      car.x+=f;car.z-=f*.6;car.heading+=f*.24
      const back=route.rejoin(car)
      count.bumped++;if(back)count.rejoined++
      events.push([i,3,+back,n7(route.s)])
    }
    const wanted=route.speed(clock,car)
    car.speed=Math.max(0,car.speed+Math.max(-6*dt,Math.min(2.4*dt,wanted-car.speed)))
    route.place(car,dt)
    count.metres+=car.speed*dt
    if((i+1)%ROW===0||route.remaining<4){
      const j=rows.length,p=route.target(aims[j%aims.length]),q=route.line[route.current+1]
      count.streets.add(q.path.seg.road.id)
      count.pairs.add(route.line[route.current].path.seg.road.id+'>'+q.path.seg.road.id)
      rows.push([i,q.path.seg.road.id,+q.path.rev,q.lane,route.current,route.line.length,+p.elevated,
        ...[car.x,car.y,car.z,car.heading,car.pitch,car.roll,car.spin,car.speed,wanted,route.s,p.x,p.y,p.z].map(n7)])
    }
    if(route.remaining<4){count.ended++;break}
  }
  return {start:[seg.road.id,seg.road.segments.indexOf(seg),+rev,lane,kind,seed],t,pace,bold,rush:rushUntil,line,rows,events}
})
// Streets that one side has to itself at a time: where either way ends, what
// leads on from there, and how far off to wait at each entrance.
const way=(f:Flow)=>[f.end.seg.road.id,f.end.seg.road.segments.indexOf(f.end.seg),+f.end.rev]
const narrow=roads.roads.filter(r=>r.segments.length&&flow(r,false)).map(r=>[r.id,...[false,true].map(rev=>{const f=flow(r,rev)!;return [way(f),exits(f).map(way)]})])
const gaps:number[][]=[]
for(const r of roads.roads)if(r.one&&r.segments.length){const g=stopGap({seg:r.segments.at(-1)!,rev:false});if(g!==6)gaps.push([r.id,n7(g)])}
// Every bus along its whole line, with its stops and the wires over it.
const lines=new Map<number,{steps:any[]}>()
let begins=0
for(const list of busNetwork(roads).values())for(const s of list){lines.set(s.board,s);begins++}
const buses=[...lines].sort((a,b)=>a[0]-b[0]).map(([board,{steps}])=>{
  const {seg,rev}=steps[0],trip=new BusTrip({board,steps,index:0})
  const route=new Course(roads,seg,rev?1:0,rev,0,()=>{throw Error('a turn of its own')},true,BUS,undefined,trip)
  const car={id:board,type:BUS,color:'',x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,speed:0,braking:false,vx:0,vz:0,omega:0,stuck:0,route,crashed:false,pace:1,target:0,parked:false} as unknown as Agent
  const rows:number[][]=[]
  route.place(car,0)
  let clock=0,i=0
  for(;route.remaining>=1;i++){
    clock+=.05
    trip.update(clock,route.s,car.speed)
    const wanted=route.speed(clock,car)
    car.speed=Math.max(0,car.speed+Math.max(-.2425,Math.min(.0665,wanted-car.speed)))
    route.place(car,.05)
    if(i%157===0)rows.push([i,+trip.stopping,...[car.x,car.y,car.z,car.heading,car.speed,route.s,...(car as any).contacts?.flat()??[]].map(n7)])
  }
  return {board,steps:steps.length,ticks:i,rows}
})
const file=process.argv[2]??fileURLToPath(new URL('./course.json.gz',import.meta.url))
const bytes=gzipSync(JSON.stringify({frames,ticks:TICKS,row:ROW,aims,asides,stops,courses:out,narrow,gaps,buses,begins}),{level:9})
writeFileSync(file,bytes)
const {streets,pairs,...rest}=count
console.log(`${out.length} courses, ${out.reduce((n,c)=>n+c.rows.length,0)} rows on ${streets.size} ways, ${asides.length} lanes that move over, ${stops.length} stop lines, ${(bytes.length/1e6).toFixed(2)} MB`)
console.log(`${narrow.length} narrow streets, ${gaps.length} forks before them, ${buses.length} bus lines, ${begins} places to begin, ${buses.reduce((n,b)=>n+b.rows.length,0)} rows`)
console.log(rest,Object.fromEntries([CAR,VAN,BUS,BICYCLE,SCOOTER].map(k=>[k,out.filter(c=>c.start[4]===k).length])))
console.log('of the junctions with rules of their own:',['23168082>1426682763','1426682762>1426682765','1426682761>23078542','676055081>1157414120','768501209>676885138','1426682763>721794451'].map(p=>p+(pairs.has(p)?' yes':' no')).join(', '))
console.log('known by number:',known.map(id=>id+(streets.has(id)?'':roads.byId.has(id)?' not driven':' not on the map')).join(', '))
console.log('detours:',[590881012,1010492017,1010492018].map(id=>[id,roads.byId.get(id)?.idx,streets.has(id)]))
