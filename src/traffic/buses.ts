import {clamp,from,to,type Roads,type Segment,type Travel} from '../geo'
import {wireAt,wireLines} from '../city-things/layout'
import type {P} from '../mesh'
import {transitLanes} from '../markings'
import {singleFile} from './single-file'
import routes from './bus-routes.json'

type Step=Travel & {platform?:number}
type Start={board:number;steps:Step[];index:number}
type Network=Map<Segment,Start[]>
const networks=new WeakMap<Roads,Network>()

// Expand each direction once. A stop is measured from the entrance to its
// way, so a remeshed street need not have the same number of vertices.
export function busNetwork(roads:Roads){
  let network=networks.get(roads)
  if(network)return network
  network=new Map()
  for(const [board,route] of routes.entries()){
    const steps:Step[]=[]
    let call=0
    for(const [i,id] of route.ways.entries()){
      const road=roads.byId.get(Math.abs(id)),rev=id<0
      if(!road?.idx||singleFile(road))break
      // Only a painted, dedicated reverse lane can override a one-way sign.
      if(rev&&road.one&&(road.forward===road.lanes||!(transitLanes[road.id]&1)))break
      let along=0
      for(const seg of rev?[...road.segments].reverse():road.segments){
        const step:Step={seg,rev}
        if(route.stops[call]?.[0]===i&&route.stops[call][1]<=along+seg.length+.01){
          step.platform=Math.min(1,(route.stops[call++][1]-along)/seg.length)
        }
        steps.push(step)
        along+=seg.length
      }
    }
    // Fail closed on an incomplete map instead of jumping a gap or sending
    // the bus onto an arbitrary side street with the wrong destination.
    if(steps.at(-1)?.seg.road.id!==Math.abs(route.ways.at(-1)!)||call!==route.stops.length||
      steps.some((p,i)=>i>0&&to(steps[i-1])!==from(p)))continue
    for(const [index,{seg}] of steps.entries()){
      // A new vehicle starts at the segment midpoint. Keep its 12 m
      // body out of the box, including the space between paired stop bars.
      if(seg.length<14||seg.road.bits&8)continue
      if([seg.a,seg.b].some(n=>n.signal||n.links.length>2)&&seg.length<36)continue
      const list=network.get(seg)??[]
      list.push({board,steps,index})
      network.set(seg,list)
    }
  }
  networks.set(roads,network)
  return network
}

type Point={d:number}
// The shoes trail the roof pivots, so they often occupy the preceding
// span. Sample the actual rendered wires, including their change of grade.
export function poleContacts(roads:Roads,line:(Point&{path:Travel})[],current:number,d:number):[P,P]|undefined{
  const at=d-5.45
  while(current>0&&line[current].d>at)current--
  const a=line[current],b=line[current+1],{seg,rev}=b.path
  const lines=wireLines(roads,seg)
  if(lines.length<2)return
  const t=clamp((at-a.d)/Math.max(.001,b.d-a.d)),u=rev?1-t:t
  const i=rev?lines.length-1:0
  return [wireAt(roads,lines[i],u,seg),wireAt(roads,lines[i+(rev?-1:1)],u,seg)]
}

export class BusTrip {
  readonly board:number
  readonly trolley:boolean
  private index:number
  private steps:Step[]
  private stops:{a:Point;b:Point;t:number}[]=[]
  private until=0
  constructor(start:Start){
    this.board=start.board
    this.trolley=!!routes[start.board].trolley
    this.index=start.index
    this.steps=start.steps
  }
  next(){return this.steps[++this.index]}
  // Keep references to the two waypoints. The lane planner adjusts their
  // distances when it rounds the next corner and trims old route history.
  register(a:Point,b:Point,startFraction=0){
    const t=this.steps[this.index].platform
    if(t!==undefined&&t>=startFraction)this.stops.push({a,b,t})
  }
  get stopping(){return this.until>0}
  gap(s:number){
    if(!this.stops.length)return Infinity
    const {a,b,t}=this.stops[0]
    return a.d+(b.d-a.d)*t-s
  }
  update(clock:number,s:number,speed:number){
    if(this.until){
      if(clock>=this.until){
        this.stops.shift()
        this.until=0
      }
    }else if(this.gap(s)<=.45&&speed<.1)this.until=clock+7
  }
  limit(s:number){
    return this.stopping?0:Math.sqrt(4.4*Math.max(0,this.gap(s)-.25))
  }
}
