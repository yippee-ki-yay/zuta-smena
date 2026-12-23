import {plot,sites} from './spoj-plots.mjs'
import {pavement,cornice,ink,number,streetPlate,pane,ac,ledge,milk,stone,range,sides} from './dusan-kit.mjs'
import {stripe,entry,display} from './petar-shop.mjs'
import {shop,bakes,shutter} from './drapsin-details.mjs'

const site=sites.dace,cream=0x9a9185,render=0x73685c,cocoa=0x583126,maroon=0x843b36
function cakes(m){
  return (x,b,z,w)=>{
    for(let j=0;j<3;j++){
      const y=b+.411+j*.486
      ledge(m,0xc0855a,x,y,z,w,.041,.067)
      m.lit(()=>m.wall(0xe9cda1,x,y-.052,z+.037,w-.138,.021))
      range(9,x-w*.451,x+w*.451,(u,k)=>{
        const col=[0x9c5a41,0x663932,0xc58567,0xeab978][(j+k)%4]
        const h=.094+m.random()*.136
        m.wall(col,u,y+.033+h*.5,z+.086,.369,h)
        for(const v of [.29,.77])m.wall(0xf5dfbc,u,y+.029+h*v,z+.096,.365,.022)
        m.archFill(milk,u,y+.034+h,z+.087,.185,.061,6)
        m.archFill(0xaf2e31,u+.074,y+.099+h,z+.098,.043,.056,5)
      })
    }
  }
}

function trim(m,w,n){
  ledge(m,0xdfceaf,0,1.371,.011,w,5.309,.048)
  cornice(m,w,8.183,cream,.377)
  ledge(m,cream,0,4.031,.039,w,.256,.212)
  ledge(m,0x958271,0,3.838,.043,w,.104,.277)
  const d=w/n
  range(n,-w/2+d/2,w/2-d/2,(x,j)=>{
    pane(m,x,5.965,1.393,2.234,{frame:0x684634,top:true,z:.071})
    ledge(m,cream,x,7.221,.099,1.939,.103,.243)
    if(!m.near)return
    m.archFill(cream,x,7.27,.085,.968,.336,9)
    m.arch(0xb6977b,x,7.254,.188,.957,.35,.074,.083,9)
    for(const s of sides){
      ledge(m,cream,x+.795*s,6.02,.061,.127,2.308,.115)
      ledge(m,cream,x+.854*s,4.73,.054,.174,.248,.163)
    }
    ledge(m,milk,x,4.769,.075,1.977,.104,.229)
    m.wall(0xb58068,x,4.539,.029,1.369,.187)
    if(j!==n-1)ledge(m,0x987660,x+d/2,5.89,.013,.06,3.369,.082)
  })
  if(m.near)for(const s of sides)range(12,4.249,7.62,y=>ledge(m,cream,s*(w/2-.193),y,.025,.355,.277,.111))
}

export default function dorcolCakes(m){
  const a=plot(m,site,'dace',1,8.171,render)
  a.face(1,(w,at)=>{
    trim(m,w,4)
    const x=-4.784,b=at(x)
    display(m,x,b,.076,3.486,2.982,{frame:cocoa,bays:4,door:3,art:cakes(m),paneColor:0x574136})
    ledge(m,maroon,x,b+3.341,.231,3.667,.731,.33)
    if(m.near){
      ink(m,'ПОСЛАСТИЧАРНИЦА',x,b+3.493,.585,3.225,.172,0xffdcb6)
      ink(m,'ДОРЋОЛ',x,b+3.189,.584,3.274,.314,0xf4d4a6,{font:'serif'})
      ac(m,1.948,4.766)
    }
    stripe(m,x,b+2.906,.241,3.629,.932,0x98463d,0xcbb292)
    entry(m,-1.94,at(-1.94),1.791,3.269,cocoa)
    number(m,-.774,2.458,.122,'34')
    display(m,.988,at(.988),.086,2.895,3.037,{frame:cocoa,bays:3,art:bakes(m,2.86)})
    // Royal blue low plinth, silver left door and printed single window.
    const u=4.831
    ledge(m,0xe0e4e3,u,1.907,.081,3.876,3.947,.036)
    ledge(m,0x3067a9,u,.156,.127,3.871,1.412,.047)
    display(m,u,at(u),.141,2.935,2.948,{frame:0x8e99a0,bays:3,door:0,paneColor:0x4f5b5c})
    ledge(m,0x3769a3,u,3.224,.141,3.534,.563,.628)
    if(m.near){
      ledge(m,0x295e9d,u+.487,.239,.454,1.907,1.217,.168)
      ink(m,'PETROVIĆ',u,3.198,.793,2.79,.278,milk)
      ink(m,'RIBA NA ŽARU',u+.45,1.91,.644,1.726,.184,milk,{lit:false})
      for(const j of [-1,0,1]){
        const h=u+.492+j*.533
        m.archFill(milk,h,1.567,.638,.158,.101,7,.077)
        m.tri(milk,[h+.145,1.56,.638],[h+.23,1.465,.638],[h+.23,1.664,.638])
      }
    }
    streetPlate(m,-6.021,3.492,.228,'ЦАРА ДУШАНА')
  })
  a.face(2,(w,at)=>{
    trim(m,w,1)
    shop(m,0,at(0),2.933,'КОД ДАЧЕ',cocoa,bakes(m,2.83),{bays:3,door:1,h:2.847,letters:.299,sign:.596,font:'serif'})
  })
  a.face(3,(w,at)=>{
    trim(m,w,2)
    shop(m,.842,at(.842),4.734,'ПЕКАРА КОД ДАЧЕ',cocoa,bakes(m,4.721),
      {frame:0x774b2b,bays:4,door:3,h:2.744,sign:.598,letters:.286,text:0xffdfa6})
    entry(m,-2.581,at(-2.581),1.493,3.144)
    number(m,-1.67,2.165,.544,'93')
    streetPlate(m,2.734,3.591,.173,'КРАЉА ПЕТРА')
  })
  a.face(4,(w,at)=>{
    trim(m,w,2)
    shutter(m,2.564,at(2.564),2.523,2.903,0x81796c)
    for(const u of [-2.667,-.158])pane(m,u,at(u)+1.69,1.456,2.326,{frame:cocoa,top:true})
  })
  a.back(5,2,4,3.646,2.382)
  // Hip over the real bevel. Keep the water table tight to the inner lot.
  const p=a.plan.map(([x,z])=>[x,a.base+8.178,z])
  const top=[.251,a.base+11.303,-.613]
  stone(m,()=>p.forEach((u,i)=>m.tri(i%2?0x98614d:0x86513d,p[(i+1)%p.length],u,top)),6)
  if(m.near)for(const i of [0,1,2,3,5])m.rod(0xae6851,p[i],top,.062,5)
  pavement(m,site,-402.018,-388.327,11.116,11.056,6.325,6.634)
}
