// Small-scale joinery and roof profiles shared by the old town.
import {pi,atan2,tint,between} from './kit.mjs'
import {basis,site,sides} from './hram-kit.mjs'
export {basis,site,sides}
export {sign} from './lettering.mjs'
export const limestone=0xeadfcb, cream=0xffefd5, brass=0xdca844, iron=0x262726, dark=0x352722
export const tower=[-3975.75,-4257.90], nikola=[-3806.54,-4198.31]

export function edge(m,a,b,fn){
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,u=b[0]-a[0],v=b[1]-a[1]
  const angle=atan2(v,u)
  m.at(x,0,z,angle,()=>fn(Math.hypot(u,v),basis(x,z,angle)))
}
export function archWindow(m,x,y,z,w,h,r=w/2,c=dark,glass=0x43525d,n=2){
  const l=y+h-r,seg=m.near?12:6
  m.archFill(0x201e1d,x,l,z,w*.5,r,seg,h-r)
  if(!m.near)return
  m.reflect(()=>m.archFill(glass,x,l,z+.032,w*.447,r*.905,seg,h-r-.06))
  m.arch(c,x,l,z+.064,w*.45,r*.905,w*.049,.049,seg,h-r)
  for(let i=1;i<n;i++){
    const t=i/n*2-1
    const full=h-r+r*.94*Math.sqrt(1-t*t)
    m.wall(c,x+t*w*.444,y+full*.5,z+.075,Math.min(.057,w*.06),full)
  }
  m.wall(c,x,l,z+.079,w*.963,.069)
  if(h>1.65)m.wall(c,x,y+(h-r)*.547,z+.072,w*.931,.045)
}
export function archStones(m,c,x,y,z,rx,ry,w,d,n=9){
  for(let i=0;i<n;i++){
    const key=i===(n-1)/2
    m.arch(m.shade(c,.048),x,y,z+(key?.046:0),rx,ry,w*(key?1.28:1),d,2,0,
      pi*(i+.019)/n,pi*(i+.981)/n)
  }
}
// Hipped or half-hipped roof, ridge parallel to the local x axis.
// Split at courses and along tile rolls to preserve a ragged fired-clay sheen.
export function clay(m,w,d,h,col=0xb9684b,hip=1,detail=1){
  const a=Math.min(w*.5,d*.5)*hip
  const b=w*.5-a
  const ridge=t=>[t*b,h,0]
  for(const s of sides){
    const l=[-s*w/2,0,s*d/2],r=[s*w/2,0,s*d/2],u=ridge(s),v=ridge(-s)
    const tl=[s*w/2,0,-s*d/2]
    m.dressed(()=>{
      m.face(col,l,r,u,v)
      if(a)m.tri(tint(col,1.027),r,tl,u)
    },6)
    if(!m.near)continue
    m.rod(tint(col,.88),l,r,.081,5)
    if(a)m.rod(tint(col,1.14),r,u,.093,5,.094)
    if(a)m.rod(tint(col,1.14),tl,u,.093,5)
    if(detail>0){
      let rows=Math.max(3,Math.round(Math.hypot(h,d/2)/(.284/detail)))
      for(let j=1;j<rows;j++){
        const k=j/rows
        const p=(a,b,t)=>{const q=between(a,b,t);q[1]+=.023;return q}
        const k1=k-.055/rows*detail
        const shade=m.shade(tint(col,.652),.091)
        m.face(shade,p(l,v,k1),p(r,u,k1),p(r,u,k),p(l,v,k))
        if(a)m.face(shade,p(r,u,k1),p(tl,u,k1),p(tl,u,k),p(r,u,k))
      }
      if(detail>=1){
        const n=Math.floor(w/.229)
        for(let i=1;i<n;i++){
          const t=i/n
          const x0=(t-.5)*w,top=a>0?Math.min(1,(w/2-Math.abs(x0))/a):1
          const p=(u,t)=>[s*(x0+u),t*h+.031,s*d*(1-t)/2]
          m.face(m.shade(tint(col,1.119),.074),p(-.023,0),p(.023,0),p(.023,top),p(-.023,top))
        }
      }
    }
  }
  if(m.near&&b>.05)m.rod(tint(col,1.09),ridge(-1),ridge(1),.132,6,.132,true)
}
export function tileHouse(m,y,w,d,h,body,roof=0xaa573c,slope=0.72,hip=1,detail=1){
  m.box(body,0,(y+h-1.8)/2,0,w,h-y+1.8,d,'dt')
  m.box(tint(body,.827),0,h-.117,0,w+.215,.231,d+.218,'t')
  if(!hip)for(const s of sides)m.at(w*.5*s,h,0,-s*pi/2,()=>m.tri(body,[-d/2,0,0],[d/2,0,0],[0,d*slope/2,0]))
  m.at(0,h,0,0,()=>clay(m,w+.528,d+.488,(d+.488)*slope/2,roof,hip,detail))
}
export function streetLight(m,x,y,z,angle=0,h=4){
  if(!m.near)return
  m.at(x,y,z,angle,()=>{
    m.lathe(iron,0,0,0,[[.195,-.32],[.191,.12],[.132,.17],[.12,.74],[.077,.84],[.05,h],[0,h]],8)
    m.arch(iron,.35,h-.29,0,.349,.349,.049,.057,8)
    m.rod(iron,[.697,h-.3,0],[.697,h-.53,0],.046,6)
    m.drum(iron,.697,h-.546,0,.234,.178,8,.074)
    m.lit(()=>m.ball(0xffe0ac,.697,h-.697,0,.129,.151,.129,7,4))
  })
}

