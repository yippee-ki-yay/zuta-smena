// Lets the real People of the web game walk about the baked part of the city
// while a taxi, some cars and couriers go past, and writes down where everybody
// was twice a second. tests/people.rs repeats it on the Rust port.
//   node --import tsx native/sim/golden/people.mts [output file]
// from the root of the repository, after bake.mts and bake-walks.mts.
// It also writes gardens.json and streets.json for src/people.
import '../../tools/browser.mts'
import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'

// tsx looks for typed arrays on `self` when it reads a large file.
Object.setPrototypeOf((globalThis as any).self,globalThis)
const {Buckets,clamp,delta,Heights,laneOffset,onSeg,random,Roads,tileAt}=await import('../../../src/geo.ts')
const {decodeHeightfield}=await import('../../../src/heightfield.ts')
const {grid}=await import('../../../src/area.ts')
const {routeBetween}=await import('../../../src/navigation.ts')
const {Potholes}=await import('../../../src/potholes.ts')
const {TramNetwork}=await import('../../../src/trams/network.ts')
const {shiftStart}=await import('../../../src/taxi/dispatch.ts')
const {fleetDimensions}=await import('../../../src/fleet.ts')
const {BICYCLE,SCOOTER,courier}=await import('../../../src/traffic/kinds.ts')
const {topple,tumble}=await import('../../../src/traffic/tumble.ts')
const {Ensemble}=await import('../../../src/people/ensemble.ts')
const {People}=await import('../../../src/people.ts')
const {cab}=await import('../../../src/cars/shape.ts')
const {customGarden}=await import('../../../src/landmarks/streets.ts')
const {plazaBeds}=await import('../../../src/gardens.ts')
const {underDeck}=await import('../../../src/motorway/crossings.ts')
const {streets}=await import('../../../src/city-trees/streets.ts')
const {waterfrontBoxes,waterfrontTrees}=await import('../../../src/landmarks/waterfront.sites.ts')
const {banovoBoxes}=await import('../../../src/landmarks/banovo.sites.ts')
const {kaplariTrees}=await import('../../../src/landmarks/kaplari.sites.ts')
// Its own copy: it remembers what it has drawn for a street, and by whom it was asked first.
const {footway}=await import('../../../src/city-trees/rows.ts'+'?sampled')

const here=(file:string)=>fileURLToPath(new URL(file,import.meta.url))
writeFileSync(here('../src/people/gardens.json'),JSON.stringify({
  waterfront:[...waterfrontBoxes.map((b:number[])=>b.slice(0,5)),...waterfrontTrees.map(([x,z]:number[])=>[x,z,0,3.6,3.6])],
  banovo:banovoBoxes.map((b:number[])=>b.slice(0,5)),kaplari:kaplariTrees.map((t:number[])=>t.slice(0,3))
}))
writeFileSync(here('../src/people/streets.json'),JSON.stringify(Object.fromEntries(Object.entries(streets).map(([name,rows]:any)=>
  [name,rows.map(({side,facing,at,grass,off,median,behind}:any)=>({side,facing,at,grass,off,median,behind}))]))))

const gz=(file:string)=>gunzipSync(readFileSync('public/'+file)),raw=(name:string)=>JSON.parse(gz(name+'.bg').toString())
const cells=((grid.east-grid.west)/16+1)*((grid.south-grid.north)/16+1)
const roads=new Roads(new Heights(decodeHeightfield(new Uint8Array(gz('map/terrain.bin')),cells),raw('map/levels')),raw('map/roads'),raw('map/outline'),raw('map/turns'))
const trams=new TramNetwork(roads,raw('trams/network'))
roads.railAt=(x:number,z:number,r:number,y:number)=>trams.near(x,z,r,y)
roads.potholes=new Potholes(roads)
const round=(k:number)=>(v:number)=>Math.round(v*k)/k,n5=round(1e5),n7=round(1e7)

// ---- Gardens and footways, at some places all over the map ----
const rng=random(19480),spots:number[][]=[]
const beds=(x:number,z:number)=>+customGarden(x,z)+2*+plazaBeds(x,z)+4*+underDeck(x,z)
const bed:number[][]=[]
for(let x=grid.west;x<grid.east;x+=5)for(let z=grid.north;z<grid.south;z+=5)if(beds(x,z))bed.push([x,z])
const lists=[1,2,4].map(k=>bed.filter(([x,z])=>beds(x,z)&k))
for(let i=0;i<9000;i++){
  // Around the beds, where a wrong edge shows.
  const list=lists[i%3],[u,v]=list[Math.floor(rng()*list.length)],x=Math.round(100*(u+16*(rng()-.5))),z=Math.round(100*(v+16*(rng()-.5)))
  spots.push([x,z,beds(x/100,z/100)])
}
console.log(bed.length,'places in beds,',spots.filter(s=>s[2]).length,'of',spots.length,'asked,',[1,2,4].map(k=>spots.filter(s=>s[2]&k).length))
const sides:number[][]=[],all=roads.roads.flatMap((r:any)=>r.segments)
for(let i=0;i<9000;i++){
  const s=all[Math.floor(rng()*all.length)],side=i%2?1:-1
  if(s.elevated||s.road.idx<1||s.road.idx>9)continue
  sides.push([s.road.id,s.road.segments.indexOf(s),side,...footway(roads,s,side)])
}
console.log(sides.length,'footways,',new Set(sides.map(s=>s.slice(3).join())).size,'kinds')

// ---- The city, from the baked tiles ----
const folder=here('../../baked/tiles/'),tiles=new Map<string,any>()
// Sorted, so that the port can go through them in the same order.
for(const file of readdirSync(folder).filter(f=>f.endsWith('.walks.json')).sort()){
  const key=file.slice(0,-'.walks.json'.length),[tx,tz]=key.split('_').map(Number),ox=tx*512,oz=tz*512
  const samples=readFileSync(folder+key+'.surface.bin'),walls=new Buckets<any>(28)
  for(const w of JSON.parse(readFileSync(folder+key+'.walls.json','utf8'))){
    if(w.kind==='wall')walls.insert(w,w.x1,w.z1,w.x2,w.z2,1)
    else walls.insert(w,w.x,w.z,w.x,w.z,w.kind==='box'?Math.max(w.width,w.length):Math.max(w.radius,1))
  }
  tiles.set(tileAt(ox+1,oz+1),{ox,oz,walls,markets:[],props:{walks:JSON.parse(readFileSync(folder+file,'utf8'))},
    sample:(x:number,z:number)=>samples[Math.floor(z-oz)*512+Math.floor(x-ox)]})
}
const city:any={roads,tiles,obstacles(x:number,z:number,r:number){
  const out:any[]=[]
  for(const b of tiles.values()){
    if(Math.abs(x-b.ox-256)>r+425||Math.abs(z-b.oz-256)>r+425)continue
    out.push(...b.walls.within(x,z,r))
  }
  return out
}}
roads.cover=(x:number,z:number)=>{
  const p=tiles.get(tileAt(x,z))?.sample(x,z)
  return p===undefined?undefined:p===3?'water':p===2||p===5?'grass':'paving'
}

// ---- Scenes ----
interface Scene {
  name:string;from:{x:number;z:number;h:number};to:{x:number;z:number};frames:number[]
  /** Metres a second of the taxi, and seconds that it waits first. */
  pace:number;wait:number
  /** It leaves the street and goes for whoever is near. */
  hunt?:boolean
  /** Seconds at which a courier is knocked over. */
  topples?:number[]
  pickup?:[number,number]
  /** Share of the usual crowd. */
  density?:number
  /** A larger taxi than the Yugo: wider, longer, ahead, behind, taller. */
  larger?:number[]
}
const scenes:Scene[]=[
  {name:'the opening',from:shiftStart,to:{x:330,z:-320},frames:[1/30],pace:6,wait:14,pickup:[3,24]},
  {name:'Terazije',from:{x:128,z:-215,h:0},to:{x:-150,z:-480},frames:[.0167,.0201,.0411],pace:8.5,wait:0,topples:[12]},
  {name:'on the pavement',from:{x:20,z:-420,h:2.5},to:{x:330,z:-320},frames:[1/30,1/50],pace:7.5,wait:1,hunt:true,topples:[6,17]},
  // The first segment that asks decides for some streets, so new scenes go last.
  {name:'a van in a big crowd',from:shiftStart,to:{x:430,z:560},frames:[1/30],pace:5,wait:0,topples:[9],density:1.5,larger:[.32,.9,.4,.5,.5]}
]
/** A street to drive along: points every half metre, with the way they face. */
function lane(from:any,to:any){
  const route:any=routeBetween(roads,from,{...to,title:'',detail:''}),line:number[][]=[]
  if(!route)throw new Error('no route')
  for(const {seg,rev,start:a,distance} of route.legs){
    const at=((a.x-seg.a.x)*seg.dx+(a.z-seg.a.z)*seg.dz)/seg.length
    for(let u=0;u<distance;u+=.5){
      const p=onSeg(seg,clamp(at+(rev?-u:u)/seg.length),laneOffset(seg.road,rev)*(rev?-1:1))
      line.push([p.x,p.z])
    }
  }
  return (d:number)=>{
    const f=clamp(d*2,0,line.length-4),i=Math.floor(f),[a,b]=line[i],[c,e]=line[i+1],[u,v]=line[i+3]
    return {x:n5(a+(c-a)*(f-i)),z:n5(b+(e-b)*(f-i)),heading:n5(Math.atan2(u-a,b-v))}
  }
}
const holds=['','call','text','photo','talk','cross','pocket','strap','coffee','bag']
const hold=(h:any)=>holds.indexOf(h?.hold??h?.kind??'')
let shown:any[]=[],couriers:any[]=[]
Ensemble.prototype.draw=function(people:any,_c:any,_e:any,_r:any,deliveries:any=[]){shown=people;couriers=deliveries} as any
const people:any=new People(city),out=[]
for(const c of scenes){
  const start=roads.place(c.from.x,c.from.z,c.from.h) as any,way=lane(start,c.to)
  const s:any={x:0,y:0,z:0,heading:0,vx:0,vz:0,speed:0}
  const put=(x:number,z:number,heading:number,speed:number)=>{
    s.x=n5(x);s.z=n5(z);s.y=n5(roads.ground(s.x,s.z,roads.land.at(s.x,s.z)).y);s.heading=n5(heading);s.speed=speed
    s.vx=n5(speed*Math.sin(s.heading));s.vz=n5(-speed*Math.cos(s.heading))
  }
  const first=way(0)
  put(first.x,first.z,first.heading,0)
  // Cars before and behind the taxi, among them couriers.
  const kinds=[0,BICYCLE,4,SCOOTER,2,BICYCLE,6,SCOOTER]
  const cars:any[]=kinds.map((type,i)=>({id:i+1,type,x:0,y:0,z:0,heading:0,pitch:0,roll:0,color:'',braking:false,speed:0,spin:0,vx:0,vz:0,omega:0,stuck:0,target:0,route:null}))
  const along=kinds.map((_,i)=>i<5?12+17*i:7*(i-4))
  const drive=(clock:number,dt:number)=>cars.forEach((a,i)=>{
    if(a.fall)return
    // Now and then they stop, on a crossing or anywhere.
    const go=Math.sin(clock*.31+i*1.7)>-.45
    const want=go?3.5+i*.8:0,was=a.speed
    a.speed=n5(a.speed+clamp(want-a.speed,-5*dt,2*dt));a.braking=a.speed<was
    along[i]+=a.speed*dt
    const p=way(along[i])
    a.x=p.x;a.z=p.z;a.heading=p.heading;a.y=n5(roads.land.at(p.x,p.z))
    a.roll=courier(a.type)?n5(.12*Math.sin(clock*1.3+i)):0
    a.vx=a.speed*Math.sin(a.heading);a.vz=-a.speed*Math.cos(a.heading)
    a.spin+=a.speed*dt/fleetDimensions[a.type].radius
  })
  const row=(a:any)=>[a.x,a.y,a.z,a.heading,a.speed,a.roll,+a.braking]
  const state=()=>[[s.x,s.y,s.z,s.heading,s.vx,s.vz],...cars.map(a=>a.fall?[]:row(a))]
  drive(0,0)
  const opening=state(),density=c.density??1
  people.density=density
  ;[cab.wider,cab.longer,cab.ahead,cab.behind,cab.taller]=c.larger??[0,0,0,0,0]
  people.reset(s,cars)
  const paths=people.routes.paths.map((p:any)=>[...[p.x,p.z,p.length,p.heading].map(n7),['footway','sidewalk','zebra'].indexOf(p.kind),p.signal===undefined?null:n7(p.signal)])
  const inputs:unknown[]=[],events:unknown[]=[],shots:unknown[]=[],fallen:number[][]=[]
  let clock=0,frame=0,driven=0,next=.5,cost=0,crossed=0,dodged=0,most=0
  const shot=()=>{
    const id=(a:any)=>Number(a.id.slice(7))
    shots.push([frame,shown.map((a:any)=>[id(a),...[a.x,a.y,a.z,a.heading,a.phase,a.pace,a.headTurn,a.alarm,a.lean,a.slope].map(n7),
      +!!a.crossing+2*+!!a.astray+4*+!!a.stop+8*+!!a.entry+16*+!!a.dodge+32*+!!a.fall,a.friend?id(a.friend):-1,
      ...[a.activity.speech,a.activity.sip,a.activity.nod,a.activity.right.weight,a.activity.left.weight].map(n7),
      a.appearance.seed,...a.fall?[a.fall.x,a.fall.y,a.fall.z,a.fall.pitch,a.fall.up].map(n7):[]]),
      couriers.map((a:any)=>{const r=a.delivery;return [a.x,a.y,a.z,a.heading,a.headTurn,r.pitch,r.roll,r.pedal,r.foot,r.cadence,r.glance].map(n7)}),
      cars.filter(a=>a.fall).map(a=>[a.id,...[a.x,a.y,a.z,a.heading,a.roll,a.vx,a.vz,a.spin].map(n7)])])
  }
  while(clock<40){
    const dt=c.frames[frame%c.frames.length]
    frame++;clock+=dt
    if(!c.hunt){
      const pace=clock<c.wait?0:c.pace
      driven+=pace*dt
      const p=way(driven);put(p.x,p.z,p.heading,pace)
    }else if(clock>c.wait){
      // Straight at the nearest one, with a break every ten seconds.
      const pace=clock%10>8?0:c.pace*(clock%20>10?.6:1)
      let to:any,best=60**2
      for(const a of shown){const d=(a.x-s.x)**2+(a.z-s.z)**2;if(!a.fall&&d<best&&d>9){best=d;to=a}}
      const turn=to?clamp(delta(s.heading,Math.atan2(to.x-s.x,s.z-to.z)),-1.7*dt,1.7*dt):0
      const heading=pace?s.heading+turn:s.heading
      put(s.x+pace*dt*Math.sin(heading),s.z-pace*dt*Math.cos(heading),heading,pace)
    }
    drive(clock,dt)
    // Where a machine was when it was knocked over in this frame.
    let struck:number[][]=[]
    for(const [k,t] of (c.topples??[]).entries())if(clock>=t&&clock-dt<t){
      const a=cars[k?3:1],vx=n5(6.5*Math.sin(s.heading+.4)),vz=n5(-6.5*Math.cos(s.heading+.4))
      struck=cars.map(b=>b===a?row(b):[])
      topple(a,vx,vz,.7)
      events.push([frame,'topple',a.id,vx,vz,.7])
    }
    // What the taxi hits, as Physics would tell it.
    const near:any[]=[],hits:any[]=[]
    people.colliders(s.x,s.z,6,near)
    if(s.speed>1)for(const w of near){
      const dx=w.x-s.x,dz=w.z-s.z,sn=Math.sin(s.heading),cs=Math.cos(s.heading),ahead=dx*sn-dz*cs,side=dx*cs+dz*sn
      if(Math.abs(ahead)<1.98&&Math.abs(side)<1.02){
        const e={id:w.id,speed:n5(s.speed),localX:n5(side),vx:n5(s.vx*1.1),vz:n5(s.vz*1.1)}
        hits.push(e);events.push([frame,'hit',Number(w.id.slice(7)),e.speed,e.localX,e.vx,e.vz])
      }
    }
    const horn=c.hunt?clock%10>8.4&&clock%10<8.9:clock>9&&clock<9.4||clock>26&&clock<26.3
    const flash=clock>18&&clock<18.2||clock>31&&clock<31.2
    const [from,to]=c.pickup??[1,0],pickup=clock>from&&clock<to
    inputs.push([+horn+2*+flash+4*+pickup,...state(),...struck])
    for(const a of cars)tumble(a,dt,roads,city,cars,s)
    const before=performance.now()
    people.impacts(hits)
    people.update(dt,s,cars,clock,horn,pickup?{x:s.x,z:s.z,heading:s.heading}:undefined,flash)
    cost+=performance.now()-before
    for(const f of people.fallen)fallen.push([frame,+f.female,f.seed])
    crossed+=+shown.some(a=>a.crossing);dodged+=+shown.some(a=>a.dodge);most=Math.max(most,shown.length)
    if(clock>=next){next+=.5;shot()}
  }
  console.log(`${c.name}: ${frame} frames, ${paths.length} paths, up to ${most} people, ${shots.length} shots, ${events.length} events, ${fallen.length} fallen, dodging in ${dodged} frames, crossing in ${crossed}, ${(cost/frame).toFixed(2)} ms a frame`)
  out.push({name:c.name,density,cab:c.larger,frames:c.frames,kinds,opening,paths,inputs,events,shots,fallen})
}
const file=process.argv[2]??here('./people.json.gz')
const text=gzipSync(JSON.stringify({spots,sides,scenes:out}),{level:9})
writeFileSync(file,text)
console.log(Math.round(text.length/1024),'KB')
