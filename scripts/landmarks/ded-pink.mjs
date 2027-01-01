// Neznanog junaka 1. Bowed roof screen, mirrored entrance and cylindrical stair.
import {range} from './kit.mjs'
import {paving,steps,level} from './istok-kit.mjs'
import {ribbon,entrance,lightbox} from './banovo-kit.mjs'
import {building,windows,white,slate,sill} from './ded-kit.mjs'
const at=[-90,3620],silver=0xbec0c0,glass=0x344959

function studio(m,w,y){
  const crown=x=>17.63-3.18*(x/10.9)**2
  m.at(0,y,0,0,()=>{
    for(let k=0;k<3;k++){
      const h=k===0?4.52:3.12,b=k===0?2.43:6.64+3.86*(k-1)
      ribbon(m,glass,0,b,.097,w-.48,h,12,slate,.43)
      m.box(silver,0,b+h/2+.34,.12,w,.68,.26,'b')
    }
    // The left hand glazing folds out at the cornice.
    for(let i=0;i<3;i++){
      const p=(x,j)=>[x,.19+4.14*j,.21+.5*j-.09*(x+7)]
      for(let j=0;j<4;j++){
        const a=p(-10.6+1.81*j,i),b=p(-10.6+1.81*(j+1),i)
        const c=p(b[0],i+1),d=p(a[0],i+1)
        m.reflect(()=>m.face(m.shade(0x506572,.08),a,b,c,d))
        if(m.near){m.rod(slate,a,d,.047,5);m.rod(slate,d,c,.05,5)}
      }
    }
    for(const x of [-10.7,10.67])m.box(silver,x,6.8,.2,1.06,14.4,.46)
    m.box(silver,0,12.72,.42,w,.99,1.27)
    m.box(0x303d44,0,13.86,.01,w-.76,1.33,.43)
    for(let j=0;j<20;j++){
      const x=-10.9+1.09*j,u=x+1.09,a=crown(x),b=crown(u)
      m.face(silver,[x,14.28,.88],[u,14.28,.88],[u,b-.46,.88],[x,a-.46,.88])
      m.face(0x787e82,[x,a-.46,.88],[u,b-.46,.88],[u,b-.46,-19],[x,a-.46,-19])
      m.rod(slate,[x,a,1],[u,b,1],.057,5)
      if(j%2===0)m.rod(slate,[x,12.92,1],[x,a,1],.049,5)
    }
    m.drum(silver,7.24,7.72,.58,2.19,16.78,24)
    for(let k=0;k<16;k++)m.drum(k===3||k===9||k===12?slate:0x80888a,7.24,.66+k,.58,2.204,k===3||k===9||k===12?.21:.046,24)
    for(const u of [6.1,7.2,8.4])m.rod(slate,[u,16,.4],[u,18.9,.4],.042)
    entrance(m,.31,.38,.36,3.52,2.88)
    m.box(0x698995,.31,3.43,1.76,5.38,.15,3.45)
    for(const x of [-2,2.6]){
      m.rod(silver,[x,.34,3.1],[x,3.51,3.1],.105)
      m.rod(silver,[x,3.55,3.21],[x,4.76,.26],.062)
    }
    for(const x of [-3,3.6])for(const h of [.39,.78,1.17])m.rod(silver,[x,h+.34,.57],[x,h,5.1],.04)
  })
  steps(m,at,6.72,y+.38,5.2,3.27,.31)
  if(m.near)paving(m,at,0,4.05,w,7.7,0xbdbdb8)
}

export default function pink(m){
  building(m,at,440808259,14.3,silver,(i,w,y,top)=>{
    if(i===3)return studio(m,w,y)
    for(let k=0;k<4;k++)ribbon(m,glass,0,y+2.14+3.37*k,.066,w-2.2,2.17,Math.round(w/2))
    m.box(slate,0,top,.13,w,.21,.35)
  })
  building(m,at,643541825,11.7,0xd4c1a7,(_,w,y)=>{
    for(let i=0;i<3;i++)windows(m,w,y+2.13+3.53*i)
  })
  // The bevelled plot immediately north of the studios faces the divided road.
  building(m,at,1015147631,17.56,0xc9c2b6,(i,w,y,t)=>{
    if(w<4)return
    for(let k=0;k<4;k++){
      const h=y+5.37+k*3.34
      ribbon(m,0x455760,0,h,.09,w-.62,2.04,Math.ceil(w/1.57))
      m.box(white,0,h-1.34,.26,w,.51,.66)
    }
    m.box(slate,0,t,.09,w+.07,.26,.45)
    if(i!==7)return
    const n=6,dx=w/n
    range(n,(-w+dx)/2,(w-dx)/2,(x,j)=>{
      const h=sill(m,at,dx,x)
      ribbon(m,glass,x,h+1.47,.09,dx-.34,2.72,4)
      if(m.near)entrance(m,x,h,.19)
      if(j===0)lightbox(m,x,h+3.15,.35,dx-.1,.88,0xac3432,'MOJ KIOSK')
    })
  })
  // Low flower beds keep sight lines through the roundabout open.
  m.at(-44.6,0,8.6,0,()=>{
    const g=level(m,at)
    m.drum(0x929686,0,g-.2,0,5,.72,36)
    m.finish('foliage',()=>m.drum(0x637742,0,g+.17,0,4.77,.19,36))
    m.radial(32,3.9,g+.24,j=>m.finish('flowers',()=>m.ball(j%8<4?0xd8524b:0xf8e5ac,0,0,0,.56,.27,.58,6,4)))
    m.finish('foliage',()=>m.ball(0x3d6a42,0,g+.21,0,2.46,.65,2.46,16,5))
  })
}
