// Shared parts for the models along Vojvode Stepe, Ustanička and at Jajinci.
import {tilePlots} from './tile-plots.mjs'
import {lerp} from './kit.mjs'
import {level,quad,walls,pose,facing,guard} from './brdo-kit.mjs'
export {level,quad,walls,pose,facing,guard}

const raw=tilePlots([[2,7],[2,8],[3,8],[3,9],[2,4],[2,10],[1,8],[1,6],[2,5],[5,13],[6,15]])
export const area=p=>p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0)/2
/** Outlines always run the same way round, so walls() faces outwards. */
export const wind=p=>area(p)<0?p.slice().reverse():p
export function plot(site,id){const q=raw(site,id);return {...q,plan:wind(q.plan)}}

/** A casement with a white frame, cross bars and a sill. */
export function casement(m,x,y,z,w,h,{frame=0xf3f2ee,glass=0x3e4c56,leaves=2,bar=.68,sill=0xcfcac0}={}){
  m.reflect(()=>m.wall(glass,x,y,z+.03,w,h))
  if(!m.near){m.box(frame,x,y+h/2,z+.04,w+.1,.1,.06,'b');return}
  for(const s of [-1,1]){m.box(frame,x+s*w/2,y,z+.05,.1,h+.1,.1,'b');m.box(frame,x,y+s*h/2,z+.05,w+.1,.1,.1,'b')}
  for(let i=1;i<leaves;i++)m.box(frame,x-w/2+i*w/leaves,y,z+.05,.08,h,.08,'btd')
  if(bar)m.box(frame,x,y-h/2+h*bar,z+.05,w,.07,.08,'blr')
  if(sill)m.box(sill,x,y-h/2-.1,z+.1,w+.24,.09,.24,'b')
}
/** An outdoor unit of an air conditioner. */
export function unit(m,x,y,z){
  if(!m.near)return
  m.box(0xe8e8e4,x,y,z+.26,.86,.6,.34);m.rod(0x3c4245,[x+.13,y,z+.43],[x+.13,y,z+.445],.23,10,.23,true)
}
/** Extrude an outline to a height that varies with the place. */
export function sloped(m,col,plan,low,top,roof){
  const c=plan.reduce((s,p)=>[s[0]+p[0]/plan.length,s[1]+p[1]/plan.length],[0,0])
  plan.forEach((a,i)=>{
    const b=plan[(i+1)%plan.length],w=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<.01)return
    quad(m,col,[a[0],low,a[1]],[b[0],low,b[1]],[b[0],top(...b),b[1]],[a[0],top(...a),a[1]],[(b[1]-a[1])/w,0,(a[0]-b[0])/w])
    const p=[c[0],top(...c),c[1]],q=[a[0],top(...a),a[1]],r=[b[0],top(...b),b[1]]
    const up=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])
    m.tri(roof,p,...(up>0?[q,r]:[r,q]))
  })
}
/** A flight of solid steps down along +z, from height a at z0 to b at z1. */
export function flight(m,x,z0,a,z1,b,w,col=0xb9b3a8,foot=.5){
  const n=Math.max(1,m.near?Math.round((a-b)/.155):Math.round((a-b)/.5)),d=(z1-z0)/n
  for(let i=0;i<n;i++){const y=lerp(a,b,(i+1)/n);m.box(i%2?col:m.near?0xada79c:col,x,(y+b-foot)/2,z0+(i+.5)*d,w,y-b+foot,d,'bd')}
}
/** A standing bronze figure facing +z. `arms` are two directions from the shoulder. */
export function figure(m,y,s=1,{col=0x4a4f4a,coat=0,arms=[[-.25,-.62,.12],[.25,-.62,.12]],stride=.2,cap=0}={}){
  const k=m.near,n=k?9:5,p=(a,b,c)=>[a*s,y+b*s,c*s]
  const ball=(a,b,c,r,h,d)=>m.ball(m.shade(col,.06),...p(a,b,c),r*s,h*s,d*s,n,k?7:4)
  const rod=(a,b,r,t=r)=>m.rod(col,p(...a),p(...b),r*s,k?8:4,t*s,true)
  for(const q of [-1,1]){const f=q*stride;rod([q*.1,.92,0],[q*.13,.48,f*.7+.04],.105,.08);rod([q*.13,.48,f*.7+.04],[q*.14,.08,f],.078,.055);ball(q*.14,.05,f+.07,.06,.05,.14)}
  if(coat)m.lathe(col,0,y+.5*s,0,[[.29*s,0],[.25*s,.4*s],[.2*s,.55*s]],n,0,true)
  ball(0,.98,0,.19,.14,.14);rod([0,.95,0],[0,1.42,.01],.165,.2);ball(0,1.36,.02,.235,.13,.15)
  rod([0,1.42,.01],[0,1.56,.03],.062,.058);ball(0,1.67,.04,.088,.125,.105)
  if(cap)m.drum(col,0,y+1.77*s,.05*s,.115*s,.07*s,n,.12*s)
  arms.forEach(([a,b,c,out=0],i)=>{const q=i?1:-1,e=[q*(.23+out)+a*.5,1.4+b*.5,c*.35];rod([q*.23,1.4,0],e,.062,.05);rod(e,[q*.23+a,1.4+b,c],.05,.036);ball(q*.23+a,1.4+b,c,.045,.05,.045)})
}
/** A wall between two curved edges: a segmental gable, its roof and its rim. */
export function lunette(m,col,w,y,rise,z,depth,roof,{rim=0,over=.25,base=0}={}){
  const n=m.near?16:8,R=(w*w/4+rise*rise)/(2*rise),h=x=>Math.sqrt(Math.max(0,R*R-x*x))-R+rise
  for(let i=0;i<n;i++){
    const a=-w/2+w*i/n,b=-w/2+w*(i+1)/n,A=y+h(a),B=y+h(b)
    quad(m,col,[a,y-base,z],[b,y-base,z],[b,B,z],[a,A,z],[0,0,1])
    quad(m,col,[a,y-base,z-depth],[b,y-base,z-depth],[b,B,z-depth],[a,A,z-depth],[0,0,-1])
    quad(m,roof,[a,A+.12,z+over],[b,B+.12,z+over],[b,B+.12,z-depth],[a,A+.12,z-depth],[0,1,0])
    if(rim){quad(m,rim,[a,A-.22,z+over],[b,B-.22,z+over],[b,B+.12,z+over],[a,A+.12,z+over],[0,0,1]);quad(m,rim,[a,A-.22,z+over],[b,B-.22,z+over],[b,B-.22,z],[a,A-.22,z],[0,-1,0])}
  }
}
/** An arched opening with a surround; `w` and `h` are the glass alone. */
export function lancet(m,x,y,z,w,h,{trim=0xf0ede4,glass=0x38434b,t=.16}={}){
  m.reflect(()=>m.archFill(glass,x,y+h-w/2,z+.04,w/2,w/2,m.near?10:5,h-w/2))
  if(m.near&&t)m.arch(trim,x,y+h-w/2,z+.05,w/2+t,w/2+t,t,.14,10,h-w/2)
}
/** An octagonal or round dome on a drum with narrow windows. */
export function drum(m,y,r,h,{wall,trim,roof,glass=0x38434b,sides=8,cap=.5,win=.42,eave=.25,arches=false}){
  const ph=Math.PI/sides,R=r/Math.cos(ph)
  m.lathe(wall,0,y,0,[[R,-.6],[R,h]],sides,ph,false)
  for(let i=0;i<sides;i++)m.at(0,0,0,i*2*Math.PI/sides,()=>{
    const w=2*r*Math.tan(ph);lancet(m,0,y+h*.2,r,win,h*.62,{trim,glass,t:arches?.3:.1})
    if(m.near&&arches)for(const s of [-1,1])m.rod(trim,[s*w/2,y,r],[s*w/2,y+h-.1,r],.13,6)
  })
  m.lathe(trim,0,y,0,[[R,h-.2],[R+eave,h-.05],[R+eave,h+.12],[0,h+.13]],sides,ph,false)
  m.lathe(roof,0,y+h+.1,0,[[R+eave*.8,0],[R*.86,cap*.55],[R*.5,cap*.88],[0,cap]],m.near?24:sides,ph)
}
/** The headings of n equal faces round an axis. */
export const turns=n=>Array.from({length:n},(_,i)=>i*2*Math.PI/n)
