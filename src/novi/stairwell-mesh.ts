import earcut from 'earcut'
import * as T from 'three'
import {CURB,TILE,closestT,d2Seg,mix,random,type Roads} from '../geo'
import type {Lamp} from '../lighting'
import {Builder,UP,colorScale,cross,sub,type P} from '../mesh'
import type {Collider} from '../physics'
import {pits,wells,type Pit,type Well} from './stairwells'

// What a driver sees of the foot underpasses: the stairs, the walls of the
// opening and what stands over it. The passage itself is a dark recess.
// Studied on Panoramax street views and aerials, listed in scripts/novi/README.md.

const DARK=0x0d0c0a,CONCRETE=0xb2b0aa
/** One spot of the plain finish. Its scratches would show on a whole wall. */
const EVEN:[number,number,number,number]=[0,0,.01,.01]
/** A quad turned to face along n. Shade falls on the edge a-d. */
function face(b:Builder,q:[P,P,P,P],n:P,col:number,kind=0,uv=EVEN,ao=1){
  const m=cross(sub(q[1],q[0]),sub(q[2],q[0]))
  if(m[0]*n[0]+m[1]*n[1]+m[2]*n[2]<0)q=[q[3],q[2],q[1],q[0]]
  b.quad(...q,col,kind,uv,ao)
}
type Level=(u:number)=>number
/** Coordinates of a well: u metres up the stairs, v to the right of them. */
function space(w:Well){
  const p=(u:number,v:number,y:number):P=>[w.x+w.ux*u-w.uz*v,y,w.z+w.uz*u+w.ux*v]
  const along:P=[w.ux,0,w.uz],right:P=[-w.uz,0,w.ux],back:P=[-w.ux,0,-w.uz],left:P=[w.uz,0,-w.ux]
  /** A beam between two levels, which may follow the slope of the ground. */
  const beam=(b:Builder,u0:number,u1:number,v0:number,v1:number,lo:Level,hi:Level,col:number,kind=0,under=false,ao=1)=>{
    const l=u1-u0,d=v1-v0,h=hi(u0)-lo(u0)
    face(b,[p(u0,v0,hi(u0)),p(u1,v0,hi(u1)),p(u1,v1,hi(u1)),p(u0,v1,hi(u0))],UP,col,kind,kind?[0,0,l,d]:EVEN)
    for(const [v,n] of [[v0,left],[v1,right]] as const)face(b,[p(u0,v,lo(u0)),p(u0,v,hi(u0)),p(u1,v,hi(u1)),p(u1,v,lo(u1))],n,col,kind,kind?[0,0,l,h]:EVEN,ao)
    for(const [u,n] of [[u0,back],[u1,along]] as const)face(b,[p(u,v0,lo(u)),p(u,v0,hi(u)),p(u,v1,hi(u)),p(u,v1,lo(u))],n,col,kind,kind?[0,0,d,h]:EVEN,ao)
    if(under)face(b,[p(u0,v0,lo(u0)),p(u1,v0,lo(u1)),p(u1,v1,lo(u1)),p(u0,v1,lo(u0))],[0,-1,0],col,kind)
  }
  return {p,along,right,back,left,beam}
}
type Space=ReturnType<typeof space>
/** Stairs down from the open end, the walls beside them and the way out.
 * `top` is where the walls begin above the ground. Returns the handrail. */
function shaft(b:Builder,w:Well,s:Space,ground:(u:number,v:number)=>number,top:(u:number,v:number)=>number,wall:number){
  const {p,along,right,back,left}=s,half=w.width/2,g=ground(w.length,0),depth=w.style==='rail'?2.75:3.2
  const n=Math.round(depth/.16),rise=depth/n,bottom=g-depth
  // A landing halfway, wherever there is room for one.
  const tread=.3,start=w.length-.35,landing=Math.min(1.5,Math.max(0,start-n*tread-1.2)),mid=Math.round(n*.45)
  const shade=(y:number)=>1-.62*Math.min(1,Math.max(0,(g-y)/depth))
  let u=start
  const line:[number,number][]=[[start,g]]
  for(let i=0;i<n;i++){
    const y=g-rise*i,run=tread+(i===mid&&landing>.5?landing:0),low=y-rise
    face(b,[p(u,-half,low),p(u,-half,y),p(u,half,y),p(u,half,low)],back,colorScale(0x7f7b72,shade(low)))
    const end=i===n-1?0:u-run
    face(b,[p(u,-half,low),p(end,-half,low),p(end,half,low),p(u,half,low)],UP,colorScale(i===n-1?0x6e6a62:CONCRETE,shade(low)))
    if(i===mid&&landing>.5)line.push([u-.1,low],[u-landing-.1,low])
    u-=run
  }
  line.push([u+.1,bottom])
  // Threshold, over the ragged edge that the control map leaves there.
  const lip=(d:number,v:number)=>p(w.length+d,v,ground(w.length+d,v)+.022)
  face(b,[lip(-.36,-half),lip(.4,-half),lip(.4,half),lip(-.36,half)],UP,0x96938c)
  face(b,[p(start,-half,g-.4),p(start,-half,g+.02),p(start,half,g+.02),p(start,half,g-.4)],back,0x7f7b72)
  const pieces=Math.ceil(w.length/4)
  for(const k of [-1,1])for(let i=0;i<pieces;i++){
    const a=w.length*i/pieces,c=w.length*(i+1)/pieces,v=k*half
    face(b,[p(a,v,bottom),p(a,v,top(a,v)),p(c,v,top(c,v)),p(c,v,bottom)],k>0?left:right,wall,0,undefined,.24)
  }
  // The passage goes on below the deep end.
  // Where the bank falls away behind it, the passage stays under the turf.
  const door=half-.25,far=Math.min(ground(-2.4,-door),ground(-2.4,door),ground(-1.2,-door),ground(-1.2,door)),head=Math.min(bottom+2.2,far-.25),dark=colorScale(wall,.55)
  face(b,[p(0,-half,head),p(0,-half,top(0,-half)),p(0,half,top(0,half)),p(0,half,head)],along,wall,0,undefined,.5)
  for(const k of [-1,1])face(b,[p(0,k*half,bottom),p(0,k*half,head),p(0,k*door,head),p(0,k*door,bottom)],along,dark)
  for(const k of [-1,1])face(b,[p(0,k*door,bottom),p(0,k*door,head),p(-2.4,k*door,head),p(-2.4,k*door,bottom)],k>0?left:right,0x3a372f)
  face(b,[p(0,-door,bottom),p(-2.4,-door,bottom),p(-2.4,door,bottom),p(0,door,bottom)],UP,0x2b2822)
  face(b,[p(0,-door,head),p(-2.4,-door,head),p(-2.4,door,head),p(0,door,head)],[0,-1,0],0x2b2822)
  face(b,[p(-2.4,-door,bottom),p(-2.4,-door,head),p(-2.4,door,head),p(-2.4,door,bottom)],along,DARK)
  return line
}
/** Two pipes on brackets along each side wall, down to the first dark steps. */
function handrails(b:Builder,w:Well,s:Space,line:[number,number][],col:number){
  for(const k of [-1,1])for(const h of [.62,.92]){
    const v=k*(w.width/2-.09)
    for(let i=1;i<line.length;i++)b.tube(s.p(line[i-1][0],v,line[i-1][1]+h),s.p(line[i][0],v,line[i][1]+h),.024,col,4)
  }
}

/** Bars between two rails, with posts, along a line of points. */
function railing(b:Builder,pts:P[],height:number){
  const steel=0xc3c6c3
  let left=0
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],c=pts[i],l=Math.hypot(c[0]-a[0],c[2]-a[2])
    const at=(d:number,h:number):P=>[mix(a[0],c[0],d/l),mix(a[1],c[1],d/l)+h,mix(a[2],c[2],d/l)]
    b.tube(at(0,height),at(l,height),.035,steel,6)
    b.tube(at(0,.13),at(l,.13),.02,steel,4)
    const n=Math.max(1,Math.round(l/2))
    for(let j=i===1?0:1;j<=n;j++)b.tube(at(l*j/n,-.15),at(l*j/n,height),.032,steel,5)
    for(let d=.14-left;d<l;d+=.14){b.tube(at(d,.13),at(d,height-.02),.011,steel,3);left=l-d}
  }
}

/** Colours of the canopies: [steel, stone, posts, closed end] at Blok 61 and at Ušće. */
const finishes=[[0xbfc3c6,0xdcd8cf,0x5a554f,0xb9c6d2],[0x93999b,0xd2cec9,0x4e4b48,0xa9adaf]]
function canopy(b:Builder,fine:Builder,glass:Builder,lamps:Lamp[],w:Well,s:Space,ground:(u:number,v:number)=>number){
  const {p,right,left,back,beam}=s,[steel,stone,post,clad]=finishes[w.look],half=w.width/2,out=half+w.wall
  const base=Math.max(ground(0,-out),ground(0,out),ground(w.length,-out),ground(w.length,out)),sill=base+(w.look?.4:.36),eave=base+2.32,roof=base+2.7
  const flat=(y:number)=>()=>y,front=w.length-.15,over=w.look?1.15:.12
  const line=shaft(b,w,s,ground,()=>sill,0xd6d2c8)
  handrails(fine,w,s,line,0x57524b)
  for(const k of [-1,1])beam(b,-.75,front+.1,Math.min(k*half,k*out),Math.max(k*half,k*out),flat(base-.4),flat(sill),stone,2,false,.7)
  // The closed end leans back. Sheets of steel clad it in strips.
  const foot=-.72,head=-.12,strips=5
  for(let i=0;i<strips;i++){
    const v=mix(-out,out,i/strips),q=mix(-out,out,(i+1)/strips)
    face(b,[p(foot,v,base-.1),p(head,v,roof),p(head,q,roof),p(foot,q,base-.1)],back,colorScale(clad,[.94,1,.9,.97,1.02][i]),0,undefined,.72)
  }
  face(b,[p(0,-half,sill),p(0,-half,eave),p(0,half,eave),p(0,half,sill)],s.along,0xd9d6cd,0,undefined,.8)
  for(const k of [-1,1]){
    const v=k*(out-.02)
    face(b,[p(foot,v,sill),p(head,v,eave),p(.62,v,eave),p(.62,v,sill)],k>0?right:left,colorScale(steel,.95),0,undefined,.75)
    face(b,[p(.62,k*half,sill),p(.62,k*half,eave),p(.62,v,eave),p(.62,v,sill)],s.along,post)
  }
  // Roof: a deep band of steel all round, thinning to an edge over the
  // entrance at Ušće.
  const tip=front+over,under:Level=u=>u>front-.05&&w.look?mix(eave,roof-.07,(u-front+.05)/(over+.05)):eave
  const sheets=Math.round(front/2.6)
  for(let i=0;i<sheets;i++)beam(b,mix(head,front-.05,i/sheets),mix(head,front-.05,(i+1)/sheets),-out,out,flat(eave),flat(roof),colorScale(steel,[1,.95,1.04,.97,1.02][i%5]),0,true)
  beam(b,front-.05,tip,-out,out,under,flat(roof),steel,0,true)
  for(const k of [-1,1])beam(b,head,front,Math.min(k*(out-.3),k*(out-.1)),Math.max(k*(out-.3),k*(out-.1)),flat(eave-.07),flat(eave),post)
  const bays=Math.round((front-.62)/2.15),v=out-.2
  for(let i=0;i<=bays;i++){
    const u=mix(.62,front,i/bays)
    for(const k of [-1,1]){
      b.box(...p(u-.045,k*v,(sill+eave)/2-.03),.09,eave-sill-.06,.1,post,Math.atan2(w.uz,w.ux),0,false,.8)
      if(i===bays)continue
      const e=mix(.62,front,(i+1)/bays)
      glass.quad(p(u,k*v,sill+.03),p(u,k*v,eave-.07),p(e-.09,k*v,eave-.07),p(e-.09,k*v,sill+.03),i?0xb9cfca:0xe6ebe8)
    }
  }
  for(const u of [w.length*.3,w.length*.68]){
    beam(b,u-.6,u+.6,-.07,.07,flat(eave-.09),flat(eave-.015),0xfff1d0,12,true)
    const [x,y,z]=p(u,0,eave-.12)
    lamps.push({x,y,z,warm:false,reach:7})
  }
}
function slot(b:Builder,fine:Builder,w:Well,s:Space,ground:(u:number,v:number)=>number){
  const {p,beam}=s,half=w.width/2,out=half+w.wall,sava=w.look===1,tall=.45
  const top=(u:number,v:number)=>ground(u,v)+tall,paint=0xb9b4aa,steel=sava?0x6e4a3a:0x7c3027
  shaft(b,w,s,ground,top,sava?0x9c8f80:0xd0cdc5)
  const n=5,rust=[0xcdc9c0,0xdedbd4,0xd4d0c8]
  for(const k of [-1,1])for(let i=0;i<n;i++){
    // Paint has come off these walls in patches.
    const a=mix(-w.wall,w.length,i/n),c=mix(-w.wall,w.length,(i+1)/n),v=k*(half+w.wall/2),v0=Math.min(k*half,k*out),v1=Math.max(k*half,k*out)
    beam(b,a,c,v0,v1,u=>ground(u,v)-.35,u=>top(u,v),sava?paint:rust[(i+k+3)%3],0,false,.55)
  }
  // The wall at the deep end rises a little at Sava Centar, and is white.
  const high=sava?.3:0
  beam(b,-w.wall-.005,0,-out,out,()=>ground(0,0)-.45,()=>top(0,0)+high+.01,sava?0xe9e6de:rust[1],0,false,.6)
  if(sava)face(b,[p(0,-half,top(0,-half)-.1),p(0,-half,top(0,0)+high),p(0,half,top(0,0)+high),p(0,half,top(0,half)-.1)],s.along,0xe9e6de)
  const from=sava?0:-w.wall/2,to=w.length-.8
  for(const k of [-1,1]){
    const v=k*(half+w.wall/2)
    beam(fine,from-.06,to,v-.06,v+.06,u=>top(u,v)+.24,u=>top(u,v)+.43,steel,0,true,.6)
    for(let u=from+.5;u<to;u+=1.7)beam(fine,u-.03,u+.03,v-.03,v+.03,q=>top(q,v)-.02,q=>top(q,v)+.25,0x4a2720)
    if(sava)continue
    // Rust through the paint of the beam, and bare concrete on the wall.
    const rng=random(Math.round(w.x)*k),patch=(u:number,l:number,y:number,h:number,d:number,col:number)=>{
      for(const e of [-1,1])face(fine,[p(u,v+e*d,top(u,v)+y),p(u+l*.2,v+e*d,top(u,v)+y+h),p(u+l,v+e*d,top(u+l,v)+y+h*.8),p(u+l*.8,v+e*d,top(u+l,v)+y+h*.1)],e>0?s.right:s.left,col)
    }
    for(let i=0;i<24;i++){
      patch(mix(from,to-.5,rng()),.05+rng()*.3,.245+rng()*.1,.03+rng()*.06,.064,0x4d231c)
      patch(mix(from,w.length-.5,rng()),.05+rng()*.32,-tall+.04+rng()*.28,.03+rng()*.09,w.wall/2+.005,[0xa09a8f,0x8d7d6c,0xb3ada2][i%3])
    }
  }
  if(!sava)beam(fine,from-.06,from+.06,-half-w.wall/2,half+w.wall/2,()=>top(0,0)+.24,()=>top(0,0)+.43,steel,0,true,.6)
}
function railed(b:Builder,fine:Builder,w:Well,s:Space,ground:(u:number,v:number)=>number){
  const {p,beam}=s,half=w.width/2,out=half+w.wall,m=half+w.wall/2,top=(u:number,v:number)=>ground(u,v)+.16
  const line=shaft(b,w,s,ground,top,0xb8b3a8)
  handrails(fine,w,s,line,0xa9adab)
  const n=Math.ceil(w.length/3)
  for(const k of [-1,1])for(let i=0;i<n;i++)
    beam(b,mix(-w.wall,w.length,i/n),mix(-w.wall,w.length,(i+1)/n),Math.min(k*half,k*out),Math.max(k*half,k*out),u=>ground(u,k*m)-.4,u=>top(u,k*m),CONCRETE,0,false,.6)
  // The deep end lies across the slope of the bank.
  face(b,[p(-w.wall,-half,top(0,-half)),p(0,-half,top(0,-half)),p(0,half,top(0,half)),p(-w.wall,half,top(0,half))],UP,CONCRETE)
  face(b,[p(-w.wall,-half,top(0,-half)-.5),p(-w.wall,-half,top(0,-half)),p(-w.wall,half,top(0,half)),p(-w.wall,half,top(0,half)-.5)],s.back,CONCRETE,0,undefined,.6)
  const side=(k:number)=>Array.from({length:n+1},(_,i)=>{const u=mix(-w.wall/2,w.length-.1,i/n);return p(u,k*m,top(u,k*m))})
  railing(fine,[...side(-1).reverse(),...side(1)],.95)
}
/** The pit between the two legs of an approach, with the bank it cuts into. */
function pit(b:Builder,fine:Builder,roads:Roads,q:Pit,collide:(c:Collider)=>void){
  const n=q.ring.length/2,at=(i:number)=>[q.ring[i%n*2],q.ring[i%n*2+1]] as const
  const ground=(x:number,z:number)=>roads.land.at(x,z)+CURB
  let cx=0,cz=0,floor=1e9
  for(let i=0;i<n;i++){cx+=at(i)[0]/n;cz+=at(i)[1]/n;if(i>=q.first&&i<=q.last)floor=Math.min(floor,ground(...at(i)))}
  floor-=.55
  const pts=Array.from({length:n},(_,i):P=>[at(i)[0],floor,at(i)[1]]),tri=earcut(q.ring)
  for(let i=0;i<tri.length;i+=3){
    const [a,c,d]=[pts[tri[i]],pts[tri[i+1]],pts[tri[i+2]]],up=cross(sub(c,a),sub(d,a))[1]>0
    b.tri(a,up?c:d,up?d:c,0xa09c94,4,UP)
  }
  // The walls reach up to the soffit of the leg beside them.
  const crest=(x:number,z:number,only=false)=>{
    const y=ground(x,z)
    let deck=-1e9
    for(const s of roads.grid.at(x,z)){
      const t=closestT(s,x,z)
      if(s.elevated&&t>0&&t<1&&d2Seg(s,x,z,t)<(s.road.width/2+2)**2)deck=Math.max(deck,mix(s.ya,s.yb,t))
    }
    return only?deck:deck<0?y:Math.min(Math.max(y+.04,deck-1),Math.max(deck-.06,floor+1))
  }
  const rim:P[]=[]
  for(let i=0;i<n;i++){
    const [ax,az]=at(i),[bx,bz]=at(i+1),l=Math.hypot(bx-ax,bz-az),ring=i>=q.first&&i<q.last,nx=(bz-az)/l,nz=(ax-bx)/l,k=nx*(cx-ax)+nz*(cz-az)>0?1:-1
    const inward:P=[nx*k,0,nz*k],outward:P=[-nx*k,0,-nz*k],m=Math.ceil(l/2)
    const o=(t:number,d:number,y:number):P=>[mix(ax,bx,t)-inward[0]*d,y,mix(az,bz,t)-inward[2]*d]
    const decked=(t:number)=>crest(mix(ax,bx,t),mix(az,bz,t),true)>0
    // Along the ring only a low parapet closes the pit, over a small step.
    const top=(t:number)=>{const x=mix(ax,bx,t),z=mix(az,bz,t);return ring?ground(x,z)+.5:i?(decked(t)?crest(x,z):ground(x,z)+.16):Math.max(ground(x,z),mix(ground(ax,az),ground(bx,bz),t))+.16}
    for(let j=0;j<m;j++){
      const t=j/m,u=(j+1)/m,h=top(t),g=top(u),kerb=i===0||ring||!decked(t)||!decked(u)
      face(b,[o(t,0,floor),o(t,0,h),o(u,0,g),o(u,0,floor)],inward,0xb4b0a7,0,undefined,.5)
      face(b,[o(t,0,h),o(t,.3,h),o(u,.3,g),o(u,0,g)],UP,CONCRETE)
      const low=(t:number)=>ground(mix(ax,bx,t),mix(az,bz,t))-.5
      if(kerb)face(b,[o(t,.3,low(t)),o(t,.3,h),o(u,.3,g),o(u,.3,low(u))],outward,CONCRETE,0,undefined,.7)
    }
    // The railing meets the ones on the decks, which begin a little further on.
    if(i===0)rim.push(o(0,.15,top(0)),o(1,.15,top(1)))
    else if(i===1||i===n-1)for(let d=.4;d<Math.min(l,2.6);d+=.4){
      const t=i===1?d/l:1-d/l
      if(decked(t))break
      if(i===1)rim.push(o(t,.15,top(t)));else rim.unshift(o(t,.15,top(t)))
    }
    if(i===0||ring)collide({kind:'wall',id:'pit'+Math.round(cx)+'_'+i,x1:o(0,.15,0)[0],z1:o(0,.15,0)[2],x2:o(1,.15,0)[0],z2:o(1,.15,0)[2],
      y:Math.min(top(0),top(1))-.9,height:Math.abs(top(0)-top(1))+(ring?.95:2),thickness:.3})
  }
  railing(fine,rim,.95)
  // The passage under each leg, beside the wall below the grass.
  for(const [i,k] of [[1,1],[n,-1]]){
    const [ax,az]=at(i),[bx,bz]=at(i+k),l=Math.hypot(bx-ax,bz-az),ex=(bx-ax)/l,ez=(bz-az)/l
    const s=-ez*(cx-ax)+ex*(cz-az)>0?1:-1,nx=-ez*s*.03,nz=ex*s*.03,w=Math.min(l-.4,3.1),h=floor+2.15
    const o=(d:number,y:number,f=1):P=>[ax+ex*d+nx*f,y,az+ez*d+nz*f]
    face(b,[o(.3,floor),o(.3,h),o(.3+w,h),o(.3+w,floor)],[nx,0,nz],DARK)
    face(b,[o(.1,h,2),o(.1,h+.2,2),o(.5+w,h+.2,2),o(.5+w,h,2)],[nx,0,nz],0x8f8c85)
  }
}

/** The steel joints that cross the lanes where a leg leaves the ground. */
function joints(fine:Builder,roads:Roads,x:number,z:number){
  for(const s of roads.grid.within(x,z,24)){
    if(!s.elevated||s.road.width>8||s.road.tunnel)continue
    for(const n of [s.a,s.b]){
      if(Math.hypot(n.x-x,n.z-z)>24||n.links.every(q=>q.elevated))continue
      const k=n===s.a?1:-1,y=n===s.a?s.ya:s.yb,r=s.road.width/2,g=(s.yb-s.ya)/s.length*k
      const p=(d:number,v:number):P=>[n.x+s.dx*k*d-s.dz*v,y+g*d+.034,n.z+s.dz*k*d+s.dx*v]
      for(const [d,e,col] of [[.2,.26,0x8b8f90],[.26,.44,0x24221f],[.44,.5,0x8b8f90]])face(fine,[p(d,-r),p(e,-r),p(e,r),p(d,r)],UP,col)
    }
  }
}
/** Cable cabinets beside the canopies: well, place, size, colour, tags. */
const cabinets:[number,number,number,number,number,number,number,boolean][]=[
  [2,1.1,2.5,1,.42,1.35,0xa9acac,false],[7,-4.3,2.2,1.6,.6,1.45,0xb1afa9,true],[7,-1.7,1.5,.5,.42,1.05,0xd6d6d1,false]
]
function cabinet(b:Builder,w:Well,s:Space,ground:(u:number,v:number)=>number,[,u,v,l,d,h,col,tagged]:typeof cabinets[number],collide:(c:Collider)=>void){
  const y=ground(u,v),a=Math.atan2(w.uz,w.ux),[x,,z]=s.p(u,v,0)
  b.box(x,y+.03,z,l+.08,.16,d+.08,0x8d8b86,a)
  b.box(x,y+h/2+.05,z,l,h-.1,d,col,a,0,false,.75);b.box(x,y+h+.02,z,l+.06,.05,d+.06,colorScale(col,.9),a)
  collide({kind:'box',id:'cabinet'+Math.round(x*10),x,y,z,heading:a,width:l,length:d,height:h})
  if(!tagged)return
  const rng=random(97)
  for(const k of [-1,1])for(let i=0;i<9;i++){
    const m=u-l*.4+rng()*l*.68,n=y+.35+rng()*(h-.7),e=.08+rng()*.22,c=(rng()-.5)*.4,f=v+k*(d/2+.006)
    face(b,[s.p(m,f,n),s.p(m,f,n+.045),s.p(m+e,f,n+c+.045),s.p(m+e,f,n+c)],k>0?s.right:s.left,[0x2a2430,0x5b3f8c,0x34343a][i%3])
  }
}

let film:T.MeshStandardMaterial|undefined
export function glazing(){
  if(!film){
    film=new T.MeshStandardMaterial({name:'Canopy glass',vertexColors:true,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide,metalness:.35,roughness:.12})
    film.forceSinglePass=true
  }
  return film
}
/** Builds the mouths of one tile and returns their glass. */
export function stairwells(roads:Roads,ox:number,oz:number,b:Builder,fine:Builder,lamps:Lamp[],collide:(c:Collider)=>void){
  const glass=new Builder(),inside=(x:number,z:number)=>x>=ox&&z>=oz&&x<ox+TILE&&z<oz+TILE
  for(const [i,w] of wells.entries()){
    const s=space(w),[mx,,mz]=s.p(w.length/2,0,0)
    if(!inside(mx,mz))continue
    const ground=(u:number,v:number)=>{const [x,,z]=s.p(u,v,0);return roads.land.at(x,z)+CURB}
    if(w.style==='canopy')canopy(b,fine,glass,lamps,w,s,ground)
    else if(w.style==='slot')slot(b,fine,w,s,ground)
    else railed(b,fine,w,s,ground)
    for(const c of cabinets)if(c[0]===i)cabinet(b,w,s,ground,c,collide)
    // One solid block: nobody in the game takes the stairs.
    const out=w.width/2+w.wall,levels=[0,w.length].flatMap(u=>[ground(u,-out),ground(u,out)]),low=Math.min(...levels)-.3,back=w.style==='canopy'?.72:w.wall
    const [x,,z]=s.p((w.length-back)/2,0,0)
    collide({kind:'box',id:'stairs'+i,x,y:low,z,heading:Math.atan2(w.uz,w.ux),width:w.length+back,length:out*2,height:Math.max(...levels)-low+(w.style==='canopy'?2.7:1.1)})
  }
  for(const q of pits)if(inside(q.ring[0],q.ring[1])){pit(b,fine,roads,q,collide);joints(fine,roads,q.ring[0],q.ring[1])}
  return glass
}
