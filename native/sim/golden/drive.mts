// Drives the real Physics of the web game over its real streets, potholes and
// tram rails, and writes down the inputs and what the car did.
// tests/drive.rs repeats the inputs on the Rust port.
//   node --import tsx native/sim/golden/drive.mts [output file]
// from the root of the repository. No obstacles stand in the way.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {clamp,delta,dist,Heights,laneOffset,onSeg,Roads,type XZ} from '../../../src/geo'
import {decodeHeightfield} from '../../../src/heightfield'
import {grid} from '../../../src/area'
import {routeBetween} from '../../../src/navigation'
import {createPhysics,type DriveInput,type Setup} from '../../../src/physics'
import {stock} from '../../../src/physics/types'
import {chassisOf,shapeOf} from '../../../src/cars/shape'
import {Potholes} from '../../../src/potholes'
import {isInTunnel} from '../../../src/spans/profiles'
import {shiftStart} from '../../../src/taxi/dispatch'
import {TramNetwork} from '../../../src/trams/network'

const gz=(file:string)=>gunzipSync(readFileSync('public/'+file)),raw=(name:string)=>JSON.parse(gz(name+'.bg').toString())
const cells=((grid.east-grid.west)/16+1)*((grid.south-grid.north)/16+1)
const roads=new Roads(new Heights(decodeHeightfield(new Uint8Array(gz('map/terrain.bin')),cells),raw('map/levels')),raw('map/roads'),raw('map/outline'),raw('map/turns'))
const trams=new TramNetwork(roads,raw('trams/network'))
// In the order of main.ts: the holes keep clear of the rails.
roads.railAt=(x,z,r,y)=>trams.near(x,z,r,y)
roads.potholes=new Potholes(roads)

interface Drive {
  name:string
  /** Where it starts. With `lane`, in the nearest lane instead of at the very spot. */
  from:XZ&{h:number};lane?:boolean;to:XZ
  seconds:number;cruise:number
  /** Seconds between two frames, again and again. */
  frames:number[]
  wet?:number;car?:string;setup?:Partial<Setup>;keys?:boolean
  /** Metres to either side of the lane, to meet kerbs, rails and holes. */
  weave?:number
}
const drives:Drive[]=[
  {name:'Bulevar kralja Aleksandra',from:shiftStart,to:{x:330,z:-320},seconds:62,cruise:13.5,frames:[1/60]},
  {name:'Brankov most',from:{x:-600,z:-566,h:-1.5},lane:true,to:{x:-1900,z:-400},seconds:70,cruise:18.5,frames:[1/144],wet:.7,car:'octavia',setup:{gears:5,torque:1.35,grip:1.05,brakes:1.1}},
  {name:'Terazijski tunel and under Brankova',from:{x:215,z:-495,h:-1.5},lane:true,to:{x:-560,z:-566},seconds:90,cruise:14,frames:[.0167,.0201,.0083,.0411],keys:true},
  {name:'weaving over kerbs and rails',from:shiftStart,to:{x:330,z:-320},seconds:50,cruise:10,frames:[1/60],wet:.35,car:'rav4',setup:{gears:6,torque:1.75,rough:.6,wet:.7},weave:5}
]
/** Points every two metres along the lanes of the route. */
function lanes(start:{x:number;y:number;z:number;heading:number},d:Drive){
  const route=routeBetween(roads,start,{...d.to,title:'',detail:''})
  if(!route)throw new Error('No route for '+d.name)
  const line:XZ[]=[],streets=new Set<string>()
  let along=0
  for(const {seg,rev,start:a,distance} of route.legs){
    streets.add(seg.road.name+(seg.road.tunnel?' (tunnel)':seg.elevated?' (raised)':''))
    const at=((a.x-seg.a.x)*seg.dx+(a.z-seg.a.z)*seg.dz)/seg.length
    for(let u=0;u<distance;u+=2){
      const swing=d.weave?d.weave*Math.sin((along+u)/17):0
      line.push(onSeg(seg,clamp(at+(rev?-u:u)/seg.length),(laneOffset(seg.road,rev)+swing)*(rev?-1:1)))
    }
    along+=distance
  }
  return {line,streets:[...streets]}
}
const kinds=['road','paving','grass','water']
const short=(v:number)=>Math.round(v*1000)/1000
const out=[]
for(const d of drives){
  const {from}=d
  roads.wet=d.wet??0
  const spot=d.lane?roads.place(from.x,from.z,from.h)!:{x:from.x,z:from.z,heading:from.h,y:roads.ground(from.x,from.z,roads.land.at(from.x,from.z)).y}
  const {line,streets}=lanes(spot,d)
  const car=await createPhysics((x,z,y)=>(roads.potholes??roads).ground(x,z,y),()=>[]),s=car.state
  // As main.ts does: the first Yugo keeps the outline that Physics starts with.
  // Fitting chassisOf(yugo) instead leads up to a millimetre away.
  if(d.car)car.fit(chassisOf(shapeOf(d.car)))
  car.tune({...stock,...d.setup})
  car.reset(spot.x,spot.y,spot.z,spot.heading)
  const inputs:number[][]=[],rows:number[][]=[],hits:number[][]=[],jolts:number[][]=[],seen=new Map<string,number>()
  let next=0,frame=0,clock=0,tunnel=0,cost=0
  const row=()=>{
    const r=car.renderState
    rows.push([frame,s.x,s.y,s.z,s.heading,s.speed,s.gear,s.rpm,s.vy,s.steer,s.yawRate,s.brake,s.engineLoad,s.slip,s.roll,kinds.indexOf(s.surface),+s.grounded,
      ...s.travel,...s.wheelLoad,...s.wheelGrip,r.x,r.y,r.z,r.heading])
  }
  row()
  while(clock<d.seconds){
    // Aim at a point of the lane ahead, slower where the lane turns.
    while(next<line.length-1&&dist(line[next+1],s)<dist(line[next],s)+1)next++
    const ahead=line[Math.min(line.length-1,next+Math.round((4+.45*Math.abs(s.speed))/2))]
    const turn=delta(s.heading,Math.atan2(ahead.x-s.x,s.z-ahead.z)),reach=Math.max(3,dist(ahead,s))
    let pace=d.cruise
    for(let i=next+2;i<Math.min(line.length-2,next+22);i+=2){
      const a=line[i-2],b=line[i],c=line[i+2]
      const bend=Math.abs(delta(Math.atan2(b.x-a.x,a.z-b.z),Math.atan2(c.x-b.x,b.z-c.z)))/4
      pace=Math.min(pace,Math.sqrt((d.weave?5:2.6)/Math.max(bend,.004)+8*(i-next-2)))
    }
    if(next>line.length-12)pace=0
    let steer=clamp(Math.atan(2*2.15*Math.sin(turn)/reach)/(.5/(1+.012*s.speed*s.speed)),-1,1)
    let throttle=clamp((pace-s.speed)*.5),brake=clamp((s.speed-pace-.6)*.25)
    if(d.keys){steer=Math.abs(steer)<.12?0:Math.sign(steer);throttle=+(s.speed<pace-.5);brake=+(s.speed>pace+1.5)}
    steer=short(steer);throttle=short(throttle);brake=short(brake)
    const input:DriveInput={throttle,brake,steer,handbrake:false,brakeOnly:true,digitalSteer:!!d.keys,digitalPedals:!!d.keys}
    const dt=d.frames[frame%d.frames.length]
    const before=performance.now()
    car.step(dt,input)
    cost+=performance.now()-before
    frame++;clock+=dt
    inputs.push([throttle,brake,steer])
    for(const h of s.impacts)hits.push([frame,+!!h.wheel,h.x,h.y,h.z,h.speed,h.impulse,h.energy])
    if(s.pothole)jolts.push([frame,s.pothole.size,s.pothole.side])
    for(const k of s.wheelSurfaces)seen.set(k,(seen.get(k)??0)+1)
    if(isInTunnel(roads,s))tunnel+=dt
    if(frame%10===0)row()
  }
  const columns=[0,1,2].map(k=>inputs.map(i=>i[k]))
  let length=0
  for(let i=1;i<rows.length;i++)length+=Math.hypot(rows[i][1]-rows[i-1][1],rows[i][3]-rows[i-1][3])
  console.log(`${d.name}: ${clock.toFixed(1)} s, ${Math.round(length)} m, ends at ${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}, fastest ${(3.6*Math.max(...rows.map(r=>r[5]))).toFixed(0)} km/h, gears to ${Math.max(...rows.map(r=>r[6]))}, ${tunnel.toFixed(1)} s in a tunnel, ${jolts.length} potholes, ${hits.length} impacts, ${(cost/clock/.12).toFixed(1)} us a tick`)
  console.log('  ',streets.join(' > '),Object.fromEntries(seen))
  out.push({name:d.name,start:[spot.x,spot.y,spot.z,spot.heading],wet:roads.wet,car:d.car??null,setup:d.setup??{},keys:!!d.keys,frames:d.frames,inputs:columns,rows,hits,jolts})
}
const names=['frame','x','y','z','heading','speed','gear','rpm','vy','steer','yaw rate','brake','engine load','slip','roll','surface','grounded',
  ...['travel','load','grip'].flatMap(n=>[0,1,2,3].map(i=>n+' '+i)),'drawn x','drawn y','drawn z','drawn heading']
const file=process.argv[2]??fileURLToPath(new URL('./drive.json.gz',import.meta.url))
writeFileSync(file,gzipSync(JSON.stringify({names,drives:out}),{level:9}))
