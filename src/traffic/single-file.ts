import {angle,delta,outgoing,permitted,to,type Road,type Travel} from '../geo'

// Several mapped two-lane streets are only 2–4 m wide in total. Even
// 4.8 m shared streets lose their passing clearance on bends.
// Short, nearly straight constrictions between wide approaches can
// carry both streams. Queuing here can spill into nearby crossings.
const needsQueue=new WeakMap<Road,boolean>()
// Class 1 streets accept turns even though traffic never spawns on them.
// Match chooseNext here so a low-priority link cannot split a passage.
const drivable=(road:Road)=>road.idx!==0
function straightPinch(road:Road){
  if(road.width<4.7||road.length>=24)return false
  const heading=road.segments[0].angle
  if(road.segments.some(s=>Math.abs(delta(s.angle,heading))>.18))return false
  for(const node of [road.points[0],road.points.at(-1)!]){
    const arms=node.links.filter(s=>drivable(s.road))
    const next=arms.find(s=>s.road!==road)
    if(arms.length!==2||!next||next.road.one||next.road.width<6||
      Math.abs(Math.cos(next.angle-heading))<Math.cos(.18))return false
  }
  return true
}
export function singleFile(road:Road){
  if(road.one||road.width>=5)return false
  let needed=needsQueue.get(road)
  if(needed===undefined){
    needed=!straightPinch(road)
    needsQueue.set(road,needed)
  }
  return needed
}

// Each direction points to its opposite and to the far end of the run.
// At a map seam the next way can be digitised backwards. Join ends only
// when there is no other drivable exit, ignoring footpaths.
export type Flow={opposite:Flow;end:Travel;exits?:Flow[]}
const directions=new WeakMap<Road,[Flow,Flow]>()
function connect(road:Road){
  const a={} as Flow,b={} as Flow
  a.opposite=b;b.opposite=a
  directions.set(road,[a,b])
  for(const dir of [a,b]){
    let r=road,rev=dir===b
    for(;;){
      const seg=rev?r.segments[0]:r.segments.at(-1)!
      dir.end={seg,rev}
      const node=to(dir.end),arms=node.links.filter(s=>drivable(s.road))
      if(arms.length!==2)break
      const next=arms.find(s=>s.road!==r)
      if(!next||!singleFile(next.road)||directions.has(next.road))break
      r=next.road
      rev=next.b===node
      directions.set(r,rev?[dir.opposite,dir]:[dir,dir.opposite])
    }
  }
  return directions.get(road)!
}
export function flow(road:Road,rev:boolean){
  if(singleFile(road))return (directions.get(road)??connect(road))[rev?1:0]
}

// Where three narrow streets meet, the last free arm must remain
// available as an exit. Otherwise all three queues face into the T.
export function exits(dir:Flow){
  if(dir.exits)return dir.exits
  const prev=dir.end,paths:Flow[]=[]
  for(const e of outgoing(to(prev))){
    if(e.seg===prev.seg||!drivable(e.seg.road)||!permitted(prev,e.seg)||
      Math.abs(delta(angle(prev),angle(e)))>2.56)continue
    const next=flow(e.seg.road,e.rev)
    if(!next||next===dir)return dir.exits=[]
    paths.push(next)
  }
  return dir.exits=paths
}

// At a fork, keep the queue behind the point where returning traffic
// has enough lateral clearance to pass the front bumper.
export function stopGap(approach:Travel){
  if(!approach.seg.road.one)return 6
  let gap=6
  for(const e of outgoing(to(approach))){
    if(!e.seg.road.one||!drivable(e.seg.road))continue
    const turn=Math.abs(delta(angle(approach),angle(e)))
    if(turn>Math.PI/2)gap=Math.max(gap,Math.min(24,2.8/Math.sin(turn)))
  }
  return gap
}
