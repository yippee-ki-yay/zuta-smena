// Runs the Traffic of the web game on the real map around a taxi on a script,
// and writes down every car twice a second. tests/traffic.rs repeats it on the
// Rust port. Trams are left out, as in the native game.
//   node --import tsx native/sim/golden/traffic.mts [output file] [--exact]
// from the root of the repository. The walls and the ground come from
// native/baked/tiles, so run native/tools/bake.mts first. --exact leaves the
// numbers unrounded, to see where two versions part.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {Buckets,Heights,random,Roads} from '../../../src/geo'
import {decodeHeightfield} from '../../../src/heightfield'
import {grid} from '../../../src/area'
import type {City} from '../../../src/city'
import type {Fleet} from '../../../src/fleet'
import {dorcolParking} from '../../../src/landmarks/dorcol.sites'
import {jgsParking} from '../../../src/landmarks/jgs.sites'
import {jgwParking} from '../../../src/landmarks/jgw.sites'
import {slavijaEastParking} from '../../../src/landmarks/slavija-east.sites'
import type {Collider,Impact,VehicleState} from '../../../src/physics'
import {Potholes} from '../../../src/potholes'
import {shiftStart} from '../../../src/taxi/dispatch'
import {stops} from '../../../src/taxi/stops'
import {Course,Traffic,type Agent} from '../../../src/traffic'
import {courier} from '../../../src/traffic/kinds'
import {TramNetwork} from '../../../src/trams/network'
import type {Pedestrian} from '../../../src/yielding'

const exact=process.argv.includes('--exact')
const gz=(file:string)=>gunzipSync(readFileSync('public/'+file)),raw=(name:string)=>JSON.parse(gz(name+'.bg').toString())
const cells=((grid.east-grid.west)/16+1)*((grid.south-grid.north)/16+1)
const roads=new Roads(new Heights(decodeHeightfield(new Uint8Array(gz('map/terrain.bin')),cells),raw('map/levels')),raw('map/roads'),raw('map/outline'),raw('map/turns'))
const trams=new TramNetwork(roads,raw('trams/network'))
roads.railAt=(x,z,r,y)=>trams.near(x,z,r,y)
roads.potholes=new Potholes(roads)
const round=(k:number)=>(v:number)=>Math.round(v*k)/k
/** What both versions are given, to a tenth of a millimetre. */
const n4=round(1e4),n3=round(1e3)
/** What they make of it. */
const out4=exact?(v:number)=>v:n4

// The city as it stands in the baked tiles.
type Row=(number|null)[]
interface Tile {ox:number;oz:number;samples:Uint8Array;walls:Buckets<Collider>;rows:Map<Collider,Row>;used:Set<Collider>}
const tiles=new Map<string,Tile>(),folder='native/baked/tiles/'
for(const file of readdirSync(folder).sort()){
  if(!file.endsWith('.walls.json'))continue
  const key=file.split('.')[0],[tx,tz]=key.split('_').map(Number),walls=new Buckets<Collider>(28),rows=new Map<Collider,Row>()
  for(const w of JSON.parse(readFileSync(folder+file,'utf8'))){
    for(const k in w)if(typeof w[k]==='number')w[k]=n3(w[k])
    // As in Block.addWall.
    if(w.kind==='wall')walls.insert(w,w.x1,w.z1,w.x2,w.z2,1)
    else walls.insert(w,w.x,w.z,w.x,w.z,w.kind==='box'?Math.max(w.width,w.length):Math.max(w.radius,1))
    rows.set(w,w.kind==='wall'?[0,w.y,w.height,w.x1,w.z1,w.x2,w.z2,w.thickness??null]:w.kind==='pole'?[1,w.y,w.height,w.x,w.z,w.radius]:[2,w.y,w.height,w.x,w.z,w.width,w.length,w.heading])
  }
  tiles.set(key,{ox:tx*512,oz:tz*512,samples:new Uint8Array(readFileSync(folder+key+'.surface.bin')),walls,rows,used:new Set()})
}
let bare=false
const city={
  cover(x:number,z:number){
    if(bare)return 'paving'
    const t=tiles.get(Math.floor(x/512)+'_'+Math.floor(z/512))
    if(!t)return
    const p=t.samples[Math.floor(z-t.oz)*512+Math.floor(x-t.ox)]
    return p===3?'water':p===2||p===5?'grass':'paving'
  },
  obstacles(x:number,z:number,r:number){
    const out:Collider[]=[]
    if(bare)return out
    for(const t of tiles.values())if(Math.abs(x-t.ox-256)<=r+425&&Math.abs(z-t.oz-256)<=r+425)for(const w of t.walls.within(x,z,r)){out.push(w);t.used.add(w)}
    return out
  }
} as unknown as City
roads.cover=city.cover

interface Scene {
  name:string;x:number;z:number;h:number
  /** At the very spot instead of in the nearest lane. */
  exactly?:boolean
  seconds:number;frames:number[];density?:number
  /** Metres a second at most. None for a taxi that stands. */
  cruise?:number
  /** From, to: the horn is held, the lights flashed, the game holds the taxi, the blue lamp turns. */
  horn?:number[][];flash?:number[][];waiting?:number[][];beacon?:number[][]
  /** From, to and radians: the taxi stops across the lane. */
  across?:number[][]
  /** Seconds and who gets hit, how hard. */
  hits?:[number,'car'|'courier'|'parked',number][]
  people?:number
  /** Honk and flash in turn at whoever drives in front. */
  pester?:boolean
  /** Every so often the taxi turns up in front of another car and gets in its way. */
  nuisance?:boolean
  /** The taxi goes round and round Slavija. */
  ring?:boolean
  /** Somebody gets hit all the time. The taxi trails couriers with its lights and runs over whoever lies there. */
  brawl?:boolean
  /** Seconds after which rounding has parted the two versions, if that is before `most`. */
  until?:number
  /** Paving everywhere and no walls, for places that are not baked. */
  bare?:boolean
}
/** Metres in front of the car, m/s, seconds, and whether it comes the wrong way. */
const tricks:[number,number,number,boolean][]=[[9,3.6,2.5,false],[26,7,3,true],[5.6,0,17,false],[6,1.2,12,false],[8.5,4,2.5,false],[17,5,2,true],[11,3.7,2.5,false]]
const uneven=[.05,.04,.061,.05,.033]
/** By then rounding has parted the two versions anyway. */
const most=exact?Infinity:40
const scenes:Scene[]=[
  {name:'the opening place',x:shiftStart.x,z:shiftStart.z,h:shiftStart.h,exactly:true,seconds:60,frames:[.0167,.0166],waiting:[[0,22]]},
  {name:'Slavija',x:560,z:775,h:-2.3,seconds:70,frames:uneven,cruise:9,horn:[[20,20.4],[31,31.3]],flash:[[44,44.3]]},
  {name:'Terazije',x:60,z:-250,h:-.6,seconds:70,frames:uneven,cruise:11,flash:[[12,12.3],[40,40.3]]},
  {name:'Trg republike',x:90,z:-640,h:-.9,seconds:60,frames:uneven,cruise:7,density:1.6,beacon:[[10,50]],until:33},
  {name:'a side street',x:1010,z:520,h:.4,seconds:60,frames:uneven,cruise:6,hits:[[25,'parked',5]]},
  {name:'people and bumps',x:700,z:330,h:.7,seconds:80,frames:uneven,cruise:10,people:9,
    horn:[[6,6.3],[14,14.5],[52,53]],flash:[[20,20.2],[60,60.3]],across:[[26,38,1.1]],
    hits:[[9,'courier',1.2],[17,'car',2],[23,'courier',1.5],[24,'courier',1.4],[41,'car',9],[43,'courier',7],[47,'car',2.5],[52,'courier',1.3],[58,'courier',5],[63,'car',6]]},
  {name:'pestered on the boulevard',x:900,z:300,h:2,seconds:75,frames:uneven,cruise:12,pester:true},
  {name:'pestered on Brankova',x:-330,z:-480,h:-1.4,seconds:60,frames:uneven,cruise:15,pester:true},
  {name:'a nuisance',x:shiftStart.x,z:shiftStart.z,h:shiftStart.h,seconds:120,frames:uneven,cruise:8,nuisance:true},
  {name:'round Slavija',x:528.7,z:835.6,h:0,seconds:60,frames:uneven,ring:true},
  {name:'a brawl',x:700,z:330,h:.7,seconds:110,frames:uneven,brawl:true},
  {name:'the motorway',x:-785,z:994,h:0,seconds:15,frames:uneven,cruise:22,bare:true},
  {name:'behind the Skupština',x:415,z:-122,h:.5,seconds:15,frames:uneven,cruise:8},
  {name:'the station of Novi Beograd',x:-3300,z:700,h:0,seconds:12,frames:uneven,cruise:9,bare:true},
  {name:'the market of Blok 44',x:-5325,z:700,h:0,seconds:12,frames:uneven,cruise:9,bare:true,density:.5},
  {name:'the pool at Dorćol',x:-450,z:-2160,h:0,seconds:12,frames:uneven,cruise:9,bare:true}
]
const during=(list:number[][]|undefined,t:number)=>!!list?.some(([a,b])=>t>=a&&t<b)
const near:{x:number;z:number}[]=[]
const kinds=['tap','double','long'],answers=['left','right','go','retort']
const out=scenes.map((d,k)=>{
  bare=!!d.bare
  const s={x:n4(d.x),y:0,z:n4(d.z),heading:d.h,vx:0,vz:0,speed:0} as unknown as VehicleState
  // The script steers with a route of its own, which the port does not see.
  const spot=roads.snap(d.x,d.z,130,undefined,true)!,rev=!spot.seg.road.one&&Math.cos(spot.angle-d.h)<0
  const own={type:0,x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,speed:0,vx:0,vz:0} as unknown as Agent
  const way=new Course(roads,spot.seg,spot.t,rev,0,random(k+5),false,0)
  way.place(own,0)
  const put=(p:{x:number;y:number;z:number;heading:number},speed:number)=>{
    s.x=n4(p.x);s.y=n4(p.y);s.z=n4(p.z);s.heading=n4(p.heading);s.speed=n4(speed)
    s.vx=n4(speed*Math.sin(s.heading));s.vz=n4(-speed*Math.cos(s.heading))
  }
  if(d.exactly)put({x:d.x,y:roads.land.at(d.x,d.z),z:d.z,heading:d.h},0)
  else put(own,0)
  const crowd:number[][]=[]
  if(d.people){
    const nodes=roads.controls.filter(n=>n.links.length>2&&Math.hypot(n.x-s.x,n.z-s.z)<170).sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z))
    for(let i=0;i<d.people;i++){
      const n=nodes[i%nodes.length],q=n.links[i%n.links.length],away=q.a===n?7:-7
      const x=n.x+q.dx*away,z=n.z+q.dz*away,wide=q.road.width/2+3,side=i%2?1:-1
      const ax=x-q.dz*wide*side,az=z+q.dx*wide*side,bx=x+q.dz*wide*side,bz=z-q.dx*wide*side,rate=1.35/(2*wide)
      crowd.push([ax,roads.land.at(x,z),az,bx,bz,Math.atan2(bx-ax,az-bz),1.35,rate,(i*.37)%1].map(n4))
    }
  }
  const people=crowd.map(():Pedestrian=>({x:0,y:0,z:0,heading:0,pace:0,crossing:true}))
  const walk=(t:number)=>crowd.forEach(([ax,y,az,bx,bz,heading,pace,rate,phase],i)=>{
    const u=(t*rate+phase)%1
    Object.assign(people[i],{x:ax+(bx-ax)*u,y,z:az+(bz-az)*u,heading,pace})
  })
  /** Someone lies in the road ahead of the taxi for a while. */
  const lying:number[][]=[]
  const traffic=new Traffic(roads,{update(){}} as unknown as Fleet,city)
  traffic.density=d.density??1
  const start=[s.x,s.y,s.z,s.heading,s.vx,s.vz,s.speed]
  walk(0)
  traffic.reset(s)
  const taxi:number[][]=[],rows:unknown[]=[],said:number[][]=[],horns:number[][]=[],hits:number[][]=[],asks:number[][]=[]
  const known=new Map<number,Agent>(),hitting=[...d.hits??[]],count={bumped:0,fallen:0,merged:0,most:0,parked:0}
  const mean=d.frames.reduce((a,b)=>a+b)/d.frames.length
  const row=(frame:number)=>{
    if(frame*mean>(exact?most:Math.min(most,d.until??most)))return
    const born=traffic.cars.filter(a=>!known.has(a.id)),now=new Set(traffic.cars.map(a=>a.id)),gone=[...known.keys()].filter(id=>!now.has(id))
    for(const id of gone)known.delete(id)
    for(const a of born)known.set(a.id,a)
    const box:Collider[]=[]
    traffic.colliders(s.x,s.z,30,box)
    const moving=traffic.cars.filter(a=>!a.parked||a.crashed)
    count.fallen=Math.max(count.fallen,moving.filter(a=>a.fall).length);count.merged+=moving.filter(a=>a.route?.merge).length
    count.most=Math.max(count.most,moving.length);count.parked=Math.max(count.parked,traffic.cars.length-moving.length)
    rows.push([frame,traffic.cars.length,box.length,
      born.map(a=>[a.id,a.type,parseInt(a.color.slice(1),16),...[a.pace,a.x,a.y,a.z,a.heading,a.pitch,a.roll].map(out4)]),gone,
      moving.map(a=>[a.id,+a.braking|(+a.parked)<<1|(+!!a.fall)<<2|(+!!a.blinking)<<3|(+!!a.warning)<<4|(a.indicator??0)+1<<5|(+a.crashed)<<7|(+!!a.route)<<8,
        ...[a.x,a.y,a.z,a.heading,a.pitch,a.roll,a.speed,...a.fall?[a.fall.rider.x,a.fall.rider.y,a.fall.rider.z]:[]].map(out4)])])
  }
  row(0)
  let clock=0,frame=0,turn=0,asked=2,trick=0,until=5,playing=0
  const pressed={horn:0,flash:0},luck=random(k*99+1)
  while(clock<d.seconds){
    const dt=d.frames[frame++%d.frames.length]
    clock+=dt
    // Go at the pace of the street and of whoever is in front.
    const cross=d.across?.find(([a,b])=>clock>=a&&clock<b)
    if(d.cruise&&clock>=playing){
      let want=cross||during(d.waiting,clock)?0:Math.min(d.cruise,way.speed(traffic.clock,{...own,pace:1} as Agent))
      const sn=Math.sin(own.heading),cs=Math.cos(own.heading)
      for(const b of traffic.cars){
        const x=b.x-own.x,z=b.z-own.z,along=x*sn-z*cs
        if(along>0&&along<30&&Math.abs(x*cs+z*sn)<2)want=Math.min(want,Math.max(0,along-6.5)*.6)
      }
      own.speed=Math.max(0,own.speed+Math.max(-7*dt,Math.min(3*dt,want-own.speed)))
      way.place(own,dt)
      turn+=Math.max(-1.5*dt,Math.min(1.5*dt,(cross?.[2]??0)-turn))
      put({...own,heading:own.heading+turn},own.speed)
    }
    if(d.nuisance&&clock>until){
      const [ahead,speed,time,wrong]=tricks[trick%tricks.length]
      // Someone on a straight, quick enough to mind.
      const a=traffic.cars.find(a=>a.driver&&a.route&&!a.route.merge&&a.speed>(speed?7:4)&&a.route.line[a.route.current+1].d-a.route.s>14&&
        !traffic.cars.some(b=>b!==a&&Math.hypot(b.x-a.x-Math.sin(a.heading)*ahead,b.z-a.z+Math.cos(a.heading)*ahead)<7))
      if(a){
        const h=a.heading
        put({x:a.x+Math.sin(h)*ahead,y:a.y,z:a.z-Math.cos(h)*ahead,heading:wrong?h+Math.PI:h},speed)
        trick++;until=clock+time+3;playing=clock+time
      }
    }else if(clock<playing)put({x:s.x+s.vx*dt,y:s.y,z:s.z+s.vz*dt,heading:s.heading},s.speed)
    if(d.ring){
      // Against the clock, as everybody.
      const u=-clock*4.5/30
      put({x:498.74+30*Math.cos(u),y:roads.land.at(498.74+30*Math.cos(u),835.63+30*Math.sin(u)),z:835.63+30*Math.sin(u),heading:u},clock%20>15?0:4.5)
    }
    if(d.brawl){
      const down=traffic.cars.find(a=>a.fall&&Math.hypot(a.fall.rider.x-s.x,a.fall.rider.z-s.z)<60)
      if(down&&Math.floor(clock/6)%3){
        const to=Math.floor(clock/6)%3===1?down:down.fall!.rider,far=Math.hypot(to.x-s.x,to.z-s.z),go=far>.5?5.5:0
        const h=far>.5?Math.atan2(to.x-s.x,s.z-to.z):s.heading
        put({x:s.x+go*dt*Math.sin(h),y:down.y,z:s.z-go*dt*Math.cos(h),heading:h},go)
      }else{
        const a=traffic.cars.find(a=>courier(a.type)&&a.route&&!a.fall&&a.speed>3)
        if(a){
          put({x:a.x-9*Math.sin(a.heading),y:a.y,z:a.z+9*Math.cos(a.heading),heading:a.heading},a.speed)
          if(clock>asked){pressed.flash=clock+.2;asked=clock+2.5}
        }
      }
    }
    if(d.pester&&clock>asked){
      const sn=Math.sin(s.heading),cs=Math.cos(s.heading)
      if(traffic.cars.some(b=>{const x=b.x-s.x,z=b.z-s.z,along=x*sn-z*cs;return b.route&&along>1&&along<30&&Math.abs(x*cs+z*sn)<1.8})){
        pressed[Math.round(asked)%2?'horn':'flash']=clock+.25
        asked=clock+3+(asked*7%1)
      }
    }
    taxi.push([s.x,s.y,s.z,s.heading,s.vx,s.vz,s.speed])
    const events:Impact[]=[]
    if(d.brawl&&clock>until){
      until=clock+.55+.9*luck()
      const all=traffic.cars.filter(a=>(clock<6||luck()<.75?courier(a.type):!a.parked)&&Math.hypot(a.x-s.x,a.z-s.z)<170),a=all[Math.floor(luck()*all.length)]
      if(a){
        const hard=[.1,.5,1,1.3,1.5,2.4,4,8][Math.floor(luck()*8)],h=a.heading+luck()*6.28,push=hard*(courier(a.type)?1:.8)
        const [vx,vz,spin,energy]=[a.vx+push*Math.sin(h),a.vz-push*Math.cos(h),(luck()-.5)*hard*.4,Math.min(1,hard*hard/60)].map(n4)
        events.push({id:a.id,vx,vz,spin,energy,speed:hard,impulse:hard*200} as unknown as Impact)
        hits.push([frame,a.id,vx,vz,spin,energy,hard,hard*200]);count.bumped++
      }
    }
    const due=hitting[0]
    if(due&&clock>=due[0]){
      const [,who,hard]=due,able=(a:Agent)=>who==='parked'?a.parked:!a.crashed&&!a.parked&&courier(a.type)===(who==='courier')
      const a=traffic.cars.filter(able).sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z))[0]
      if(a){
        // Pushed onward and to the right, harder for the light ones.
        const h=a.heading+.5,push=courier(a.type)?hard:hard*.8
        const [vx,vz,spin,energy]=[a.vx+push*Math.sin(h),a.vz-push*Math.cos(h),hard*.12,Math.min(1,hard*hard/60)].map(n4)
        events.push({id:a.id,vx,vz,spin,energy,speed:hard,impulse:hard*400} as unknown as Impact)
        hits.push([frame,a.id,vx,vz,spin,energy,hard,hard*400]);count.bumped++
        hitting.shift()
        if(crowd.length&&!lying.length){const p=way.target(16);lying.push([frame,frame+260,...[p.x,p.y+.2,p.z,a.heading].map(n4)])}
      }
    }
    traffic.impacts(events)
    walk(traffic.clock)
    const users=[...people]
    for(const [a,b,x,y,z,heading] of lying)if(frame>=a&&frame<b)users.push({x,y,z,heading,pace:0,crossing:false,fall:{x,y,z,heading,vx:0,vy:0,vz:0,pitch:1.5,flat:1,course:0,age:1,up:0}})
    const signals={horn:during(d.horn,clock)||clock<pressed.horn,flash:during(d.flash,clock)||clock<pressed.flash,waiting:during(d.waiting,clock),beacon:during(d.beacon,clock)}
    const bits=+signals.horn|(+signals.flash)<<1|(+signals.waiting)<<2|(+signals.beacon)<<3
    if(bits!==(asks.at(-1)?.[1]??0))asks.push([frame,bits])
    const reply=traffic.update(dt,s,false,users,signals)
    if(reply)said.push([frame,answers.indexOf(reply.kind),reply.id])
    for(const h of traffic.honks)horns.push([frame,kinds.indexOf(h.kind),h.id])
    if(Math.floor(clock*2)>Math.floor((clock-dt)*2)){row(frame);if(!bare)near.push({x:s.x,z:s.z})}
  }
  console.log(`${d.name}: ${frame} frames, ${count.most} cars and ${count.parked} parked at most, ${count.bumped} hit, ${count.fallen} down, ${count.merged} sightings of a lane change, replies ${answers.map((_,i)=>said.filter(r=>r[1]===i).length)}, horns ${kinds.map((_,i)=>horns.filter(r=>r[1]===i).length)}, the taxi went ${Math.hypot(s.x-start[0],s.z-start[2]).toFixed(0)} m`)
  // A taxi that stands needs only one row.
  return {name:d.name,bare,start,frames:d.frames,density:traffic.density,taxi:d.cruise||d.ring||d.brawl?taxi:taxi.slice(0,1),count:frame,crowd,lying,asks,hits,rows,said,horns}
})
// Whatever a car near one of the scenes can come across.
const ground:Record<string,string>={},walls:Record<string,Row[]>={}
let kept=0
for(const [key,t] of tiles){
  const close=near.filter(p=>Math.hypot(Math.max(0,t.ox-p.x,p.x-t.ox-512),Math.max(0,t.oz-p.z,p.z-t.oz-512))<345)
  if(!close.length)continue
  // Of the walls only what was asked about, and those round the taxi.
  const rows=[...t.rows].filter(([w])=>{const x=w.kind==='wall'?w.x1:w.x,z=w.kind==='wall'?w.z1:w.z;return t.used.has(w)||close.some(p=>Math.hypot(p.x-x,p.z-z)<60)}).map(([,r])=>r)
  ground[key]=Buffer.from(t.samples).toString('base64');walls[key]=rows;kept+=rows.length
}
const tables={parking:[slavijaEastParking,jgsParking,jgwParking,dorcolParking],stops:stops.map(s=>[s.x,s.z,s.heading])}
const file=process.argv.slice(2).find(a=>!a.startsWith('--'))??fileURLToPath(new URL('./traffic.json.gz',import.meta.url))
const bytes=gzipSync(JSON.stringify({ground,walls,tables,scenes:out}),{level:9})
writeFileSync(file,bytes)
console.log(`${Object.keys(ground).length} tiles, ${kept} walls, ${(bytes.length/1e6).toFixed(2)} MB`)
