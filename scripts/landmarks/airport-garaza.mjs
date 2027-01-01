// The car park of the airport: three open decks behind white parapets.
import {atan2,pi} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {sign} from './lettering.mjs'
import {WHITE} from './airport-kit.mjs'
export const site=[-13544,-952]
const plot=tilePlots([[-27,-2]])
export default function garaza(m){
  const {plan,low,high}=plot(site,257265045),g=high,floors=[3.05,5.95,8.85]
  const inset=k=>{
    const c=plan.reduce((s,p)=>[s[0]+p[0]/plan.length,s[1]+p[1]/plan.length],[0,0])
    return plan.map(p=>[p[0]+(c[0]-p[0])*k,p[1]+(c[1]-p[1])*k])
  }
  m.plan(0x77797a,plan,low-.6,g+.12,0x6e7072)
  // A dark core stands for the rows of cars and the ramps in the middle.
  m.plan(0x33373a,inset(.22),g,g+8.7,0x33373a)
  floors.forEach((y,i)=>m.plan(0xa9abaa,inset(.006),g+y-.32,g+y,i===2?0x7b7d7e:0x6e7072))
  const paint=[0x9b2d2b,0xd9dcdd,0x2d4d78,0x23272b,0xb9bdc0,0x5d6b5a,0xe7e7e2,0x7b2f45]
  plan.forEach((a,i)=>{
    const b=plan[(i+1)%plan.length],w=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(w<.4)return
    m.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,atan2(a[1]-b[1],a[0]-b[0]),()=>{
      floors.forEach((y,f)=>{
        // Each parapet is two long panels with a shadow gap.
        m.box(WHITE,0,g+y+.02,.12,w+.1,.62,.28,'b')
        m.box(0xe2e4e3,0,g+y+.72,.16,w+.1,.62,.24,'b')
        if(f===2)m.rod(0xf2f3f2,[-w/2,g+y+1.35,.15],[w/2,g+y+1.35,.15],.24,m.near?8:4)
      })
      m.box(WHITE,0,g+.42,.1,w,.72,.25,'b')
      if(w<9)return
      const n=Math.round(w/7.6),k=w/n
      for(let j=0;j<=n;j++)m.box(0xc3c5c3,-w/2+j*k+(j?j===n?-.3:0:.3),g+4.3,-.45,.45,8.7,.5,'dt')
      if(!m.near)return
      // Cars nose up to the parapet on every deck.
      for(let f=0;f<4;f++)for(let j=0;j<n*3;j++){
        if((j*5+f*3+i)%7<2)continue
        const x=-w/2+(j+.5)*k/3,y=g+(f?floors[f-1]:.12),c=paint[(j*3+f*5+i*2)%8]
        if(f===3&&(j+i)%2)continue
        m.box(c,x,y+.62,-2.9,1.72,.72,4.1,'d');m.box(0x20262b,x,y+1.2,-3.1,1.5,.52,2.2,'d')
      }
      for(let j=0;j<n;j++)m.lit(()=>{for(const y of floors)m.box(0xf5f1df,-w/2+(j+.5)*k,g+y-.4,-4,1.5,.07,.18,'t')})
    })
  })
  // The long side that meets the road carries a blue banner.
  const road=plan.map((a,i)=>[a,plan[(i+1)%plan.length]]).filter(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])>45)
  for(const [a,b] of road){
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
    m.at(x,0,z,atan2(a[1]-b[1],a[0]-b[0]),()=>{
      m.box(0x4f9ec4,-6,g+4.6,.42,17,7,.12,'b')
      m.wall(0xe5eef2,-11.6,g+7.2,.49,4.2,.12)
      sign(m,0xf7fafa,'BELGRADE',-10.6,g+6.3,.5,.62,.16);sign(m,0xf7fafa,'AIRPORT',-10.95,g+5.4,.5,.62,.16)
      if(m.near)for(let k=0;k<3;k++)m.wall(0xcfe3ec,-11.2+(k===2?-.7:0),g+4.2-k*.55,.49,k===2?3.4:4.8,.16)
    })
  }
  // Round stairs fill the two notches on the terminal side.
  for(const [x,z] of [[-13509.9,-965],[-13541.2,-916.1]]){
    m.drum(0xc9cbc9,x-site[0],g+5.4,z-site[1],2.5,11,m.near?20:10)
    m.drum(WHITE,x-site[0],g+11.1,z-site[1],2.8,.4,m.near?20:10)
    if(m.near)m.reflect(()=>m.radial(4,2.53,g+1.4,()=>m.wall(0x4c6370,0,0,0,1.2,2.4)))
  }
}
