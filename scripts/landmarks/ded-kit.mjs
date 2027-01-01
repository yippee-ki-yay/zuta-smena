// Dedinje. Heights are local to each site. All walls start on the shipped
// collision rings so that the slope, doors and building corners agree.
import {range} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {edge,level} from './istok-kit.mjs'
import {ribbon} from './banovo-kit.mjs'

export const plot=tilePlots([[-1,6],[-1,7],[0,6]])
export const white=0xeee8da,bronze=0x544f48,slate=0x40494e,tile=0xa74c39
export function building(m,at,id,height,col,draw,cap=0x777675){
  const {plan,low,high,holes}=plot(at,id),top=high+height
  m.plan(col,plan,low-.75,top,cap,holes)
  plan.forEach((_,i)=>edge(m,plan,i,w=>draw(i,w,high,top)))
  return {plan,low,high,top}
}
export function sill(m,at,w,x=0,z=.15){
  return Math.max(...[-.5,0,.5].map(t=>level(m,at,x+w*t,z)))+.09
}
export function windows(m,w,y,h=1.72,pitch=3.2,frame=white,stone=false){
  if(w<1.65)return
  const n=Math.max(1,Math.round(w/pitch)),dx=w/n,b=Math.min(dx*.61,2.03)
  range(n,(dx-w)/2,(w-dx)/2,x=>{
    if(stone)m.box(white,x,y,.05,b+.38,h+.38,.18,'b')
    ribbon(m,m.shade(0x566472,.15),x,y,stone?.15:.042,b,h,2,frame)
    if(m.near)m.box(frame,x,y-h/2-.05,.16,b+.27,.097,.39,'b')
  })
}
// The eaves turn above the corner bays, independent of the local grade.
export function hip(m,w,d,top,h){
  const x=w*.5+.45,z=d*.5+.45,r=w*.23
  const a=[-x,top,z],b=[x,top,z],c=[x,top,-z],e=[-x,top,-z]
  const p=[-r,top+h,0],q=[r,top+h,0]
  m.finish('tiles',()=>{
    m.face(tile,a,b,q,p);m.tri(tile,b,c,q)
    m.face(tile,c,e,p,q);m.tri(tile,e,a,p)
  })
  m.box(white,0,top-.12,0,2*x,.29,2*z)
  if(m.near)for(const [u,v] of [[a,p],[b,q],[c,q],[e,p],[p,q]])m.rod(0xbb664d,u,v,.124,6)
}
// Individual panels follow the pavement up the boulevard.
export function fence(m,at,a,b){
  const w=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(w/4.1),step=w/n
  m.at(a[0]-at[0],0,a[1]-at[1],Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
    for(let i=0;i<=n;i++){
      const x=i*step,y=level(m,at,x)
      m.box(white,x,y+.81,0,.44,2.19,.44)
      m.box(white,x,y+1.94,0,.55,.12,.55)
      if(i===n)break
      const u=x+step/2,t=level(m,at,u)
      m.box(white,u,t+.24,0,step,.94,.29)
      for(const h of [.79,1.61])m.box(slate,u,t+h,0,step,.075,.091)
      range(m.near?15:6,x+.34,x+step-.34,v=>m.box(slate,v,t+1.23,0,.056,.98,.063))
    }
  })
}
