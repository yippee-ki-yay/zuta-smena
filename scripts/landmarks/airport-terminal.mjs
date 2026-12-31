// The central building. The glass front of 2023 looks over the upper road.
import {range,atan2} from './kit.mjs'
import {sign} from './lettering.mjs'
import {tilePlots} from './tile-plots.mjs'
import {d,e,HALL,shell,gates,roof,onRoof,stand} from './airport-terminal-kit.mjs'
import {ribbon,level,WHITE,GRAPHITE,quad} from './airport-kit.mjs'
export const site=[-13290,-1098]
const canopy=tilePlots([[-27,-3]])
// Rhombs after the kilims of Pirot, in rows of a few panes.
function kilim(m,x,y,w,h){
  const n=Math.round(w/2.4),k=w/n
  for(let i=0;i<n;i++)for(let j=0;j<Math.round(h/k);j++){
    const a=x-w/2+(i+.5)*k,b=y-h/2+(j+.5)*k,col=(i+j)%3===0?0xb33a35:(i+j)%3===1?0xe7dfcf:0x8c2f35
    for(const [r,c] of [[.46,col],[.24,(i+j)%2?0x2f4256:0xd9a441]])m.face(c,[a-k*r,b,.12+.02*(r<.3)],[a,b-k*r,.12+.02*(r<.3)],[a+k*r,b,.12+.02*(r<.3)],[a,b+k*r,.12+.02*(r<.3)])
  }
}
export default function terminal(m){
  const hall=shell(m,site,HALL,17,(w,g,i,along,across)=>{
    const land=along<-.4||across>.75
    if(!land||w<2.5){
      gates(m,w,g,i)
      if(w>=2.2)ribbon(m,0x47606f,0,g+12.4,.07,w-.4,4.6,Math.max(1,Math.round(w/2.6)),0xe3e6e6,.5)
      return
    }
    // Arrivals below and departures above, all in glass.
    ribbon(m,0x4d6a7a,0,g+2.7,.07,w-.4,4.5,Math.max(1,Math.round(w/2.6)),0xd7dbdc,0)
    m.box(WHITE,0,g+5.5,.3,w,.9,.9,'b')
    ribbon(m,0x54748a,0,g+11,.07,w-.4,9.8,Math.max(1,Math.round(w/2.6)),0xe6e9e9,.5)
    m.box(WHITE,0,g+17.1,1.8,w+.6,.9,4.2,'b')
    if(w<24)return
    m.near&&range(Math.round(w/13),-w/2+6.5,w/2-6.5,x=>{
      for(const y of [0,6])m.lit(()=>m.wall(0xffe6b4,x,g+y+1.35,.16,3.4,2.5))
      m.box(0x9aa3a8,x,g+2.72,.9,4.4,.18,1.7);m.box(0x9aa3a8,x,g+8.9,.9,4.4,.18,1.7)
    })
    if(w>50){
      const name='BEOGRAD NIKOLA TESLA',h=2.5,pitch=h*1.02
      m.box(GRAPHITE,0,g+18,3.2,name.length*pitch+2,.25,.3)
      m.lit(()=>[...name].forEach((c,k)=>c!==' '&&sign(m,0xf6f7f7,c,(k-(name.length-1)/2)*pitch,g+18.2,3.5,h,.16)))
      if(m.near)for(const s of [-1,1])kilim(m,s*(w/2-8),g+11.2,12,7.2)
    }
  })
  const {g,top}=hall
  roof(m,site,hall,[[-11930,6035,16,12,3.4],[-11930,6062,12,14,2.6],[-11895,6022,20,10,3],[-11888,6090,9,9,2.2],[-11850,6220,18,9,2.8],[-11825,6215,9,12,2.4]])
  // Long skylights across the hall.
  range(5,6035,6175,t=>{
    const s=-11848,x=d[0]*s+e[0]*t-site[0],z=d[1]*s+e[1]*t-site[1]
    if(!onRoof(site,hall.plan,s,t,56,5))throw Error('Skylight past the wall at '+t)
    m.at(x,top,z,atan2(d[1],d[0]),()=>{
      for(const s of [-1,1]){const f=()=>quad(m,0x5b7a8c,[-28,.2,s*2.4],[28,.2,s*2.4],[28,1.9,0],[-28,1.9,0],[0,1,s]);m.near?m.reflect(f):f()}
      for(const s of [-1,1])m.tri(WHITE,[s*28,.2,s*2.4],[s*28,.2,-s*2.4],[s*28,1.9,0])
    })
  })
  // The roof over the upper road hangs from the hall.
  const cover=canopy(site,1204311323).plan
  m.plan(WHITE,cover,g+14.1,g+14.8,0xd5d9da)
  const inner=[-13362-site[0],-1128-site[1]]
  if(m.near)range(7,-30,30,k=>{
    const x=inner[0]+k*.54,z=inner[1]+k*.84
    m.rod(0xc4c9cb,[x-2,g+14.8,z+1.2],[x+13,g+18.6,z-8.2],.12,6)
  })
  // Stands along the east side.
  ;[[6034,'a320','serbia'],[6087,'a319','serbia'],[6140,'a320','yellow'],[6193,'a319','serbia']].forEach(([t,type,col])=>
    stand(m,site,-11775,t,'d',type,col,[-11799,t+15]))
}
