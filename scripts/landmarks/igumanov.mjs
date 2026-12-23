import {rad,pi,range} from './kit.mjs'
import {sign} from './lettering.mjs'
import {tricolor} from './ornament.mjs'
import {shop} from './storefront.mjs'

const bone=0xf5f1e9, sand=0xe6d5bf, sill=0xc8bdb0, iron=0x373535, bronze=0x555554
const lead=0x686361, glass=0x7c8792, dark=0x493e38, black=0x262426, red=0xc12d35, roof=0x595650
const plan=[[-23.352,-10.423],[-23.375,14.68],[-8.738,14.363],[-8.856,2.119],[-6.59,3.365],[9.73,11.362],[23.378,2.491],[-11.495,-13.396],[-14.867,-14.451],[-17.97,-14.689],[-20.077,-14.434],[-22.3,-12.854]]
const signs=[-1,1]
function ordinary(m,x,y,z,w,h,curtain=0){
  m.wall(dark,x,y,z+.033,w+.101,h+.092)
  m.reflect(()=>m.wall(m.shade(glass,.145),x,y,z+.059,w,h))
  if(!m.near)return
  m.wall(bone,x,y,z+.097,.069,h)
  const amount=curtain*1.004*h
  if(amount>.112)m.wall(m.shade(0xa39a8e,.186),x,y+h*.499-amount*.5,z+.121,w,amount)
  m.box(sill,x,y-.5*h-.124,z+.133,w+.196,.16,.341,'b')
}
function bay(m,x,w,corner=false){
  const frame=corner?.201:.156, left=w/2
  m.at(x,0,0,0,()=>{
    m.box(bone,0,15.815,.077,w,14.635,.173,'b')
    m.wall(sill,0,15.815,.174,w-.173,14.413)
    for(const s of signs){
      m.box(bone,s*(left-frame/2),15.746,.248,frame,14.408,.373,'b')
    }
    for(let i=0;i<4;i++){
      const y=10.227+i*3.496
      ordinary(m,0,y,.207,w-.419,1.872,(i===0||m.random()<.441)?0:m.random())
      m.box(bone,0,y-1.524,.24,w-.112,1.059,.147,'b')
    }
    m.reflect(()=>m.archFill(0x4c4140,0,22.773,.195,left-.169,left-.18,14,.863))
    m.arch(bone,0,22.779,.426,left-.166,left-.17,.194,.443,14)
    m.box(sill,0,21.879,.261,w-.324,.108,.232,'b')
    m.box(bone,0,8.383,.243,w+.064,.143,.632,'b')
    if(m.near)range(3,-.323,.323,k=>m.wall(bronze,k*w,22.317,.257,.025,.819))
  })
}
function circularWindow(m,x){
  m.rod(bone,[x,25.147,.051],[x,25.147,.214],.601,16,.59,true)
  m.rod(iron,[x,25.147,.215],[x,25.147,.23],.479,16,.484,true)
  m.wall(bone,x,25.167,.252,.066,.921)
}
function side(m,w,n){
  const edge=3.503
  const pitch=(w-edge*2)/(n-1)
  range(n,-w/2+edge,w/2-edge,(x,i)=>{
    bay(m,x,1.998)
    for(const s of signs)ordinary(m,x+s*.761,25.268,.067,1.202,1.101,m.random())
    m.box(bone,x,7.812,.097,pitch*.829,1.569,.219,'b')
    ordinary(m,x,6.531,.167,pitch-.641,1.616)
    if(m.near)for(const s of signs)m.wall(bone,x+s*pitch*.234,6.531,.278,.094,1.719)
  })
}
function monument(m) {
  const patina=0x535550
  m.drum(bone,0,.566,0,2.621,1.128,16,2.683)
  m.drum(roof,0,1.146,0,2.726,.139,16)
  m.drum(iron,0,1.307,0,2.106,.219,9)
  sign(m,iron,'1936',0,.331,2.719,.363,.127)
  const person=(x,z,h,angle,bend,sitting=false)=>{
    m.at(x,1.392,z,angle,()=>{
      const b=h*.175
      const k=sitting?.337:.082
      const c=m.shade(patina,.084)
      m.drum(c,0,h*.528,0,b*.944,h*.401,8,b*.687)
      m.ball(c,0,h*.704,0,b*.823,b*1.02,b*.623,8,5,bend)
      m.ball(c,0,h*.913,b*.258,b*.471,b*.593,b*.513,9,6,-bend)
      m.ball(iron,0,h*.975,b*.134,b*.488,b*.346,b*.52,9,6)
      for(const s of signs){
        const knee=[s*b*.373,h*.273,b*(k*3.216+s*.146)]
        m.rod(c,[s*b*.32,h*.483,0],knee,b*.471,8,b*.322)
        m.rod(c,knee,[s*b*.462,.078,b*(k*2.977+s*.216)],b*.321,8,b*.217)
        m.rod(c,[s*b*.563,h*.753,0],[s*b*.917,h*.523,b*.314],b*.311,7,b*.212)
        m.rod(c,[s*b*.917,h*.523,b*.314],[s*b*(.652+s*.691),h*(.486-s*.136),b*.619],b*.212,7,b*.161)
      }
    })
  }
  person(-.241,.259,3.156,-.016,-.133,true)
  person(.538,.388,2.876,-.551,.113)
  person(-1.174,.572,2.019,-.411,.119)
  person(1.376,-.178,2.103,-.044,.274)
  person(1.144,.686,1.144,.331,.229)
}
function bank(m,w,i){
  m.reflect(()=>m.wall(0x3b4249,0,1.897,.239,w,4.134))
  m.box(black,0,3.74,.287,w+.027,.974,.177,'b')
  m.box(0x3e3634,0,-.556,.173,w+.018,1.322,.516,'b')
  if(i===10){
    m.box(red,0,1.498,.292,w-.238,3.414,.209,'b')
    m.reflect(()=>m.wall(0x4d5458,0,1.481,.437,w-.814,2.94))
    m.wall(black,0,1.48,.47,.052,2.969)
    for(const s of signs)m.box(sill,s*.123,1.116,.537,.034,.711,.087)
  }else if(i===9||i===11){
    m.box(iron,0,1.47,.336,1.083,2.044,.189,'b')
    m.box(sill,0,1.572,.48,.848,1.267,.213,'b')
    m.box(red,0,1.063,.601,.799,.317,.171,'b')
    m.wall(black,0,1.591,.613,.523,.453)
    m.wall(0x67788c,0,1.603,.631,.443,.393)
    if(m.near){
      sign(m,bone,'24/7',0,2.851,.328,.196)
      sign(m,bone,'BANKOMAT',.728,.73,.343,.171,.139,0,1.001,pi/2)
    }
  }
  if(m.near && i!==9 && i!==11){
    const h=.235
    m.lit(()=>{
      sign(m,red,'ALTA',-.673,3.759,.438,h,.142,0,1.003)
      sign(m,bone,'BANKA',.444,3.759,.438,h,.141,0,1.002)
    })
  }
  if(m.near){
    for(let j=0;j<3;j++){
      m.box(black,0,4.384+j*.218,.664-j*.122,w+.122,.128,1.346-j*.231,'b')
    }
  }
}
function corner(m,i,w){
  bank(m,w,i)
  ordinary(m,0,5.681,.122,w-.521,1.204)
  for(const s of signs)m.box(bone,s*(w/2-.114),5.692,.171,.184,1.576,.328,'b')
  m.box(bone,0,7.501,.199,w+.138,2.148,.524,'b')
  if(i<9){
    circularWindow(m,0)
    return
  }
  bay(m,0,Math.min(w+.03,2.431),true)
  m.box(bone,0,25.488,.092,w+.149,3.066,.262,'b')
  if(m.near){
    const word=['СИМЕ','АНДРЕЈЕВИЋА','ИГУМАНОВА'][i-9]
    sign(m,iron,word,0,7.346,.513,Math.min(.317,w/(word.length*1.086)),.131,0,1.019)
    m.box(lead,0,8.421,.677,.39,.119,.476)
    if(i===10){
      sign(m,iron,'ЗАДУЖБИНА',0,7.934,.509,.147,.126,0,1.193)
      sign(m,iron,'ПРИЗРЕНЦА',0,6.836,.511,.146,.131,0,1.183)
    }
    if(i===9||i===11){
      m.rod(iron,[0,24.404,.056],[0,27.348,2.554],.046,6)
      if(i===9)tricolor(m,0,27.331,2.556,.972,-.561)
    }
  }
}
function mainShops(m,w){
  const shops=[['АНДРЕЈЕВИЋ',8.856,0x332c31,'jewelry'],['САЈОНАРА',6.203,0x1f2027,'fashion'],['LA MANGA',8.629,0x574841,'fashion']]
  let x=-w/2
  for(const [word,width,col,type] of shops){
    m.at(x+width/2,-.015-x*.034,0,0,()=>shop(m,width,word,4,col,0xf3e7d6,.982,type))
    x+=width
  }
  const door=4.212
  m.box(0x3a3631,x+door/2,1.816,.314,door,5.282,.647,'b')
  m.reflect(()=>m.wall(0x434747,x+door/2,1.577,.649,2.618,3.863))
  m.wall(iron,x+door/2,1.651,.691,.064,3.568)
  for(const k of signs)m.box(bronze,x+door/2+k*1.312,1.452,.695,.161,4.451,.142)
  x+=door
  m.at(x+(w/2-x)*.5,-.464,0,0,()=>shop(m,w/2-x,'',5,black))
}
export default function igumanov(m){
  m.at(0,-.248,0,-14.94*rad,()=>{
    m.dressed(()=>m.plan(sand,plan,-4.741,27.015,roof),3)
    for(let i=0;i<plan.length;i++){
      const [x,z]=plan[i],[u,v]=plan[(i+1)%plan.length]
      const w=Math.hypot(u-x,v-z)
      m.at((x+u)/2,0,(z+v)/2,Math.atan2(v-z,u-x),()=>{
        m.box(roof,0,26.967,.096,w+.124,.297,.301,'b')
        m.box(bone,0,26.723,.141,w+.167,.186,.36,'b')
        if(i>=7){
          m.at(0,-.358,0,0,()=>corner(m,i,w))
          return
        }
        if(i===0||i===6){
          side(m,w,i===6?6:4)
          if(i===6)mainShops(m,w)
          else {
            m.at(-7.84,-.414,0,0,()=>shop(m,9.287,'UNIQUE DENIM',2,0x29272a))
            m.at(2.411,-.256,0,0,()=>shop(m,11.221,'FLY LONDON',5,0x1f2427))
            m.at(10.296,-.088,0,0,()=>shop(m,4.512,'',3,0x3c3231))
          }
          continueFacade(m,w)
          return
        }
        if(i===1||i===5)return
        const n=Math.max(1,Math.round(w/3.446))
        range(n,-w/2+w/(2*n),w/2-w/(2*n),x=>{
          for(let j=0;j<6;j++)ordinary(m,x,3.981+j*3.517,.078,1.274,1.687)
        })
      })
    }
    m.at(-18.544,26.913,-10.528,143.726*rad,()=>monument(m))
    m.box(sill,-1.918,27.789,-1.371,7.921,1.562,4.973)
    m.box(roof,-1.918,28.623,-1.371,8.241,.133,5.421)
  })
}
function continueFacade(m,w){
  m.box(iron,0,4.474,.329,w+.167,.516,1.142,'b')
  m.box(sill,0,4.722,.207,w+.116,.11,.883,'b')
  m.box(bone,0,5.107,.117,w,.69,.253,'b')
  m.box(bone,0,7.696,.169,w,.519,.389,'b')
}
