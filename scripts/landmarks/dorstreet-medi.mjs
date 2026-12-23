import {sites,plot,plots} from './dorstreet-plots.mjs'
import {sides,ledge,number,streetPlate,pane,cornice,ink,pavement,display,stock,projecting,
  ac,balcony,metal,milk,windowGlass} from './dusan-kit.mjs'
import {edge,level} from './istok-kit.mjs'
const site=sites.medi
const turquoise=0x078e93,orange=0xe06a2f,frame=0x7e6e55,slate=0x374751

function clinicMark(m,x,y,z,s=.639){
  if(!m.near)return
  m.lit(()=>{
    for(const side of sides){
      m.wall(0xe3f4e8,x+s*.479*side,y,z,s*.042,s)
      m.wall(0xe3f4e8,x,y+s*.479*side,z,s,s*.042)
      m.wall(0xe3f4e8,x+s*.213*side,y+s*.252,z,s*.087,s*.087)
    }
  })
  ink(m,'M',x,y-.074,z+.012,.566*s,.464*s,0xeaf3ec)
}

function clinicStrip(m,x,y,z,w,main=true){
  ledge(m,turquoise,x,y,z,w,1.034,.224)
  ledge(m,orange,x,y-.506,z,w,.073,.236)
  const c=z+.251
  if(main){
    clinicMark(m,x-w*.326,y,c)
    ink(m,'MEDIGROUP',x-.34,y+.003,c,w*.351,.376,0xdef2ec,{space:.065})
    ink(m,'Dom zdravlja',x+w*.29,y+.05,c,w*.259,.224,0xe4f4df,{font:'book'})
  }else{
    ink(m,'PEDIJATRIJA',x,y,c,w*.411,.336,0xd3e6cc,{font:'book'})
  }
  if(!m.near)return
  for(const s of sides)for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const size=.035+.011*i
    m.wall(orange,x+s*(w*.445+.089*i),y+(j-1)*.118,c+.026,size,size)
  }
}

// The dedicated roof way leaves the service entrance open beneath the
// glazed passage. Neither geometry nor a new collision wall cuts the road.
function canopy(m) {
  const pts=plots.roof.map(([x,z])=>[x-site[0],z-site[1]])
  let base
  edge(m,pts,1,()=>{base=level(m,site)+.37})
  m.plan(0xb6b5ae,pts,base+5.693,base+6.008,0x979899)
  for(const i of [1,3])edge(m,pts,i,w=>{
    m.at(0,base,0,0,()=>{
      if(i===1)clinicStrip(m,0,5.691,.074,w,true)
      else ledge(m,slate,0,5.847,.03,w,.624,.128)
      if(!m.near||i===3)return
      m.box(0xb2afa2,0,5.684,-10.72,w-.177,.089,21.139,'t')
      for(const u of [-3.779,3.752])for(let k=0;k<3;k++){
        m.box(0x75726c,u,5.597,-3.251-6.746*k,.629,.084,.628,'t')
        m.lit(()=>m.box(0xffecc3,u,5.544,-3.251-6.746*k,.407,.04,.402,'t'))
      }
    })
  })
}

function bronzeBay(m,x,w,top,d){
  const bottom=5.927
  const h=top-bottom-.312
  m.box(frame,x,bottom+h/2,d/2,w,h,d,'b')
  if(!m.near){m.wall(0x485961,x,bottom+h/2,d+.075,w-.078,h-.121);return}
  const pitch=w/Math.round(w/1.479)
  for(let j=0;j<5;j++){
    const y=bottom+h*(j+.5)/5
    for(let i=0;i<Math.round(w/1.479);i++){
      const u=x+(i+.5)*pitch-w*.5
      const color=m.shade(0x465966,.164)
      windowGlass(m,()=>m.wall(color,u,y,d+.03,pitch-.076,h/5-.092))
      m.wall(0x84755d,u,y+h*.041,d+.053,pitch-.026,.061)
    }
    for(const s of sides)m.at(x+s*w/2,y,d/2,-s*Math.PI/2,()=>{
      windowGlass(m,()=>m.wall(0x4b5c63,0,0,.026,d-.04,h/5-.097))
    })
  }
}
function surgery(m){
  const top=22.129
  const a=plot(m,site,'medi',1,top,0xb4a896)
  a.face(1,w=>{
    cornice(m,w,top,0xafa89d,.261)
    ledge(m,0x999587,0,1.597,.011,w,4.883,.075)
    display(m,-6.047,.537,.104,8.394,3.14,{frame:0xc5c7bf,door:2,bays:6,transom:.467,
      paneColor:0x436766,art:stock(m,[0xa0beb8,0xe4e8d4,0x7ba1a2,0xdcdac5],21,3,.317,0xc5bfa5)})
    clinicStrip(m,-6.109,4.124,.406,8.846)
    projecting(m,-8.226,3.414,.737,.657,0x237a74,()=>{
      m.lit(()=>{
        m.wall(0xc9eacd,0,0,.028,.578,.172)
        m.wall(0xc9eacd,0,0,.039,.168,.542)
      })
    })
    ink(m,'Dr.Max',-8.269,3.46,.56,2.62,.279,0xbcf4dd,{slant:.079})
    display(m,4.995,.537,.117,10.658,3.181,{door:4,bays:6,frame:0xc8c8c4,transom:.458,paneColor:0x455a64})
    ledge(m,0xdddcd5,4.574,4.124,.456,11.971,1.021,.424)
    ink(m,'AikBank',4.447,4.145,.902,4.517,.526,0xbb403b,{lit:false})
    ink(m,'AikBank',7.488,1.834,.584,2.467,.286,0xe2d3af,{lit:false})
    number(m,-1.128,2.913,.145,'58')
    for(let i=0;i<3;i++)ledge(m,i===2?0xb2afa5:0x978f82,0,.072+i*.178,.128,w-.071,.192,1.366-.317*i)
    clinicMark(m,-4.723,2.815,.623,.511)
    if(m.near)for(const x of [-10.225,-1.161,10.124]){
      m.box(0xb0a99a,x,2.19,.287,.594,3.709,.875,'btd')
    }
    bronzeBay(m,-5.555,8.875,top,.693)
    bronzeBay(m,5.592,8.959,top,.677)
    pane(m,0,5.12,w-.398,1.388,{frame,count:13,sill:false})
  })
  a.face(0,(w,at)=>{
    cornice(m,w,top,0xb7afa4)
    bronzeBay(m,4.83,8.391,top,.433)
    for(let i=0;i<5;i++){
      pane(m,-4.721,7.358+i*2.961,4.992,2.434,{frame,count:4,top:true})
      if(i%2===0)ac(m,-1.671,7.668+i*2.961)
    }
    for(const x of [-7.271,-2.432,2.192,7.41])display(m,x,at(x),.114,4.318,3.49-at(x),{bays:3,frame:0xb1afad,paneColor:slate})
    streetPlate(m,w*.5-.889,4.064,.267,'КАПЕТАН МИШИНА')
  })
  a.face(2,(w,at)=>{
    clinicStrip(m,4.485,3.851,.116,9.439,false)
    display(m,4.415,at(4.415),.117,7.249,3.016,{bays:4,door:2,frame:turquoise})
    for(const x of [-7.432,-3.523])pane(m,x,2.875,3.311,1.986,{count:3,top:true})
    for(let j=0;j<5;j++)for(let k=0;k<3;k++)pane(m,-6.84+k*6.998,7.369+j*2.959,3.099,2.33,{frame,count:3,top:true})
  })
  a.back(3,5,5,2.961,7.394)
}

function tower(m){
  const top=42.593
  const a=plot(m,site,'tower',1,top,0xbdb4a6)
  a.face(1,w=>{
    cornice(m,w,top,0x958c7c)
    ledge(m,0x6b6660,0,1.747,.02,w,4.201,.098)
    display(m,-3.896,.179,.141,5.965,2.637,{bays:4,door:2,frame:0x444446,paneColor:0x393c42})
    ledge(m,0x25282f,-3.965,3.149,.124,6.343,.674,.278)
    ink(m,'BALKAN',-4.103,3.211,.435,2.634,.343,0xead7c3)
    ink(m,'BET',-2.359,3.206,.436,.834,.307,orange)
    projecting(m,-6.377,3.095,.967,.56,0x292d32,()=>{
      ink(m,'BALKAN',.008,.042,.023,.846,.164,0xe3dacb)
    })
    if(m.near){
      m.lit(()=>m.ball(0xcb5b28,-5.846,3.162,.438,.218,.218,.059,9,4))
      for(let k=0;k<7;k++)m.wall(0x8a8e90,-3.87,.572+k*.203,.568,5.781,.039)
    }
    display(m,.499,.089,.115,2.298,3.291,{door:0,bays:2,frame:metal})
    number(m,2.041,2.647,.156,'60')
    pane(m,4.672,1.713,4.038,2.556,{top:true,count:3,blind:.567,z:.174})
    for(let j=0;j<13;j++){
      const y=5.089+j*2.924
      for(const s of sides){
        pane(m,s*4.811,y,2.917,1.705,{count:3,blind:(j+2*s)%6===1?.652:0})
        if((j+s)%4===1)ac(m,s*3.204,y-.966)
      }
      pane(m,.079,y-.102,3.281,2.12,{count:4,frame:j%3?milk:0x877b71})
      balcony(m,0,y-1.144,3.978,{rail:metal,glass:j%4===2,panel:j%3===2?0x978472:0})
    }
  })
  for(const i of [0,2])a.face(i,w=>{
    cornice(m,w,top,0xb0aba1)
    for(let j=0;j<13;j++){
      const y=5.093+j*2.924
      const s=i===0?1:-1
      const x=s*11.857
      pane(m,x,y,2.231,1.931,{count:3,top:true,blind:j%5===0?.788:0})
      balcony(m,x,y-.976,3.204,{rail:metal,panel:j%3===1?0x948373:0,glass:j%4===1})
      for(const k of [-10.7,-6.146,.627,6.678]){
        pane(m,s*k,y,k>0?2.316:1.781,1.711,{count:2,blind:((Math.round(k)+j)%8)===0?.64:0})
      }
      if(m.near)m.wall(0x9f958a,0,y+1.368,.037,w,.054)
    }
  })
  a.back(3,13,4,2.924,5.09)
  a.face(1,()=>{
    m.box(0xb9b4a6,0,top+1.023,-12.978,6.538,2.155,9.237,'d')
    if(m.near){
      m.box(0x615e58,0,top+2.09,-12.978,6.981,.154,9.643,'d')
      m.box(0x595750,1.942,top+3.771,-9.621,.069,3.665,.069,'td')
    }
  })
}
export default function medi(m){
  surgery(m)
  canopy(m)
  tower(m)
  pavement(m,site,-137.036,-113.176,15.1,15.538,7.364,7.702,true)
  pavement(m,site,-105.849,-84.98,15.441,16.337,7.93,8.112,true)
}
