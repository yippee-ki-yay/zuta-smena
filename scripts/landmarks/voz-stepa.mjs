// Vojvoda Stepa Stepanović in Kumodraž: a standing bronze in tunic and cap,
// hands behind his back, on a block of dark granite in a paved circle.
import {level,figure,facing} from './voz-kit.mjs'
import {sign} from './lettering.mjs'
export const site=[3675.1,7889]
const GRANITE=0x3a3b3c,BRONZE=0x5b4d3a
export default function stepa(m){
  const g=level(m,site)+.1,n=m.near?40:16
  m.lathe(0xb9b6ae,0,g,0,[[5.6,-.6],[5.6,.02],[3.4,.03]],n);m.lathe(0xb07a6f,0,g,0,[[3.4,.03],[2.6,.035]],n);m.lathe(0xb9b6ae,0,g,0,[[2.6,.035],[0,.04]],n)
  m.at(0,0,0,facing(-.82,-.57),()=>{
    m.box(0x8d8980,0,g+.12,0,3.2,.3,3.2,'d');m.box(GRANITE,0,g+1.15,0,2.9,1.9,2.9,'d');m.box(0x4a4b4c,0,g+2.13,0,2.96,.08,2.96);m.box(0x54493a,0,g+2.24,0,1.5,.18,1.5)
    if(m.near){m.box(0x8a7446,0,g+1.5,1.46,1.55,.62,.05);m.box(0x2e2a24,0,g+1.5,1.49,1.45,.52,.03);sign(m,0xb59a5f,'ВОЈВОДА',0,g+1.55,1.51,.13,.16);sign(m,0xb59a5f,'СТЕПА СТЕПАНОВИЋ',0,g+1.34,1.51,.076,.16)}
    const y=g+2.3,s=2.25
    figure(m,y,s,{col:BRONZE,stride:.06,arms:[[.14,-.52,-.2,.16],[-.14,-.52,-.2,.16]]})
    // The belted tunic, moustache, straps and the flat-topped cap.
    m.lathe(BRONZE,0,y,0,[[.235*s,.8*s],[.2*s,.98*s],[.215*s,1.2*s],[.235*s,1.38*s],[.11*s,1.5*s]],m.near?14:7)
    m.box(0x4b3f30,0,y+1.0*s,0,.43*s,.05*s,.36*s);m.lathe(BRONZE,0,y+1.72*s,.03*s,[[.105*s,0],[.118*s,.03*s],[.108*s,.15*s],[0,.155*s]],m.near?14:7)
    if(m.near){m.box(0x3f3528,0,y+1.72*s,.14*s,.16*s,.015*s,.08*s);m.ball(0x3f3528,0,y+1.625*s,.145*s,.06*s,.018*s,.02*s,8,4);for(const k of [-1,1]){m.box(0x6b5a42,k*.19*s,y+1.44*s,0,.13*s,.02*s,.09*s);for(let i=0;i<4;i++)m.ball(0x74634a,k*.055*s,y+(1.05+i*.095)*s,.215*s,.012*s,.012*s,.012*s,5,3)}}
  })
}
