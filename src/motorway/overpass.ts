import {d2Seg,mix,type Roads} from '../geo'
import type {Lamp} from '../lighting'
import {type Builder,type P,sub,cross} from '../mesh'
import type {AddCollider} from '../spans/sections'
import {YAW,across,along,place} from './cut'
import {HALF,crossings,pipes,type Crossing,type Pipes} from './crossings'

// Bodies of the bridges listed in crossings.ts, each built as one piece: a
// wide deck with planters and footways, two shallow boxes below with a dark
// recess between them, and what they stand on.

const CONCRETE=0xa9a196,SOFFIT=0x9a9086,EDGE=0x9a968c,WALL=0xb6b2a8,COBBLE=0x9b988f,RED=0xae3228,WHITE=0xd9d6cd
const at=(u:number,v:number,y:number):P=>{const p=place(u,v);return [p.x,y,p.z]}
const axis=(u:number,v:number):P=>{const p=place(u,v),o=place(0,0);return [p.x-o.x,0,p.z-o.z]}
const ALONG=axis(1,0),ACROSS=axis(0,1),UP:P=[0,1,0],DOWN:P=[0,-1,0]
const flip=(a:P):P=>[-a[0],-a[1],-a[2]]
const dot=(a:P,b:P)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
/** A quad that faces `out`, whichever way its corners run. */
function face(b:Builder,p:P[],out:P,col:number,kind=0,ao=1,uv:[number,number,number,number]=[0,0,1,1]){
  const [a,c,d,e]=p
  if(dot(cross(sub(c,a),sub(d,a)),out)>0)b.quad(a,c,d,e,col,kind,uv,ao);else b.quad(e,d,c,a,col,kind,[uv[2],uv[1],uv[0],uv[3]],ao)
}
const block=(b:Builder,u:number,v:number,y:number,w:number,h:number,d:number,col:number,kind=0,ao=1)=>{
  const p=place(u,v);b.box(p.x,y,p.z,w,h,d,col,YAW,kind,true,ao)
}
/** Strokes of the letters on the legs, on a grid of 4 by 6. */
const LETTERS:Record<string,number[][]>={
  Н:[[0,0,0,6],[4,0,4,6],[0,3,4,3]],Б:[[0,0,0,6],[0,6,4,6],[0,3.4,3.6,3.4],[3.8,.4,3.8,3.2],[0,0,3.6,0]],
  Г:[[0,0,0,6],[0,6,4,6]],N:[[0,0,0,6],[0,6,4,0],[4,0,4,6]],B:[[0,0,0,6],[0,6,3.4,6],[0,3.2,3.6,3.2],[0,0,3.6,0],[3.6,3.2,3.4,6],[3.7,0,3.7,3.2]],
  G:[[0,0,0,6],[0,6,4,6],[0,0,4,0],[4,0,4,2.7],[2.2,2.7,4,2.7]],О:[[0,0,0,6],[4,0,4,6],[0,0,4,0],[0,6,4,6]],
  В:[[0,0,0,6],[0,6,3.4,6],[0,3.2,3.6,3.2],[0,0,3.6,0],[3.6,3.2,3.4,6],[3.7,0,3.7,3.2]],И:[[0,0,0,6],[0,0,4,6],[4,0,4,6]]
}
function letter(b:Builder,c:string,u:number,v:number,y:number,side:number,size:number){
  // Read from the lanes, so the two sides run opposite ways.
  const k=-side,w=size/6
  for(const [a,g,d,h] of LETTERS[c]??[]){
    const l=Math.hypot(d-a,h-g)||1,nx=-(h-g)/l*.42,ny=(d-a)/l*.42
    const p=(x:number,q:number):P=>at(u+k*(x-2)*w,v-side*.03,y+(q-3)*w)
    face(b,[p(a-nx,g-ny),p(d-nx,h-ny),p(d+nx,h+ny),p(a+nx,g+ny)],side>0?flip(ACROSS):ACROSS,WHITE)
  }
}
function railing(b:Builder,u:number,half:number,y:(v:number)=>number,top:number){
  const n=11,q=(v:number,h:number,o=0)=>at(u+o,v,y(v)+h)
  for(let i=0;i<n;i++){
    const v=mix(-half,half,i/n),w=mix(-half,half,(i+1)/n)
    face(b,[q(v,1.14,-.09),q(w,1.14,-.09),q(w,1.14,.09),q(v,1.14,.09)],UP,top)
    for(const o of [-1,1])face(b,[q(v,1.08,o*.09),q(w,1.08,o*.09),q(w,1.14,o*.09),q(v,1.14,o*.09)],o>0?ALONG:flip(ALONG),top)
    for(const o of [-1,1])face(b,[q(v,.24,o*.02),q(w,.24,o*.02),q(w,.3,o*.02),q(v,.3,o*.02)],o>0?ALONG:flip(ALONG),0x4d4a45)
    block(b,u,v,y(v)+.6,.07,1.1,.07,0x4d4a45)
  }
  // Pickets read as one dark comb from either side.
  for(let v=-half;v<half;v+=.19)for(const o of [-1,1])face(b,[q(v,.28),q(v+.045,.28),q(v+.045,1.09),q(v,1.09)],o>0?ALONG:flip(ALONG),0x55524c)
}
function planters(b:Builder,u:number,[v0,v1]:[number,number],y:(v:number)=>number){
  for(let v=v0+3;v<v1-3;v+=2.55){
    const h=y(v)+.14
    block(b,u,v,h+.28,.85,.56,2.42,0x8b8373,3,.7)
    // Low juniper that spills over the rim.
    for(const [d,w,t] of [[-.62,.78,.3],[.1,.95,.42],[.75,.7,.26]])block(b,u+Math.sin(v*3+d)*.07,v+d,h+.56+t/2-.05,w,t,.95,[0x4c5a30,0x5d6b38,0x46532c][Math.floor((v+d)*7)&1],0,.55)
  }
}
function carry(c:Crossing,roads:Roads,b:Builder,fine:Builder,lamps:Lamp[],add:AddCollider){
  const half=c.half??HALF
  const list=c.roads.map(id=>roads.byId.get(id)!).filter(Boolean)
  if(list.length!==c.roads.length)return
  const points=list.flatMap(r=>r.segments.flatMap(s=>[[across(s.a.x,s.a.z),s.ya],[across(s.b.x,s.b.z),s.yb]])).sort((a,q)=>a[0]-q[0])
  const y=(v:number)=>{
    const k=points.findIndex(p=>p[0]>=v)
    if(k<=0)return points[k<0?points.length-1:0][1]
    const [a,h]=points[k-1],[e,g]=points[k]
    return e-a<.8?(h+g)/2:mix(h,g,(v-a)/(e-a))
  }
  const [u0,u1]=c.edge
  const lanes=list.map(r=>{const s=r.segments[r.segments.length>>1];return [along((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2),r.width/2]}).sort((a,q)=>a[0]-q[0])
  const inner=lanes.length>1?[lanes[0][0]+lanes[0][1],lanes[1][0]-lanes[1][1]]:undefined
  const first=lanes[0][0]-lanes[0][1],last=lanes.at(-1)![0]+lanes.at(-1)![1]
  const ground=roads.land.at(...(({x,z})=>[x,z] as [number,number])(place((u0+u1)/2,14.5)))
  const land=(u:number,v:number)=>{const p=place(u,v);return roads.land.at(p.x,p.z)}
  const strip=(a:number,e:number,h:number,out:P,col:number,kind=0,v0=-half,v1=half,ao=1)=>{
    for(let v=v0;v<v1-.01;v+=6){
      const w=Math.min(v1,v+6)
      face(b,[at(a,v,y(v)+h),at(e,v,y(v)+h),at(e,w,y(w)+h),at(a,w,y(w)+h)],out,col,kind,ao,[a,v,e,w])
    }
  }
  const upright=(u:number,lo:(v:number)=>number,hi:(v:number)=>number,out:P,col:number,kind=0,v0=-half,v1=half,ao=1)=>{
    for(let v=v0;v<v1-.01;v+=3){
      const w=Math.min(v1,v+3)
      face(b,[at(u,v,lo(v)),at(u,v,hi(v)),at(u,w,hi(w)),at(u,w,lo(w))],out,col,kind,ao,[v,0,w,1])
    }
  }
  const back=flip(ALONG)
  // Footways behind a kerb, and the reserve between the carriageways.
  strip(u0,first,.14,UP,0xbdb8ac,2);strip(last,u1,.14,UP,0xbdb8ac,2)
  upright(first,v=>y(v),v=>y(v)+.14,ALONG,0x99958c);upright(last,v=>y(v),v=>y(v)+.14,back,0x99958c)
  for(const k of [-1,1]){
    // The footway runs out onto the bank.
    const v=k*half,w=k*(half+5)
    for(const [a,e] of [[u0,first],[last,u1]])face(b,[at(a,v,y(v)+.14),at(e,v,y(v)+.14),at(e,w,land(e,w)+.12),at(a,w,land(a,w)+.12)],UP,0xbdb8ac,2,1,[a,0,e,5])
  }
  // Kerb stones and planters stop where a road at the end of the deck widens.
  const clear=(u:number):[number,number]=>{
    const free=(v:number)=>{
      const {x,z}=place(u,v)
      return ![...roads.grid.at(x,z)].some(s=>!s.elevated&&d2Seg(s,x,z)<(s.road.width/2+.9)**2)
    }
    const end=(k:number)=>{let v=k*half;while(k*v>12&&!free(v))v-=k*.5;return v}
    return [end(-1),end(1)]
  }
  planters(b,first-.62,clear(first-.62),y);planters(b,last+.62,clear(last+.62),y)
  if(inner){
    const [a,e]=inner,wide=e-a>4
    strip(a,e,.16,UP,wide?0x66753f:0x8d8478,wide?0:2)
    upright(a,v=>y(v),v=>y(v)+.16,back,0xb8b4aa);upright(e,v=>y(v),v=>y(v)+.16,ALONG,0xb8b4aa)
    if(wide)for(const u of [a,e])strip(u-(u===e?.35:0),u+(u===a?.35:0),.165,UP,0xb8b4aa)
  }
  railing(fine,u0+.18,half,y,c.striped?0x9c2b2a:0x4a423c);railing(fine,u1-.18,half,y,c.striped?0x9c2b2a:0x4a423c)
  for(const [u,out] of [[u0,back],[u1,ALONG]] as [number,P][])upright(u,v=>y(v)-.72,v=>y(v)+.2,out,EDGE,3,-half,half,.8)
  // Underside: thin side slabs, and boxes that deepen toward the banks.
  const fins=c.kind==='fins',stand=fins?21:22.5
  const depth=(v:number)=>1+(fins?.8:.7)*Math.min(1,(v/18)**2)
  const mid=(u0+u1)/2,recess=inner?(fins?1.5:1):0
  const halves=inner?[[u0,mid-recess],[mid+recess,u1]]:[[u0,u1]]
  strip(u0,u1,-.34,DOWN,0x4c4844,0,-half,half)
  for(const [u,out] of [[u0,ALONG],[u1,back]] as [number,P][])upright(u+(u===u0?.16:-.16),v=>y(v)-.72,v=>y(v)-.34,out,0x6a655f)
  const boxes:number[][]=[]
  for(const [a,e] of halves){
    const o0=a===u0?a+2.8:a,o1=e===u1?e-2.8:e
    if(fins)boxes.push([o0,o1])
    else for(let i=0;i<3;i++){const u=mix(o0+.75,o1-.75,i/2);boxes.push([u-.65,u+.65])}
  }
  for(const [a,e] of boxes)for(let v=-stand;v<stand-.01;v+=3.5){
    const w=Math.min(stand,v+3.5),lo=y(v)-depth(v),hi=y(w)-depth(w)
    face(b,[at(a,v,lo),at(e,v,lo),at(e,w,hi),at(a,w,hi)],DOWN,SOFFIT,3,1,[a,v,e,w])
    face(b,[at(a,v,lo),at(a,v,y(v)-.34),at(a,w,y(w)-.34),at(a,w,hi)],back,CONCRETE,0,.62)
    face(b,[at(e,v,lo),at(e,v,y(v)-.34),at(e,w,y(w)-.34),at(e,w,hi)],ALONG,CONCRETE,0,.62)
  }
  for(const k of [-1,1]){
    const inward=k>0?flip(ACROSS):ACROSS
    // Cobbled slope up to the deck. In front of it, under the fins, a wall.
    const foot=fins?16.95:15.7,base=ground+(fins?1.42:.18),head=stand+3,top=y(k*head)-.36
    // Never through the lanes, where the bank is level with the street.
    const slope=(v:number)=>Math.min(y(k*v)-.36,Math.max(mix(base,top,(v-foot)/(head-foot)),...[u0,(u0+u1)/2,u1].map(u=>land(u,k*v)+.12)))
    for(let i=0;i<4;i++){
      const v=mix(foot,head,i/4),w=mix(foot,head,(i+1)/4)
      face(b,[at(u0,k*v,slope(v)),at(u1,k*v,slope(v)),at(u1,k*w,slope(w)),at(u0,k*w,slope(w))],UP,COBBLE,3,.75,[u0,v,u1,w])
    }
    for(const [u,dir,out] of [[u0,-1,back],[u1,1,ALONG]] as [number,number,P][]){
      const far=u+dir*(fins?2.2:5)
      // The slope fans out into the grass past the edge of the deck.
      if(fins)face(b,[at(u,k*foot,ground-.6),at(u,k*foot,base),at(u,k*head,top),at(u,k*head,land(u,k*head)-.6)],out,WALL,3,.8)
      else face(b,[at(u,k*foot,base),at(far,k*foot,land(far,k*foot)-.05),at(far,k*head,land(far,k*head)-.05),at(u,k*head,top)],UP,COBBLE,3,.85,[0,0,5,8])
      // Side wall below the last metres of the deck.
      const n=u-dir*.35
      for(let v=stand;v<half;v+=3)face(b,[at(n,k*v,land(n,k*v)-.6),at(n,k*v,y(k*v)-.3),at(n,k*Math.min(half,v+3),y(k*Math.min(half,v+3))-.3),at(n,k*Math.min(half,v+3),land(n,k*Math.min(half,v+3))-.6)],out,c.striped&&k<0&&dir>0?RED:WALL,3,.8)
    }
    if(fins){
      const v=k*16.6
      block(b,mid,v,ground+.55,u1-u0+4,1.72,.32,WALL,3,.6)
      // Scrawled block letters along the wall.
      for(let u=u0+1,i=0;u<u1-1;i++){
        const w=.5+(i*7919%5)*.11
        if(i%9<6)face(b,[at(u,v-k*.17,ground+.42),at(u+w,v-k*.17,ground+.42),at(u+w-.06,v-k*.17,ground+1.05+(i%3)*.05),at(u+.05,v-k*.17,ground+1.08)],inward,i%4===3?0x5b5b60:0x33343a)
        u+=w+.17
      }
      fine.tube(at(u0-2,v,ground+1.72),at(u1+2,v,ground+1.72),.055,0x8d98a8,5)
      for(let u=u0-1.5;u<u1+2;u+=2.4)block(fine,u,v,ground+1.55,.06,.36,.06,0x8d98a8)
      for(const [a,e] of boxes)for(let i=0;i<5;i++){
        const u=mix(a+1.1,e-1.1,i/4),soffit=(v:number)=>y(v)-depth(v)+.05
        // Front edge leans over the wall. Three bands when it is painted.
        const lo=ground+1.42,edge=(t:number)=>17.75-t*1.15,rear=20.6
        const bands=c.striped&&k<0?[0xc9cbc9,0x26346e,0xb33a33]:[CONCRETE]
        bands.forEach((col,j)=>{
          const t=j/bands.length,g=(j+1)/bands.length,hi=soffit(k*17),p=(s:number)=>mix(lo,hi,s)
          for(const [o,out] of [[-.175,back],[.175,ALONG]] as [number,P][])
            face(b,[at(u+o,k*edge(t),p(t)),at(u+o,k*edge(g),p(g)),at(u+o,k*rear,p(g)),at(u+o,k*rear,p(t))],out,col,0,.8)
          face(b,[at(u-.175,k*edge(t),p(t)),at(u-.175,k*edge(g),p(g)),at(u+.175,k*edge(g),p(g)),at(u+.175,k*edge(t),p(t))],inward,col,0,.92)
        })
      }
    }else{
      const text=c.letters![k>0?0:1],v0=19.6
      boxes.forEach(([a,e],i)=>{
        const u=(a+e)/2,w=e-a+.15,lo=slope(v0)-.3,hi=y(k*v0)-depth(v0)+.05
        block(b,u,k*(v0+.8),(lo+hi)/2,w,hi-lo,1.6,CONCRETE,3,.7)
        face(b,[at(u-w/2,k*(v0-.015),lo+.3),at(u-w/2,k*(v0-.015),hi-.06),at(u+w/2,k*(v0-.015),hi-.06),at(u+w/2,k*(v0-.015),lo+.3)],inward,RED)
        letter(b,text[k>0?text.length-1-i:i]??'',u,k*(v0-.015),(lo+.3+hi)/2,k,Math.min(1,hi-lo-.55))
      })
      const p=at(u0-1,k*19.4,ground),q=at(u1+1,k*19.4,ground)
      add({kind:'wall',id:'legs'+c.name+k,x1:p[0],z1:p[2],x2:q[0],z2:q[2],y:ground+.5,height:3,thickness:.4})
    }
    if(fins){
      const p=at(u0-2,k*16.6,ground),q=at(u1+2,k*16.6,ground)
      add({kind:'wall',id:'low'+c.name+k,x1:p[0],z1:p[2],x2:q[0],z2:q[2],y:ground-.3,height:2.1,thickness:.36})
    }
  }
  // Small lights under the boxes, two rows to a carriageway.
  for(const [a,e] of halves)for(const v of [-10,-4.5,4.5,10]){
    const u=(a+e)/2,h=y(v)-depth(v)
    block(b,u,v,h-.06,.42,.12,.22,0xfff0cc,12)
    if(Math.abs(v)>9){const q=at(u,v,h-.2);lamps.push({x:q[0],y:q[1],z:q[2],warm:true,reach:13})}
  }
  // Cars stay between the planters and off the reserve.
  const stop=(u:number,id:string,t:number)=>{
    const [v0,v1]=clear(u),n=Math.ceil((v1-v0)/11),step=(v1-v0)/n
    for(let i=0;i<n;i++){
      const v=v0+i*step,p=at(u,v,y(v)),q=at(u,v+step,y(v+step)),lo=Math.min(p[1],q[1])-.1
      add({kind:'wall',id:'over'+c.name+id+i,x1:p[0],z1:p[2],x2:q[0],z2:q[2],y:lo,height:Math.max(p[1],q[1])+.85-lo,thickness:t})
    }
  }
  stop(first-.62,'a',.85);stop(last+.62,'b',.85)
  if(inner)for(const [i,u] of [inner[0]+.25,inner[1]-.25].entries())stop(u,'m'+i,.2)
}
/** Two plate girders with a pair of lagged pipes between them. */
function heating(p:Pipes,deck:number|undefined,roads:Roads,b:Builder,add:AddCollider){
  const top=(p.y??deck??0)+.75,low=top-1.75,mid=(low+top)/2,l=p.v*2,col=0xa9aeb4
  for(const k of [-1,1]){
    const u=p.u+k*1.7
    block(b,u,0,mid,.05,1.7,l,col)
    block(b,u,0,top,.34,.06,l,0x6d7078,14);block(b,u,0,low,.34,.06,l,0x6d7078,14)
    for(let v=-p.v+2;v<p.v;v+=3)block(b,u+k*.09,v,mid,.14,1.66,.05,v%2>1?0x9a7a55:0x7f848c)
    b.tube(at(p.u+k*.62,-p.v-1.5,top-.35),at(p.u+k*.62,p.v+1.5,top-.35),.45,0xb4b7ba,10,.45,14)
  }
  for(let v=-p.v+2;v<p.v;v+=6)block(b,p.u,v,low+.15,3.4,.16,.2,0x60646b)
  if(p.panels)for(const k of [-1,1])for(let i=0;i<20;i++){
    // White hoardings hung on the girders, a few with faded paint.
    const v=mix(-p.v+2,p.v-2,(i+.5)/20)
    block(b,p.u+k*1.95,v,mid+.05,.06,1.62,2.34,i%7===3?0xb9c4d6:i%5===2?0xd8b9ab:0xe0dcdc)
  }
  for(const k of [-1,1]){
    const q=at(p.u,k*(p.v-1),0),g=roads.land.at(q[0],q[2])
    block(b,p.u,k*(p.v-1),(g-1+low)/2,4.4,low-g+1,2.6,p.pier?0xb3a894:RED,3,.7)
    add({kind:'box',id:'pipe'+p.u+k,x:q[0],y:g-.5,z:q[2],width:4.4,length:2.6,height:low-g+.5,heading:YAW})
  }
  if(!p.pier)return
  const q=at(p.u,0,0),g=roads.land.at(q[0],q[2])
  block(b,p.u,0,low-.65,4,1.3,1.3,0xd0c7b2,3)
  for(const k of [-1,1])b.tube(at(p.u+k*1.2,0,g-.4),at(p.u+k*1.2,0,low-1.2),.42,0xc9c0ab,12,.42,3)
  add({kind:'pole',id:'pipes'+p.u,x:q[0],y:g,z:q[2],radius:.8,height:low-g})
}
const centre=(c:Crossing)=>place((c.edge[0]+c.edge[1])/2,0)
export function overpasses(ox:number,oz:number,roads:Roads,b:Builder,fine:Builder,lamps:Lamp[],add:AddCollider){
  const inside=({x,z}:{x:number;z:number})=>x>=ox&&z>=oz&&x<ox+512&&z<oz+512
  for(const c of crossings)if(inside(centre(c)))carry(c,roads,b,fine,lamps,add)
  for(const p of pipes)if(inside(place(p.u,0))){
    const near=crossings.find(c=>p.u>c.edge[0]-12&&p.u<c.edge[1]+12),s=near&&roads.byId.get(near.roads[0])?.segments[2]
    heating(p,s?.ya,roads,b,add)
  }
}
