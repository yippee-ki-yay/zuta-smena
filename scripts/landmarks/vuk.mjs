// Vuk Karadžić monument, Park Ćirila i Metodija. Sources are listed in tehnicki.md.
import {edge,word} from './banovo-kit.mjs'
import {place,seated,sides} from './monument-kit.mjs'
import {atan2} from './kit.mjs'

const {at,level}=place(1395,570)
const granite=0x4a4f53,light=0xb9b6ab,paving=0xa9a498
export default function build(m){
  const [x,z]=at(1395.2,569.6),y=level(1391,572)
  m.at(x,y,z,atan2(.76,.65),()=>{
    // Raised terrace, open steps in front and low walls on both sides.
    m.box(light,0,.15,-1.6,17.2,1.5,7.6,'d');m.finish('slabs',()=>m.box(0xd0cabc,0,.93,-1.6,17.4,.09,7.8))
    for(let i=0;i<5;i++)m.box(i%2?0xaaa69b:0xb3afa3,0,.72-i*.18,2.6+i*.4,7.4+i*.5,.19,.9+i*.4,'d')
    for(const s of sides){
      m.box(light,s*6.3,.55,2.35,4.4,1.5,.5,'d');m.box(0xc7c4b9,s*6.3,1.33,2.35,4.6,.12,.66)
      m.finish('foliage',()=>m.box(0x8fc07a,s*6.1,1.25,.6,4.2,.6,2.4,'d'))
      if(m.near){
        // Low railing along the top of the wall.
        for(const h of [1.5,1.95])m.rod(0x25282a,[s*4.3,h,2.3],[s*8.3,h,2.3],.03,4)
        for(let i=0;i<=20;i++)m.rod(0x25282a,[s*(4.3+i*.2),1.35,2.3],[s*(4.3+i*.2),1.95,2.3],.016,3)
      }
    }
    // Stepped plinth of dark granite.
    m.dressed(()=>{m.box(granite,0,1.25,-1.2,4.7,.6,4.4,'d');m.box(granite,0,1.95,-1.2,3.9,.85,3.6,'d')})
    const b=2.35,t=7.2
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2
      m.at(0,0,-1.2,a,()=>m.dressed(()=>m.face(m.shade(granite,.03),[-1.65,b,1.55],[1.65,b,1.55],[1.52,t,1.45],[-1.52,t,1.45])))
    }
    m.box(0x5a5f63,0,t+.02,-1.2,3.12,.34,2.98)
    if(m.near){
      for(const h of [3.7,5.3])m.box(0x363a3d,0,h,-1.2,3.27-(h-3)*.05,.035,3.07-(h-3)*.05,'td')
      // ВУКУ / СРПСКИ НАРОД
      word(m,0x7c8284,'ВУКУ',0,4.75,.345,.42,.16,1.05);word(m,0x7c8284,'СРПСКИ НАРОД',0,4.25,.352,.2,.16,1.05)
    }
    seated(m,0x3b403f,0,t+.1,-1.2,1.13)
    if(!m.near)return
    for(let i=0;i<8;i++){
      const u=(i-3.5)*2.2
      m.lathe(0x25282a,u,-.35,7,[[.13,0],[.09,.2],[.08,.95],[.14,1],[.1,1.18],[0,1.24]],8)
      if(i<7)for(let k=0;k<6;k++){const s=v=>[u+2.2*v,.55-.9*v*(1-v),7];m.rod(0x25282a,s(k/6),s((k+1)/6),.03,3)}
    }
  })
}
