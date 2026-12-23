// St. Regis plaza, the crescent Selfi most and the fountain on the
// Nikolaja Kravcova drop-off loop. The tower has a separate existing mesh.
import {quay} from './waterfront-quay.mjs'
import {pi,tau,sin,cos,range,rad,lerp} from './kit.mjs'
import {basin,selfie,selfiePath} from './waterfront-plan.mjs'
import {atSite,along,ground,strip,pave,overlay,bollard,treeBed,bench,record,lit,lamp,plant,tree,rail,
  sides,black,white,brass,silver,stone,warm,chalk} from './waterfront-kit.mjs'

function fountain(m){
  const x=-1017.09,z=517.16,base=ground(m,x,z)
  const inner=r=>basin.map(([a,b])=>[lerp(x,a,r),lerp(z,b,r)])
  m.plan(0x72675c,basin,base-.55,base+.346,0xc2bbab)
  m.plan(0x4b4742,inner(.942),base+.343,base+.388)
  m.reflect(()=>m.plan(0x417277,inner(.89),base+.386,base+.413))
  m.at(x,base,z,-.958,()=>{
    record(m,0,0,17.86,7.259,.497)
    range(9,-8.73,8.73,(a,i)=>{
      const h=1.111+1.41*sin(i*pi/8)
      m.drum(0x87765b,a,.448,0,.171,.144,7)
      m.lit(()=>m.drum(0xddedde,a,.516,0,.15,.048,8))
      m.rod(0xafd8d7,[a,.546,0],[a,h,0],.059,5,.03)
      if(!m.near)return
      for(let k=0;k<6;k++){
        const u=tau*k/6+i*1.093
        const d=.38+.397*m.random()
        const point=t=>[a+d*cos(u)*t,.511+4*(h-.631)*t*(1-t),d*sin(u)*t]
        for(let j=1;j<=7;j++)m.rod(0x8ebfc7,point((j-1)/7),point(j/7),.018,3)
      }
    })
  })
}
function bridge(m){
  const y=ground(m,...selfiePath[0])+.112
  m.plan(0x939392,selfie,y-.473,y,0xb5afa1)
  const segments=(i,j)=>{
    for(;i<j;i++)along(m,selfie[i],selfie[(i+1)%selfie.length],w=>{
      m.box(0xb0aaa1,0,y+.061,0,w+.08,.097,.134)
      m.box(0x827766,0,y+1.173,0,w+.102,.077,.118)
      m.lit(()=>m.box(warm,0,y+.992,0,w,.024,.075))
      if(!m.near)return
      m.reflect(()=>m.box(0x81959c,0,y+.611,0,w,.92,.038))
      const n=Math.max(1,Math.round(w/1.61))
      for(let i=0;i<n;i++)m.box(silver,w*(i/n-.5),y+.593,0,.039,1.208,.103)
    })
  }
  segments(4,21)
  segments(23,34)
  segments(0,3)
  if(!m.near)return
  for(let i=0;i<selfiePath.length-1;i++){
    along(m,selfiePath[i],selfiePath[i+1],w=>{
      const n=Math.ceil(w/1.721)
      for(let j=0;j<n;j++)m.box(i%2?0x908b82:0x716e69,w*(j/n-.5),y+.017,0,.064,.023,6.138)
      for(const k of sides){
        m.box(0xe2dcd2,0,y+.013,k*2.547,w+.013,.026,.071)
        m.rod(0xd8d1c1,[-w/2,y+.028,k*2.467],[w/2,y+.028,0],.052,3)
      }
      if(i%3===0)m.drum(0x6c716d,0,y-1.355,0,.261,2.71,8)
    })
  }
  for(const [i,j] of [[3,5],[21,23]])along(m,selfie[i],selfie[j],w=>{
    const cap=Math.min(w-1.21,10.8)
    for(let k=0;k<=8;k++)bollard(m,cap*(k/8-.5),0,.821,0x403f3d)
  })
}
function butterfly(m){
  const point=(x,y,z)=>[x,y,z]
  // Geometric interpretation of the blue landmark on the river walk.
  for(const k of sides){
    const l=[[0,1.6],[.42,2.26],[1.301,2.861],[1.779,2.932],[2.106,2.705],[2.184,2.114],
      [1.931,1.34],[1.753,.807],[1.296,.155],[.877,.083],[.684,.237],[.462,.814],[0,.655]]
    let prev=l[0]
    for(const next of l.slice(1)){
      const a=point(k*prev[0],prev[1],.117*prev[0]),b=point(k*next[0],next[1],.117*next[0]),c=[k*.821,1.551,.094]
      m.tri(0x1e388e,c,a,b)
      m.tri(0x27328d,c,b,a)
      m.rod(0x192b73,a,b,.054,4)
      prev=next
    }
    for(const [x,y]of [[.82,1.488],[1.562,2.477],[1.214,1.959],[1.752,1.726],[1.135,.761],[.745,2.182]]){
      const z=.117*x+.025
      m.face(0xc9c9c0,[k*x,y+.1,z],[k*x-.1,y,z],[k*x,y-.1,z],[k*x+.087,y,z])
    }
  }
  record(m,0,.113,4.291,.33,2.738)
}
function arrival(m){
  // The frontage and drive use the same local frame as the existing Kula.
  // The stone apron stops short of the loop and the surveyed fountain.
  pave(m,19.81,-17.24,5.91,44.13,0xb7ad9b,.036,4,21)
  pave(m,21.42,21.66,12.171,27.58,0xb7ad9b,.036,6,16)
  for(const z of [-20.875,22.198]){
    const d=z<0?18.036:16.791
    m.at(d,0,z,-pi*.5,()=>{
      const y=ground(m)
      const w=z<0?7.56:13.31
      const n=z<0?2:3
      for(let i=0;i<n;i++){
        const u=w*((i+.5)/n-.5)
        overlay(m,u,y+.149,y+4.523,.05,w/n-.167,38)
        strip(m,brass,u,y+2.34,.118,.059,4.502,.136)
        for(const k of sides)strip(m,silver,u+k*.219,y+1.42,.184,.041,1.212,.13)
        m.lit(()=>m.wall(warm,u,y+4.611,.17,w/n-.31,.105))
      }
      for(const k of sides){
        plant(m,k*(w/2+.508),1.881,1.35,0x483c33)
        for(let j=0;j<3;j++)bollard(m,k*(1.49+j*1.34),4.188,.757,0x9c8f7d)
      }
    })
  }
  for(const z of [-35.3,-7.18,2.49,37.89]){
    const x=20.124,y=ground(m,x,z)
    m.box(0xaa9a87,x,y+.133,z,2.55,.397,5.658)
    m.box(0x6b7443,x,y+.438,z,2.366,.291,5.419)
    record(m,x,z,2.53,5.664,.578)
    tree(m,x,z,5.37+m.random())
    for(let i=0;i<7;i++)m.ball(m.shade(0x556438,.161),x+.459*sin(2*i),y+.649,z+(i-3)*.691,.702,.416,.649,6,4)
  }
  // Freestanding bronze wayfinding at the hotel porte-cochère.
  m.at(29.601,ground(m,29.601,14.227),14.227,-pi*.5,()=>{
    m.box(0x524b43,0,.19,0,4.321,.435,.761)
    m.box(0x6a5b4d,0,1.04,0,4.107,1.474,.56)
    m.box(brass,0,1.789,0,4.215,.105,.592)
    lit(m,white,'ST REGIS',0,1.021,.332,.364,.106)
    lit(m,warm,'BELGRADE',0,.659,.343,.181,.139,1.24)
    record(m,0,0,4.32,.75,1.82)
    for(const k of sides)plant(m,k*2.904,0,1.05,0x4b4841)
  })
  // Small biaxial folds catch the light on the three hotel banners.
  for(let j=0;j<3;j++){
    const x=33.441,z=12.26+2.499*j,y=ground(m,x,z)
    m.drum(silver,x,y+4.571,z,.063,9.17,7)
    m.ball(brass,x,y+9.18,z,.108,.138,.108,6,4)
    record(m,x,z,.16,.16,9.144)
    const banner=j===0?[0xb22d39,0x334785,0xe5e3df]:j===1?[0xe9dec9,0xf2e9e0,0xe9dec9]:[0x5e4f3d,0x736248,0x5e4f3d]
    const p=(a,b)=>[x+.214*Math.sin(a*6+b*4),y+8.98-b*3.8-a*.232,z+a*1.031+.121*Math.sin(b*3.5)]
    for(let i=0;i<3;i++)for(let k=0;k<6;k++){
      const q=[p(i/3,k/6),p((i+1)/3,k/6),p((i+1)/3,(k+1)/6),p(i/3,(k+1)/6)]
      m.face(banner[i],...q);m.face(banner[i],...q.reverse())
    }
  }
}
function plaza(m){
  m.at(-1051.38,0,505.74,31.88*rad,()=>{
    if(!m.near)return
    arrival(m)
    // The long west elevation has a hedged border and patterned paving.
    pave(m,-27.277,-1.372,9.311,137.21,0xa79f91,.031,5,44)
    for(const u of [-30.779,-23.966])pave(m,u,-1.37,.19,137.15,0xdbd8cc,.059,1,49)
    for(let j=0;j<17;j++){
      const z=-64+j*7.669
      const P=(x,u)=>[x,ground(m,x,u)+.061,u]
      for(let k=0;k<=1;k++){
        const a=k?-24.038:-30.705,q=k?-30.705:-24.038
        const p=[P(a,z),P(a,z+.307),P(q,z+7.89),P(q,z+7.584)]
        m.face(0xdad6cd,...(k?p.reverse():p))
      }
    }
    for(let i=0;i<19;i++){
      const z=-62+i*6.69
      const x=-23.21
      const b=ground(m,x,z)
      m.box(0x8a7867,x,b+.136,z,1.3,.324,5.924)
      m.box(m.shade(0x616c39,.129),x,b+.496,z,1.122,.494,5.812)
      record(m,x,z,1.32,5.93,.74)
      if(i%2===0)tree(m,x,z,4.65+m.random()*.732)
      if(i%3===1)bench(m,-30.103,z,2.144,pi/2)
      if(i%3===2)lamp(m,-30.751,z,4.331,.598)
    }
    m.at(-26.825,ground(m,-26.825,-51.87),-51.87,pi,()=>butterfly(m))
    for(const k of sides)for(let i=0;i<4;i++){
      const x=10.497+3.626*i
      treeBed(m,x,-k*49.3,5.95+i*.22,2.266,2.847,true)
    }
  })
  if(!m.near)return
  // A low planted ring at the mouth of the hotel arrival forecourt.
  m.at(-1037.24,ground(m,-1037.24,536.45),536.45,0,()=>{
    m.drum(0xab9d8c,0,-.029,0,4.248,.341,28)
    m.drum(0x716d38,0,.184,0,4.008,.168,28)
    tree(m,0,0,5.906)
    record(m,0,0,6.181,6.166,.36)
    m.radial(17,3.328,.311,()=>m.ball(m.shade(0x566d34,.134),0,0,0,.69,.519,.611,7,4))
  })
  along(m,[-1108.55,569.23],[-1111.48,549.86],w=>{
    pave(m,0,0,w,8.55,0xaba195,.027,7,4)
    for(const x of [-5.819,5.819])treeBed(m,x,2.817,6.078,2.17,2.231,true)
  })
}
export default function regis(m){
  atSite(m,'regis',()=>{
    fountain(m)
    bridge(m)
    plaza(m)
    quay(m,0)
  })
}
