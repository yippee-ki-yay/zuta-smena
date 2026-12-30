// Madlenianum and the north end of Glavna, up to Trg Branka Radičevića.
import {svetla} from './zemun-svetla-kit.mjs'
import {range} from './kit.mjs'
import {iron,sign,sides} from './zemun-kit.mjs'
import {plot,ivory,yard} from './zemun-park-kit.mjs'
import {streetRow} from './zemun-centre-kit.mjs'
const anchor=[-3924,-3930]
function theatre(m){
  const p=plot(m,anchor,359633617),travertine=0xd9c6aa
  p.shell(travertine,14.41)
  p.face(0,5,w=>{
    const width=w-8.93
    m.box(0x293841,0,6.91,.13,width,13.98,.36)
    for(const y of [2.39,6.55,10.19,13.29]){
      m.reflect(()=>m.wall(y>7?0x7391a4:0x425464,0,y,.323,width,y>4?2.95:4.1))
      range(14,-width/2,width/2,x=>m.box(iron,x,y,.397,.056,y>4?3.56:4.07,.136))
    }
    for(const s of sides)for(const x of [1.42,4.82]){
      m.box(0x695544,s*x,2.13,.462,2.7,4.36,.213)
      m.reflect(()=>m.wall(0x374043,s*x,2.12,.607,2.43,3.961))
      m.wall(0xab8b67,s*x,2.12,.628,.133,4.071)
      for(const j of sides)m.box(ivory,s*x+j*.144,1.33,.69,.045,.485,.067)
    }
    for(const y of [4.31,8.37,11.97,14.57])m.box(iron,0,y,.41,width,.144,.233)
    for(const s of sides){
      const x=s*(w/2-2.26)
      m.box(travertine,x,7.246,.292,4.54,14.61,1.31)
      for(const y of [2.33,6.47,11.59]){
        const h=y>8?5.21:3.03
        m.reflect(()=>m.wall(0x435866,x,y,.973,2.94,h))
        for(const j of [-1,1])m.wall(iron,x+j*.49,y,1, .141,h)
      }
      m.box(travertine,x+s*1.91,7.53,.63,.67,15.41,1.12)
    }
    // Bowed glass porch over the doors. The barrel is shallow across its full span.
    const arch=(x,z)=>[x,5.28-.012*x*x,z]
    for(let j=0;j<16;j++){
      const x=j-8
      m.face(0x7a8584,arch(x,.39),arch(x,4.4),arch(x+1,4.4),arch(x+1,.39))
      m.face(0xb4a892,arch(x,.39),arch(x+1,.39),arch(x+1,4.4),arch(x,4.4))
      if(m.near)for(const z of [.51,1.55,2.61,3.61,4.43])m.rod(ivory,arch(x,z),arch(x+1,z),.065,5)
    }
    for(const x of [-7.71,7.71,-2.5,2.5])m.box(travertine,x,2.32,.87,.531,4.77,1.18)
    if(m.near){
      m.box(iron,0,4.914,4.41,9.82,.723,.172)
      sign(m,ivory,'MADLENIANUM',0,4.746,4.525,.421,.119,0,1.48)
      for(const s of sides)m.finish('canvas',()=>m.wall(0x7c2626,s*7.71,2.28,1.49,.51,3.77))
    }
  })
  p.face(5,4,w=>yard(m,w,[3.44,9.13]))
}
export default function opera(m){
  svetla(m,anchor,-5000,-3840)
  theatre(m)
  streetRow(m,anchor,[
    [359634320,0,10.09,8.13,0xd3a291,8,'MANIA|MOZART'],
    [359634319,0,11.01,12.4,0xe0d5be,4,''],
    [359634318,0,17.2,12.66,0xe6cb9b,6,'BANCA INTESA',1,0x236247],
    [402717293,2,13,8.82,0xe5b19a,8,'UOMO|OPTIK|SAFRAN',3],
    [-12325543,4,15.93,9.07,0xd3c7aa,10,'UNICREDIT|BONATTI|YETTEL',5],
    [402354548,2,11.64,8.78,0xddaf8a,4,''],
    [402354549,2,14,8.46,0xf3dbaa,4,''],
    [402354550,2,14,8.52,0xcabda8,5,'PROCREDIT',null,0xb03b37],
    [402847667,2,12.83,12.4,0xeed8b4,4,''],
    [402847665,3,13,12.31,0xe2b595,9,'OTP BANKA|AL DENTE',null,0x3f7737],
    [402354557,3,11.62,20.31,0xdbcab7,5,'ZEKSTRA',2],
    [1088847108,2,13.4,17.16,0xe1ccac,5,''],
    [402354558,4,10,17.28,0xd8c8af,5,'AIK BANKA',5],
    [402354547,0,8.01,16.17,0xe6bc96,4,'APOTEKA',13],
    [955455924,0,16.31,11.92,0xf1dea8,3,''],
    [402392350,0,14.1,15.52,0xcead96,4,''],
    [402392352,0,13.49,15.39,0xf2d9ae,4,''],
    [955455923,0,11.6,12.83,0xebc690,4,'ERSTE BANK'],
    [402392354,0,13.1,8.91,0xe6bc83,7,'BELLA',1],
  ])
}
