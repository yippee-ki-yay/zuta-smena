// Diagnostic only. Inspect stopped vehicles without advancing their routes.
// If a red light has cleared and several cars still cannot pull away, list
// who obstructs each path, including parked cars, trams and the player.
import {dist} from '../../src/geo.ts'
import {separation} from '../../src/yielding.ts'

function pose(route,type,metres){
  const span=route.bus?3.7:1.9
  const a=route.target(metres-span),b=route.target(metres+span),mid=route.target(metres)
  return {type,
    x:mid.x*.52+(a.x+b.x)*.24,z:mid.z*.52+(a.z+b.z)*.24,
    heading:Math.atan2(b.x-a.x,a.z-b.z)}
}
const round=n=>Math.round(n*100)/100
const position=a=>({x:round(a.x),z:round(a.z),heading:round(a.heading)})

export function inspectQueue(game){
  const {traffic,state,trams}=game
  const others=[state,...traffic.cars,...trams.sections]
  const stopped=traffic.cars.filter(a=>a.route&&a.stuck>2&&dist(a,state)<64)
  const cars=stopped.map(a=>{
    const r=a.route
    const nearby=others.filter(b=>a!==b&&dist(a,b)<15&&Math.abs(b.y-a.y)<2.5)
    const blockers=[]
    for(const b of nearby){
      const present=separation(a,b)
      for(let k=1;k<=24;k++){
        const d=k*.25
        const gap=separation(pose(r,a.type,d),b)
        if(gap>=.15||gap>=present)continue
        blockers.push({id:b===state?'player':b.id??'tram',after:d,clearance:round(present),...position(b),parked:b.parked})
        break
      }
    }
    const speeds=Array.from({length:32},(_,s)=>r.speed(traffic.clock+s,a))
    const upcoming=r.line.slice(r.current,r.current+4).map(q=>({
      road:q.path.seg.road.name,d:round(q.d-r.s),stop:q.stop,bearing:round(q.bearing)
    }))
    return {id:a.id,...position(a),type:a.type,stuck:round(a.stuck),
      target:round(a.target),limit:round(speeds[0]),bestLimit:round(Math.max(...speeds)),
      blockers:blockers.sort((x,y)=>x.after-y.after),upcoming}
  })
  const pairs=[]
  for(const a of cars){
    for(const blocked of a.blockers){
      const b=cars.find(other=>other.id===blocked.id)
      if(b&&b.id>a.id&&b.blockers.some(v=>v.id===a.id))pairs.push([a.id,b.id])
    }
  }
  const walkers=game.people.crossingUsers.filter(a=>dist(a,state)<12).map(a=>({
    ...position(a),id:a.id,pace:round(a.pace),blocked:round(a.blocked),stop:a.stop,
    crossing:a.crossing,entry:a.entry,kind:a.p.kind,run:round(a.run),
    path:a.p,dir:a.dir,lane:a.lane,avoid:round(a.avoid)
  }))
  const nearby=traffic.cars.filter(a=>dist(a,state)<12).map(a=>({
    ...position(a),id:a.id,type:a.type,parked:a.parked,speed:round(a.speed)
  }))
  return {time:round(traffic.clock),position:position(state),pairs,cars,walkers,nearby}
}

