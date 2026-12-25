// A lap for the pilot: from Slavija down Nemanjina to the Sava, up to Brankova
// and back over Terazije, on the streets and in the directions of the map.
import {angle,from,onSeg,to,type RoadNode,type Roads,type Travel} from '../../src/geo'
import {AREA} from './bake'
const stops:[number,number][]=[[528,824],[105,555],[-597,-352],[-474,-555],[99,-279]]
export function loop(roads:Roads){
  const within=(n:RoadNode)=>n.x>AREA.west+20&&n.x<AREA.east-20&&n.z>AREA.north+20&&n.z<AREA.south-20
  const nodes=stops.map(([x,z])=>{
    let best:RoadNode|undefined,d=60
    for(const s of roads.grid.within(x,z,60))if(s.road.idx>=6)for(const n of [s.a,s.b]){
      const e=Math.hypot(n.x-x,n.z-z)
      if(e<d&&within(n)){d=e;best=n}
    }
    if(!best)throw new Error(`No street at ${x}, ${z}`)
    return best
  })
  const route=(a:RoadNode,b:RoadNode)=>{
    const cost=new Map([[a,0]]),back=new Map<RoadNode,Travel>(),open=new Set([a])
    while(open.size){
      const n=[...open].reduce((p,q)=>cost.get(q)!<cost.get(p)!?q:p)
      open.delete(n)
      if(n===b){
        const path:Travel[]=[]
        for(let k:RoadNode=b;k!==a;k=from(path[0]))path.unshift(back.get(k)!)
        return path
      }
      for(const seg of n.links){
        const s={seg,rev:seg.a!==n},r=seg.road,m=to(s)
        if(s.rev&&r.one||r.tunnel||r.idx<2||!within(m))continue
        const last=back.get(n),turn=last?Math.abs(Math.atan2(Math.sin(angle(s)-angle(last)),Math.cos(angle(s)-angle(last)))):0
        const d=cost.get(n)!+seg.length*(r.idx>5?1:r.idx>3?1.5:4)+turn*8+(turn>2.6?500:0)
        if(d<(cost.get(m)??Infinity)){cost.set(m,d);back.set(m,s);open.add(m)}
      }
    }
    throw new Error(`No way from ${a.x}, ${a.z} to ${b.x}, ${b.z}`)
  }
  const points:[number,number,number][]=[],names:string[]=[]
  for(const s of nodes.flatMap((n,i)=>route(n,nodes[(i+1)%nodes.length]))){
    if(s.seg.road.name&&names[names.length-1]!==s.seg.road.name)names.push(s.seg.road.name)
    const n=Math.max(1,Math.round(s.seg.length/4))
    for(let k=0;k<n;k++){
      const t=s.rev?1-k/n:k/n,p=onSeg(s.seg,t,s.seg.road.one?0:(s.rev?-1:1)*s.seg.road.width/4)
      points.push([p.x,-p.z,roads.height(s.seg,t)])
    }
  }
  return {points,names}
}
