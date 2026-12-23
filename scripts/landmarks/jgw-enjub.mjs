// The three linked halls of TC Enjub at 227, 229 and 231. Twin arched
// pediments, red steel beams, mustard handrails and pitched glass roof
// above the central passage. The private indoor aisle is outside play.
import {siteBuilder,light,graphite,steel,aluminium,word,line,trim,glazing,ac,ceiling,shops} from './jgw-kit.mjs'
const services=['SERVIS STAMPACA','ZAVESE','IZDAJEM','KROJAC','STAKLO','KLJUCEVI','SOLARIJUM','BUTIK','SKOLA JEZIKA','IZDAJEM LOKAL','PC SERVIS','OPTIKA','FRIZER','FOTO','ZAVESA','KOPIRNICA']

const frame=0x834341,iron=0x633130,roof=0x854940,gold=0xba9957
const ads=[0xf1e1ce,0xd6d2c4,0xad342d,0x195078,0xe2cf8c,0xafa793]
function pediment(m,w,d){
  const start=7.29,peak=11.792
  for(const x of [-w/2,w/2]){
    const s=Math.sign(x)
    const a=[0,peak,d],b=[x,start,d],c=[x,start,-6.922],e=[0,peak,-6.922]
    if(s===1)m.face(roof,a,b,c,e)
    else m.face(roof,b,a,e,c)
    if(m.near)for(let j=1;j<9;j++){
      const t=j/9
      const u=x*t,y=peak*(1-t)+start*t+.049
      m.box(0x995e59,u,y,(d-6.922)/2,.048,.057,6.945+d,'bd')
    }
  }
  m.tri(0xc88038,[-w*.5,start,d],[w*.5,start,d],[0,peak,d])
  m.archFill(0xdbca9d,0,start,d+.094,3.446,3.225,15)
  m.arch(frame,0,start,d+.195,3.446,3.225,.568,.19,16)
  for(const s of [-1,1]){
    line(m,iron,[s*w*.506,start-.088],[0,peak+.169],d+.234,.642)
    line(m,frame,[s*w*.506,start+.022],[0,peak+.268],d+.249,.409)
  }
}
function banners(m,w,units,seed){
  const pitch=w/6
  for(let j=0;j<6;j++){
    const x=(j-2.5)*pitch
    if((j+seed)%4===2&&j!==2)continue
    for(let k=0;k<2;k++){
      const index=2*j+k,shop=units[Math.floor(index*units.length/12)]
      if(!shop||(index+seed)%7===4)continue
      const c=ads[(index+seed)%ads.length],u=x+pitch*(k===0?-.255:.236)
      const span=pitch*(index%2===1?.431:.464)
      const text=services[(index*5+7*seed)%services.length]
      m.wall(c,u,4.472,1.548,span,1.033)
      if(!m.near)continue
      const ink=c<0xb00000?light:0x332d29
      word(m,text,u,4.523,1.581,span*.904,.495,ink,c===0xad342d,.158)
      m.wall(index%2?0x8a4343:0x204f62,u,4.098,1.593,span*.901,.066)
    }
  }
}
function gallery(m,w,units,b,i,seed){
  shops(m,w,units,seed+i,b.grade)
  trim(m,frame,0,3.873,1.521,w+.019,.398,1.566)
  trim(m,frame,0,7.147,1.545,w+.065,.476,1.599)
  const pitch=w/6
  for(let j=0;j<6;j++){
    const x=pitch*(j-2.5),centre=j===2||j===3
    m.at(x,0,0,0,()=>{
      if(centre){
        m.wall(0x24272b,0,5.475,.152,pitch,3.219)
        glazing(m,pitch-.815,5.421,2.711,.213,6,graphite,0x293741)
        pediment(m,pitch,1.57)
      }else{
        glazing(m,pitch*.673,5.417,2.297,.147,5,0x785c4c,0x455865)
        if(m.near&&j%2===seed%2)ac(m,pitch*.393,6.471,.104)
      }
      trim(m,iron,-pitch*.5,3.652,1.493,.379,7.421,.493)
      for(const y of [4.261,5.007])m.wall(gold,0,y,1.477,pitch,.078)
      if(!m.near) return
      for(let j=1;j<12;j++){
        const u=(j/12-.5)*pitch
        m.wall(0xad9158,u,4.589,1.472,.059,1.057)
      }
      for(const s of [-1,1]){
        const u=s*pitch*.237
        m.at(u,0,0,0,()=>ceiling(m,2.154,6.874,1.024,0xc1d8c9))
        m.wall(0x825545,u,5.37,.256,.074,2.519)
        if(centre)trim(m,frame,u,3.565,1.424,.205,7.164,.37)
      }
    })
  }
  trim(m,iron,pitch*3-.1,3.642,1.478,.29,7.41,.482)
  trim(m,frame,0,11.872,1.589,pitch,.141,.147)
  trim(m,iron,0,9.777,1.562,.168,4.189,.165)
  banners(m,w,units,seed)
}
function covering(m,b){
  const w=b.shape[1][0],depth=(b.shape[2][1]+b.shape[3][1])/2,centre=depth*.5
  for(const s of [-1,1]){
    const eave=centre+s*centre,ridge=centre+s*2.519
    const a=[0,7.341,eave],u=[w,7.341,eave],v=[w,9.324,ridge],p=[0,9.324,ridge]
    if(s>0)m.face(roof,a,u,v,p)
    else m.face(roof,u,a,p,v)
    m.reflect(()=>{
      const x=[0,10.18,centre],y=[w,10.18,centre]
      if(s>0)m.face(0x60727d,p,v,y,x)
      else m.face(0x60727d,v,p,x,y)
    })
    if(!m.near)continue
    for(let j=1;j<56;j++){
      const x=w*j/56
      m.rod(0x9f624e,[x,7.381,eave],[x,9.367,ridge],.034,4)
      m.rod(aluminium,[x,9.364,ridge],[x,10.207,centre],.037,4)
    }
    for(let j=0;j<5;j++){
      const x=(j+.5)*w/5
      m.box(0x7e766d,x,9.227,centre+s*5.762,1.291,1.222,1.177,'d')
      m.box(0x544b44,x,9.921,centre+s*5.762,1.637,.213,1.506,'d')
    }
  }
}

function mall(m,b,seed){
  m.plan(0xbcaf94,b.shape,-1,7.264,0x605954)
  covering(m,b)
  b.each((w,units,i)=>{
    if(i===0||i===2){
      gallery(m,w,units,b,i,seed)
      return
    }
    if((seed!==0||i!==3)&&(seed!==2||i!==1))return
    shops(m,w,units,seed+7,b.grade)
    trim(m,frame,0,3.88,1.45,w,.324,1.493)
    glazing(m,w-.321,5.661,2.943,.229,Math.ceil(w/1.914),graphite,0x3c4f56)
    for(let j=-2;j<=2;j++)trim(m,frame,j*w*.198,3.472,.443,.364,7.305,.465)
    trim(m,frame,0,7.163,1.498,w,.414,1.533)
    m.tri(0xc1af8d,[-w*.5,7.274,.071],[w*.5,7.274,.071],[0,10.227,.071])
    trim(m,0x964338,0,7.755,.534,12.08,1.599,.596)
    word(m,'TC ENJUB',0,7.746,.579,10.678,.919,0xf2d9ab)
  })
}
export default function(m){
  const build=siteBuilder(m,-6795,1280)
  for(const [i,id] of [517999227,517999229,517999232].entries())build(id,b=>mall(m,b,i))
}
