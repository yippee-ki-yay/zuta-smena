// Kafeterija garden and the white walls at the turn from Užička.
import {range} from './kit.mjs'
import {level} from './istok-kit.mjs'
import {lightbox,ribbon,entrance} from './banovo-kit.mjs'
import {building,hip,fence,sill,windows,slate,white} from './ded-kit.mjs'
const at=[-132,3473]

function rail(m,a,b){
  const w=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.round(w/2.6)
  m.at(a[0]-at[0],0,a[1]-at[1],Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
    range(n+1,0,w,(x,i)=>{
      const y=level(m,at,x)
      m.drum(0xe9bc44,x,y+.46,0,.058,1.09,6)
      for(const h of [.38,.89])m.drum(slate,x,y+h,0,.062,.21,6)
      if(i===n)return
      const u=x+w/n,v=level(m,at,u)
      for(const h of [.19,.83])m.rod(slate,[x,y+h,0],[u,v+h,0],.033,5)
      if(m.near)m.rod(slate,[x,y+.19,0],[u,v+.83,0],.024,4)
    })
  })
}
export default function park(m){
  const {top}=building(m,at,399333186,9.88,0xe2ceac,(_,w,y,t)=>{
    for(let j=0;j<3;j++)windows(m,w,y+1.94+j*3.17,1.97,3.34,white,true)
    m.box(white,0,t-.2,.09,w+.13,.34,.33)
  })
  m.at(-31.5,0,9.4,-.26,()=>hip(m,25.71,9.64,top,3.09))
  m.at(-28.5,0,18,-.26,()=>hip(m,14.25,9,top,2.42))
  fence(m,at,[-178,3498],[-162,3509])
  fence(m,at,[-162,3509],[-152,3511])
  fence(m,at,[-151,3506],[-150,3479])
  building(m,at,399333487,4.53,0x634938,(i,w,y,t)=>{
    if(w<2)return
    const h=sill(m,at,w)
    ribbon(m,0x344145,0,h+1.59,.06,w-.32,2.91,Math.ceil(w/1.37))
    m.box(0xb3a088,0,h+3.15,.57,w+.37,.19,1.25)
    if(m.near)range(6,h+3.41,t-.13,u=>m.box(0x896044,0,u,.11,w,.11,.24))
    if(i===5||i===11||i===4){
      entrance(m,0,h,.19)
      lightbox(m,0,h+3.82,.29,w-.12,.84,0x533b2f,'KAFETERIJA')
    }
  })
  rail(m,[-120,3466],[-121.15,3476])
  rail(m,[-121.15,3476],[-119.25,3499])
  rail(m,[-119.25,3499],[-105,3501])
  m.at(26,0,6,0,()=>{
    const h=level(m,at)
    m.finish('foliage',()=>m.box(0x395634,0,h+.37,0,16,.91,1.07))
    for(const x of [-5.1,.21,5.6]){
      const y=level(m,at,x,-4.35)
      m.drum(slate,x,y+1.31,-4.35,.049,2.66,6)
      m.drum(white,x,y+2.77,-4.35,2.36,.75,8,.12)
      m.drum(0x795d49,x,y+.77,-4.35,.68,.1,10)
    }
  })
}
