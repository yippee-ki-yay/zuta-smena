import plan from './plan.json'
import {sites,trails} from './ground'
import {shopPoint,type ShopFace} from '../frontage-trim'
import {CURB,inRing,random,TILE,type Heights} from '../geo'
import {UP,colorScale,unit,type Builder,type P,type UV} from '../mesh'
import type {Collider} from '../physics'

// What stands on the plots between the towers: hoardings, bare frames, cranes
// and site cabins, then the furniture of Linijski park and the Dorcol marina.
// All of it joins the two building batches of the map tile. Things are placed
// by their centre, so each one belongs to a single tile.
const SHADE=0x57534d,YELLOW=0xd9962b,RED=0xc0333a,CONCRETE=0xb3aea4,WHITE=0xe6e6e1,GREEN=0x3f9156,RUST=0x583636
export interface Frame {x:number;z:number;angle:number;length:number;depth:number;floors:number;story:number;rows?:number}
const along=(x:number,z:number)=>Math.atan2(z,x)
/** Raw concrete frames. The former station has a low frame beside the crane. */
export const frames:Frame[]=[
  {x:-1000,z:680,angle:along(27,224),length:128,depth:22,floors:5,story:3.6},
  {x:-924,z:619,angle:along(164,115),length:92,depth:19,floors:5,story:3.6},
  {x:-887,z:694,angle:along(-71,53),length:72,depth:22,floors:9,story:3.4},
  {x:401,z:-2177,angle:along(136,42),length:112,depth:32,floors:3,story:3.7,rows:4},
  {x:365,z:-2096,angle:along(59,91),length:68,depth:42,floors:2,story:3.7,rows:5},
  {x:-419,z:-22,angle:along(86,119),length:58,depth:19,floors:3,story:3.5}
]
/** x, z, height of the jib, its length and direction, colour. */
export const cranes:[number,number,number,number,number,number][]=[
  [-962,640,46,50,.4,YELLOW],[-976,748,52,52,-1.2,YELLOW],[-905,657,58,50,2.4,RED],[-943,724,49,46,-.5,YELLOW],
  [-1238,1200,44,50,.9,YELLOW],[-1150,1262,50,52,-2.5,YELLOW],[-1176,1186,55,46,2.2,YELLOW],[-1085,1300,42,48,-1.9,RED],
  [330,-2142,45,48,.2,YELLOW],[386,-2141,52,50,-.9,YELLOW],[440,-2140,44,46,-2.4,YELLOW],[346,-2054,42,42,-1.2,RED],[398,-2058,48,44,-2,YELLOW],
  [-451,-32,39,43,-.65,YELLOW]
]
/** x, z, direction, cabins in a row, rows, storeys. */
export const cabins:[number,number,number,number,number,number][]=[
  [-815,786,.62,5,2,2],[-772,742,.62,4,1,2],[-898,498,.47,6,2,2],[-930,464,-.31,4,1,2],
  [-1262,1236,-.9,6,1,2],[296,-2020,.42,4,1,1],[400,-1977,.42,6,1,1],[-1100,1310,.2,5,1,2],
  [-504,-78,-.35,5,1,2],[-548,64,.28,4,2,1]
]
type Pt=[number,number]
interface Kit {shell:Builder;fine:Builder;walls:Collider[];land:Heights;here:(x:number,z:number)=>boolean;ground:(x:number,z:number)=>number}

const face=(a:Pt,b:Pt):ShopFace=>{const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-6;return {x:a[0],z:a[1],u:(b[0]-a[0])/len,v:(b[1]-a[1])/len,len,angle:along(b[0]-a[0],b[1]-a[1])}}
const wall=(k:Kit,id:string,a:Pt,b:Pt,y:number,height:number,thickness=.16)=>k.walls.push({kind:'wall',id,x1:a[0],z1:a[1],x2:b[0],z2:b[1],y,height,thickness})
const pole=(k:Kit,id:string,x:number,z:number,radius:number,height:number)=>k.walls.push({kind:'pole',id,x,y:k.ground(x,z),z,radius,height})
/** Turns a point given along and across a direction into the map. */
const local=(x:number,z:number,angle:number)=>(a:number,b:number):Pt=>[x+Math.cos(angle)*a-Math.sin(angle)*b,z+Math.sin(angle)*a+Math.cos(angle)*b]

export const stationTile=(ox:number,oz:number)=>(ox===-1024||ox===-512)&&(oz===-512||oz===0)
function hoardings(k:Kit,board?:UV){
  for(const ring of [...plan.fences,plan.station])for(let i=0;i<ring.length;i+=2){
    const j=(i+2)%ring.length,s=face([ring[i],ring[i+1]],[ring[j],ring[j+1]]),n=Math.max(1,Math.round(s.len/6))
    // A plain red-brown wall runs beside the basin of the marina.
    const quay=ring[0]>0&&s.v*s.u<0&&Math.min(s.x,s.x+s.u*s.len)>400
    for(let q=0;q<n;q++){
      const a=s.len*q/n,b=s.len*(q+1)/n,A=shopPoint(s,a,0),B=shopPoint(s,b,0)
      if(!k.here((A[0]+B[0])/2,(A[2]+B[2])/2))continue
      const y=k.ground(A[0],A[2]),v=k.ground(B[0],B[2]),H=quay?3:3.1
      const p=(x:number,h:number,d=0):P=>{const w=(x-a)/(b-a);return shopPoint(s,x,y+(v-y)*w+h,d)}
      if(ring===plan.station){
        // Navy hoarding on concrete kickboards, with a brass stripe and
        // alternating printed panels facing away from the building site.
        const strip=(lo:number,hi:number,c:number)=>k.shell.quad(p(a,lo),p(a,hi),p(b,hi),p(b,lo),c)
        strip(-.4,.24,0x96938b);strip(.24,.34,0xc3a372);strip(.34,H,0x22334d)
        k.fine.box(A[0],y+1.48,A[2],.09,3.28,.14,0x667079,s.angle,0,false)
        const mid=(a+b)/2
        if(board&&q%3===1&&b-a>4.5){
          const l=mid-2.2,r=mid+2.2
          k.fine.quad(p(l,1.28,.025),p(l,2.16,.025),p(r,2.16,.025),p(r,1.28,.025),0xffffff,31,
            [board[2],board[1],board[0],board[3]])
        }else{
          const lo=q%2?2.55:.55,hi=3.1-lo
          for(const offset of [0,.12,.24])k.fine.quad(p(a,lo+offset,.02),p(a,lo+offset+.04,.02),p(b,hi+offset+.04,.02),p(b,hi+offset,.02),0x496178)
        }
      }else if(quay)k.shell.quad(p(a,-.4),p(a,H),p(b,H),p(b,-.4),0x9f6a64,15,[0,0,1,.6])
      else{
        const m=a+(b-a)*(q%2?.36:.64),t=a+(b-a)*(q%2?.7:.3)
        k.shell.quad(p(a,-.4),p(a,H),p(t,H),p(m,-.4),q%2?0xb5babb:0x8f9c9b)
        k.shell.quad(p(m,-.4),p(t,H),p(b,H),p(b,-.4),q%2?0x8f9c9b:0xb5babb)
      }
      k.fine.quad(p(a,H,-.05),p(a,H,.05),p(b,H,.05),p(b,H,-.05),0x6d7473)
      wall(k,(ring===plan.station?'bas-hoarding':'hoarding')+Math.round(A[0]*10)+'_'+Math.round(A[2]*10),[A[0],A[2]],[B[0],B[2]],Math.min(y,v)-.4,H+.6)
    }
  }
}
/** Beds of dark red begonias, one uneven cushion each, before a clipped hedge. */
function beds(k:Kit){
  for(const [x,z,angle] of plan.beds)if(k.here(x,z)){
    const at=local(x,z,angle),rng=random(Math.round(x*31+z*17)),y=k.ground(x,z),n=9,rows=4
    const top=Array.from({length:(n+1)*(rows+1)},(_,i):P=>{
      const c=i%(n+1),r=Math.floor(i/(n+1)),rim=!c||c===n||!r||r===rows
      const [u,v]=at((c/n-.5)*3.1+(rng()-.5)*.16,(r/rows-.5)*1.3-.35+(rng()-.5)*.12);return [u,y+(rim?-.02:.2+.2*rng()),v]
    })
    for(let r=0;r<rows;r++)for(let c=0;c<n;c++){
      const i=r*(n+1)+c;k.fine.quad(top[i],top[i+n+1],top[i+n+2],top[i+1],[0x9c2f3c,0x87263a,0xa93b45,0x4d5c33][Math.floor(rng()*4)])
    }
    const [c,d]=at(0,.68);k.fine.box(c,y+.32,d,3.4,.76,.5,0x3c5230,angle,0,false)
  }
}
function frame(k:Kit,f:Frame){
  const {x,z,angle,length,depth,floors,story}=f,at=local(x,z,angle),y=k.ground(x,z),m=k.shell
  const cols=Math.round(length/6.8),rows=f.rows??3,top=y+floors*story
  for(let j=1;j<=floors;j++){
    // The upper floors of a frame under way end short of one another.
    const cut=j===floors?.26:j===floors-1?.1:0,l=length*(1-cut),[a,b]=at(-length*cut/2,0)
    m.box(a,y+j*story-.15,b,l+2.2,.3,depth+2.2,CONCRETE,angle,0,false)
    // Inside, the floors lie in the shade of the next one.
    if(j<floors)m.box(a,y+j*story+.02,b,l,.05,depth,SHADE,angle,0,false)
    m.box(a,y+j*story-.33,b,l+1.6,.05,depth+1.6,SHADE,angle)
    // Yellow guard rails along the edges.
    for(const side of [-1,1]){
      const [u,v]=at(-length*cut/2,side*(depth/2+1.05))
      k.fine.box(u,y+j*story+1,v,l+2.1,.07,.05,0xc9a233,angle,0,false)
      k.fine.box(u,y+j*story+.5,v,l+2.1,.05,.05,0xc9a233,angle,0,false)
    }
  }
  for(let c=0;c<=cols;c++)for(let r=0;r<rows;r++){
    const short=c/cols>.74?1:c/cols>.9?2:0,h=(floors-short)*story+(short?0:1.1)
    // Short walls between the flats along both sides, columns in the middle.
    const deep=r&&r<rows-1?.55:3.2,[u,v]=at(length*(c/cols-.5),depth*(r/(rows-1)-.5)+(r?r<rows-1?0:-1.3:1.3))
    m.box(u,y+h/2-.3,v,.42,h+.6,deep,colorScale(CONCRETE,r&&r<rows-1?.55:.9),angle,0,false)
  }
  for(const c of [-.3,.18]){
    const [a,b]=at(length*c,0)
    m.box(a,(y+top)/2+.8,b,6,top-y+1.6,5,colorScale(CONCRETE,.84),angle,0,false)
  }
  // Timber formwork of the next slab.
  const [a,b]=at(-length*.3,0)
  m.box(a,top+.75,b,length*.24,.9,depth*.8,0xa07a48,angle,0)
  const id='frame'+Math.round(x)+'_'+Math.round(z)
  const c=[at(-length/2,-depth/2),at(length/2,-depth/2),at(length/2,depth/2),at(-length/2,depth/2)]
  c.forEach((p,i)=>wall(k,id+'_'+i,p,c[(i+1)%4],y-.5,floors*story+.5,.5))
}
/** One face of a lattice between two lines, as flat bars. */
function lattice(m:Builder,a:P,b:P,c:P,d:P,n:number,w:number,color:number){
  const mix=(p:P,q:P,t:number):P=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]
  const bar=(p:P,q:P,t:number)=>{
    // Widened within the plane of the face.
    const h=[(c[0]-a[0]),(c[1]-a[1]),(c[2]-a[2])] as P,l=Math.hypot(...h)||1,r=[(b[0]-a[0]),(b[1]-a[1]),(b[2]-a[2])] as P,e=Math.hypot(...r)||1
    const s:P=t?[h[0]/l*w,h[1]/l*w,h[2]/l*w]:[r[0]/e*w,r[1]/e*w,r[2]/e*w]
    m.quad(p,[p[0]+s[0],p[1]+s[1],p[2]+s[2]],[q[0]+s[0],q[1]+s[1],q[2]+s[2]],q,color)
  }
  bar(a,b,1);bar(c,d,1)
  for(let i=0;i<n;i++){
    const s=i/n,e=(i+1)/n
    if(i%2)bar(mix(a,b,s),mix(c,d,e),0);else bar(mix(c,d,s),mix(a,b,e),0)
  }
}
function crane(k:Kit,[x,z,h,jib,angle,color]:typeof cranes[number],i:number){
  const y=k.ground(x,z),m=k.shell,at=local(x,z,angle),q=(a:number,b:number,v:number):P=>{const [u,w]=at(a,b);return [u,y+v,w]}
  const s=1,n=Math.round(h/3.4),corners:Pt[]=[[-s,-s],[s,-s],[s,s],[-s,s]]
  m.box(x,y+.4,z,5,1.1,5,CONCRETE,angle,0,false)
  corners.forEach(([a,b],j)=>{const [c,d]=corners[(j+1)%4];lattice(m,q(a,b,.9),q(a,b,h),q(c,d,.9),q(c,d,h),n,.17,color)})
  // Triangular jib with its counterweight, cab and the head with the ties.
  const reach=(from:number,to:number,rise:number)=>{
    const c=Math.max(3,Math.round(Math.abs(to-from)/3))
    lattice(m,q(from,-.7,h+.4),q(to,-.7,h+.4),q(from,0,h+rise),q(to,0,h+rise),c,.15,color)
    lattice(m,q(from,.7,h+.4),q(to,.7,h+.4),q(from,0,h+rise),q(to,0,h+rise),c,.15,color)
    m.quad(q(from,-.7,h+.4),q(to,-.7,h+.4),q(to,-.55,h+.4),q(from,-.55,h+.4),color)
  }
  reach(1,jib,1.9);reach(-1,-13,1.5)
  const [a,b]=at(-11.4,0);m.box(a,y+h-.6,b,2.6,2.8,1.5,0x8c8a86,angle)
  const [c,d]=at(1.9,1.4);m.box(c,y+h-.9,d,1.8,2.1,1.3,0xe3e2dc,angle)
  corners.forEach(([a,b])=>m.quad(q(a,b,h),q(a+.16,b,h),q(.1,0,h+6.5),q(0,0,h+6.5),color))
  for(const end of [jib*.62,-11])m.quad(q(0,0,h+6.5),q(end,0,h+1.8),q(end,0,h+1.9),q(0,0,h+6.62),0x4a4845)
  const hook=jib*(.35+.4*((i*7)%5)/5)
  k.fine.quad(q(hook,-.03,h+.3),q(hook,.03,h+.3),q(hook,.03,h*.45),q(hook,-.03,h*.45),0x3c3a38)
  pole(k,'crane'+i,x,z,1.5,h)
}
function cabin(k:Kit,x:number,z:number,angle:number,level:number,color=WHITE){
  const y=k.ground(x,z)+level*2.55,at=local(x,z,angle)
  k.shell.box(x,y+1.25,z,6,2.5,2.4,color,angle)
  if(color!==WHITE)return
  for(const side of [-1,1])for(const [a,w,h,v] of [[-1.5,1.3,1.1,1.5],[1.7,side>0?.9:1.3,side>0?2.05:1.1,side>0?1.08:1.5]]){
    const [p,q]=at(a,side*1.215);k.fine.box(p,y+v,q,w,h,.02,side>0&&h>2?0x9aa0a2:0x2f3a42,angle,0,false)
  }
}
function camp(k:Kit,[x,z,angle,n,rows,levels]:typeof cabins[number],index:number){

  const at=local(x,z,angle),pitch=6.25
  for(let r=0;r<rows;r++){
    const across=(r-(rows-1)/2)*5.2
    for(let i=0;i<n;i++){
      const [a,b]=at((i-(n-1)/2)*pitch,across),high=(i*5+r*3+index)%4?levels:1
      for(let l=0;l<high;l++)cabin(k,a,b,angle,l,index%3===2&&i===n-1?(l?0x9b3b32:0x31597c):WHITE)
    }
    wall(k,'camp'+index+'_'+r,at(-n*pitch/2,across),at(n*pitch/2,across),k.ground(x,z)-.3,levels*2.6,2.4)
  }
}

/** A flat path just above the lawn, following the ground. */
function ribbon(k:Kit,line:number[],half:number,color:number,rise:number,kind=0){
  const pts:Pt[]=[]
  for(let i=0;i+3<line.length;i+=2){
    const l=Math.hypot(line[i+2]-line[i],line[i+3]-line[i+1]),n=Math.max(1,Math.round(l/3))
    for(let j=0;j<n;j++)pts.push([line[i]+(line[i+2]-line[i])*j/n,line[i+1]+(line[i+3]-line[i+1])*j/n])
  }
  pts.push([line.at(-2)!,line.at(-1)!])
  const edge=pts.map((p,i)=>{
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/l*half,z=(b[0]-a[0])/l*half
    return [[p[0]+x,p[1]+z],[p[0]-x,p[1]-z]].map(([u,v]):P=>[u,k.ground(u,v)+rise,v])
  })
  let run=0
  for(let i=1;i<pts.length;i++){
    const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]),[a,b]=edge[i-1],[c,d]=edge[i]
    if(k.here(pts[i][0],pts[i][1])){
      k.fine.quad(a,c,d,b,color,kind,[0,run/3,half/1.5,(run+l)/3],1,UP)
    }
    run+=l
  }
}
function disc(m:Builder,k:Kit,x:number,z:number,r:number,rise:number,color:number,n=20){
  const p=(i:number):P=>{const a=i*2*Math.PI/n,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;return [u,k.ground(u,v)+rise,v]}
  for(let i=0;i<n;i++)m.tri([x,k.ground(x,z)+rise,z],p(i+1),p(i),color,0,UP)
}
/** White roof of joined circles with a round hole in each. */
function canopy(k:Kit,x:number,z:number,angle:number){
  const at=local(x,z,angle),y=k.ground(x,z)+3.9,m=k.fine,n=14
  for(const [i,[a,b,r]] of ([[-11,1,4.4],[-4.5,-1.6,5],[2.8,1.4,4.6],[9.4,-.8,4.2],[-7.6,-5.6,3.2],[6.4,5.4,3.2]] as const).entries()){
    const [u,v]=at(a,b),lift=i*.012,p=(j:number,q:number,h:number):P=>[u+Math.cos(j*2*Math.PI/n)*q,y+h+lift,v+Math.sin(j*2*Math.PI/n)*q],hole=r*.36
    for(let j=0;j<n;j++){
      m.quad(p(j+1,hole,.3),p(j+1,r,.3),p(j,r,.3),p(j,hole,.3),WHITE,0,undefined,1,UP)
      m.quad(p(j,hole,0),p(j,r,0),p(j+1,r,0),p(j+1,hole,0),0xc9cac6)
      m.quad(p(j,r,0),p(j,r,.3),p(j+1,r,.3),p(j+1,r,0),WHITE)
      m.quad(p(j,hole,0),p(j,hole,.3),p(j+1,hole,.3),p(j+1,hole,0),0xd4d5d1)
    }
    const [c,d]=at(a+(i%2?r*.68:-r*.68),b)
    if(trails.some(t=>nearLine(t.line,c,d)<t.half+.5))continue
    const base=k.ground(c,d);m.tube([c,base,d],[c,y,d],.11,WHITE,6)
    pole(k,'canopy'+Math.round(c)+'_'+Math.round(d),c,d,.14,3.8)
  }
}
export function nearLine(line:number[],x:number,z:number){
  let best=Infinity
  for(let i=0;i+3<line.length;i+=2){
    const dx=line[i+2]-line[i],dz=line[i+3]-line[i+1],t=Math.max(0,Math.min(1,((x-line[i])*dx+(z-line[i+1])*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(line[i]+dx*t-x,line[i+1]+dz*t-z))
  }
  return best
}
/** Trails, play places and seats of the finished part of Linijski park. */
function park(k:Kit){
  const look={gravel:[0xd6ccbe,.05,15],track:[0x8a4a45,.055,0],cycle:[0x7f8294,.065,0]} as const
  for(const {kind,half,line} of trails){
    const [color,rise,surface]=look[kind];ribbon(k,line,half,color,rise,surface)
    if(kind==='cycle')for(let i=0;i+3<line.length;i+=2){
      // Dashes along the middle of the cycle path.
      const s=face([line[i],line[i+1]],[line[i+2],line[i+3]])
      for(let d=1;d+1.5<s.len;d+=4.5){
        const p=(x:number,o:number):P=>{const q=shopPoint(s,x,0,o);q[1]=k.ground(q[0],q[2])+.075;return q}
        if(k.here(s.x+s.u*d,s.z+s.v*d))k.fine.quad(p(d,.05),p(d,-.05),p(d+1.5,-.05),p(d+1.5,.05),0xe8e8e4,0,undefined,1,UP)
      }
    }
  }
  // Seats beside the cycle path: a white block with a back of bent tube.
  const cycle=trails.find(t=>t.kind==='cycle')!.line
  for(let i=4,n=0;i+3<cycle.length;i+=4,n++){
    const s=face([cycle[i],cycle[i+1]],[cycle[i+2],cycle[i+3]]),side=n%2?1:-1,[x,,z]=shopPoint(s,s.len/2,0,side*2.6)
    if(!k.here(x,z)||!inPark(x,z)||trails.some(t=>t.kind!=='cycle'&&nearLine(t.line,x,z)<t.half+.9))continue
    const y=k.ground(x,z);k.fine.box(x,y+.23,z,2.2,.46,.55,0xe2e1dc,s.angle)
    const [bx,,bz]=shopPoint(s,s.len/2,0,side*2.86);k.fine.box(bx,y+.68,bz,1.7,.32,.05,0xb98a57,s.angle,0,false)
    pole(k,'seat'+n,x,z,.5,.8)
  }
  // Black lamps with a flat round head.
  for(let i=2,n=0;i+3<cycle.length;i+=4,n++){
    const s=face([cycle[i],cycle[i+1]],[cycle[i+2],cycle[i+3]]),[x,,z]=shopPoint(s,s.len*.4,0,n%2?-2.4:2.4)
    if(!k.here(x,z)||trails.some(t=>nearLine(t.line,x,z)<t.half+.3))continue
    const y=k.ground(x,z);k.fine.tube([x,y,z],[x,y+5,z],.06,0x2c2d2e,5);k.fine.tube([x,y+4.93,z],[x,y+5.05,z],.42,0x2c2d2e,10,.3)
    k.fine.tube([x,y+5.05,z],[x,y+5.06,z],.3,0x2c2d2e,10,.01);pole(k,'park-lamp'+n,x,z,.1,5)
  }
  for(const [x,z,a] of [[-272,-2124,0],[187,-2055,.35]])if(k.here(x,z))canopy(k,x,z,a)
  // These places are kept free of trees by OPEN in survey.py. The play circle, two turquoise pads and their climbing frames.
  if(k.here(158,-2062)){
    disc(k.fine,k,158,-2062,9,.05,0xb9483f,28);disc(k.fine,k,155,-2064,4.6,.062,0x2f6fae);disc(k.fine,k,162.5,-2059.5,3.1,.062,0x5bb3b8)
    for(const [x,z,h] of [[154,-2064,3.4],[157,-2066,2.6],[162,-2060,2.2]]){
      const y=k.ground(x,z);k.fine.tube([x,y,z],[x,y+h,z],.09,0xd8b23c,6);k.fine.tube([x,y+h*.72,z],[x,y+h,z],1.1,0xd8b23c,8,.1);pole(k,'play'+x,x,z,.3,h)
    }
    k.fine.box(160,k.ground(160,-2066)+.9,-2066,.5,1.8,3.4,0x3b8f8c,.5);pole(k,'slide',160,-2066,.7,1.8)
  }
  for(const [x,z] of [[-85,-2113],[101,-2056]])if(k.here(x,z))disc(k.fine,k,x,z,6,.05,0x7cb5bd,24)
  for(const [x,z,a] of [[-212,-2113,.1],[32,-2072,.35]])if(k.here(x,z)){
    const y=k.ground(x,z),at=local(x,z,a);k.fine.box(x,y+1.5,z,5,3,3.6,0xe5e3dd,a);k.fine.box(x,y+3.08,z,5.6,.16,4.2,0x55585a,a)
    const [u,v]=at(0,1.81);k.fine.box(u,y+1.5,v,4.6,2.6,.03,0xd0763a,a,0,false)
    for(const [d,w,h,c] of [[-1.4,1.1,1.5,0x2f6f78],[.3,1.5,.9,0xe9d9b0],[1.7,.7,1.9,0x8f3b30]]){const [e,f]=at(d,1.83);k.fine.box(e,y+.3+h/2,f,w,h,.03,c,a,0,false)}
    const [p,q]=at(0,-1.82);k.fine.box(p,y+1.6,q,2.6,1.3,.03,0x2f3a42,a,0,false)
    wall(k,'kiosk'+x,at(-2.5,0),at(2.5,0),y-.2,3.2,3.6)
  }
}
const inPark=(x:number,z:number)=>x>-289&&x<242&&z> -2141&&z< -2017
/** The green truss footbridge over the park and Dunavska. */
function footbridge(k:Kit){
  if(!k.here(69,-2066))return
  const a:Pt=[78.36,-2109.4],b:Pt=[60.07,-2021.57],s=face(a,b),m=k.shell,y=Math.max(k.ground(...a),k.ground(...b))+5.5,p=(d:number,v:number,o:number)=>shopPoint(s,d,v,o)
  const mid=p(s.len/2,0,0);m.box(mid[0],y-.14,mid[2],s.len+1.6,.28,3,0xa98a62,s.angle)
  for(const o of [-1.5,1.5]){
    lattice(m,p(0,y,o),p(s.len,y,o),p(0,y+2.4,o),p(s.len,y+2.4,o),36,.16,GREEN)
    m.quad(p(0,y-.35,o),p(0,y+.12,o),p(s.len,y+.12,o),p(s.len,y-.35,o),GREEN)
  }
  for(const t of [.02,.36,.68,.975])for(const o of [-1.1,1.1]){
    const [x,,z]=p(s.len*t,0,o),g=k.ground(x,z);m.tube([x,g-.3,z],[x,y-.2,z],.2,GREEN,6);pole(k,'park-bridge'+t+o,x,z,.24,5)
  }
  // The mapped third flight, west of the bridge, would hang over the lane of
  // Cara Uroša, which lies closer here than it does in the street.
  for(const [from,to] of [[a,[80.67,-2121.42]],[b,[70.88,-2018.64]]] as Pt[][]){
    const f=face(from as Pt,to as Pt),g=k.ground(...to as Pt),n=14
    for(let i=0;i<n;i++){
      const h=y-(y-g)*(i+1)/n,q=shopPoint(f,f.len*(i+.5)/n,0,0);m.box(q[0],h,q[2],f.len/n+.02,.16,2.2,0xb7b3aa,f.angle)
    }
    for(const o of [-1.1,1.1]){
      m.quad(shopPoint(f,0,y-.35,o),shopPoint(f,0,y+.1,o),shopPoint(f,f.len,g+.2,o),shopPoint(f,f.len,g-.2,o),GREEN)
      m.quad(shopPoint(f,0,y+1,o),shopPoint(f,0,y+1.08,o),shopPoint(f,f.len,g+1.15,o),shopPoint(f,f.len,g+1.07,o),GREEN)
    }
    const end=shopPoint(f,f.len*.75,0,0);wall(k,'park-stairs'+Math.round(end[0]),[end[0],end[2]],to as Pt,g-.2,2,2.2)
  }
}
/** The unfinished white ramp and the spoil of the next part of the park. */
function extension(k:Kit){
  if(!k.here(372,-1976))return
  const m=k.shell,hub:Pt=[372,-1976],top=5
  for(const [i,[end,low]] of ([[[316,-2003],3.4],[[423,-1951],.5],[[349,-1970],4]] as [Pt,number][]).entries()){
    const s=face(hub,end),n=Math.round(s.len/7),base=k.ground(...hub),y=(d:number)=>base+top+(low-top)*d/s.len
    const p=(d:number,v:number,o:number)=>shopPoint(s,d,y(d)+v,o)
    m.quad(p(0,0,-1.5),p(0,0,1.5),p(s.len,0,1.5),p(s.len,0,-1.5),0xd9d6cf,15,[0,0,1,s.len/3])
    m.quad(p(0,-.5,-1.5),p(0,-.5,1.5),p(s.len,-.5,1.5),p(s.len,-.5,-1.5),0x9d9a93)
    for(const o of [-1.5,1.5])m.quad(p(0,-.5,o),p(0,1.05,o),p(s.len,1.05,o),p(s.len,-.5,o),0xe9e8e3)
    for(let j=1;j<n;j++){
      const [x,h,z]=p(s.len*j/n,-.5,0),g=k.ground(x,z)
      if(h-g>1)m.box(x,(h+g)/2-.2,z,.6,h-g+.4,1.8,0xc9c6be,s.angle,0,false)
      pole(k,'ramp'+i+'_'+j,x,z,.9,h-g+1)
    }
  }
  // A spoil heap 6 m high.
  const rng=random(77),n=16,x=452,z=-1938,rings=[[20,0],[13,3.4],[5,5.7]].map(([r,h])=>Array.from({length:n},(_,i):P=>{
    const a=i*2*Math.PI/n,d=r*(.86+.28*rng()),u=x+Math.cos(a)*d*1.15-Math.sin(a)*d*.25,v=z+Math.sin(a)*d*.72+Math.cos(a)*d*.3
    return [u,k.ground(u,v)+h-(h?0:.3),v]
  }))
  // Shared corners with their own shade: loose earth has no flat faces.
  const first=m.size,put=(p:P)=>{const u=p[0]-x,v=p[2]-z,l=Math.hypot(u,v)/.45||1;m.vert(p,unit([u/l,1,v/l]),0,0,colorScale(0x9c8260,.84+.3*rng()),0)}
  rings.flat().forEach(put);put([x,k.ground(x,z)+6.1,z])
  for(let i=0;i<n;i++){
    const j=(i+1)%n,at=(r:number,q:number)=>first+r*n+q
    for(const r of [0,1])m.indices.push(at(r,i),at(r+1,i),at(r+1,j),at(r,i),at(r+1,j),at(r,j))
    m.indices.push(at(2,i),at(3,0),at(2,j))
  }
  pole(k,'spoil',x,z,13,5)
}

const WATER=71.3
/** Berths along the pontoon and the east bank: x, z, direction, length. */
export function berths(){
  const list:[number,number,number,number][]=[],rng=random(431)
  const quay=(a:Pt,b:Pt,sides:number[],gap:number)=>{
    const s=face(a,b)
    for(const side of sides)for(let d=2;d<s.len-1;d+=gap){
      const l=5.6+rng()*3.2
      if(rng()<.1)continue
      const [x,,z]=shopPoint(s,d+(rng()-.5)*.4,0,side*(1.4+l/2));list.push([x,z,s.angle+side*Math.PI/2+(rng()-.5)*.08,l])
    }
  }
  quay([443,-2064],[499,-2148],[-1,1],3.2);quay([474,-2068],[545,-2172],[1],3.3)
  return list.filter(([x,z,a,l])=>[-.6,.6].every(t=>inRing(x+Math.cos(a)*l*t,z+Math.sin(a)*l*t,basin)))
}
export const basin=[410.3,-2055.3,418.1,-2038.7,433.8,-2029,441.8,-2029.9,456.9,-2045.3,468.3,-2063.2,472.8,-2061,545.9,-2168.2,556.8,-2173.4,554,-2199,510.7,-2210,508.2,-2198.9,480.9,-2192.6,477.1,-2180.8,487.4,-2176.8,418.9,-2076.5]
function boat(m:Builder,[x,z,angle,l]:[number,number,number,number],i:number){
  const at=local(x,z,angle),w=l*.15,p=(a:number,b:number,v:number):P=>{const [u,q]=at(a*l,b*w);return [u,WATER+v,q]},h=.55+l*.05
  const hull=i%9===4?0x2f4a63:0xe8e9e6,deck:Pt[]=[[-.5,-1],[.16,-1],[.5,0],[.16,1],[-.5,1]]
  deck.forEach(([a,b],j)=>{
    const [c,d]=deck[(j+1)%5]
    m.quad(p(a*.93,b*.8,-.15),p(a,b,h),p(c,d,h),p(c*.93,d*.8,-.15),hull)
    m.tri(p(-.1,0,h),p(c,d,h),p(a,b,h),0xcfcac0,0,UP)
  })
  const [c,d]=at(l*.04,0);m.box(c,WATER+h+.42,d,l*.34,.85,w*1.35,0xf0f0ec,angle,0,false)
  const [e,f]=at(l*.1,0);m.box(e,WATER+h+.5,f,l*.26,.42,w*1.38,0x28343c,angle,0,false)
}
function marina(k:Kit){
  if(k.here(433,-2066)){
    // A small round tower of the old power station stands by the basin.
    const tx=433,tz=-2066,y=WATER-.6;k.shell.tube([tx,y,tz],[tx,y+8,tz],3,0xc9bfa6,8,3,15);k.shell.tube([tx,y+8,tz],[tx,y+9.4,tz],3.4,0xb9ae95,8,2.6,15)
  }
  berths().forEach((b,i)=>{if(k.here(b[0],b[1]))boat(k.fine,b,i)})
  // The rusty coal gantry across the inner end of the basin.
  const g=face([479.9,-2088.7],[561.4,-2034.9])
  if(!k.here(520,-2062))return
  const y=k.ground(565,-2030),p=(d:number,v:number,o:number)=>shopPoint(g,d,y+v,o),m=k.shell,L=g.len
  for(const o of [-3.6,3.6])lattice(m,p(0,12,o),p(L,12,o),p(0,18,o),p(L,18,o),16,.36,RUST)
  for(const v of [12,18])lattice(m,p(0,v,-3.6),p(L,v,-3.6),p(0,v,3.6),p(L,v,3.6),16,.28,RUST)
  for(const d of [L*.2,L*.88])for(const o of [-3.6,3.6]){
    const [x,,z]=p(d,0,o),low=k.ground(x,z)
    lattice(m,[x,low-1,z],[x,y+12,z],[x+g.u*2.6,low-1,z+g.v*2.6],[x+g.u*2.6,y+12,z+g.v*2.6],5,.4,RUST)
    pole(k,'gantry'+Math.round(d)+o,x+g.u*1.3,z+g.v*1.3,1.4,12)
  }
}
/** The red and white chimney of the heating plant. */
export const chimney={x:727,z:-1917,r:3.4,h:100}
function stack(k:Kit){
  const {x,z,r,h}=chimney
  if(!k.here(x,z))return
  const y=k.ground(x,z),n=8,at=(i:number)=>r*(1-.42*i/n)
  for(let i=0;i<n;i++)k.shell.tube([x,y+h*i/n-.5*+!i,z],[x,y+h*(i+1)/n,z],at(i),i%2?0xb8443a:0xdedad2,14,at(i+1))
  k.shell.tube([x,y+h*.93,z],[x,y+h*.945,z],at(n)+.8,0x77736d,14)
  pole(k,'dunav-chimney',x,z,r,30)
}
export function scenery(shell:Builder,fine:Builder,walls:Collider[],ox:number,oz:number,land:Heights,board?:UV){
  const near=(x:number,z:number)=>x>ox-120&&x<ox+TILE+120&&z>oz-120&&z<oz+TILE+120
  if(!sites.some(s=>near((s.west+s.east)/2,(s.north+s.south)/2)||s.east>ox&&s.west<ox+TILE&&s.south>oz&&s.north<oz+TILE)&&!near(-24,-2079)&&!near(chimney.x,chimney.z))return
  const k:Kit={shell,fine,walls,land,here:(x,z)=>x>=ox&&x<ox+TILE&&z>=oz&&z<oz+TILE,ground:(x,z)=>land.at(x,z)+CURB}
  hoardings(k,board);beds(k)
  frames.forEach(f=>{if(k.here(f.x,f.z))frame(k,f)})
  cranes.forEach((c,i)=>{if(k.here(c[0],c[1]))crane(k,c,i)})
  cabins.forEach((c,i)=>{if(k.here(c[0],c[1]))camp(k,c,i)})
  park(k);footbridge(k);extension(k);marina(k);stack(k)
}
