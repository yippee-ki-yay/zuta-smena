
import {
  cutback,plans,bays,rear,ledge,portal,sash,ink,ribbon,glass,iron,trim,stone,
  both,pi,cooler,mast
} from './press-kit.mjs'

const centre=[476,-576], plaster=0xe0d3bd, copper=0x725344, granite=0xaa8771,
  nickel=0x4e4a46,back=0x615749, dark=0x333333
const tx=455.585,tz=-588.406,dir=-2.7096, da=.3352
const point=(a,r)=>[tx+r*Math.cos(a),tz+r*Math.sin(a)]
function radial(m,a,r,build){
  const [x,z]=point(a,r)
  m.at(x,0,z,a-pi*.5,build)
}
function frieze(m,y,dy,r,c,start=-4,end=4){
  const n=m.near?36:12
  const arc=(u,v,k)=>[tx+k*Math.cos(dir-u*da),v,tz+k*Math.sin(dir-u*da)]
  for(let j=0;j<n;j++){
    const a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n
    const p=arc(a,y,r),q=arc(b,y,r),u=arc(b,y+dy,r),v=arc(a,y+dy,r)
    m.face(c,p,q,u,v)
    if(m.near||y<5.5)m.face(c,p,arc(a,y,8.446),arc(b,y,8.446),q)
    if(m.near)m.face(c,v,u,arc(b,y+dy,8.447),arc(a,y+dy,8.447))
  }
}
function smith(m){
  if(!m.near)return
  const col=0xb2aca0,shadow=0x837a66
  m.box(0x635548,0,8.194,.154,1.917,3.287,.27,'b')
  m.box(0x8e806f,0,6.853,.396,1.618,.237,.913,'b')
  m.box(0x9a846c,0,6.413,.244,1.278,.804,.517,'b')
  for(const [x,f] of [[-.221,1],[.349,.728]]){
    const pos=(u,y,z)=>[x+u*f,6.941+y*f,.386+z*f]
    const body=(u,y,z,a,b,c)=>m.ball(col,...pos(u,y,z),a*f,b*f,c*f,7,5)
    const limb=(a,b,w,t=w)=>m.rod(col,pos(...a),pos(...b),w*f,6,t*f)
    for(const s of both){
      limb([s*.147,.019,.091],[s*.124,1.105,.082],.109,.124)
      limb([s*.296,1.992,.128],[s*.303,1.56,.241],.093,.072)
      limb([s*.303,1.56,.241],[s*.233,1.433,.391],.076,.064)
      body(s*.242,1.375,.398,.07,.093,.094)
      body(s*.107,1.812,.236,.129,.123,.069)
    }
    limb([0,.694,.083],[0,1.479,.062],.261,.19)
    body(0,1.696,.134,.262,.469,.169)
    body(0,1.935,.096,.32,.15,.168)
    body(0,2.157,.119,.093,.14,.106)
    body(0,2.368,.137,.157,.222,.189)
    body(0,2.437,.074,.171,.158,.162)
    body(.021,2.326,.319,.037,.064,.039)
  }
  m.box(col,0,7.374,.753,.697,.818,.329)
  m.box(col,-.11,7.883,.814,.963,.179,.177)
  m.arch(shadow,-.391,7.41,.566,.345,.367,.104,.128,10)
  for(const s of both)for(let j=0;j<2;j++){
    const x=s*(.094+j*.139)
    m.rod(shadow,[x,7.683,.941],[x*.777,7.276,.963],.027,4)
    m.rod(col,[x,7.631,.949],[x,7.68,.981],.061,5,.046,true)
  }
}
function nose(m){
  // The centre of the radial composition is the surveyed drum on the roof.
  // Recess the entire ground floor behind a ring of banded stone piers.
  for(let k=-3.5;k<=3.5;k++)radial(m,dir-k*da,8.539,()=>{
    const w=1.362
    m.dressed(()=>m.box(granite,0,2.461,0,w,5.666,1.176,'td'),3)
    if(!m.near)return
    for(let j=0;j<8;j++)m.box(j%2?0xb49a86:0xa88676,0,.778+j*.564,0,w+.022,.544,1.206,'td')
    m.box(0x696459,0,.247,0,w+.087,.672,1.226,'dt')
    m.box(0x314042,0,4.586,.668,.391,1.22,.235,'b')
    m.lit(()=>m.wall(0xffe4af,0,4.662,.804,.216,.885))
    m.box(nickel,0,4.186,.821,.341,.059,.063)
  })
  for(let i=-4;i<=4;i++)radial(m,dir-i*da,6.885,()=>{
    const x=i===0
    m.box(granite,0,2.274,.072,2.431,6.101,.293,'b')
    if(x){
      portal(m,1.737,4.061,.782,0x313a39)
      m.box(0x8c6d4e,0,3.316,.772,1.393,.457,.082,'b')
      ink(m,'ЗАНАТСКИ ДОМ',0,3.343,.838,1.297,.171,stone,{font:'narrow'})
    }else ribbon(m,0x313a3d,0,2.496,.281,1.556,3.763,2,iron,.765)
    if(m.near)for(let j=0;j<3;j++)m.box(0x89796a,0,.173-j*.091,.848+j*.328,2.569,.243,1.641,'bd')
    if(m.near)for(const s of both)m.box(nickel,s*.853,2.147,.21,.087,4.134,.229)
  })
  frieze(m,5.185,1.535,9.339,plaster)
  frieze(m,5.157,.146,9.417,copper)
  radial(m,dir,9.326,()=>{
    m.box(0x27312f,0,5.011,-.033,3.836,.395,.23)
    ink(m,'РАДИО БЕОГРАД',0,5.028,.119,3.518,.267,0x62df91,{font:'narrow'})
  })
  for(let r=0;r<3;r++){
    const y=6.766+r*3.544
    frieze(m,y-.166,.161,9.533,copper)
    frieze(m,y+.032,m.near?2.121:3.508,9.353,plaster)
    if(m.near)frieze(m,y+2.152,1.356,9.362,plaster)
    frieze(m,y+2.122,.126,9.524,copper)
    for(let k=-3;k<=3;k++)radial(m,dir-k*da,9.352,()=>{
      if(!r&&k===0){smith(m);return}
      sash(m,0,y+1.094,.071,1.575,2.061,{frame:0xd3cabc,parts:2,blinds:.18,sill:false})
      if(m.near)for(const s of both){
        m.box(copper,s*1.066,y+1.041,.075,.059,2.105,.093,'btd')
        if(m.near)m.wall(0x867765,s*.918,y+1.102,.093,.049,2.075)
      }
      if((r===2&&k===2)||(r===1&&k===-3))cooler(m,-.759,y+.061,.192,.698)
    })
  }
  frieze(m,17.285,.217,9.549,copper)
  frieze(m,17.489,2.093,9.359,back)
  frieze(m,19.569,1.299,9.48,plaster)
  frieze(m,19.508,.141,9.597,copper)
  frieze(m,20.768,.153,9.568,copper)
  frieze(m,20.895,2.021,9.346,0x4e4036)
  frieze(m,22.91,.42,9.559,plaster)
  frieze(m,23.294,.108,9.617,copper)
  for(let k=-3.5;k<=3.5;k++)radial(m,dir-k*da,9.351,()=>{
    m.box(0xd1bfa7,0,18.536,0,1.087,2.094,.279,'bdt')
    for(const s of both)m.box(0xb2997b,s*.258,21.889,0,.223,2.073,.307,'bdt')
    if(m.near){
      m.reflect(()=>m.wall(0x564d47,.98,18.559,.1,.801,1.881))
      for(let j=0;j<7;j++){
        m.wall(0xaa937c,0,17.718+.254*j,.163,1.081,.023)
        for(const s of both)m.wall(0x806554,s*.259,21.115+.261*j,.172,.214,.029)
      }
    }
  })
}
function turret(m){
  m.dressed(()=>m.plan(plaster,plans[1285781730],23.201,32.657,0x74675a),9)
  for(const [y,r,h,col] of [[27.467,7.106,.178,copper],[29.043,7.145,.144,copper],[31.044,7.146,.157,copper],[32.562,7.297,.213,copper]]){
    m.drum(col,tx,y,tz,r,h,m.near?36:18)
  }
  for(let k=0;k<36;k++)radial(m,dir+k*2*pi/36,6.978,()=>{
    sash(m,0,30.047,.041,.686,1.736,{frame:0x93806b,parts:1,cross:false,sill:false,blinds:.063})
    if(k%6===3){
      m.box(0xd7c4a8,0,27.754,.227,1.243,9.171,.649,'b')
      if(k===3||k===33)cooler(m,0,24.216,.566)
    }else{
      ribbon(m,0x56616a,0,25.621,.119,.696,3.316,1,0xa99073,.674)
      m.wall(0xd1bfa6,0,26.045,.205,.701,.174)
    }
    if(m.near&&k%2===0)m.box(iron,0,33.289,.044,.039,1.467,.047)
  })
  const name='РАДИО БЕОГРАД'
  for(let i=0;i<name.length;i++)radial(m,dir-(i-6)*.155,7.043,()=>{
    if(name[i]!==' ')ink(m,name[i],0,33.821,.063,.979,.984,0x879aa3,{font:'bold',lit:true})
    if(m.near)for(const y of [33.259,34.365])m.box(0x423c36,0,y,.018,1.164,.041,.056)
  })
  if(m.near)mast(m,tx+1.291,32.715,tz-2.497,2.314)
}
function wing(m,w,g,n,broadcast){
  const stucco=0xcdbca5
  if(!m.near){
    ribbon(m,0x474743,0,2.521,-.978,w,4.477,1)
    for(let i=0;i<5;i++){
      bays(w,n,x=>m.reflect(()=>m.wall(0x667481,x,7.798+i*3.518,.128,2.263,2.017)),.741)
      ledge(m,w,6.618+i*3.518,.916,.204,copper)
    }
    ledge(m,w,23.249,1.063,.281,plaster)
    return
  }
  bays(w,n,(x,b,i)=>{
    const low=g(x,-.194)
    m.at(x,low,-1.37,0,()=>{
      if(i===1||i===n-2){
        portal(m,b-.839,4.061-low,.653,0x3e3a36)
        if(i===1&&!broadcast)ink(m,'РТС КЛУБ',0,4.552-low,.708,b-.99,.411,stone)
      }else{
        ribbon(m,broadcast?0x647073:0x3d4547,0,2.455-low*.5,.217,b-.556,3.812-low,3,0x494f4d,.711)
        if(m.near&&broadcast){
          for(let j=0;j<9;j++)m.wall(0x909995,0,.919+j*.328,.316,b-.593,.029)
        }
      }
      m.box(granite,-b*.487,2.195-low*.5,.627,.734,6.011-low,1.392,'td')
      m.box(0x817666,0,.023,.494,b,.651,1.241,'bd')
    })
  },.246)
  ledge(m,w,5.883,.159,1.41,stucco)
  for(let r=0;r<5;r++){
    const y=7.798+r*3.518
    bays(w,n,(x,b,j)=>{
      const z=r===2||r===4?.578:.143
      if(z>.18)m.box(stucco,x,y,.235,b,2.621,.541,'btlr')
      sash(m,x,y,z,b*.543,1.984,{frame:trim,parts:3,blinds:.319,sill:false})
      if(!r&&(j%2||m.random()<.48)||r===2&&j%3===0||r===3&&j%2)cooler(m,x+.633,y-.857,z+.086,.794)
      if(m.near&&r<2)for(const t of [-.88,-.735])m.wall(0x968476,x,y+t,z+.176,b*.618,.042)
    },.721)
    ledge(m,w,y-1.783,r===0?.201:.897,1.282,r===0?0xbfaa95:plaster)
    ledge(m,w,y-1.182,.973,.133,copper)
    ledge(m,w,y-2.318,r===0?.244:1.009,.151,copper)
    if(m.near&&r===1)for(let k=0;k<4;k++)m.box(0xe5d4bd,w*(k-1.5)*.219,y-1.805,.847,4.139,.646,.222)
  }
  // Rounded ends at the horizontal return of each long balcony.
  for(const t of [-.465,-.085,.081,.464]){
    const x=w*t
    for(let i=0;i<4;i++){
      const y=11.368+i*3.51
      m.drum(plaster,x,y,.193,.777,3.566,m.near?13:7)
      m.drum(copper,x,y-1.253,.193,.842,.139,m.near?13:7)
      m.drum(copper,x,y+1.213,.193,.852,.112,m.near?13:7)
    }
  }
  ledge(m,w,23.183,1.096,.406,plaster)
  ledge(m,w,23.453,1.171,.142,copper)
}
export default function build(m){
  cutback(m,centre,54699958,[18,0],23.346,plaster,5.19,p=>[[
    [451.146,-582.712],[498.72,-549.549],...p.slice(7,11),
    [511.178,-588.39],[457.17,-595.585],
    ...Array.from({length:11},(_,i)=>point(dir+da*(3.93-i*.786),6.931))
  ]],(front,side)=>{
    nose(m)
    turret(m)
    side(3,6,(w,g)=>wing(m,w,g,14,false))
    side(11,14,(w,g)=>wing(m,w,g,13,true))
    rear(m,side,[[7,8],[9,10],[10,11],[6,7]],5,3.518,7.794)
  })
}
