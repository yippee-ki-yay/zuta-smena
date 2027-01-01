// The terminal of Aerodrom Nikola Tesla is 650 m long, so four sites share its
// one outline: the hall, the long pier with gates C in two halves, and pier A.
// d runs along the runways (south-east), e across them (south-west).
import {range,pi,sin,cos,atan2} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {ribbon,clip,plane,bridge,edge,level,WHITE,PANEL,GRAPHITE,GLASS} from './airport-kit.mjs'
export const d=[.8492,.5281],e=[-.5281,.8492]
const plot=tilePlots([[-27,-3],[-27,-2]])
export const ID=23926058
/** Cuts, as [axis, least, greatest]: metres along d and along e. */
export const HALL=[[d,-11967,1e9],[e,-1e9,6262]],PIER_A=[[d,-11967,1e9],[e,6262,1e9]]
export const C_EAST=[[d,-12168,-11967]],C_WEST=[[d,-1e9,-12168]]
export function part(at,cuts){
  let {plan,low,high}=plot(at,ID)
  const seams=[]
  for(const [n,lo,hi] of cuts)for(const [k,v] of [[1,hi],[-1,-lo]]){
    if(Math.abs(v)>=1e9)continue
    const limit=v-k*(n[0]*at[0]+n[1]*at[1]),normal=n.map(x=>x*k)
    plan=clip(plan,normal,limit);seams.push([normal,limit])
  }
  // A wall on the seam to the next site stays out.
  const open=(a,b)=>seams.some(([n,l])=>[a,b].every(p=>Math.abs(n[0]*p[0]+n[1]*p[1]-l)<.02))
  const ground=p=>level({here:v=>v,pos:[0,0,0]},at,p[0],p[1])
  const walls=plan.map((p,i)=>[p,plan[(i+1)%plan.length],i]).filter(([a,b])=>!open(a,b)&&Math.hypot(a[0]-b[0],a[1]-b[1])>.3)
  const hs=plan.map(ground)
  return {plan,walls,low:Math.min(...hs),high:Math.max(...hs)}
}
/** The skin of a pier: service doors below, a band of glass above. */
export function gates(m,w,g,i){
  const n=Math.max(1,Math.round(w/8)),b=w/n
  m.box(0x8a9093,0,g+4.55,.12,w,.35,.3,'b')
  if(w<2.2)return
  ribbon(m,GLASS,0,g+7.15,.06,w-.5,4.2,Math.max(1,Math.round(w/2.1)),0xdfe3e4,.62)
  if(!m.near)return
  range(n,(b-w)/2,(w-b)/2,(x,k)=>{
    const kind=(k*7+i*3)%5
    if(b<4)return
    if(kind<2){m.box(0x5d666b,x,g+1.8,.06,3.6,3.6,.14,'b');for(let j=0;j<5;j++)m.wall(0x4c555a,x,g+.5+j*.7,.14,3.5,.05)}
    else if(kind===2){m.box(0xe8eaea,x,g+1.15,.06,1.1,2.3,.12,'b');m.lit(()=>m.wall(0xffe9bd,x,g+2.75,.1,.8,.18))}
    else m.reflect(()=>m.wall(0x34434d,x,g+2.4,.06,Math.min(5,b-1),1.5))
    m.box(0xb5babb,x+b/2,g+2.2,.08,.28,4.4,.2,'b')
  })
}
export function shell(m,at,cuts,height,draw){
  const {plan,walls,low,high}=part(at,cuts),g=high,top=g+height
  m.plan(PANEL,plan,low-.7,top,0xb9bcba)
  walls.forEach(([a,b,i])=>{
    const w=Math.hypot(b[0]-a[0],b[1]-a[1])
    m.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,atan2(a[1]-b[1],a[0]-b[0]),()=>{
      const [nx,,nz]=m.direct([0,0,1])
      draw(w,g,i,nx*d[0]+nz*d[1],nx*e[0]+nz*e[1])
      m.box(WHITE,0,top+.1,.12,w+.3,1.1,.42)
    })
  })
  return {g,top,plan}
}
/** Does a rectangle of w by l metres at (s, t) lie on the roof? */
export function onRoof(at,plan,s,t,w,l){
  for(const i of [-1,0,1])for(const j of [-1,0,1]){
    const [x,z]=local(world(s+i*(w/2+1.5),t+j*(l/2+1.5)),at)
    let odd=false
    plan.forEach((a,k)=>{const b=plan[(k+1)%plan.length];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])odd=!odd})
    if(!odd)return false
  }
  return true
}
/** Plant on the flat roof, on a grid along the pier. */
export function roof(m,at,{top,plan},spots){
  for(const [s,t,w,l,h] of spots){
    if(!onRoof(at,plan,s,t,w,l))throw Error('Roof plant past the wall at '+[s,t])
    const x=d[0]*s+e[0]*t-at[0],z=d[1]*s+e[1]*t-at[1]
    m.at(x,top,z,atan2(d[1],d[0]),()=>{
      m.box(0xa7acad,0,h/2,0,w,h,l)
      if(m.near)for(const k of [-1,1])m.wall(0x737b7e,k*w*.22,h*.55,l/2+.02,w*.34,h*.5)
    })
  }
}
const world=(s,t)=>[d[0]*s+e[0]*t,d[1]*s+e[1]*t]
const local=(p,at)=>[p[0]-at[0],p[1]-at[1]]
/** An aircraft with its nose at (s, t), pointing along +e or -d, and its bridge. */
export function stand(m,at,s,t,toward,type,livery,from){
  const [x,z]=local(world(s,t),at),dir=toward==='e'?e:[-d[0],-d[1]]
  const long=m.near?1:1,L={a319:33.8,a320:37.6,a330:58.8,atr:27.2}[type],r=type==='a330'?2.82:1.98
  const nose=[x-dir[0]*L*.14,z-dir[1]*L*.14]
  plane(m,at,...nose,atan2(-dir[0],dir[1]),type,livery)
  if(!from)return
  // The front door on the left, a little behind the nose.
  const left=[dir[1],-dir[0]],door=[x-dir[0]*L*.105+left[0]*(r+1),z-dir[1]*L*.105+left[1]*(r+1)]
  bridge(m,at,local(world(...from),at),door,level({here:v=>v,pos:[0,0,0]},at,...door)+5.2)
}
