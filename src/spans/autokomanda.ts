import {clamp,closestT,d2Seg,mix,type Roads,type Road,type Segment} from '../geo'
import type {Builder,P} from '../mesh'
import type {AddCollider,Section} from './sections'

/** Approaches carried on an earth bank instead of piers. */
export const banks=new WeakSet<Segment>()

// The link under the south end of the flyover is signed for 4.2 m, and its
// lowest ground is at 93.3. The slab takes another 1.1 m.
const CREST=98.65,LEVEL=2255,ABUTMENT=2280
const smooth=(t:number)=>{const v=clamp(t);return v*v*(3-2*v)}

/** Hold the flyover level until it has cleared the link, then come down along
 * the boulevard. OSM ends the bridge at the abutment, which put the deck on
 * the ground a few metres beyond the link. */
export function raiseAutokomanda(roads:Roads){
  const south=(road:Road,rise:number,end:number)=>{
    const first=road.points.find(p=>Math.abs(p.z-rise)<1)
    const s=first?.links.find(q=>q.road===road)
    const start=s?(s.a===first?s.ya:s.yb):CREST
    return (z:number)=>mix(start,CREST,smooth((z-rise)/(LEVEL-rise)))-(CREST-end)*smooth((z-ABUTMENT)/(2405-ABUTMENT))
  }
  const lift=(id:number,y:(z:number)=>number,from:number)=>{
    const road=roads.byId.get(id)
    if(!road)return
    road.bridge=true
    for(const s of road.segments){
      const low=Math.min(s.a.z,s.b.z),high=Math.max(s.a.z,s.b.z)
      if(low<from-1||high>2409)continue
      s.elevated=true
      s.ya=y(s.a.z);s.yb=y(s.b.z)
      if(low>ABUTMENT-1)banks.add(s)
    }
  }
  const out=roads.byId.get(41411820),back=roads.byId.get(41411818),slip=roads.byId.get(41411815)
  if(!out||!back||!slip)return
  const a=out.points[0],b=roads.byId.get(195144120)?.points.find(p=>Math.abs(p.z-2402.8)<1)
  if(!b)return
  // Both carriageways reach the ground at the next mapped node, 100 m on.
  const foot=roads.byId.get(721867518)?.points[0]??a
  const north=south(out,2201,roads.land.at(foot.x,foot.z))
  const town=south(back,2166,roads.land.at(b.x,b.z)),ramp=south(slip,2213,roads.land.at(b.x,b.z))
  lift(41411820,north,2201);lift(721867518,north,2201)
  lift(41411818,town,2166);lift(41411814,town,2166);lift(195144120,town,2166)
  // The exit ramp runs onto the boulevard beside it, so it follows the same fall.
  lift(41411815,ramp,2213);lift(41695707,ramp,2213)
}

/** Grass slopes from the edge of the slab to the ground, and the abutment. */
export function bank(s:Segment,roads:Roads,p:Section,b:Builder,add:AddCollider,left:number,right:number){
  const n=Math.ceil(s.length/6),grass=0x8b9b5a,concrete=0xb7b3a9
  const side=(d:number,k:number)=>{
    const top=p(d,k<0?left:right,-.5),out=p(d,(k<0?left:right)+k,0),dx=out[0]-top[0],dz=out[2]-top[2]
    const drop=Math.max(0,top[1]-roads.land.at(top[0],top[2])),reach=drop*1.35
    const x=top[0]+dx*reach,z=top[2]+dz*reach
    return {top,toe:[x,roads.land.at(x,z)-.12,z] as P,drop}
  }
  // Slopes stop where another carriageway of the same height adjoins.
  const joined=(q:P)=>roads.grid.at(q[0],q[2]).some(o=>{
    if(o.road===s.road||!o.elevated||!banks.has(o))return false
    const t=closestT(o,q[0],q[2])
    return d2Seg(o,q[0],q[2],t)<(o.road.width*.5+1.1)**2&&Math.abs(mix(o.ya,o.yb,t)-q[1])<1.5
  })
  for(const k of [-1,1])for(let i=0;i<n;i++){
    const d=i*s.length/n,e=(i+1)*s.length/n,u=side(d,k),v=side(e,k)
    if(u.drop+v.drop<.1||joined(u.top)&&joined(v.top))continue
    const uv:[number,number,number,number]=[d,0,e,Math.max(u.drop,v.drop)*1.7]
    if(k>0)b.quad(u.toe,u.top,v.top,v.toe,grass,0,uv,.8)
    else b.quad(v.toe,v.top,u.top,u.toe,grass,0,uv,.8)
    if(Math.max(u.drop,v.drop)<.9)continue
    // Stop cars a little way up the slope, never above the slab.
    const at=(q:{top:P;toe:P})=>[mix(q.toe[0],q.top[0],.2),mix(q.toe[2],q.top[2],.2)]
    const [x1,z1]=at(u),[x2,z2]=at(v),y=Math.min(u.toe[1],v.toe[1])
    add({kind:'wall',id:'bank'+s.road.id+'_'+s.i+'_'+k+'_'+i,x1,z1,x2,z2,y,height:Math.min(1.5,Math.min(u.drop,v.drop)+.3),thickness:.2})
  }
  for(const [end,node] of [[0,s.a],[s.length,s.b]] as const){
    if(!node.links.some(q=>q!==s&&q.elevated&&!banks.has(q)))continue
    // The face below the last span, with wing walls down the slopes.
    const l=side(end,-1),r=side(end,1),foot=(q:P):P=>[q[0],roads.land.at(q[0],q[2])-.3,q[2]]
    b.quad(foot(l.top),l.top,r.top,foot(r.top),concrete,3,[0,0,right-left,l.drop],.6)
    b.quad(foot(r.top),r.top,l.top,foot(l.top),concrete,3,[0,0,right-left,l.drop],.6)
    for(const q of [l,r]){
      b.tri(q.toe,q.top,foot(q.top),concrete,3);b.tri(q.toe,foot(q.top),q.top,concrete,3)
    }
    const [a,c]=[foot(l.top),foot(r.top)]
    add({kind:'wall',id:'abutment'+s.road.id,x1:a[0],z1:a[2],x2:c[0],z2:c[2],y:Math.min(a[1],c[1]),height:Math.min(l.drop,r.drop)-.2,thickness:.3})
  }
}
