// Ledena dvorana Pionir (1978). Storey heights are taken from the raised
// west entrance, with the service court a level lower at the north end.
import { pi, range, tint } from './kit.mjs'
import { sign } from './lettering.mjs'
import { edge, glass, scale, skin, level, steps, flags, doors, paving } from './istok-kit.mjs'

const site=[1882.5,-628.6]
const plan=[[-37.3,20.7],[-37.1,3],[-28.5,3.1],[-28.1,-25.3],[-26.2,-30],[-21.1,-29.9],
  [-21,-35.4],[33.1,-34.6],[33.1,-32.5],[37.2,-32.4],[36.5,28.4],[22.3,35.2],
  [-22.1,35.3],[-22,28],[-26.9,27.9],[-26.8,20.8]]
const blue=0x1d649f, ocean=0x17528d, navy=0x13375c, concrete=0xb0ada3
const yellow=0xe9af34, white=0xe5e3d9

function flutes(m,x,y,z,w,h) {
  if(!m.near)return
  const n=Math.round(w/.415)
  range(n,x-w/2+.13,x+w/2-.13,(u,i)=>{
    m.wall(i%4===0?0x194c7b:0x185b8f,u,y,z,.068,h)
    if(i%5===0)m.wall(0x467ba8,u+.07,y,z,.032,h)
  })
}

function iceRoof(m) {
  // Continuous raised seams, with shorter end bays at the cut corners.
  const cuts=[[-28.8,-21.5,-29.7,28.7],[-21.5,-14.2,-36.04,36.03],
    [-14.2,-6.9,-35.96,35.94],[-6.9,.4,-35.81,35.86],[.4,7.7,-35.74,35.85],
    [7.7,15,-35.64,35.82],[15,22.3,-35.51,35.75],[22.3,29.6,-35.46,32.94],
    [29.6,37.25,-33.27,29.46]]
  for(const [l,r,a,b] of cuts) {
    const mid=(l+r)/2, len=b-a, z=(a+b)/2
    const y=Math.abs(mid-4)<12 ? 11.54 : Math.abs(mid-4)<25 ? 10.96 : 10.26
    const q=[[l,8.94],[l+1.31,y],[r-1.31,y],[r,8.94]]
    for(let i=0;i<3;i++){
      const [x,v]=q[i],[X,V]=q[i+1]
      const c=i===1?0x487eac:i?ocean:blue
      m.face(c,[x,v,b],[X,V,b],[X,V,a],[x,v,a])
      const front=[[x,8.51,b],[X,8.51,b],[X,V,b],[x,v,b]]
      m.face(i===1?blue:navy,...front)
      m.face(i===1?blue:navy,...front.map(([u,h])=>[u,h,a]).reverse())
      if(m.near){
        for(const d of [a,b])m.rod(0xe7a73c,[x,v,d],[X,V,d],.127,4)
        range(6,.05,.94,t=>{
          const u=x+t*(X-x),h=v+t*(V-v)
          m.rod(tint(c,.825),[u,h,a],[u,h,b],.044,4)
        })
      }
    }
    m.box(yellow,mid,y+.079,z,.76,.26,len+.18,'d')
    if(!m.near)continue
    // Close the horizontal return where one rib projects further over the
    // street than its neighbour. This is visible from a low driver camera.
    m.box(navy,mid,8.732,z,r-l,.486,len-.064,'t')
    for(const s of [-1,1])m.at(mid,0,s>0?b:a,s<0?pi:0,()=>{
      m.box(yellow,0,y-.76,.095,.76,1.67,.21,'b')
      for(const k of [-1,1]){
        m.wall(navy,k*1.39,y-.78,.04,1.17,1.07)
        range(4,y-1.15,y-.34,v=>m.wall(0x47789b,k*1.39,v,.068,1.24,.125))
      }
    })
  }
  // Lower transverse roof over the west foyer.
  m.at(-25.43,0,11.91,pi/2,()=>{
    m.gable(blue,0,8.54,12.69,18.45,2.67,14.43,ocean)
    m.box(yellow,0,11.27,5.22,1.08,.33,15.21,'d')
    for(const s of [-1,1])m.rod(yellow,[0,11.29,12.77],[s*9.37,8.64,12.77],.161,4)
  })
}

function bench(m,x,z) {
  const y=level(m,site,x,z)
  for(const s of [-1,1])m.box(0x898881,x+s*.72,y+.064,z,.22,.66,.57,'td')
  for(const d of [-.17,0,.17])m.box(0x845039,x,y+.431,z+d,2.11,.082,.143)
  for(const h of [.628,.805])m.box(0x996244,x,y+h,z-.239,2.11,.149,.065)
  for(const s of [-1,1])m.box(0x383e41,x+s*.728,y+.589,z-.294,.069,.52,.06)
}

function west(m,w) {
  const y=1.41
  m.box(blue,0,7.18,.36,w+1.4,3.05,1.19,'b')
  m.box(navy,0,5.48,.67,w+1.61,.52,1.97,'b')
  glass(m,()=>m.wall(0x374854,0,3.55,.073,w-.2,4.31))
  if(!m.near)return
  flutes(m,0,7.19,.985,w+1.3,2.94)
  m.lit(()=>sign(m,0xffc84a,'ЛЕДЕНА ДВОРАНА',0,6.67,1.09,1.032,.145,0,1.075))
  m.box(0x5291c8,0,5.76,1.55,w+1.86,.16,.24,'b')
  for(const s of [-1,1]){
    m.box(concrete,s*7.15,2.12,1.21,.54,6.29,.61,'td')
    m.box(0xc0bcb3,s*4.54,2.17,.42,.31,6.23,.52,'td')
    m.lit(()=>m.wall(0xeddcba,s*4.22,5.52,1.699,5.24,.098))
    range(3,5.26,8.29,x=>m.wall(white,s*x,3.26,.147,.085,3.76))
    m.box(0x998f7e,s*7.61,.57,3.11,1.09,1.69,5.95,'b')
    m.rod(0x7b8386,[s*6.33,2.33,2.16],[s*6.33,1.02,5.92],.052,5)
    range(4,0,1,t=>m.box(0x707c7d,s*6.33,1.81-1.32*t,2.16+3.76*t,.074,1.07,.074))
  }
  doors(m,0,y,.111,8.32,8,0x899699)
  m.lit(()=>sign(m,white,'УЛАЗ',0,4.54,.169,.342))
  steps(m,site,14.17,y,6.04,2.23)
  flags(m,site,-13.04,8.1)
  bench(m,-6.25,8.09)
  bench(m,6.15,7.56)
  paving(m,site,-.46,9.16,17.04,6.28,0xbab7ae)
}

function court(m,w,north) {
  glass(m,()=>m.wall(0x364c5f,0,4.17,.067,w-.37,1.74))
  if(!m.near)return
  const n=north?9:8
  range(n+1,-w/2+.29,w/2-.29,x=>{
    m.box(concrete,x,2.67,.13,.43,7.67,.46,'btd')
    m.rod(concrete,[x,4.59,.23],[x,8.85,1.19],.296,4)
  })
  range(n,-w/2+w/(2*n),w/2-w/(2*n),(x,i)=>{
    const span=w/n
    if(i%4===0)m.lit(()=>m.wall(0xb39271,x,4.11,.113,span-.74,1.46))
    for(const t of [-1,0,1])m.wall(0x8c979b,x+t*1.24,4.18,.197,.068,1.76)
    if(i===2||i===n-2){
      const y=north?.69:2.11
      m.box(0x4a616b,x,y,.24,span-1.22,north?4.15:2.14,.57,'b')
      range(11,north?-1.12:1.35,north?2.52:2.92,h=>m.wall(0x77888a,x,h,.558,span-1.55,.084))
    }
  })
  m.box(ocean,0,6.87,.74,16.36,2.46,1.74,'b')
  m.box(yellow,0,8.11,.78,16.42,.171,1.84,'b')
  m.lit(()=>sign(m,0xf7d089,'ПИОНИР',0,6.22,1.664,1.25,.15,0,1.17))
}

function kiosk(m) {
  // The snack window on the side wall of the entrance bay.
  const y=level(m,site,0,1)
  m.box(0x6a4539,0,y+1.22,.87,5.71,2.95,1.94,'b')
  m.box(0xe7d9b3,0,y+1.64,1.92,5.49,1.59,.24,'b')
  m.lit(()=>m.wall(0xbb8c52,.78,y+1.59,2.064,3.51,1.221))
  m.box(0xcdc9be,.72,y+.944,2.21,4.06,.12,.51,'b')
  m.box(0xa92824,0,y+2.61,1.27,5.98,.67,2.89,'b')
  m.lit(()=>sign(m,white,'СЕНДВИЧИ',0,y+2.429,2.763,.356))
  m.wall(0x944335,-1.86,y+1.62,2.068,1.04,1.32)
  for(const [h,c] of [[1.41,0xe0ae54],[1.54,0x764323],[1.64,0x739443],[1.77,0xecc375]])
    m.ball(c,-1.86,y+h,2.13,.359,.125,.061,7,4)
  range(6,-.57,1.08,u=>m.drum(m.shade(0xbd492a,.38),u,y+1.182,2.156,.087,.329,5))
}

export default function ledena(m) {
  skin(m,()=>m.plan(m.near?0xd9bca3:0x945a45,plan,-2.87,5.57))
  m.plan(0x88837e,scale(plan,1.006),-2.93,.056)
  m.plan(blue,scale(plan,1.019),5.13,8.64,ocean)
  iceRoof(m)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(i===0)return west(m,w)
    if(i===6||i===11)court(m,w,i===6)
    if(!m.near)return
    const d=Math.abs(m.direct([0,0,1])[0]*m.pos[0]+m.direct([0,0,1])[2]*m.pos[2])*.019
    if(w>4.2){
      flutes(m,0,6.87,d+.039,w-.12,3.28)
      m.box(navy,0,5.14,d+.01,w+.21,.194,.25,'b')
      m.box(0x4a83ae,0,8.58,d+.027,w+.21,.147,.26,'b')
    }
    if(i===14)kiosk(m)
    // Approach from Mitropolita Petra faces this short corner. Direct
    // arrivals towards the projecting entrance on the west elevation.
    if(i===3){
      m.box(navy,0,2.26,.114,4.64,2.45,.318,'b')
      m.box(yellow,0,3.523,.13,4.692,.114,.356,'b')
      m.lit(()=>sign(m,0xe9c467,'ПИОНИР',-.43,2.39,.31,.427,.159))
      m.lit(()=>sign(m,white,'ЛЕДЕНА ДВОРАНА',-.43,1.791,.311,.196))
      m.wall(white,1.362,2.316,.314,.41,.089)
      m.tri(white,[1.551,2.071,.321],[1.983,2.316,.321],[1.551,2.561,.321])
    }
    if(i!==2&&i!==9&&i!==10)return
    const n=Math.round(w/5.97)
    range(n,-w/2+w/(2*n),w/2-w/(2*n),(u,j)=>{
      m.box(concrete,u-w/(2*n),2.52,.107,.47,7.69,.48,'bd')
      m.reflect(()=>m.wall(darkGlass(j),u,4.06,.088,w/n-.91,1.5))
      for(const k of [-1,0,1])m.wall(0xa5aeaa,u+k*1.12,4.06,.114,.089,1.55)
      m.box(0x366594,u,3.24,.21,w/n-.69,.18,.58,'b')
    })
  }))
}
const darkGlass=i=>i%4===0?0x658295:0x384d56
