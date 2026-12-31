// Hangars of JAT Tehnika. The doors face the apron to the north-east.
import {range,atan2} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {sign} from './lettering.mjs'
import {plane,ribbon,WHITE,quad} from './airport-kit.mjs'
import {d,e} from './airport-terminal-kit.mjs'
const plot=tilePlots([[-26,-2],[-26,-1],[-25,-2],[-25,-1]])
export function hangar(m,at,id,height,name){
  const {plan,low,high}=plot(at,id),top=high+height
  m.finish('sheet',()=>m.plan(0xd4d8d9,plan,low-.6,top,0xa9adad))
  plan.forEach((a,i)=>{
    const b=plan[(i+1)%plan.length],w=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(w<2)return
    m.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,atan2(a[1]-b[1],a[0]-b[0]),()=>{
      const [nx,,nz]=m.direct([0,0,1]),front=-(nx*e[0]+nz*e[1])>.8&&w>30
      m.box(0x27457a,0,top-1,.08,w,1.5,.3,'b');m.box(WHITE,0,top+.05,.08,w+.2,.5,.6)
      if(!front){ribbon(m,0x4d6271,0,high+height*.62,.06,w-1,1.7,Math.max(1,Math.round(w/3)),0xb9bfc2,0);return}
      // Sliding leaves on three rails, with a strip of windows.
      const n=Math.round(w/11),k=w/n,h=height-4.6
      range(n,(k-w)/2,(w-k)/2,(x,j)=>{
        m.box([0xe4e7e7,0xdadedf,0xe9ebeb][j%3],x,high+h/2,.25+j%3*.22,k+.25,h,.2,'b')
        m.reflect(()=>m.wall(0x425663,x,high+h*.62,.37+j%3*.22,k-1.2,1.5))
        if(m.near){for(let y=1;y<h;y+=2.1)m.wall(0xb9bfc1,x,high+y,.365+j%3*.22,k,.05);m.box(0x3c4549,x+k*.3,high+1.1,.4+j%3*.22,1,2.1,.06,'b')}
      })
      m.box(0xe9b92c,0,high+.25,.95,w,.18,.1)
      if(name){const p=3.5;[...name].forEach((c,j)=>c!==' '&&sign(m,0x27457a,c,(j-(name.length-1)/2)*p,high+height-4.1,.2,2.1,.17))}
    })
  })
  // Trusses carry the roof from above.
  const s=plan.map(p=>p[0]*d[0]+p[1]*d[1]),t=plan.map(p=>p[0]*e[0]+p[1]*e[1])
  range(6,Math.min(...s)+12,Math.max(...s)-12,u=>{
    const a=Math.min(...t)+3,b=(Math.max(...t)+a)/2+8
    const p=(v,y)=>[u*d[0]+v*e[0],top+y,u*d[1]+v*e[1]]
    m.rod(0x8e979b,p(a,2.6),p(b,2.6),.24,m.near?6:3)
    if(m.near)for(let v=a;v<b-4;v+=6){m.rod(0x8e979b,p(v,.1),p(v+3,2.6),.14,4);m.rod(0x8e979b,p(v+3,2.6),p(v+6,.1),.14,4)}
  })
}
/** An aircraft on the apron: metres along d and e from the site. */
export const parked=(m,at,s,t,yaw,type,livery)=>plane(m,at,d[0]*s+e[0]*t,d[1]*s+e[1]*t,yaw,type,livery,true)
