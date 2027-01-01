// Muzej vazduhoplovstva, Ivan Štraus, 1989. The mirrored ring of glass stands
// on a small round base. Its panes are triangles. Aircraft stand on the lawn.
import {sin,cos,tau,pi} from './kit.mjs'
import {plane,level,stairs,hull,wing} from './airport-kit.mjs'
export const site=[-13802,-1006]
const lerp=(a,b,t)=>a+(b-a)*t
export default function muzej(m){
  const g=Math.max(...[0,1,2,3].map(i=>level(m,site,20*cos(i*pi/2),20*sin(i*pi/2)))),n=m.near?48:24
  // The base, behind a ring of leaning concrete legs.
  m.drum(0x8d8f8d,0,g-.6,0,24,1.5,n)
  const lobby=()=>m.lathe(0x31424e,0,g,0,[[15,0],[15,6.4]],n,0,false)
  m.near?m.reflect(lobby):lobby()
  m.radial(16,15,0,()=>m.rod(0xd4d2c9,[0,g,0],[0,g+7.4,8.2],.6,m.near?8:4,.85))
  m.lathe(0xd9d7cf,0,g,0,[[15,6.3],[22,6.6],[27.5,8.4]],n,0,false)
  // The mirrored ring. Triangles alternate from row to row.
  const profile=[[27.5,8.4],[32.2,10.2],[35,13],[35.4,16],[33.4,19],[29,21.2],[23,22.4],[17,22.8]]
  const p=([r,h],i,o)=>{const a=tau*(i+o)/n;return [r*sin(a),g+h,r*cos(a)]}
  const panes=()=>{
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j],o=j%2/2,q=(j-1)%2/2
      for(let i=0;i<n;i++){
        const s=m.shade(0x3f5f74,.1),t=m.shade(0x4a6c80,.1)
        // j odd: the upper row lies half a pane ahead.
        const A=p(a,i,q),B=p(a,i+1,q),C=p(b,i,o),D=p(b,i+1,o)
        if(o>q){m.tri(s,A,B,C);m.tri(t,B,D,C)}
        else{m.tri(s,A,B,D);m.tri(t,A,D,C)}
      }
    }
  }
  m.reflect(panes)
  if(m.near)for(let j=1;j<profile.length;j++){
    const a=profile[j-1].map((v,k)=>k?v:v+.05),b=profile[j].map((v,k)=>k?v:v+.05),o=j%2/2,q=(j-1)%2/2
    for(let i=0;i<n;i++){
      m.rod(0x9fb0b8,p(a,i,q),p(b,i,o),.055,3)
      m.rod(0x9fb0b8,p(a,o>q?i+1:i,q),p(b,o>q?i:i+1,o),.055,3)
      m.rod(0x9fb0b8,p(a,i,q),p(a,i+1,q),.055,3)
    }
  }
  // The sunken roof with its round skylight.
  m.lathe(0xb8b8b2,0,g,0,[[17,22.8],[16.4,21.8],[8,21.6]],n,0,false)
  m.reflect(()=>m.lathe(0x54707f,0,g,0,[[8,21.6],[5,23.2],[0,23.8]],m.near?24:12,0,false))
  // The way in, from the car park to the east.
  m.at(0,0,0,-pi/2,()=>{
    for(let i=0;i<6;i++){const z=24+i*2.6,y=level(m,site,0,z);m.box(0xa9a8a2,0,y+.04,z,7,.3,2.7)}
    m.box(0xd9d7cf,0,g+4.1,17.5,9,.5,7)
    for(const s of [-1,1])m.box(0xd9d7cf,s*4.2,g+2,20.4,.5,4,.5)
    m.lit(()=>m.wall(0xbfa77a,0,g+1.9,15.3,6,3.4))
  })
  // Jets of the old air force, without markings.
  const jet=(x,z,yaw,col,L=15)=>m.at(x,0,z,yaw,()=>{
    const y=level(m,site)+1.75
    hull(m,(zz,up)=>up<-.3?0xaeb6ba:col,[[-L*.62,y,.42,.42],[-L*.4,y,.62,.66],[0,y,.68,.74],[L*.2,y+.12,.55,.75],[L*.32,y,.36,.4],[L*.38,y-.05,.05,.05]],m.near?12:6)
    m.reflect(()=>hull(m,0x22303a,[[L*.05,y+.66,.1,.1],[L*.12,y+.82,.34,.38],[L*.21,y+.6,.1,.1]],m.near?8:5))
    for(const s of [-1,1]){
      wing(m,col,[s*.5,y-.1,L*.06,L*.32,.2],[s*L*.3,y-.2,-L*.2,L*.1,.08])
      wing(m,col,[s*.4,y+.1,-L*.4,L*.14,.14],[s*L*.15,y+.1,-L*.52,L*.07,.06])
      m.rod(0x25272a,[s*1.2,.35+y-1.75,-L*.08],[s*1.35,.35+y-1.75,-L*.08],.35,8,.35,true);m.rod(0xb9bdc0,[s*1.2,y-1.4,-L*.08],[s*.8,y,-L*.08],.07,5)
    }
    wing(m,col,[0,y+.5,-L*.3,L*.24,.16],[0,y+3.1,-L*.5,L*.11,.08],true)
    m.rod(0xb9bdc0,[0,y-1.6,L*.22],[0,y,L*.22],.07,5);m.rod(0x25272a,[-.08,y-1.45,L*.22],[.08,y-1.45,L*.22],.26,8,.26,true)
  })
  const grey=0x8b979c,green=0x6d7a5c,silver=0xb9c0c2
  jet(-34,46,.5,silver,13);jet(-18,54,.4,green,12);jet(0,60,.3,silver,16);jet(20,58,.1,grey,15)
  jet(-52,26,.9,green,13);jet(-58,4,1.4,silver,16);jet(-54,-22,1.9,grey,12);jet(38,46,-.2,green,13)
  // A long propeller airliner keeps them company.
  plane(m,site,-44,-52,2.3,'atr','white')
}
