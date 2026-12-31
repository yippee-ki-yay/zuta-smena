// Delta Motors, Radnička 8: a white roof over a tall glass showroom, with the
// grey workshops running back along the road.
import {tilePlots} from './tile-plots.mjs'
import {sign} from './lettering.mjs'
import {level,walls,quad,pose,facing,ribs,ribbon,shop,banner,inset} from './brdo-kit.mjs'
export const site=[-3816,2905]
const plot=tilePlots([[-8,5]])
const PANEL=0x8f979b,DARK=0x3d4549,WHITE=0xe9ecec,BLUE=0x1f5fb0
const roundel=(m,r)=>{const n=m.near?28:10;m.rod(0x22262a,[0,0,0],[0,0,.1],r,n,r,true);m.rod(WHITE,[0,0,.1],[0,0,.13],r*.66,n,r*.66,true)
  if(m.near)for(let k=0;k<4;k++)for(let i=0;i<5;i++){const a=k*Math.PI/2+i*Math.PI/10,b=a+Math.PI/10;m.tri(k%2?WHITE:0x2f86d0,[0,0,.15],[Math.cos(a)*r*.6,Math.sin(a)*r*.6,.15],[Math.cos(b)*r*.6,Math.sin(b)*r*.6,.15])}}
export default function bmw(m){
  const {plan,low}=plot(site,404255274),H=low+9
  m.plan(PANEL,plan,low-.6,H-.6,0x9da3a5)
  walls(m,plan,(w,i,nx,nz)=>{
    const [X,,Z]=m.here([0,0,0]),g=level(m,site),front=nx<-.5&&nz<-.5,show=(front&&w>45)||(X>20&&w>18)
    if(show){
      m.box(DARK,0,(g+H)/2-.4,.03,w,H-g+.4,.06,'b')
      ribbon(m,0x4b6c80,0,g+6.6,.1,w-.6,3.9,Math.round(w/2.4),0xaab2b5,0)
      shop(m,0,g+.1,.1,w-1,3.8,0x596166)
      m.box(WHITE,0,g+4.35,1.3,w+.6,.6,2.7)
      if(front){
        // Two framed bays, the name board and the motorcycles behind the glass.
        for(const x of [-w*.28,w*.3])for(const s of [-1,1])m.box(0x5d666b,x+s*2.6,g+4.4,1,.35,8.6,1.6,'d')
        m.box(0xdfe3e4,4,g+5.25,2.7,19,1.35,.2);if(m.near)sign(m,0x4a5257,'Delta Motors'.toUpperCase(),5.5,g+4.92,2.83,.74,.15)
        m.at(-3.6,g+5.25,2.8,0,()=>roundel(m,.55))
      }
      // The roof tapers to a thin white edge.
      const t=H+.5;quad(m,WHITE,[-w/2-1.5,t,3.6],[w/2+1.5,t,3.6],[w/2+1.5,t-.95,.2],[-w/2-1.5,t-.95,.2],[0,-1,.3]);m.box(WHITE,0,t+.12,1.6,w+3,.36,4.2)
      return
    }
    ribs(m,0x7e878b,w,g+.5,H-g-1.3)
    m.box(0xb9bfc0,0,H-.6,.05,w+.1,.3,.24,'b');m.box(0x5f686c,0,g+.3,.05,w,.9,.12,'b')
    if(front&&w>12){m.box(0xe6e9e9,-w*.1,g+3.6,.1,w*.72,2.1,.14,'b');if(w>22&&w<32)m.box(0x262b2f,w/2-3.4,g+6.2,.08,6,3.4,.1,'b');if(m.near)sign(m,0x4a5257,w>30?'SERVIS':'MINI',-w*.1,H-2,.12,.7,.16)
      for(let x=-w/2+4;x<w/2-3;x+=6)m.box(0xc9cecf,x,g+1.5,.09,3.6,2.8,.1,'b')}
    else if(w>8)ribbon(m,0x4b6c80,0,g+6.3,.06,w-3,1.4,Math.round(w/2),0xc9cecf,0)
  })
  m.plan(WHITE,inset(plan,4),H-.6,H-.25,0xc4c9ca)
  for(const [x,z,w] of [[-3812,2886,6],[-3826,2904,5],[-3845,2930,7],[-3862,2948,5]])pose(m,site,x,z,facing(-.7,-.7),()=>{m.box(0xa9b0b2,0,H+.6,0,w,1.7,3,'d');if(m.near)m.drum(0x6a7277,0,H+1.5,0,.8,.2,12)})
  // Seven flags at the forecourt, one of them red.
  for(let i=0;i<7;i++)pose(m,site,-3799.5-i*3.1,2852.6+i*2.95,facing(-.7,-.72),y=>banner(m,y-.2,8.4,i===2?0xa8323a:BLUE,'',()=>m.at(0,.9,.03,0,()=>{if(i===2)sign(m,WHITE,'MINI',0,-.2,.03,.28,.18);else m.at(0,0,0,0,()=>roundel(m,.4))})))
}
