import {clamp,closestT,d2Seg,mix,type Roads,type Road,type Segment} from '../geo'
import type {Builder,P} from '../mesh'
import type {AddCollider,Section} from './sections'
import {place} from './underpass'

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

/** The two short decks over the motorway's junction side ran down to ground
 * that is now a retaining wall. Carry them on to the junction. */
export function joinAutokomanda(roads:Roads){
  const join=(ids:number[],from:(s:Segment)=>boolean,y:(d:number)=>number)=>{
    let d=0
    for(const id of ids){
      const road=roads.byId.get(id)
      if(!road)return
      road.bridge=true
      for(const s of road.segments){
        if(!from(s))continue
        s.elevated=true;s.ya=y(d);d+=s.length;s.yb=y(d)
      }
    }
  }
  const at=(x:number,z:number)=>roads.land.at(x,z)
  // Southbound from the junction, then northbound onto it.
  const a=roads.byId.get(41456177)?.points[1],b=roads.byId.get(804690433)?.points.at(-1)
  if(!a||!b)return
  const ya=at(a.x,a.z),yb=at(b.x,b.z)
  join([41456177,804690434],s=>s.road.id!==41456177||s.i===1,d=>mix(ya,96.38,clamp(d/24.8)))
  join([23786341,804690433],s=>s.a.z<2095,d=>mix(96.46,yb,clamp(d/53.8)))
}

// Slabs that share an edge leave their rails out for a whole mapped piece.
// These are the parts of those edges with the motorway below.
const guards=[
  [537.4,2017.5,537.9,2022,539,2031.4],
  [561.5,2061.6,558.4,2061.6,556.95,2064.5,556.9,2072.2],
  [553.6,2037.4,558.9,2041.4,555.2,2044.8]
]
function guard(roads:Roads,inside:(x:number,z:number)=>boolean,b:Builder,add:AddCollider){
  guards.forEach((g,k)=>{
    for(let i=2;i<g.length;i+=2){
      const [x1,z1,x2,z2]=g.slice(i-2,i+2)
      if(!inside((x1+x2)/2,(z1+z2)/2))continue
      const n=Math.ceil(Math.hypot(x2-x1,z2-z1)/2.5)
      const at=(t:number):P=>{const x=mix(x1,x2,t),z=mix(z1,z2,t);return [x,roads.ground(x,z,95.8).y,z]}
      // Slab edges and paving differ by a kerb here, so run one straight grade.
      const a=at(0),c=at(1),p=(t:number,h:number):P=>[mix(a[0],c[0],t),mix(a[1],c[1],t)+h,mix(a[2],c[2],t)]
      for(const h of [.5,.64,.78])b.tube(p(0,h),p(1,h),.075,0x999fa0,6)
      for(let j=0;j<=n;j++)b.tube(p(j/n,-.15),p(j/n,.82),.055,0x818484,5)
      const y=Math.min(a[1],c[1])-.16
      add({kind:'wall',id:'guard'+k+'_'+i,x1,z1,x2,z2,y,height:Math.max(a[1],c[1])+1.12-y,thickness:.2})
    }
  })
}

/** Retaining wall between the motorway and the junction, with a parapet. */
export function retaining(roads:Roads,ox:number,oz:number,b:Builder,rail:Builder,add:AddCollider){
  const top=(u:number,v:number):P=>{const p=place(u,v);return [p.x,roads.land.at(p.x,p.z)+.22,p.z]}
  const inside=(x:number,z:number)=>x>=ox&&z>=oz&&x<ox+512&&z<oz+512,step=1.5
  guard(roads,inside,rail,add)
  for(let u=-92;u<20;u+=step){
    const mid=place(u+step/2,6.6)
    if(!inside(mid.x,mid.z))continue
    const face=(d:number,v=6.6):P=>{const p=place(d,v);return [p.x,top(d,8.9)[1],p.z]}
    const a=face(u),c=face(u+step),foot=(q:P):P=>[q[0],roads.land.at(q[0],q[2])-.3,q[2]]
    const h=Math.min(a[1]-foot(a)[1],c[1]-foot(c)[1])-.3
    if(h<.5)continue
    b.quad(foot(c),c,a,foot(a),0xb7b1a5,3,[u,0,u+step,h],.62)
    b.quad(c,top(u+step,9),top(u,9),a,0xc9c5bb,3,[u,0,u+step,2.4])
    b.quad(face(u,6.45),a,c,face(u+step,6.45),0xd8d4ca)
    add({kind:'wall',id:'underpass'+u,x1:a[0],z1:a[2],x2:c[0],z2:c[2],y:Math.min(foot(a)[1],foot(c)[1]),height:h-.3,thickness:.2})
    // The parapet stands back on firm ground and stops where decks pass over.
    const l=top(u,8.8),r=top(u+step,8.8),mx=(l[0]+r[0])/2,mz=(l[2]+r[2])/2
    if(roads.grid.at(mx,mz).some(q=>q.elevated&&d2Seg(q,mx,mz)<(q.road.width*.5+.7)**2))continue
    for(const y of [.55,1.02])rail.tube([l[0],l[1]+y,l[2]],[r[0],r[1]+y,r[2]],.036,0x67747a,5)
    rail.tube(l,[l[0],l[1]+1.05,l[2]],.045,0x647776,5)
    add({kind:'wall',id:'parapet'+u,x1:l[0],z1:l[2],x2:r[0],z2:r[2],y:Math.min(l[1],r[1])-.4,height:1.5,thickness:.12})
  }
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
