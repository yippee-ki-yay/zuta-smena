// Restoran Madera, Bulevar kralja Aleksandra 43. The restaurant occupies
// the street portal, the glazed side gallery and the low rear extension.
import {pi,range} from './kit.mjs'
import {frontage,curtained} from './madera-front.mjs'
import {restaurant,street,apartment,ac,rail,edge,iron,baguette,sides,chrome,
  hotelLamp,glassPanel,lampRow,door,conduit} from './madera-kit.mjs'
const render=0xe7e2d6,cap=0x90877b,frame=0xd8d7cd,mortar=0xa6a093
const upper=[[0,0],[24.05,0],[24.08,-16.86],[20.63,-16.85],[20.61,-11.18],
  [14.79,-11.18],[14.8,-15.08],[12.08,-15.08],[12.08,-23.63],[.04,-23.62]]
const low=[[-3.99,-.707],[24.05,-.707],[24.11,-33.31],[-3.94,-33.25]]
const level=4.391,h=3.414,roof=level+h*4
function balustrade(m,x,y,z,w,cut=false){
  m.box(render,x,y+.365,z,w,1.022,.232,'d')
  m.box(cap,x,y+.898,z,w+.045,.061,.275,'d')
  if(!m.near)return
  m.box(0xd2cab7,x,y+.838,z+.114,w,.039,.057,'btd')
  for(let j=0;j<w*.578;j++){
    const a=x+(m.random()-.5)*w*.993
    m.tri(0xc7bfae,[a,y+.792,z+.13],[a+.043,y+.792,z+.13],[a+.022,y+.495,z+.13])
  }
  if(cut)for(const d of sides)m.box(render,x+d*(w*.5-.074),y+.357,z-.484,.147,.967,1.01,'d')
}
function front(m){
  // The stepped strips run past the inner span, leaving the last bay
  // open to the sky. A few galleries have been enclosed by the tenants.
  for(let j=0;j<4;j++){
    const y=level+h*j
    m.box(render,12.024,y-.098,.449,24.08,.257,1.154,'bt')
    for(let k=0;k<6;k++){
      const x=k*3.993+2.043
      const door=k===1||k===4
      const wood=(j===1&&k===2)||(j===3&&k===4)?0x705648:frame
      if(door){
        apartment(m,x-.483,y+1.647,0,1.669,1.721,2,wood,0,false,j!==0)
        apartment(m,x+.924,y+1.267,0,1.075,2.523,1,wood)
      }else apartment(m,x,y+1.659,0,2.519,1.779,3,wood,0,false,(3*k+j)%4!==0)
      if(k===2&&j===1||k===0&&j===3||k===4&&j===2)ac(m,x-1.844,y+2.079,.016)
    }
    if(j===0||j===2){
      balustrade(m,11.898,y,.952,23.84)
      m.box(render,23.837,y+.347,.48,.152,.976,1.071,'d')
    }else{
      balustrade(m,6.086,y,.952,12.21)
      balustrade(m,21.898,y,.952,4.124,true)
      rail(m,15.99,y+.148,.941,7.827,chrome,.776)
      m.box(render,15.971,y+.055,.916,7.937,.27,.227,'d')
      if(m.near){
        for(const x of [12.163,19.841])m.box(frame,x,y+1.663,.741,.117,3.354,.463,'td')
        if(j===1){
          glassPanel(m,14.113,y+.285,y+3.259,.812,3.864,0x848480,frame,y+2.769,4)
          m.wall(0xc7c2b7,14.112,y+1.517,.845,3.832,2.417)
        }
      }
    }
    if(m.near){
      for(const k of [0,6,12,19.814,23.829])m.box(render,k+.039,y+1.725,.369,.181,h,.794,'tbd')
      m.box(0x716658,12.022,y-.143,.896,24.011,.122,.223,'btd')
    }
  }
  m.box(render,12.026,roof-.108,.471,24.111,.309,1.254,'bt')
  balustrade(m,12.032,roof,1.014,24.109)
  if(m.near)for(const u of [.259,11.96,23.769])m.box(render,u,roof+.366,-.947,.195,1.041,4.122,'d')
}
function parkSide(m){
  m.at(0,0,-23.611,pi/2,()=>{
    m.box(render,2.781,level+6.729,.317,5.472,13.622,.721,'btd')
    m.box(render,21.971,level+6.725,.291,3.131,13.585,.644,'btd')
    for(let j=0;j<4;j++){
      const y=level+h*j
      for(let i=0;i<4;i++){
        const x=7.027+i*3.86
        const c=i===1&&j===0?0x856e60:frame
        apartment(m,x,y+1.587,0,2.206,1.792,3,c,.29,false,(i+j)%3===0)
        if(i===0){
          m.box(render,x,y+.015,.703,3.252,.212,1.423,'b')
          balustrade(m,x,y,.996,3.236,true)
        }
        if(j===1&&i===3||j===0&&i===2||j===2&&i===1)ac(m,x-1.239,y+.819,.159)
      }
      if(!j||j===3)balustrade(m,11.939,y,.914,23.976,false)
      if(j>0)m.box(render,12.339,y-.141,.304,14.559,.329,.795,'btd')
    }
    m.box(render,12.07,roof-.041,.397,24.224,.246,1.079,'bt')
    balustrade(m,12.095,roof,.668,24.263)
    if(m.near)for(const x of [9.032,12.821,16.689,20.456])m.box(render,x,11.276,.148,.858,13.788,.424,'btd')
  })
}
function attic(m){
  const outline=[[2.339,-2.141],[21.802,-2.141],[21.81,-11.149],[10.013,-11.149],[10.011,-20.64],[2.339,-20.641]]
  m.plan(0xd4c9b7,outline,roof-.092,roof+2.965,0x887e6e)
  for(let j=0;j<6;j++)apartment(m,3.931+j*3.207,roof+1.536,-2.135,1.754,1.537,2,frame,0,true)
  m.at(2.326,0,-20.638,pi/2,()=>{
    for(let j=0;j<5;j++)apartment(m,2.124+j*3.565,roof+1.559,.002,1.958,1.588,2,frame,0,true)
  })
  for(const [x,z,w,d,t] of [[6.21,-20.64,3.461,5.996,3.764],[1.423,-16.628,.633,1.611,2.524],[17.858,-6.158,.844,.912,3.841],[21.946,-8.951,.957,.836,3.289],[11.934,-13.816,.845,.656,2.469],[11.667,-10.326,1.717,2.811,4.233]]){
    m.box(render,x,roof+t*.5,z,w,t,d,'d')
    m.box(cap,x,roof+t+.028,z,w+.154,.091,d+.154,'d')
  }
  if(!m.near)return
  for(const [a,b] of [[.337,-12.891],[1.421,-5.548],[15.577,-1.071]]){
    m.rod(0x7c817f,[a,roof,b],[a,roof+5.412,b],.041,5,.022)
    if(a>.4)for(let j=0;j<3;j++)m.rod(0x96948c,[a-.487,roof+4.471+j*.289,b],[a+.487,roof+4.471+j*.289,b],.023,4)
  }
  for(const x of [.96,4.04]){
    m.box(0x986b48,x,roof+1.332,-19.247,.137,2.781,.128)
    m.box(0x916445,x,roof+2.749,-16.163,.167,.191,6.376)
  }
  m.box(0x92654b,2.511,roof+2.768,-19.314,3.348,.155,.179)
  m.drum(chrome,12.43,roof+1.247,-3.269,.586,2.331,11)
}
function gallery(m){
  // Shallow steel roof over the long bands of curtained lights.
  const warm=0x282824
  m.at(-3.99,0,-33.247,pi/2,()=>{
    m.box(warm,16.591,2.209,.013,33.147,3.602,.125,'b')
    m.box(0xb4a897,16.591,-.27,.113,33.151,1.779,.286,'bd')
    for(let i=0;i<16;i++){
      const p=1.077+i*2.061
      curtained(m,p,.644,3.872,.107,1.973,i%4===0)
      if(m.near){
        m.box(iron,p+1.031,2.254,.119,.105,3.456,.225,'btd')
        if(i%3===1)hotelLamp(m,p+.989,3.019,.212,.166)
      }
    }
    m.box(iron,16.657,3.991,.196,33.392,.184,.711,'b')
    m.face(0x514c4a,[-.046,4.096,.531],[33.304,4.096,.531],[33.304,4.577,-4.117],[-.046,4.577,-4.117])
    if(m.near){
      range(34,.295,33.033,x=>m.rod(0x6a6564,[x,4.102,.522],[x,4.611,-4.113],.034,4))
      lampRow(m,16.521,3.863,.375,31.741,14)
    }
  })
  m.at(24.052,0,-.153,-pi/2,()=>{
    for(let j=0;j<4;j++){
      const y=level+j*h
      for(const p of [4.436,9.832,13.946])apartment(m,p,y+1.568,0,p<10?1.389:2.245,1.714,2,frame,0,false,j===1)
      if(j>0)ac(m,6.109,y+1.43,.023)
    }
    conduit(m,1.317,-.387,roof,.096)
    m.box(0xa7a092,16.58,-.09,.131,33.233,1.238,.341,'bd')
    for(let j=0;j<6;j++)curtained(m,18.467+j*2.413,.604,3.815,.063,2.067,j%2===0)
    if(!m.near)return
    m.box(cap,16.581,4.197,.094,33.124,.184,.363,'b')
    m.box(cap,8.424,roof+.071,.079,16.998,.144,.209,'bd')
    // The pale service wall carries a few faded graphite tags.
    for(let i=0;i<3;i++){
      const x=3.083+i*3.184,y=1.498+i*.191,c=[0x656876,0x695f66,0x626671][i]
      const line=[[0,.43],[.71,.89],[.34,.07],[1.4,.366],[1.54,.119],[1.93,.524],[1.777,.741],[1.43,.333],[2.247,.184],[2.489,.701]]
      for(let j=1;j<line.length;j++){
        const p=k=>[x+line[k][0],y+line[k][1],.072]
        baguette(m,c,p(j-1),p(j),.026)
      }
    }
  })
  m.at(24.108,0,-33.311,pi,()=>{
    m.box(warm,13.995,1.837,.057,28.188,4.417,.181,'btd')
    for(let i=0;i<13;i++){
      const x=1.084+i*2.154
      if(i===8||i===4)door(m,x,-.289,.195,1.972,3.875)
      else curtained(m,x,.14,3.781,.178,2.052,i%3!==0)
    }
    m.box(warm,13.974,3.976,.517,28.39,.221,1.254,'bt')
    if(m.near){
      lampRow(m,14.012,3.859,.848,26.327,13)
      for(const x of [7.497,13.762,20.373])hotelLamp(m,x,3.317,.228,.214)
    }
  })
}
export default function madera(m){
  street(m,restaurant,g=>{
    m.plan(0xd6d1c7,low,-2.197,4.151,0x645f57)
    m.plan(render,upper,level-.507,roof,0x8a8070)
    frontage(m,g)
    front(m)
    parkSide(m)
    gallery(m)
    attic(m)
    for(const [i,n] of [[2,1],[4,2],[6,1],[8,3]])edge(m,upper[i],upper[i+1],g,w=>{
      for(let j=0;j<4;j++)range(n,-w*.331,w*.331,x=>apartment(m,x,level+h*j+1.719,.008,1.491,1.638,2,frame,0,true))
      if(i===8)for(const z of [1,2])ac(m,-2.24,level+h*z+1.419,.034)
    })
    if(m.near){
      for(const x of [9.247,13.326,18.021]){
        m.box(0x7c756f,x,4.471,-28.161,2.957,.691,2.624,'d')
        for(const d of sides)m.drum(0x5a564d,x+d*.701,4.897,-28.113,.586,.257,9)
      }
    }
  })
}
