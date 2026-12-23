// Bake with node scripts/landmarks/bake.mjs kalenic. Evidence in kalenic.md.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pi,sin,cos} from './kit.mjs'
import {marketYard,level,counter,planter,cx,cz,green,mint,dark,zinc,ivory} from './kalenic-yard.mjs'
import {shopBlock,panel} from './kalenic-shops.mjs'

const buff=0xd8c5a7,white=0xe9dfcb,brass=0xa68b58,clay=0x875740
function records(tz){
  const path=new URL(`../../public/map/b/2_${tz}.bg`,import.meta.url)
  const data=JSON.parse(gunzipSync(readFileSync(path)))
  return data.filter(b=>b[0]>=723905613&&b[0]<=723905636).map(b=>{
    const p=b[5]
    b[5]=Array.from({length:p.length/2},(_,i)=>[1024+p[i*2]*.1,512*tz+p[i*2+1]*.1])
    return b
  })
}
const buildings=[...records(1),...records(2)].sort((a,b)=>a[0]-b[0])
if(buildings.length!==24)throw Error('Missing Kalenić retail outline')

function ironwork(m,w){
  if(!m.near)return
  // The leaves sit against the jambs, leaving the walking path unobstructed.
  for(const s of [-1,1])m.at(s*w,0,0,s*1.429,()=>{
    const span=1.251
    for(const y of [.227,.51,1.979,2.244])m.box(green,-s*span*.5,y,.024,span,.072,.081)
    for(let i=0;i<8;i++){
      const x=-s*(i+.5)*span/8
      m.box(green,x,1.3,.017,.037,2.287,.046,'td')
      m.tri(brass,[x-.051,2.434,.054],[x+.051,2.434,.054],[x,2.541,.054])
    }
  })
}

function archway(m,r){
  const opening=r-.349,y=3.033,a=1.319
  // Restored masonry portal, pale mouldings, a recessed crown and a
  // projecting keystone above the painted metal entrance.
  for(const s of [-1,1]){
    const x=s*r
    m.dressed(()=>m.box(buff,x,1.611,0,.694,3.754,.826),9)
    m.box(0x8d8069,x,.23,0,.847,.507,1.022)
    m.box(white,x,2.986,0,.967,.227,1.066)
    if(m.near){
      m.box(white,x,2.839,0,.803,.119,.874)
      m.box(white,x,.508,0,.779,.121,.969)
      m.wall(0xb4986c,x,1.663,.431,.287,1.694)
      m.wall(buff,x,1.672,.447,.214,1.587)
      m.box(dark,x,2.132,.533,.29,.555,.294)
      m.lit(()=>m.box(0xf9ca8b,x,2.114,.582,.211,.382,.27,'b'))
      m.box(dark,x,2.405,.536,.36,.071,.392)
    }
  }
  m.arch(buff,0,y,.363,opening,a,.681,.793,m.near?24:12)
  m.arch(white,0,y,.482,opening-.021,a-.024,.14,.201,m.near?24:12)
  m.arch(clay,0,y,.391,opening+.637,a+.634,.101,.86,m.near?24:12)
  if(m.near){
    for(let i=1;i<12;i++){
      const u=i*pi/12
      const pt=(h,t)=>[(opening+h)*cos(t),y+(a+h)*sin(t),.39]
      m.face(white,pt(.161,u-.01),pt(.591,u-.01),pt(.591,u+.01),pt(.161,u+.01))
    }
  }
  m.box(white,0,y+a+.459,.187,.483,.829,.704)
  m.drum(brass,0,y+a+.91,.179,.131,.121,8)
  panel(m,'КАЛЕНИЋ',0,y+.316,.507,r*2+.741,.868,green,ivory,true)
  ironwork(m,opening)
}

function sideGate(m,r){
  for(const s of [-1,1]){
    m.box(green,s*r,1.702,.026,.18,3.607,.183)
    m.box(mint,s*r,3.567,.025,.278,.109,.278)
    if(m.near){
      m.rod(green,[s*r,2.643,.041],[s*(r-.587),3.218,.041],.044,4)
      m.box(zinc,s*r,.101,.028,.227,.274,.233)
    }
  }
  m.box(dark,0,3.475,0,r*2+.219,.216,.263)
  panel(m,'ПИЈАЦА КАЛЕНИЋ',0,3.973,.209,7.728,1.053,green,ivory,true)
  m.box(mint,0,4.538,.205,7.926,.119,.279)
  if(m.near){
    for(const s of [-1,1])m.rod(green,[s*r,3.149,.03],[s*3.419,3.52,.151],.068,4)
    panel(m,'06  19',0,3.271,.148,2.068,.356,dark,ivory)
    m.wall(ivory,0,3.271,.239,.118,.027)
    m.lit(()=>m.wall(0xd4b477,0,3.566,.294,7.382,.055))
  }
  ironwork(m,r-.097)
  if(m.near){
    for(const side of [-1,1]){
      const x=side*(r-.151)
      m.box(green,x,2.648,-1.721,.064,.179,3.261)
      m.lit(()=>m.box(0xeac498,x,2.529,-1.578,.07,.047,2.722,'t'))
    }
  }
}
function details(m,x,z,yaw,draw){
  m.at(x,level(m,x,z),z,yaw,draw)
}
function hallRoof(m,id,x,z,yaw){
  const b=buildings.find(q=>q[0]%1000===id)
  const grades=b[5].map(([x,z])=>level(m,x,z))
  const h=(Math.max(...grades)+Math.min(...grades))*.5+b[2]*.1
  m.at(x,h,z,yaw,()=>{
    m.box(0x687578,0,.441,0,5.336,.972,2.845,'d')
    m.box(zinc,0,.966,0,5.589,.149,3.084,'d')
    if(!m.near)return
    for(const s of [-1,1]){
      m.drum(dark,s*1.552,1.092,0,.742,.186,12)
      m.drum(zinc,s*1.552,1.201,0,.212,.093,8)
      m.at(s*1.552,1.191,0,0,()=>{
        for(let k=0;k<4;k++)m.at(0,0,0,pi*.25*k,()=>m.box(zinc,0,0,0,1.463,.048,.056,'d'))
      })
    }
    m.wall(dark,0,.493,1.446,4.821,.652)
    for(let i=0;i<5;i++)m.wall(zinc,0,.263+i*.111,1.472,4.676,.036)
  })
}
export default function build(m){
  // All measured shop corners remain in map metres until this transform.
  m.at(-cx,0,-cz,0,()=>{
    for(const b of buildings)shopBlock(m,b)
    marketYard(m)
    details(m,1265.41,1089.09,-1.808,()=>archway(m,1.613))
    details(m,1209.48,1128.65,.714,()=>archway(m,2.089))
    details(m,1252.57,1037.96,-1.808,()=>sideGate(m,1.218))
    details(m,1258.57,1063.23,-1.808,()=>sideGate(m,1.237))
    if(m.near){
      details(m,1248.06,1017.52,-1.808,()=>planter(m,4.86,4))
      details(m,1251.77,1033.05,-1.808,()=>counter(m,3.59,3,true))
    }
    hallRoof(m,632,1271.72,1124.2,1.332)
    hallRoof(m,634,1255.83,1136.77,1.332)
    hallRoof(m,635,1245.84,1116.58,.924)
    hallRoof(m,636,1264.54,1163.29,-.273)
    hallRoof(m,636,1272.36,1152.78,-.273)
  })
}
