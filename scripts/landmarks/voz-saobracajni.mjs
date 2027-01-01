// Saobraćajni fakultet, Vojvode Stepe 305: six floors of window strips between
// slim concrete mullions, blank concrete fins, and a long white entrance beam.
import {sign} from './lettering.mjs'
import {level,plot,walls,pose,facing,flight} from './voz-kit.mjs'
import {inset} from './brdo-kit.mjs'
export const site=[1822,4903]
const CONC=0xd3cec2,FIN=0xc6c3ba,PANEL=0xab9a80,GLASS=0x4a5c69,FRAME=0x8c8778
export default function saobracajni(m){
  const {plan,low,high}=plot(site,312812725),F=high+.5,FL=3.55,H=F+6*FL+.95
  m.plan(CONC,plan,low-.8,H,0x8b8a84);m.plan(0x9c9a92,inset(plan,.45),H,H+.05,0x8b8a84)
  // Roof huts over the stairs.
  pose(m,site,1827,4883,-.364,()=>{m.box(CONC,0,H+1.4,0,11,2.8,7.5,'d');m.box(0x9c9a92,0,H+2.85,0,11.4,.2,7.9)})
  pose(m,site,1848,4912,-.364,()=>m.box(CONC,0,H+1.1,0,7,2.2,8,'d'))
  const bay=(x,k)=>{
    for(let f=0;f<6;f++){
      const y=F+f*FL
      m.box(PANEL,x,y+.5,.05,k,1.05,.1,'b')
      if(m.near)m.box(0xa08f76,x,y+.5,.11,.05,1.05,.03,'b')
      m.reflect(()=>m.wall(m.near?m.shade(GLASS,.14):GLASS,x,y+2.05,.03,k,2))
      if(!m.near)continue
      for(const u of [-.25,.25])m.box(FRAME,x+u*k*1.0,y+2.05,.07,.06,2,.06,'bt')
      m.box(FRAME,x,y+2.62,.07,k,.05,.06,'blr');m.box(CONC,x,y+3.3,.08,k,.5,.16,'b')
      const r=m.random();if(r<.34)m.wall(0xd9d5c6,x+(r<.17?-.25:.25)*k,y+2.35,.05,k*.46,1.35)
      else if(r>.95){m.box(0xe8e8e4,x,y+.7,.3,.8,.55,.35)}
    }
  }
  walls(m,plan,(w,i,nx,nz)=>{
    const g=level(m,site)
    m.box(0x7e7b73,0,(g+F)/2-.5,.06,w,F-g+1,.14,'b')
    m.box(CONC,0,H-.45,.1,w+.1,.95,.24,'b')
    if(w<3.2)return
    if(w<5.4){ // a slot between fins
      m.box(FIN,0,(F+H)/2,.16,w,H-F+.4,.3,'b');for(let f=0;f<6;f++)m.reflect(()=>m.wall(GLASS,0,F+f*FL+1.9,.33,1.3,1.8));return
    }
    // The side of the street wing that looks on the court has two broad fins
    // at the street end. Seen from outside, the street lies on the left.
    const court=i>=0&&w>28&&nx>.2&&nz>.8
    let a=-w/2,b=w/2
    if(court){
      bay(a+1.35,2.3)
      for(const x of [a+4.3,a+9.1])m.box(FIN,x,(F+H)/2-.9,.35,x<a+5?3.4:3,H-F+2.4,.9,'b')
      for(let f=0;f<6;f++){const y=F+f*FL;m.box(PANEL,a+6.8,y+.5,.05,1.7,1.05,.1,'b');m.reflect(()=>m.wall(GLASS,a+6.8,y+2.05,.04,1.6,2))}
      a+=10.8
    }
    const n=Math.max(1,Math.round((b-a)/3.45)),k=(b-a)/n
    for(let j=0;j<n;j++)bay(a+(j+.5)*k,k)
    for(let j=0;j<=n;j++)m.box(CONC,a+j*k,(F+H)/2-.3,.16,.26,H-F+.6,.34,'bt')
  })
  // The beam with the name over the entrance, on two walls.
  pose(m,site,1806.5,4905.5,facing(-.934,.358),()=>{
    const g=Math.max(level(m,site,0,0),level(m,site,0,-7)),y=g+4.1
    m.box(0xeae7df,0,y,0,11.8,1.25,.5);m.box(0xdcd8ce,0,y+.25,-4.6,11.6,.35,9)
    m.box(0xeae7df,-5.6,g+1.6,-.4,.9,4.6,1.3,'d');m.box(0xeae7df,5.4,g+1.6,-4,.5,4.6,1.3,'d')
    if(m.near){
      sign(m,0x2d3238,'САОБРАЋАЈНИ ФАКУЛТЕТ',.4,y+.02,.27,.42,.17);sign(m,0x44494f,'FACULTY OF TRANSPORT AND TRAFFIC ENGINEERING',.4,y-.4,.27,.2,.15)
      m.rod(0x2447a8,[-5.6,y+.5,.5],[-5.6,y+.5,.62],.85,20,.85,true);m.rod(0xf0f0ec,[-5.6,y+.5,.62],[-5.6,y+.5,.66],.46,16,.46,true)
    }
    m.box(0xb3aea2,0,g+.4,-5.6,9.6,.8,5,'d');flight(m,0,-3.1,g+.8,-1.4,g+.06,8.6,0xa9a498,.4)
    m.reflect(()=>m.wall(0x35434d,0,g+2.2,-7.6,8.6,2.9));m.lit(()=>m.wall(0xf4e4ba,0,g+3.2,-7.57,8.2,.4))
  })
  // Lawn with a low kerb and shrubs in the court.
  pose(m,site,1793,4912,-.364,()=>{
    for(const [x,z,r] of [[-3,-3.2,1.5],[1.5,-4,1.9],[5.2,-3.8,2.1]]){const y=level(m,site,x,z);m.finish('foliage',()=>m.ball(0x3f5b36,x,y+r*.8,z,r,r,r*.9,m.near?10:6,6))}
    for(const x of [-8.4,-7.2,-6.2]){const y=level(m,site,x,-3.6);m.finish('foliage',()=>m.ball(0x35522f,x,y+2.2,-3.6,.62,2.4,.62,m.near?8:5,6))}
  })
}
