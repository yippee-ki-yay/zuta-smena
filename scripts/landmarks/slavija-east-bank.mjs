// Numbers 1, 3, and 5 east of the Bulevar. The bay spacing, balconies and
// shop fronts follow the two KartaView approaches and the surveyed frontage.
import {range,pi,tint,cos,sin} from './kit.mjs'
import {sign} from './lettering.mjs'
import {doors} from './novi-kit.mjs'
import {doorway,sash,balcony,cooler,letters,plant,rear} from './terazije-east-detail.mjs'
import {unit,plate,valance,roofBox} from './bulevar-detail.mjs'
import {bankAnchor,facade,glazing,band,disc,steel,white,faces,lettering,signBox,topGear,lintel} from './slavija-east-kit.mjs'
const nr1=[[511.56,913.91],[524.9,915.62],[526.92,901.5],[521.65,900.86],[522.2,896.29],[514,895.84]]
const nr3=[[509.55,929.55],[522.87,931.26],[524.9,915.62],[511.56,913.91]]
const nr5=[[507.96,941.65],[521.31,943.39],[522.87,931.26],[509.55,929.55]]
const sand=0xc4b19b,stone=0x9e978b,silver=0xdadcd7,yellow=0xf2c22f

function plate5(m,x,y,z){
  m.box(0x204269,x,y,z,.348,.259,.042,'b')
  letters(m,'5',x,y,z+.044,.141,.27,white)
}
function air(m,x,y,z){
  if(!m.near)return
  if(m.random()<.42)unit(m,x,y,z)
  else cooler(m,x,y,z,.777+m.random()*.147)
  if(m.random()<.32)m.rod(0x514f47,[x+.21,y-.16,z+.039],[x+.569,y-.827,z+.052],.026,4)
}
function soil(m,w,y,z,h){
  if(!m.near)return
  for(let j=0;j<Math.floor(w*.707);j++){
    const x=(m.random()-.5)*w*.94,d=.024+m.random()*.089
    m.tri(0x82796a,[x-d,y,z],[x,y-h*(.05+m.random()*.081),z],[x+d,y,z])
  }
}
function shell(m,outline,h,c,i,r,storey){
  const {face,pts}=facade(m,bankAnchor,outline)
  m.dressed(()=>m.plan(c,pts,-3.884,h,0x706d65))
  face(i,(w,g)=>{
    m.box(tint(c,.936),0,h-.173,.187,w,.36,.473,'b')
    m.box(0x625c55,0,h+.031,.104,w+.162,.111,.653,'b')
    if(m.near)soil(m,w,h-.361,.022,4)
    storey(w,g)
  })
  if(r===6)rear(m,pts,[[1,2],[2,3],[3,4]],r,3.04,4.04)
  if(r===5)rear(m,pts,[[1,2]],r,3.117,5.53)
  if(r===2)rear(m,pts,[[1,2]],r,3.657,7.263)
  return face
}
function exchange(m,w,g){
  // A deep blue skirt, yellow fascia, projecting vertical sign and striped
  // glass make the change bureau legible from both sides of the boulevard.
  const top=2.61
  m.wall(0x6d706c,0,.139,.092,w,5.112)
  const l=-w*.5
  const door=-1.126
  const letteringCol=0xffe3a4
  glazing(m,14.361,-2.12,top-.788,10,1,.173)
  m.box(0x1e324d,.037,top-.599,.221,w-.641,1.044,.212,'b')
  m.box(yellow,.037,top-.646,.275,w-.736,.661,.23,'b')
  m.lit(()=>{
    lettering(m,0x192f51,'VIP',-5.069,top-.857,.423,.434,.202,.98)
    lettering(m,0x19395f,'МЕЊАЧНИЦА',.038,top-.847,.423,.391,.164,1.12)
    lettering(m,0x19395f,'VIP PAY',5.652,top-.841,.423,.348,.169,1.093)
  })
  for(const x of [-6.137,-3.182,1.614,4.192,7.146]){
    m.box(0x655e51,x,.271,.238,.228,4.439,.238,'bd')
    if(!m.near)continue
    for(let k=0;k<3;k++)m.box(m.shade(0xc3bcaf,.086),x,1.513-k*1.017,.373,.191,.954,.096,'b')
  }
  const u=door
  m.at(u,g(u)+.056,.319,0,()=>doors(m,2,2.068,2.42,0,.044,0x737574,0x2f4657))
  for(let k=0;k<8;k++){
    const x=-6.262+1.766*k,y=g(x)
    if(Math.abs(x-door)<1.674)continue
    m.wall(0xadbbb8,x,y+1.194,.296,1.727,1.19)
    m.wall(0xc2393d,x,y+.752,.329,1.735,.114)
    m.wall(0x193454,x,y+.478,.331,1.735,.38)
    m.wall(0xc4cccc,x,y+.463,.349,.721,.04)
    if(m.near)for(let j=0;j<4;j++)m.wall(0x99a7ab,x-.124,y+1.18+j*.11,.315,.972-.119*j,.032)
  }
  const a=l+1.251
  doorway(m,a,g(a),.181,1.68,3.09,0x655b4c)
  plate(m,l+.18,g(a)+1.798,.263,'1')
  if(m.near){
    const b=7.989
    m.wall(0x45464a,b,.619,.167,1.152,2.341)
    m.wall(0x141820,b,.694,.2,1.055,2.074)
    for(let j=0;j<6;j++){
      const y=1.34-j*.251
      m.wall(j%2?0x375067:0x21384c,b,y,.227,.977,.228)
      disc(m,j%2?0xc34d50:0xf5c461,b-.341,y,.244,.066,8)
      m.wall(yellow,b-.089,y,.244,.225,.05)
      m.wall(0xdbe4de,b+.227,y,.244,.156,.05)
    }
    m.at(-w*.5+.217,0,.895,-pi/2,()=>{
      m.box(0x142841,0,2.961,0,.595,3.576,.144,'b')
      for(const s of faces)m.at(0,0,0,s<0?pi:0,()=>m.lit(()=>{
        const text='МЕЊАЧНИЦА'
        for(let j=0;j<text.length;j++)sign(m,letteringCol,text[j],0,4.262-.352*j,.095,.261,.136)
      }))
    })
    m.box(0x343d46,w*.284,1.104,.419,.838,.361,.284,'b')
    for(let j of faces)m.rod(0x333439,[l+.206,1.491+j*1.145,.13],[l+.206,1.491+j*1.145,.736],.042,5)
  }
  band(m,0x555256,0,w,.384,g,.264,-.331)
}
function apartments(m){
  const h=21.972
  const face=shell(m,nr1,h,0xb6b0a2,5,6,(w,g)=>{
    exchange(m,w,g)
    lintel(m,w,2.677,.145,0x857e6d,.204,.407)
    // Four bays divided by shallow pilasters and worn masonry.
    const step=3.105,verts=[-6.734,-2.188,2.172,6.74]
    for(let j=0;j<6;j++){
      const y=4.182+j*step
      for(let i=0;i<verts.length;i++){
        const x=verts[i]
        const trim=m.random()<.348?0x746851:0xe1ded4
        sash(m,x,y,.097,i%3?2.513:2.915,1.746,{frame:trim,blinds:.569,parts:3,cross:false,color:0x445058})
        if(m.near&&m.random()<.379)air(m,x-1.116,y-1.156,.037)
        if(m.near&&j===3&&i===2)plant(m,x-.46,y-.89,.387,.167)
      }
      if(m.near){
        const r=j===5?.292:.096
        m.box(stone,0,y+.909,.07,w,r,.183,'btd')
        for(const u of [-8.86,8.86,-4.623,4.523])m.box(0x979184,u,y,.077,.138,step,.157,'btd')
      }
    }
    if(m.near){
      for(const u of [-8.947,8.949])m.rod(0x5d6064,[u,g(u),.171],[u,h,.171],.072,6)
      m.box(0xefe6d9,0,h-.538,.171,w,.099,.252,'bd')
    }
  })
  face(4,w=>{
    m.wall(0x858078,0,12,.041,w,10.633)
    if(m.near)m.box(0xb5aa9a,0,21.754,.159,w,.181,.531,'bd')
  })
  m.at(-.333,h, -9.614,1.704,()=>{
    topGear(m,3.29,0,-1.588,4.184,1.518,2.017)
    m.box(0x928777,-5.121,.564,1.68,.77,1.224,1.768,'d')
    m.box(0x5e5651,-5.121,1.173,1.68,.967,.169,1.917,'d')
    if(m.near){
      m.rod(steel,[0,0,2.781],[0,3.688,2.781],.031,4)
      for(let i=0;i<4;i++)m.rod(steel,[-.731,3.471-.312*i,2.781],[.731,3.471-.312*i,2.781],.024,4)
    }
  })
}

function atm(m,x,y){
  if(!m.near)return
  m.at(x,y,.234,0,()=>{
    m.box(0x27313a,0,1.185,.122,1.458,2.314,.265,'bd')
    m.box(0x818889,0,1.147,.227,1.158,2.07,.292,'b')
    m.box(0x33373b,0,1.435,.337,.943,.827,.209,'b')
    m.lit(()=>{
      m.wall(0x8ac1c3,-.102,1.449,.46,.523,.398)
      m.wall(0xc2ecee,-.129,1.443,.477,.28,.054)
      m.wall(0x164363,-.129,1.364,.478,.339,.022)
      m.wall(0x65d18c,.301,1.496,.461,.101,.044)
    })
    m.box(0x5e6162,0,.987,.469,.921,.122,.426,'b')
    m.wall(0x151d21,-.057,.776,.386,.673,.046)
    m.lit(()=>sign(m,white,'ATM',0,2.058,.394,.131))
    m.box(0x676969,0,2.296,.417,1.364,.07,.643,'b')
  })
}
function intesa(m,w,g){
  const left=-w*.5,top=4.252,dark=0x244344
  m.wall(0x797570,0,1.826,.037,w,4.76)
  glazing(m,w-.271,-.227,top-.78,8,1,.128)
  const on=-1.672
  m.at(on,g(on)+.073,.211,0,()=>doors(m,2,2.627,2.763,0,.076,0xa6aea8,0x34404a))
  m.box(0xf0eee7,-.786,top-.529,.281,w-2.047,.928,.368,'b')
  m.box(0x21504c,-.786,top-.031,.322,w-2.047,.074,.411,'b')
  // Painted three-arch motif and serif-like bank inscription.
  m.lit(()=>lettering(m,0x21463d,'BANCA INTESA',-.033,top-.751,.506,.464,.12,1.036))
  m.wall(0xd26e31,-3.91,top-.521,.506,.937,.674)
  m.wall(0x318277,-3.91,top-.636,.519,.938,.328)
  for(let j=0;j<3;j++){
    const x=-4.194+j*.281
    m.wall(white,x,top-.534,.537,.27,.278)
    m.archFill(0xd98a39,x,top-.593,.562,.102,.117,7,.091)
  }
  for(const x of [-5.659,-3.725,1.161,3.156,4.972]){
    const y=g(x)
    m.wall(0xc9ceca,x,y+1.106,.219,1.736,.102)
    if(!m.near)continue
    m.wall(0x2d554d,x,y+1.116,.234,.329,.064)
    if(x<0){
      m.wall(x< -5?0xc7b696:0xe0d8be,x,1.873,.192,1.128,1.841)
      m.wall(0x527768,x,2.461,.212,.764,.213)
      disc(m,0xc37a3d,x,1.664,.216,.271,9)
      m.wall(0xb7bbaa,x,1.239,.208,.787,.062)
    }
  }
  for(let i=0;i<8;i++){
    const x=left+.138+(w-.276)*i/8
    m.box(dark,x,1.759,.241,.093,3.386,.057,'bd')
  }
  atm(m,-6.298,g(-6.298))
  const door=6.72
  doorway(m,door,g(door),.261,1.725,2.837,0x473d36)
  plate(m,5.753,g(door)+1.694,.281,'3')
  band(m,0x363d39,0,w,.347,g,.179,-.231)
  if(m.near)m.at(-7.055,0,.941,pi/2,()=>{
    for(let s of faces){
      m.at(0,0,0,s<0?pi:0,()=>{
        m.box(0xe8ede3,0,3.583,.057,1.083,.941,.113,'b')
        m.wall(0xd77336,0,3.632,.143,.703,.598)
        m.wall(0x2b6b57,0,3.485,.164,.709,.304)
        m.wall(white,0,3.61,.187,.601,.127)
      })
    }
  })
}
function bank(m){
  const h=20.265
  shell(m,nr3,h,0x9e9a89,3,5,(w,g)=>{
    intesa(m,w,g)
    lintel(m,w,4.293,.167,0x6a645a,.181,.299)
    for(let j=0;j<5;j++){
      const y=5.824+j*3.115
      for(const [i,x]of [-5.633,-2.091,2.123,5.735].entries()){
        const wc=i===0||i===3?2.649:2.051
        sash(m,x,y,.082,wc,1.818,{blinds:.674,parts:3,cross:j===0,frame:m.random()<.33?0x726756:silver,blindCol:0xc5c0ab,color:0x36454d})
        if(m.near&&m.random()<.409)air(m,x+(i>1?-.823:.94),y-1.133,.041)
        if(m.near&&i===1&&j===2)valance(m,x,y+.952,.202,wc,.827,0x763229)
      }
      if(j===0||j===4)m.box(0xa39e8f,0,y+.956,.088,w,.125,.274,'bd')
    }
    if(m.near){
      for(const x of [-7.657,-3.986,0,3.961,7.659]){
        m.box(0x898371,x,12.024,.088,.139,15.467,.185,'btd')
        m.wall(0x7c776a,x+.105,12.024,.064,.041,15.481)
      }
      m.rod(0x5d6064,[-7.81,-.219,.229],[-7.81,h,.229],.073,7)
    }
  })
  roofBox(m,-1.441,h,8.719,5.041,3.054,1.151,0x928c7d)
}
function tref(m){
  const h=12.926
  const face=shell(m,nr5,h,0xcab598,3,2,(w,g)=>{
    const door=-.129
    glazing(m,w-.447,.857,5.373,7,1,.11)
    doorway(m,door,g(door)+.042,.276,1.861,3.481,0x423d34)
    if(m.near)plate5(m,door+1.131,g(door)+1.744,.217)
    m.box(0x3f423e,-3.439,4.626,.191,4.886,1.079,.391,'b')
    m.lit(()=>{
      lettering(m,white,'TREF',-3.049,4.455,.416,.455,.131,1.058)
      lettering(m,0xefeddb,'VIVA',-3.08,4.224,.412,.095,.183,1.128)
    })
    for(let i=0;i<3;i++){
      const a=pi*.5+pi*2*i/3
      disc(m,white,-4.618+.125*cos(a),4.701+.125*sin(a),.432,.116,9)
    }
    m.wall(white,-4.618,4.428,.423,.137,.27)
    signBox(m,0x777357,'LEBLEBIJA',white,3.481,4.618,.282,4.778,.881,.309)
    for(const x of [-4.65,-2.86,2.124,4.297]){
      m.box(0x5d5c53,x,2.211,.199,1.532,.422,.298,'bd')
      if(m.near){
        for(let j=0;j<4;j++){
          const c=[0xb76836,0xe3a85b,0xa4844a,0x967a53][j]
          m.box(c,x-.543+.361*j,2.551,.25,.251,.266,.201,'b')
        }
      }
    }
    for(const x of [-5.962,-1.406,1.18,5.901])m.box(0xaaa08d,x,3.524,.194,.308,3.712,.374,'b')
    lintel(m,w,5.462,.22,0x9a8572,.226,.574)
    for(let j=0;j<2;j++){
      const y=7.219+3.69*j
      const frames=[-4.296,-1.359,1.527,4.385]
      for(const [i,x] of frames.entries()){
        const tall=j===0||i===1||i===2
        const h=tall?2.63:1.901
        const b=y-(tall?.144:0)
        m.box(tint(sand,.852),x,b,.078,1.938,h+.412,.183,'bd')
        sash(m,x,b,.188,1.663,h,{parts:2,frame:0xe3e2d4,blinds:.281,cross:true})
        if(m.near&&i===0)unit(m,x-.735,b+.042,.238)
        if(!tall){
          range(4,-1.684,-1.181,p=>m.wall(0x816f62,x,b+p,.163,1.931,.052))
        }
      }
      const width=j===0?w-.562:6.597
      balcony(m,0,y-1.488,.182,width,1.008,0x4d4543,.92)
      if(m.near){
        for(let i=-2;i<=2;i++){
          const x=i*width/5
          m.rod(0x61574c,[x,y-1.926,.111],[x,y-1.522,1.123],.067,5)
          if((i+j+4)%3===0)plant(m,x,y-1.383,.669,.187)
        }
      }
      if(m.near)m.box(0xe2d4bd,0,y+1.331,.094,w,.11,.212,'b')
    }
  })
  face(0,w=>{
    m.wall(0xa0927c,0,7,.036,w,11.42)
    range(3,-w*.32,w*.32,x=>m.wall(0x66615a,x,8,.057,1.176,1.544))
  })
  m.at(-4.13,h,22.479,.13,()=>{
    const a=6.638,b=5.892
    for(let i of faces){
      const p=[[i*a,0,-b],[i*a,0,b],[i*1.35,1.961,0]]
      const q=[[a,0,i*b],[-a,0,i*b],[-1.35,1.961,0],[1.35,1.961,0]]
      m.tri(0x8e4a37,...(i<0?p.reverse():p))
      m.dressed(()=>m.face(0xae5b43,...(i>0?q.reverse():q)),6)
    }
    m.box(0x967662,0,1.835,0,1.593,2.332,.837,'d')
    m.box(0x5f5951,0,3.024,0,1.831,.16,.971,'d')
  })
}
export default function boulevard(m){
  apartments(m);bank(m);tref(m)
}
