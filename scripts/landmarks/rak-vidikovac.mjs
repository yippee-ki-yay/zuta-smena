import {range,tint} from './kit.mjs'
import {archWindow} from './zemun-kit.mjs'
import {roof,shop} from './zemun-centre-kit.mjs'
import {edge,level,doors,paving,steps} from './istok-kit.mjs'
import {ribbon,condenser} from './ustanicka-kit.mjs'
import {plot,block,sill,white} from './rak-kit.mjs'
import {sign} from './lettering.mjs'

const anchor=[-2622,7286],brick=0xb96344,green=0x3b6259,iron=0x3e3533
const shops=['MERIDIAN','WALKER','UNIQA','MOZZART','ANTIKA','TC VIDIKOVAC','BILJA','CUBA','YETTEL','OPTIKA','KAFE']
const bands=[0xb62b32,0x35353c,0x2c5778,0x2b3d73,0x6c4536,0x854432,0x417298,0x964e36,0x21355d,0x34616c,0x8c3b33]

function arcade(m,w){
  const dx=w/shops.length
  range(shops.length,(dx-w)/2,(w-dx)/2,(x,i)=>m.at(x,0,0,0,()=>{
    const y=sill(m,anchor,dx),band=bands[i]
    if(Math.abs(i-5)<=1){
      ribbon(m,0,7.83,dx-.21,4.49,5,iron)
      m.box(iron,0,5.34,.41,dx,.59,.86)
      m.box(0x998a7a,dx/2-.18,2.29,.37,.39,6.12,.73)
      if(i===5){
        doors(m,0,y+.26,0,6.92,6,iron,3.13)
        steps(m,anchor,7.32,y+.26,2.28)
        m.box(0x724432,0,4.43,.5,dx,1.22,1.12)
        m.box(iron,0,4.08,1.63,dx+.4,.28,3.44)
        m.box(0xc6b7a0,0,11.34,.16,dx*2.96,1.46,.33)
        if(m.near)sign(m,0x873424,'ТЦ ВИДИКОВАЦ',0,10.87,.36,.95,.159)
        if(m.near)m.lit(()=>sign(m,white,'ТЦ ВИДИКОВАЦ',0,4.22,1.092,.49,.16))
      }else{
        m.at(0,y,0,0,()=>shop(m,0,dx-.59,shops[i],band,4.88-y))
      }
    }else{
      // Arches share a springing line even as shop thresholds descend.
      const bottom=y+3.13
      archWindow(m,0,bottom,.055,dx-1.04,10.33-bottom,1.72,iron,0x465763,5)
      m.arch(tint(brick,.74),0,8.61,.25,(dx-1.04)/2,1.72,.19,.26,18,8.61-bottom)
      m.at(0,y,0,0,()=>shop(m,0,dx-.72,'',band,3.61))
      m.box(iron,0,y+3.55,.55,dx-.69,.113,1.18)
      if(m.near)sign(m,white,shops[i],0,y+3.08,.254,.346,.16)
      if(m.near){
        for(const h of [6.39,8.48])m.wall(iron,0,h,.199,dx-1.09,.107)
        condenser(m,dx/2-.19,6.08)
        if(i%2===0)condenser(m,dx/2-.19,6.73)
      }
    }
    if(!m.near)return
    if(i>3&&i<7)return
    m.box(band,0,11.49,.119,dx-.64,1.14,.31)
    sign(m,white,shops[i],0,11.21,.294,.55,.157,i===0 ? .12 : 0,1.024)
  }))
  roof(m,w,18.36,12.24,3.55,green,.83)
  for(const x of [-29,0,29]){
    m.box(green,x,15.16,-8.86,5.24,3.04,5.18)
    m.box(iron,x,16.69,-8.86,5.54,.22,5.48)
    m.at(x,0,-6.25,0,()=>ribbon(m,0,15.62,3.07,1.24,3))
  }
  paving(m,anchor,0,2.16,w,4.31,0xbcb4a9)
}

export default function vidikovac(m){
  const id=-6746307,{holes}=plot(anchor,id)
  const plan=block(m,anchor,id,12.21,brick,0x69716b)
  // Running bond only on vertical faces, leaving the roof and court free.
  if(m.near)for(const ring of [plan,...holes])ring.forEach((_,i)=>edge(m,ring,i,w=>{
    m.dressed(()=>m.wall(0xf3e6cf,0,6.03,.019,w,12.32),6)
  }))
  edge(m,plan,0,w=>arcade(m,w))
  // Return wings and inner elevations face the open court.
  for(const ring of [plan,...holes])ring.forEach((_,i)=>edge(m,ring,i,w=>{
    if(ring===plan&&i===0)return
    const count=Math.max(1,Math.round(w/5.6)),dx=w/count
    m.box(iron,0,12.19,.087,w+.26,.26,.28)
    range(count,(dx-w)/2,(w-dx)/2,(x,k)=>{
      const g=level(m,anchor,x)+.36
      archWindow(m,x,5.12,.042,dx-.84,5.35,1.23,iron,0x4b5d65,3)
      if(k===0)doors(m,x,g,0,dx*.82,4,iron,3.24)
      else ribbon(m,x,g+1.75,dx-.87,2.94,3,iron)
    })
    if(ring===plan&&(i===1||i===9)){
      m.box(0xa22f38,0,4.58,.24,w,1.1,.55)
      if(m.near)sign(m,white,i===1?'MERIDIAN':'YETTEL',0,4.26,.54,.68,.161)
    }
  }))
}
