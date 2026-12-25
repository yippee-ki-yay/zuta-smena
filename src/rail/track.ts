import {CURB,TILE} from '../geo'
import type {Builder,P} from '../mesh'
import type {Collider} from '../physics'
import {END,START,ballast,bearing,bed,gaps,faceAt,place,railTop,type Gap} from './ground'

// Ballast, rails and overhead line between the station viaduct and the tunnel.
// From the streets only the masts, the wires and the edge of the ballast show,
// so the rails are plain and disappear with the other fine detail.

/** [distance along the line, metres to the right of it] */
type Course=[number,number][]
const IN=END+7.5
const main:Course[]=[
  [[START,-4.6],[80,-3.9],[161,-3.5],[219,-3.4],[301,-2.6],[390,-2.3],[900,-2.05],[IN,-2.3]],
  [[START,2.7],[115,3.6],[219,3.3],[301,2.8],[390,2.4],[900,2.1],[IN,2.3]]
]
const sidings:Course[]=[
  [[START,-18.15],[42,-16.9],[75,-13.1],[101,-10.1],[161,-3.5]],
  [[START,17],[46,15.4],[96,10],[132,6.9],[161,3.5]],
  [[START,24.2],[35,23.2],[79,17.7],[132,6.9]]
]
// Two short tracks end behind the platforms of the station.
const stubs:Course[]=[[[9,-11.4],[101,-10.1]],[[9,9.5],[96,10]]]
const crossovers:Course[]=[[[219,-3.4],[264,.1],[301,2.8]],[[219,3.3],[264,.1],[301,-2.6]]]
const offset=(c:Course,s:number)=>{
  for(let i=1;i<c.length;i++)if(s<=c[i][0]||i===c.length-1){
    const [a,u]=c[i-1],[b,v]=c[i]
    return u+(v-u)*(s-a)/(b-a)
  }
  return c[0][1]
}
export const at=(s:number,r:number,y:number):P=>{const [x,z]=place(s,r);return [x,y,z]}
/** Where a bridge carries the ballast between its two fascias. */
export const decks=[gaps.omladinskih,gaps.tosin].map((g:Gap)=>{
  const ends=[-g.half,g.half].flatMap(r=>[faceAt(g.a,r),faceAt(g.b,r)])
  return [Math.min(...ends)-1.4,Math.max(...ends)+1.4] as const
})
const onDeck=(s:number)=>decks.some(([a,b])=>s>=a&&s<=b)
const inside=(ox:number,oz:number,x:number,z:number)=>x>=ox&&z>=oz&&x<ox+TILE&&z<oz+TILE

const STONE=0x7f766b,STEEL=0x9a7a63,TIE=0xa39e94,MAST=0x8f9694,WIRE=0x4b4744
function beds(ox:number,oz:number,b:Builder){
  // Closer steps through the yard and the bend, and one at each end of a deck.
  const marks=new Set([START,IN])
  for(let s=8;s<IN;s+=s<170||s>1560?6:16)marks.add(s)
  for(const [a,c] of decks)for(const s of [a,a-.01,c,c+.01])marks.add(s)
  const list=[...marks].sort((a,c)=>a-c)
  for(let i=1;i<list.length;i++){
    const s=list[i-1],e=list[i],[x,z]=place((s+e)/2)
    if(e-s<.1||!inside(ox,oz,x,z))continue
    const deck=onDeck((s+e)/2),row=(d:number):P[]=>{
      const top=railTop(d)-.1,foot=deck?top-.38:bed(d)+CURB-.12,l=ballast(d,false),r=ballast(d,true),out=deck?.45:1.15
      return [at(d,-l-out,foot),at(d,-l,top),at(d,r,top),at(d,r+out,foot)]
    }
    const p=row(s),q=row(e)
    for(let j=1;j<4;j++){
      b.quad(p[j-1],p[j],q[j],q[j-1],STONE,0,[0,0,1,1],j===2?1:.8)
    }
  }
}
function rails(ox:number,oz:number,f:Builder,course:Course){
  const first=course[0][0],last=course[course.length-1][0]
  const cuts=[...new Set([...course.map(c=>c[0]),...Array.from({length:Math.ceil((last-first)/24)},(_,i)=>first+i*24)])].sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){
    const s=cuts[i-1],e=cuts[i],[x,z]=place((s+e)/2)
    if(e-s<.1||!inside(ox,oz,x,z))continue
    const u=offset(course,s),v=offset(course,e),y=railTop(s),w=railTop(e)
    for(const k of [-.7175,.7175]){
      f.quad(at(s,u+k-.036,y),at(e,v+k-.036,w),at(e,v+k+.036,w),at(s,u+k+.036,y),0xb4b2ab,15)
      for(const o of [-.036,.036])f.quad(at(s,u+k+o,y-.11),at(s,u+k+o,y),at(e,v+k+o,w),at(e,v+k+o,w-.11),STEEL)
    }
    for(let d=s+.6;d<e;d+=1.3){
      const r=offset(course,d),h=railTop(d)-.055
      f.quad(at(d-.14,r-1.25,h),at(d+.14,r-1.25,h),at(d+.14,r+1.25,h),at(d-.14,r+1.25,h),TIE)
    }
  }
}
/** Supports of the overhead line, kept off the bridges. */
const supports=(()=>{
  const list:number[]=[40,92,144]
  for(let s=196;s<END-8;s+=52){
    let d=s
    for(const g of Object.values(gaps) as Gap[]){
      const a=Math.min(faceAt(g.a,-g.half),faceAt(g.a,g.half))-3,c=Math.max(faceAt(g.b,-g.half),faceAt(g.b,g.half))+3
      if(d>a&&d<c)d=d-a<c-d?a:c
    }
    if(d-list[list.length-1]>16)list.push(d)
  }
  return list
})()
function overhead(ox:number,oz:number,b:Builder,f:Builder,collide:(c:Collider)=>void){
  const contact=5.6,carrier=6.95
  supports.forEach((s,i)=>{
    const y=railTop(s),a=bearing(s),yard=s<170
    const lines=yard?[...main,...sidings].filter(c=>c[c.length-1][0]>s):main
    const post:number[]=[]
    for(const k of [-1,1]){
      const r=k*(ballast(s,k>0)+1),[x,z]=place(s,r)
      post.push(r)
      if(!inside(ox,oz,x,z))continue
      b.box(x,bed(s)+.25,z,.6,.6,.6,0xaaa79f,a)
      b.box(x,y+3.3,z,.2,8.1,.24,MAST,a,0,false)
      collide({kind:'pole',id:'rail-mast'+i+k,x,y:bed(s),z,radius:.2,height:8})
      if(yard)continue
      const t=offset(main[k<0?0:1],s)
      b.tube(at(s,r,y+carrier+.1),at(s,t-k*.2,y+carrier+.02),.035,MAST,4)
      b.tube(at(s,r,y+contact+.25),at(s,t+k*.35,y+carrier-.02),.03,MAST,4)
      b.tube(at(s,t+k*.9,y+contact+.6),at(s,t-k*.25,y+contact+.04),.02,MAST,4)
      f.tube(at(s,r-k*.12,y+carrier+.1),at(s,r-k*.5,y+carrier+.09),.075,0x5b3a2c,6)
      f.tube(at(s,r-k*.12,y+contact+.28),at(s,r-k*.5,y+contact+.44),.075,0x5b3a2c,6)
    }
    const [cx,cz]=place(s)
    if(yard&&inside(ox,oz,cx,cz)){
      // One girder across the fan of tracks.
      for(const h of [7.25,7.75])b.tube(at(s,post[0],y+h),at(s,post[1],y+h),.06,MAST,4)
      const n=Math.ceil((post[1]-post[0])/1.6),step=(post[1]-post[0])/n
      for(let j=0;j<n;j++)f.tube(at(s,post[0]+j*step,y+(j%2?7.75:7.25)),at(s,post[0]+(j+1)*step,y+(j%2?7.25:7.75)),.03,MAST,3)
      for(const c of lines){const t=offset(c,s);b.tube(at(s,t,y+7.25),at(s,t,y+contact+.05),.035,MAST,4)}
    }
    const e=supports[i+1]??END+2,[mx,mz]=place((s+e)/2)
    if(!inside(ox,oz,mx,mz))return
    for(const c of lines){
      const end=Math.min(e,c[c.length-1][0]),m=(s+end)/2
      if(end-s<4)continue
      const p=(d:number,h:number)=>at(d,offset(c,d),railTop(d)+h)
      // Drawn thicker than they are, or they would shimmer against the sky.
      f.tube(p(s,contact),p(m,contact-.03),.016,WIRE,3);f.tube(p(m,contact-.03),p(end,contact),.016,WIRE,3)
      const sag=(t:number)=>carrier-(yard?0:3.2*t*(1-t))
      if(yard)continue
      for(let j=0;j<6;j++)f.tube(p(s+(end-s)*j/6,sag(j/6)),p(s+(end-s)*(j+1)/6,sag((j+1)/6)),.016,WIRE,3)
    }
  })
  // The last bay of the wires that hang from the station viaduct.
  const [x,z]=place(18)
  if(inside(ox,oz,x,z))for(const c of [...main,...sidings])f.tube(at(START-9,offset(c,START),83.704+5.77),at(supports[0],offset(c,supports[0]),railTop(supports[0])+contact),.016,WIRE,3)
}
/** Platforms of the halt at Tošin bunar, with a rail along the drop. */
function halt(ox:number,oz:number,b:Builder,f:Builder){
  const from=1484,to=1590
  for(let s=from;s<to;s+=106/8){
    const e=s+106/8,[x,z]=place((s+e)/2)
    if(!inside(ox,oz,x,z))continue
    for(const k of [-1,1]){
      const p=(d:number,r:number,h:number)=>at(d,k*r,railTop(d)+h)
      b.quad(p(s,3.8,.5),p(e,3.8,.5),p(e,7.6,.5),p(s,7.6,.5),0xb3b0a7,2,[0,0,e-s,3.8])
      b.quad(p(s,3.8,-.6),p(s,3.8,.5),p(e,3.8,.5),p(e,3.8,-.6),0xa19d94,3,[0,0,e-s,1.1],.7)
      b.quad(p(s,7.6,-1),p(s,7.6,.5),p(e,7.6,.5),p(e,7.6,-1),0xa19d94,3,[0,0,e-s,1.5],.7)
      f.quad(p(s,4.6,.515),p(e,4.6,.515),p(e,4.75,.515),p(s,4.75,.515),0xe6dfc8)
      for(const h of [1.05,1.6])b.tube(p(s,7.5,h),p(e,7.5,h),.025,0x9da3a2,4)
      for(let j=0;j<6;j++)f.tube(p(s+(e-s)*j/6,7.5,.5),p(s+(e-s)*j/6,7.5,1.6),.025,0x9da3a2,4)
    }
  }
  for(const s of [from,to])for(const k of [-1,1]){
    const [x,z]=place(s,k*5.7)
    if(!inside(ox,oz,x,z))continue
    const y=railTop(s)
    b.quad(at(s,k*3.8,y-1),at(s,k*3.8,y+.5),at(s,k*7.6,y+.5),at(s,k*7.6,y-1),0xa19d94,3,[0,0,3.8,1.5],.7)
  }
  // A plain shelter on each side.
  for(const [s,k] of [[1531,-1],[1527,1]]){
    const [x,z]=place(s,k*6.5),y=railTop(s)+.5,a=bearing(s)
    if(!inside(ox,oz,x,z))continue
    b.box(x,y+2.45,z,1.8,.12,6.4,0x6c7376,a)
    const [u,v]=place(s,k*7.25)
    b.box(u,y+1.3,v,.06,1.9,6,0x9fb0b4,a)
    for(const d of [-2.9,2.9]){const [p,q]=place(s+d,k*5.8);b.box(p,y+1.2,q,.08,2.4,.08,0x6c7376,a,0,false)}
  }
}
/** The platforms on the viaduct end in ramps, with a buffer stop behind each
 * track that ends there. */
function station(ox:number,oz:number,b:Builder){
  const [x,z]=place(4)
  if(!inside(ox,oz,x,z))return
  const top=83.5+.648,foot=railTop(6)-.12
  for(const [v,w] of [[-39.1,5.1],[-20.5,7.22],[.59,7.27],[11.85,4.95]]){
    const l=-10.99-v-w/2,r=l+w,a=START-.02,e=START+5.5
    b.quad(at(a,l,top),at(e,l,foot),at(e,r,foot),at(a,r,top),0xb9beb8,3,[0,0,w*.6,3])
    for(const k of [l,r])b.tri(at(a,k,foot-.3),at(a,k,top),at(e,k,foot),0xa3a5a0,0)
    b.quad(at(a,l,foot-.4),at(a,l,top),at(a,r,top),at(a,r,foot-.4),0xa3a5a0)
  }
  for(const c of stubs){
    const [s,r]=c[0],[x,z]=place(s-.4,r),y=railTop(s),a=bearing(s)
    b.box(x,y+.55,z,2.6,.35,.3,0xb4392c,a)
    for(const k of [-1,1]){const [u,v]=place(s,r+k*.72);b.box(u,y+.2,v,.16,1,.7,0x4c4a47,a)}
  }
}
export function track(ox:number,oz:number,b:Builder,f:Builder,collide:(c:Collider)=>void){
  beds(ox,oz,b)
  for(const c of [...main,...sidings,...stubs,...crossovers])rails(ox,oz,f,c)
  overhead(ox,oz,b,f,collide)
  halt(ox,oz,b,f)
  station(ox,oz,b)
}
