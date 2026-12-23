import {range,rad} from './kit.mjs'
import {edge,inset,sash,cooler,letters,sides,ivory,amber,brown,black,steel,rail,doorway,rear,plant,balcony,terrace} from './terazije-east-detail.mjs'

const cream=0xdbc4ad,blush=0xd4bca5,trim=0xe3d0b9,plaster=0xd3bca5,copper=0x865f40
const plan=[[93.82,-379.98],[100.47,-360.14],[113.38,-364.35],[109.03,-375.3],[139.97,-385.89],[136.48,-395.04],[105.53,-384.11]]
const floor=[...plan.slice(0,2).map(p=>inset(p,2.464,71.47*rad)),...plan.slice(2)]

// A row of exposed hotel loggias between two projecting bays of paired windows.
function room(m,s,x,y,z,i){
  const outer=x>6,shade=outer?0x536371:0x798895
  const width=outer?1.574:1.998
  const frame=outer?0x53403a:0x61473a
  sash(m,s*x,y,z,width,2.067,{frame,color:shade,blinds:.316,blindCol:0xd4c5ae,sill:trim})
  if(!m.near)return
  for(const d of sides){
    m.box(cream,s*x+d*(width/2+.073),y,z+.033,.142,2.108,.235,'b')
    if(!outer)m.box(trim,s*x+d*(width/2+.135),y-1.212,z+.15,.158,.316,.23,'b')
  }
  m.box(trim,s*x,y+1.132,z+.096,width+.337,.189,.255,'b')
  m.box(0x9d887a,s*x,y+1.013,z+.19,width+.292,.074,.227,'b')
  if(!outer){
    m.box(cream,s*x,y-1.705,z+.04,1.054,.687,.091,'b')
    for(let j=-2;j<=2;j++)m.wall(0xbea18c,s*x+j*.151,y-1.66,z+.101,.052,.41)
  }else{
    m.box(0x847062,s*x,y-1.142,z+.178,1.997,.107,.407,'b')
    m.box(0x54443e,s*x,y-.656,z+.377,1.697,.054,.052)
    range(9,-.776,.776,u=>m.box(rail,s*x+u,y-.884,z+.367,.024,.416,.031,'btd'))
    if(i!==0&&(s<0||i>1))cooler(m,s*(x+((i%3===1)?.929:.332)),y-1.458,z+.232,.723)
    if(s<0&&i>=2&&i<5)cooler(m,s*6.231,y-.119,z+.241)
  }
}
function facade(m,w){
  // Projecting central oriel and long lower balcony over the hotel entrance.
  m.box(trim,0,5.571,.42,13.769,.597,1.452,'b')
  m.box(0x8a7565,0,5.862,.58,13.911,.12,1.238,'b')
  m.plan(blush,[[-6.378,-.043],[-6.378,.641],[-5.866,.937],[5.866,.937],[6.378,.641],[6.378,-.043]],5.918,23.643,trim)
  for(const s of sides){
    m.box(cream,s*4.064,14.916,1.058,3.248,17.773,.411,'bt')
    m.box(0xb9a38d,s*2.07,14.916,1.062,.603,17.771,.405,'bt')
    m.box(plaster,s*5.822,14.931,1.002,.627,17.812,.314,'bt')
    if(m.near){
      for(const d of [1.899,2.287,5.637,6.069]){
        m.box(trim,s*d,14.987,1.23,.134,17.433,.174,'btd')
        m.box(trim,s*d,23.519,1.342,.205,.207,.231,'b')
        m.box(trim,s*d,6.211,1.308,.208,.529,.193,'b')
      }
      m.box(0xad927e,s*8.345,15.887,.047,.042,21.389,.107)
      m.box(steel,s*10.101,16.521,.076,.086,21.572,.118)
    }
  }
  for(let i=0;i<6;i++){
    const y=7.476+i*3.542
    for(const s of sides){
      room(m,s,8.226,y,.043,i)
      if(i<5)room(m,s,4.035,y,1.273,i)
    }
    if(i<5){
      m.wall(0x41352d,0,y,.99,3.439,3.522)
      sash(m,0,y-.081,1.026,2.717,2.611,{frame:brown,parts:3,blinds:.513,color:0x616d79,cross:true,sill:false})
      balcony(m,0,y-1.479,1.096,3.391,1.024,rail,i===0?1.216:.862)
      if(m.near){
        const depth=i===0?2.325:1.98
        for(const s of sides){
          m.box(0x6d5340,s*1.578,y,1.143,.264,3.496,.254,'btd')
          m.box(copper,s*1.57,y+1.526,1.321,.323,.291,.54,'b')
        }
        m.box(rail,0,y-.708,depth,3.248,.033,.042)
        range(5,-1.367,1.367,x=>m.arch(rail,x,y-1.185,depth+.029,.281,.483,.033,0,7))
        if(i>0)cooler(m,-1.192,y+.928,1.141,.574)
      }
    }
  }
  m.box(trim,0,23.774,.989,12.603,.265,1.143,'b')
  m.box(0x927762,0,23.931,1.221,12.615,.076,.709)
  m.wall(0x44372f,0,25.187,.14,11.072,2.53)
  for(let b=-2;b<=2;b++)sash(m,b*2.082,25.109,.221,1.846,2.283,{frame:0x573b30,sill:false})
  range(6,-5.225,5.225,x=>{
    m.box(cream,x,25.213,.734,.359,2.729,1.389,'bt')
    if(m.near){
      m.box(trim,x,26.314,.774,.494,.186,1.472,'b')
      m.box(trim,x,24.123,.831,.477,.284,1.391,'b')
    }
  })
  m.box(trim,0,26.627,.715,11.231,.397,1.529,'b')
  m.gable(cream,0,26.717,1.531,11.132,1.164,1.993,0x9b8b77)
  if(m.near)for(const s of sides){
    m.rod(trim,[0,27.898,1.619],[s*5.688,26.778,1.619],.108,6)
    m.rod(0xa9917e,[0,27.777,1.583],[s*5.231,26.733,1.583],.071,6)
    m.box(trim,s*8.036,26.738,.122,4.896,.21,.445,'b')
    m.box(0xb4a08f,s*8.036,26.931,.14,4.896,.073,.419,'b')
  }
  m.box(0x8b352f,0,24.346,1.556,10.988,.929,.241,'b')
  if(m.near){
    m.lit(()=>letters(m,'KASINA HOTEL',0,24.347,1.719,.636,10.737,0xffe8cc,.166))
    for(const k of [-1,0,1]){
      const x=k*2.746
      m.box(rail,x,24.859,1.727,.08,.079,.947)
      m.box(black,x,24.888,2.209,.496,.203,.272)
      m.lit(()=>m.box(0xfff4d7,x,24.793,2.236,.439,.063,.184,'bt'))
    }
  }
}

function arcade(m,w){
  const red=0x80302e,gold=0xdfb476,marble=0x736458
  m.box(marble,0,4.874,-.915,w,1.325,3.273,'b')
  m.box(0x3c3635,0,2.016,-2.21,w,4.438,.422,'b')
  m.box(0x9b8b7d,0,-.08,-1.09,w,.269,2.987,'b')
  m.box(red,-8.195,3.365,.08,4.149,.625,.703)
  m.box(black,1.944,3.834,.146,16.721,.474,3.891)
  m.box(0x453934,1.944,3.614,2.071,16.721,.143,.145)
  for(let i=0;i<5;i++){
    const x=(i-2)*4.133
    if(i===0){
      m.dressed(()=>m.box(0x524749,x,2.057,-.836,4.301,4.398,2.141,'b'),3)
      doorway(m,x,.073,.365,2.158,3.012,red)
      for(const s of sides){
        sash(m,x+s*1.267,1.793,.319,.62,2.387,{frame:red,parts:1,color:0x403537,blinds:0,sill:red})
        m.box(red,x+s*1.713,1.512,.391,.336,3.077,.3)
      }
      if(m.near){
        for(const s of sides){
          for(const dx of [-.086,0,.086])m.wall(gold,x+s*1.713+dx,1.582,.555,.022,2.923)
          plant(m,x+s*1.724,.041,.838)
        }
        m.box(red,x,3.079,.512,4.036,.133,.367,'b')
        m.box(red,x,3.422,.424,3.946,.571,.322,'b')
        m.lit(()=>letters(m,'HOTEL',x,3.417,.617,.417,3.612,ivory,.093))
        m.wall(0x2a4d61,x+1.933,2.843,.624,.364,.33)
        letters(m,'25',x+1.933,2.827,.653,.133,.314)
      }
    }else{
      const frame=0x474341
      if(i===2)doorway(m,x,.073,-1.659,3.991,3.529,frame)
      else{
        sash(m,x,1.913,-1.729,3.983,3.562,{frame,parts:3,blinds:0,color:0x483b36,sill:false})
        if(m.near)for(const s of sides){
          m.box(0x763837,x+s*1.703,2.333,-1.552,.266,2.161,.182,'b')
          m.rod(0xb8935b,[x+s*1.679,1.377,-1.486],[x+s*1.739,3.477,-1.486],.021,4)
          m.wall(0x8c6d4b,x,1.01,-1.609,3.801,.106)
        }
      }
      if(m.near){
        m.drum(0xae9383,x-2.067,2.042,-.178,.266,4.244,10)
        m.drum(0x856e60,x-2.067,.321,-.178,.308,.691,10)
        m.drum(0xd7be9c,x-2.067,3.589,-.178,.331,.24,10)
        m.lit(()=>m.wall(amber,x,3.349,-1.523,1.076,.073))
        m.rod(steel,[x+1.421,4.21,.901],[x+1.421,3.686,1.998],.028,4)
      }
    }
  }
  if(!m.near)return
  m.lit(()=>{
    letters(m,'HOTEL',-8.281,4.804,.774,.399,3.54,ivory,.128)
    letters(m,'KASINA',0,4.787,.778,.653,9.237,0xb23931,.183,.224)
    letters(m,'RESTORAN',8.062,4.761,.778,.382,4.133,ivory,.132)
    letters(m,'KASINA',.046,3.416,-1.515,.241,2.824,ivory,.102)
  })
  for(const i of [-1,0,1,2]){
    terrace(m,i*4.014,.012,3.373,1.841,0xb7352c)
    m.box(0x988f84,i*4.014,.551,5.311,3.351,.667,.061)
    for(const s of sides){
      m.box(rail,i*4.014+s*1.686,.467,5.307,.043,.961,.057)
      m.box(steel,i*4.014,.553+s*.368,5.307,3.411,.037,.048)
    }
    letters(m,'KASINA',i*4.014,.548,5.359,.174,2,ivory,.111,.14)
  }
}
export default function kasina(m){
  m.at(-97.145,0,370.06,0,()=>{
    m.dressed(()=>{
      m.plan(0xa18a7d,floor,-1.375,4.501)
      m.plan(plaster,plan,4.49,26.928,0x8d7e73)
      m.plan(0xb1a297,[plan[0],plan[1],floor[1],floor[0]],4.421,4.611)
    },9)
    edge(m,plan[0],plan[1],w=>{
      facade(m,w)
      arcade(m,w)
      m.box(0x8a7d71,1,27.623,-8,6.93,1.417,4.151)
      if(m.near)m.box(0xa5998c,1,28.361,-8,7.281,.206,4.61)
    })
    rear(m,plan,[[2,3],[3,4],[4,5],[5,6]],6,3.529,7.178)
  })
}
