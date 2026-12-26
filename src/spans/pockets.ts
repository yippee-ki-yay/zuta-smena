import {closestT,d2Seg,flareAt,mix,type Roads,type Segment} from '../geo'

/** A stretch beside a deck where the decks of one junction shut in a small
 * hole: which side, from where to where, and how far out this deck paves it. */
export interface Pocket {k:-1|1;d:number;e:number;w:number}
const LONG=10,WIDE=5.4,STEP=.5
/** Finds the holes a junction of bridges leaves between its lanes. No kerb or
 * rail stands there: the lanes on every side meet over it. */
export function pockets(roads:Roads){
  for(const r of roads.roads)if(r.bridge&&!r.tunnel)for(const s of r.segments){
    if(!s.elevated)continue
    const mid=(s.ya+s.yb)/2,reach=r.width/2+WIDE,sides:Segment[]=[],ends:Segment[]=[]
    for(const q of roads.grid.within((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,s.length/2+reach)){
      if(q===s||!q.elevated||!q.road.bridge||q.road.tunnel||Math.abs((q.ya+q.yb)/2-mid)>1)continue
      sides.push(q)
      // The deck that shuts a hole in at its end runs across this one.
      if(Math.abs(q.dx*s.dx+q.dz*s.dz)<.8)ends.push(q)
    }
    if(!ends.length||sides.length===ends.length)continue
    const deck=(list:Segment[],x:number,z:number,y:number)=>list.some(q=>{
      const t=closestT(q,x,z)
      return d2Seg(q,x,z,t)<(q.road.width/2)**2&&Math.abs(mix(q.ya,q.yb,t)-y)<.42
    })
    for(const k of [-1,1] as const){
      const nx=-s.dz*k,nz=s.dx*k
      const across=(d:number)=>{
        const edge=r.width/2+flareAt(s,d)+.1,y=mix(s.ya,s.yb,d/s.length)
        const x=s.a.x+s.dx*d+nx*edge,z=s.a.z+s.dz*d+nz*edge
        if(deck(sides,x,z,y))return 0
        let gap=.3
        while(!deck(sides,x+nx*gap,z+nz*gap,y))if((gap+=.3)>WIDE)return 0
        const mx=x+nx*gap/2,mz=z+nz*gap/2
        let room=0,shut=false
        for(const v of [-1,1])for(let e=STEP;;e+=STEP){
          const u=mx+s.dx*e*v,w=mz+s.dz*e*v
          if(deck(sides,u,w,y)){shut||=deck(ends,u,w,y);break}
          if((room+=STEP)>LONG)return 0
        }
        return shut?gap/2+.3:0
      }
      const n=Math.max(1,Math.ceil(s.length/STEP))
      let open:Pocket|undefined
      for(let i=0;i<=n;i++){
        const d=s.length*i/n,w=across(d)
        if(!w){open=undefined;continue}
        if(open){open.e=d;open.w=Math.max(open.w,w)}
        else (s.pockets??=[]).push(open={k,d,e:d,w})
      }
    }
  }
}
/** How far this deck paves the hole beside it, if there is one. */
export function pocketAt(s:Segment,k:number,d:number){
  if(s.pockets)for(const p of s.pockets)if(p.k===k&&d>p.d-STEP&&d<p.e+STEP)return p.w
  return 0
}
