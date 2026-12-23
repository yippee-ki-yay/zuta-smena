import {pi,rad,tint} from './kit.mjs'
import {edge,sides,wallBase,panel} from './slavija-ne-common.mjs'
import {sign} from './lettering.mjs'

const outline=[[-14.13,-9.31],[-13.66,6.13],[1.15,5.73],[1.37,13],[12.9,12.68],[12.77,8.44],[12.2,-10.03]]
const store=[[-18.91,8.8],[-18.8,13.31],[1.26,12.83],[1.17,9.41],[-3.73,9.53],[-3.77,7.92],[-8.79,8.04],[-8.73,10.36],[-13.84,10.47],[-13.88,8.69]]
const origin=[561,619],stucco=0xc5c4b8,trim=0xe8e3d0,cap=0x948c80,iron=0x474949,tile=0x875340
const ridge=10.5
function facade(m,w,n,entry=false){
  const dx=w/n
  m.wall(0x898177,0,.531,.053,w,2.289)
  for(let i=0;i<n;i++){
    const x=(i+.5)*dx-w/2
    m.box(trim,x-dx*.5,6.147,.112,.593,8.115,.299,'btd')
    for(const k of [0,1]){
      const y=2.468+k*4.366
      for(const s of sides){
        const u=x+s*dx*.197,door=entry&&i===0&&s===-1&&k===0
        const h=door?3.76:k?2.502:2.372,b=door?y-1.266:y
        const d=Math.min(1.277,dx*.285)
        if(!m.near){
          m.wall(trim,u,b+.041,.18,d+.328,h+.391)
          m.reflect(()=>m.wall(0x515762,u,b,.239,d,h))
          continue
        }
        m.box(0x514f4c,u,b+.048,.141,d+.356,h+.342,.139,'b')
        m.reflect(()=>m.wall(m.shade(k?0x53616a:0x4a5760,.136),u,b,.23,d,h))
        m.box(trim,u,b+h*.5+.115,.212,d+.479,.26,.334,'b')
        m.box(0xadada2,u,b-h*.5-.129,.216,d+.486,.184,.337,'b')
        for(const side of sides)m.box(trim,u+side*(d*.5+.115),b,.216,.224,h,.206,'btd')
        m.wall(iron,u,b,.261,.083,h)
        for(const k of [-.179,.243])m.wall(iron,u,b+k*h,.278,d,.084)
        if(door){
          m.wall(0x433a34,u,b-.872,.31,d,1.931)
          m.wall(0x746353,u,b-.517,.321,d*.764,1.034)
          for(let z=0;z<3;z++)m.box(cap,u,-.346-z*.127,1.082+z*.216,d+.873,.157,1.546,'b')
        }
      }
    }
  }
  for(const [y,h,d] of [[1.048,.185,.416],[4.349,.218,.521],[4.712,.174,.469],[8.862,.154,.251],[9.718,.281,.395],[10.151,.349,.64]]){
    m.box(trim,0,y,d*.5,w+.326,h,d,'b')
    if(m.near)m.wall(cap,0,y-h*.5-.063,d+.013,w+.217,.091)
  }
}
function fence(m,w){
  const n=Math.ceil(w/4.21),dx=w/n
  for(let j=0;j<n;j++){
    const x=(j-(n-1)*.5)*dx,y=wallBase(m,origin,x)
    m.box(0x9f998f,x,y+.139,.084,dx,1.103,.297,'bd')
    m.box(0xe2dbce,x,y+.673,.098,dx,.108,.375,'b')
    m.box(0xb1a899,x-dx*.5,y+.786,.119,.532,2.376,.47,'d')
    m.box(0xd4cbb8,x-dx*.5,y+2.007,.11,.612,.156,.578,'d')
    m.box(iron,x,y+1.846,.151,dx,.064,.064)
    if(m.near)for(let i=1;i<27;i++)m.wall(iron,x+dx*(i/27-.5),y+1.273,.191,.037,1.304)
  }
}
function gable(m,w){
  const base=9.966
  m.tri(0xe2ddca,[-w*.5,base,.066],[w*.5,base,.066],[0,12.798,.066])
  m.wall(0xd8d5c9,0,5.326,.094,w,9.71)
  const colors=[0xb1894f,0xab4c56,0x386597]
  // A small stylized honor roll picks up the three colored panels of the
  // institute's science mural. The adjoining wall carries molecule diagrams.
  for(let i=0;i<3;i++){
    const x=(i-1)*3.576,y=4.07+(i===1?.706:0),c=colors[i]
    m.wall(c,x,y+1.426,.166,3.29,2.743)
    m.archFill(tint(c,1.531),x,y+3.535,.166,1.571,2.014,14,1.063)
    if(!m.near)continue
    m.archFill(tint(c,1.226),x,y+2.817,.197,1.505,.843,13)
    m.archFill(tint(c,1.203),x,y+4.047,.201,.724,.979,15,.517)
    m.archFill(tint(c,1.733),x+.086,y+4.04,.224,.677,.814,14,.419)
    m.face(tint(c,1.733),[x-.586,y+3.84,.226],[x+.755,y+3.84,.226],[x+.336,y+2.877,.226],[x-.265,y+2.877,.226])
    sign(m,0xf8f3e8,['STEFANOVIC','PUTANOV','SAVIC'][i],x,y+1.728,.272,.229,.117)
    for(let j=0;j<3;j++)m.wall(tint(c,1.574),x,y+.822+j*.115,.244,1.532+j*.267,.052)
  }
  m.box(0x2a5084,0,11.142,.113,.76,.846,.134,'b')
  if(m.near)sign(m,trim,'IHTM',0,11.094,.203,.123,.174)
}
function wallArt(m,w) {
  const base=(x)=>wallBase(m,origin,x)
  const z=.136
  const y=x=>base(x)+1.863
  const colors=[0x994338,0xb8a45c,0x577e9b,0xba6152]
  const n=Math.round(w/1.281)
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*w
    m.box(0xa49e93,x,y(x)-.155,0,w/n,3.945,.239,'bd')
    m.wall(0xeee2ce,x,y(x)+.24,z,w/n,.113)
    if(!m.near)continue
    for(let j=0;j<2;j++){
      const u=x+.312*m.random(),b=y(x)+j*1.35-.661,r=.196+.316*m.random(),c=colors[(i+j)%4]
      m.archFill(c,u,b,.189,r,r,9)
      m.arch(c,u,b,.189,r*.42,r*.42,r*.573,0,10,0,pi,2*pi)
      m.rod(iron,[u,b,.153],[u-.68,b+.584,.153],.026,4)
    }
  }
}
function roof(m){
  const pt=(x,y,z)=>[x,y,z]
  function wing(l,r,b,f){
    const mid=(b+f)*.5,h=12.744
    const a=pt(l,ridge,b),c=pt(l,ridge,f),d=pt(r,ridge,f),e=pt(r,ridge,b)
    const p=pt(l,h,mid),q=pt(r,h,mid)
    m.face(tile,c,d,q,p)
    m.face(tile,a,p,q,e)
    m.tri(stucco,a,c,p);m.tri(stucco,d,e,q)
    m.box(0x6b4435,(l+r)*.5,h,mid,r-l,.148,.184)
    if(m.near)for(let j=1;j<16;j++){
      const z=f+(mid-f)*j/16,y=ridge+(h-ridge)*j/16+.017
      m.box(0x633b31,(r+l)*.5,y,z,r-l,.039,.042,'d')
    }
  }
  wing(-14.65,12.947,-10.433,6.62)
  m.at(7.121,0,7.029,pi*.5,()=>wing(-5.28,6.413,-6.101,6.18))
  for(let j=0;j<4;j++){
    const x=-11.246+j*6.149
    m.box(cap,x,12.226,-2.714,.547,2.357,.686,'d')
    m.box(0x827267,x,13.462,-2.714,.701,.111,.815,'d')
  }
}
export default function lab(m){
  m.at(0,0,0,-48.62*rad,()=>{
    m.dressed(()=>m.plan(stucco,outline,-2.917,ridge,cap))
    edge(m,outline[6],outline[0],w=>facade(m,w,5,true))
    edge(m,outline[0],outline[1],w=>facade(m,w,3))
    edge(m,outline[4],outline[6],w=>facade(m,w,4))
    edge(m,outline[1],outline[2],w=>facade(m,w,3))
    edge(m,outline[3],outline[4],w=>gable(m,w))
    edge(m,[13.366,-11.967],[-15.554,-11.167],w=>fence(m,w))
    edge(m,[14.444,12.975],[13.366,-11.967],w=>fence(m,w))
    edge(m,[-18.813,13.76],[12.913,13.471],w=>wallArt(m,w))
    m.dressed(()=>m.plan(0xa6998d,store,-2.319,4.314,0x837068))
    edge(m,store[1],store[2],w=>panel(m,w,1.371,3.754,5,1))
    roof(m)
  })
}

