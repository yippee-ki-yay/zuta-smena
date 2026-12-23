// Parohijski dom. Standing secular stone-clad building on Krušedolska,
// with a simple dark awning, strip windows and offset stone projections.
import {pi,range} from './kit.mjs'
import {sign} from './lettering.mjs'
import {site,parish,ash,white,black,brass,sides,drain} from './hram-kit.mjs'
import {glass,glazing} from './slavija-east-kit.mjs'

const marble=0xddd8cc,shadow=0xaca89f,basement=0x878579
const grille=0x4a5655,frame=0x3d3c39
const W=26.902,D=21.079,high=13.419

function veneer(m,w,z,b=.874,t=high){
  m.dressed(()=>m.wall(marble,0,(b+t)*.5,z,w,t-b),9)
  if(!m.near)return
  const n=Math.round(w/1.391),h=(t-b)/Math.round((t-b)/.787)
  for(let j=1;j<(t-b)/h-.231;j++)m.wall(0xc0bbaf,0,b+j*h,z+.018,w,.023)
  range(n-1,w/n-w*.5,w*.5-w/n,x=>m.wall(0xc2bdb1,x,(b+t)/2,z+.023,.021,t-b))
  for(let k=0;k<w*.193;k++){
    const x=w*(m.random()-.5),drop=1.611*m.random()+.789
    m.tri(0xbfbdb8,[x-.067,t-.175,z+.031],[x,t-.175-drop,z+.031],[x+.097,t-.175,z+.031])
  }
}
function smallWindow(m,x,b,z,w=1.247,h=2.113){
  const center=b+.5*h
  m.wall(frame,x,center,z+.058,w+.124,h+.153)
  glass(m,x,center,z+.092,w-.056,h-.116,m.shade(0x506368,.15))
  if(!m.near)return
  m.box(pale,x,b-.063,z+.149,w+.251,.159,.341,'b')
  m.box(0x726f64,x,b-.024,z+.193,w+.158,.061,.279,'b')
  for(const s of sides){
    m.box(shadow,x+s*(w*.5+.056),center,z+.08,.113,h+.151,.247,'btd')
    m.wall(black,x+s*(w*.5-.011),center,z+.124,.054,h+.061)
  }
  if(m.random()<.5){
    const h1=h*(.32+m.random()*.49)
    m.wall(m.shade(0xa7a599,.175),x,center+(h-h1)/2-.059,z+.131,w-.117,h1)
    m.wall(shadow,x,b+h-h1-.103,z+.146,w-.117,.078)
  }
}
const pale=0xe9e5dc
function coping(m,w){
  m.box(shadow,0,high-.217,0,w,.407,.285,'bd')
  m.box(0x827967,0,high-.174,.083,w+.043,.083,.328,'bd')
  m.box(marble,0,high-.087,.115,w+.171,.157,.278,'bd')
}
function podium(m,w){
  m.box(basement,0,.007,0,w,1.724,.115,'bd')
  m.box(ash,0,.878,.062,w+.04,.124,.185,'bd')
  if(!m.near)return
  m.wall(0x6c685e,0,.754,.068,w,.088)
  for(let x=-w*.5+2.247;x<w*.5;x+=4.213){
    if(Math.abs(x)<2.23)continue
    m.wall(0x343732,x,.428,.111,.799,.364)
    for(let j=0;j<4;j++)m.wall(0x5e615b,x,.292+.082*j,.129,.808,.028)
  }
}


function opening(m,z,front){
  m.at(0,0,z,0,()=>{
    m.box(0x514535,0,1.72,.17,4.642,3.569,.319,'bd')
    glazing(m,4.292,.085,3.301,4,1,.37)
    m.box(0x8a7653,0,3.478,.436,4.418,.299,.174,'b')
    m.box(0x4c4e44,0,3.838,1.35,6.173,.31,3.103)
    m.box(0xd4cdbc,0,3.669,1.439,5.942,.109,2.844,'b')
    if(!m.near)return
    for(const s of sides){
      m.box(black,2.74*s,1.749,.808,.243,3.753,.451,'d')
      m.box(white,2.739*s,1.897,1.131,.16,3.462,.315,'d')
      m.box(0xdebd69,.163*s,1.256,.521,.056,.643,.053)
      m.wall(white,1.581*s,1.667,.425,.286,.412)
      m.rod(grille,[s*2.542,3.882,2.68],[s*2.542,5.171,.061],.038,5)
      m.lit(()=>m.box(0xffe6b6,.868*s,3.587,2.485,.477,.103,.152,'bt'))
    }
    m.box(brass,-2.411,1.446,.229,.414,.373,.113,'b')
    m.wall(0x3d3e33,-2.411,1.476,.302,.282,.039)
    if(front)sign(m,0xeae4cf,'ПАРОХИЈСКИ ДОМ',0,3.411,.536,.178,.108,0,1.101)
    m.box(ash,0,.022,.602,4.892,.142,.724,'bd')
  })
}
function longFace(m,front){
  const cols=8
  veneer(m,W,.032)
  podium(m,W)
  if(front){
    // Narrow triple stairwell lights above the dark street canopy.
    range(9,-10.988,10.988,(x,i)=>{
      for(let row=0;row<3;row++){
        if(i>2&&i<6){
          if(row===1)smallWindow(m,x,6.882,0,.961,.891)
        }else smallWindow(m,x,1.898+3.916*row,0,1.384,1.97)
      }
    })
    m.box(marble,0,7.003,.387,6.066,11.581,.789,'bd')
    veneer(m,6.084,.811,1.217,12.781)
    for(let j=0;j<3;j++)smallWindow(m,(j-1)*1.591,7.349,.811,.901,.844)
    opening(m,.806,true)
    if(m.near)for(const s of sides){
      m.box(0xaca699,s*2.912,8.116,.981,.242,9.453,.361)
      drain(m,s*13.165,0,13.231,.223,.105,0x5f5648)
    }
  }else{
    for(const s of sides){
      for(let j=0;j<3;j++)smallWindow(m,s*11.451,1.906+j*3.917,0,1.307,1.881)
      for(let k=0;k<2;k++)smallWindow(m,s*(6.386+k*2.472),1.874,0,1.364,1.923)
    }
    const w=19.051
    m.box(marble,0,9.224,.834,w,8.099,1.711,'bd')
    veneer(m,w,1.717,5.167,13.239)
    range(cols,-8.043,8.043,(x,j)=>{
      smallWindow(m,x,9.723,1.714,1.316,1.901)
      if(j===3||j===4)return
      smallWindow(m,x,5.799,1.714,1.312,1.915)
    })
    m.box(marble,0,5.816,1.811,4.757,4.663,.741,'b')
    veneer(m,4.766,2.205,3.935,8.137)
    m.wall(0xaa864d,0,6.536,2.267,.121,1.003)
    m.wall(0xaa864d,0,6.624,2.267,.594,.132)
    opening(m,.121,false)
    if(m.near)m.box(0x9a978e,0,5.132,.894,w,.071,1.756,'b')
  }
  coping(m,W+.135)
}
function shortFace(m,gate){
  veneer(m,D,.032)
  podium(m,D)
  const w=12.565
  m.box(marble,0,9.184,.939,w,8.195,1.966,'bd')
  veneer(m,w,1.953,5.071,13.287)
  for(const s of sides){
    for(let j=0;j<3;j++)smallWindow(m,8.439*s,1.957+3.911*j,0,1.27,1.845)
    for(let k=0;k<2;k++)smallWindow(m,s*(1.861+2.136*k),1.812,0,1.169,1.866)
    if(m.near)drain(m,10.301*s,.317,high,.114,.083,0x655f57)
  }
  for(const x of [-3.619,0,3.619])
    for(let row=0;row<2;row++)smallWindow(m,x,5.812+row*3.911,1.953,1.312,1.885)
  coping(m,D+.075)
  if(!gate)return
  m.box(0x3a3731,0,1.623,.289,3.557,3.367,.541,'bd')
  m.box(0x806e57,0,1.634,.534,3.211,3.29,.158,'bd')
  if(m.near){
    for(let j=0;j<16;j++)m.wall(0x655740,0,.074+j*.197,.647,3.185,.036)
    for(const s of sides)m.box(shadow,s*1.734,1.751,.658,.215,3.542,.281,'bd')
  }
}
function lanternRoof(m){
  const w=W+1.443,d=D+1.436
  m.box(0x53483c,0,high+.521,0,W-1.539,1.273,D-1.453,'d')
  for(let j=0;j<4;j++){
    const span=j%2?D:W,depth=j%2?W:D
    m.at(0,0,0,pi*j*.5,()=>{
      if(m.near){
        const n=Math.round(span/1.841)
        range(n,-span*.5+1.76,span*.5-1.76,x=>glass(m,x,13.986,depth*.5-.665,1.517,.956,m.shade(0x425357,.104)))
      }
      const ht=2.593,ridge=j%2?3.697:9.509
      const v=j%2?w:d,l=j%2?d:w
      const pt=(a,b,ho=0)=>[(l+(ridge-l)*b)*a,14.95+b*ht+ho,(v*.5*(1-b)+(j%2?4.755:1.854)*b)]
      m.face(0x686f6a,pt(-.5,0),pt(.5,0),pt(.5,1),pt(-.5,1))
      if(m.near)range(Math.round(l/.688),-.486,.486,a=>{
        m.face(0x535957,pt(a-.0011,0,.013),pt(a+.0011,0,.013),pt(a+.0014,1,.013),pt(a-.0014,1,.013))
      })
    })
  }
  m.box(white,0,14.726,0,w,.474,d,'d')
  m.box(0x545650,0,14.91,0,w+.131,.123,d+.127,'d')
  m.box(0x494946,0,17.203,0,10.372,1.255,7.721,'d')
  m.box(0x81827e,0,17.876,0,10.873,.224,8.138,'d')
  if(m.near){
    for(let j=0;j<9;j++){
      const x=-4.844+j*1.209
      for(const s of sides)m.reflect(()=>m.box(0x869295,x,17.984,s*1.987,1.159,.039,3.866,'bfrld'))
      m.box(0x94968f,x,18.019,0,.061,.085,7.926,'bd')
    }
    for(const z of [-3.931,-1.956,.009,1.975,3.953])m.box(0x93958e,0,18.011,z,10.273,.086,.067,'bd')
    m.rod(grille,[9.433,15.121,1.864],[9.433,18.872,1.864],.041)
  }
}
export default function parohijskiDom(m){
  site(m,parish).local(...parish,.0312,()=>{
    m.box(shadow,0,6.148,0,W,14.342,D,'d')
    for(const s of sides){
      m.at(0,0,D*.5*s,s===1?0:pi,()=>longFace(m,s<0))
      m.at(W*.5*s,0,0,-s*pi/2,()=>shortFace(m,s<0))
    }
    lanternRoof(m)
  })
}

