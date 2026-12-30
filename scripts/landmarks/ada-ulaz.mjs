// Kameni grad and the promenade at the eastern dam.
import {pi,range,cos,sin} from './kit.mjs'
import {site,rail} from './hram-kit.mjs'
import {sign} from './lettering.mjs'
const origin=[-3465,2406],iron=0x303b40

// Split faces, irregular edges and a slightly shifted cap on each limestone block.
function stone(m,x,z,w,h,d,lean){
  const n=m.near?8:4
  const ring=(t)=>Array.from({length:n},(_,i)=>{
    const a=i*2*pi/n+pi/4,r=1/Math.max(Math.abs(cos(a)),Math.abs(sin(a)))
    return [x+lean*t+cos(a)*w*r*(.43+.1*m.random()),h*t-.12+(m.random()-.5)*.14,z+sin(a)*d*r*(.45+.1*m.random())]
  })
  let base=ring(0)
  for(const t of m.near?[.27,.78,1]:[1]){
    const top=ring(t)
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      m.tri(m.shade(0xd4d1c8,.136),base[j],base[i],top[i])
      m.tri(m.shade(0xe0dcd3,.115),base[j],top[i],top[j])
      if(t===1)m.tri(0xe3dfd4,top[j],top[i],[x+lean,h-.07,z])
    }
    base=top
  }
}

function pier(m){
  // Surveyed deck 1079498084. Leave an opening where it meets the path.
  const plan=[[-3520,2386],[-3534.3,2387.8],[-3539,2384.3],[-3542,2384.4],[-3545.7,2388.9],
    [-3544.7,2394.2],[-3539.8,2396.9],[-3536.3,2395.5],[-3533.9,2390.8],[-3519.4,2388.8]]
    .map(([x,z])=>[x-origin[0],z-origin[1]])
  m.finish('boards',()=>m.plan(0xad8866,plan,-.31,.17))
  plan.slice(1).forEach(([x,z],i)=>{
    const [u,v]=plan[i],w=Math.hypot(x-u,z-v)
    m.at((x+u)/2,0,(z+v)/2,Math.atan2(z-v,x-u),()=>{
      rail(m,0,.17,0,w,1.15,iron,Math.ceil(w/1.42)+1)
      m.box(0xb8865c,0,1.38,0,w+.05,.105,.16)
      if(m.near)range(4,.27,1.06,y=>m.box(iron,0,y,0,w,.031,.038))
      range(2,-w*.37,w*.37,s=>m.box(iron,s,-1.21,0,.25,2.25,.25))
    })
  })
  m.at(-78.6,0,-14.62,-1.48,()=>{
    m.box(iron,0,1.46,0,5.3,.12,.27)
    for(const s of [-1,1])m.box(iron,s*1.96,.81,0,.095,1.41,.095)
    m.lit(()=>{
      sign(m,0x48a5ff,'CIGANLIJA',0,1.56,.17,.51,.2)
      sign(m,0x48a5ff,'ADA',-.55,2.18,.17,.68,.224)
      for(const s of [-1,1]){
        m.ball(0xe6202f,.98+s*.174,2.77,.16,.24,.241,.11)
        m.rod(0xe6202f,[.98+s*.22,2.74,.16],[.98,2.26,.16],.215,9,.04)
      }
    })
  })
}
export default function ulaz(m){
  const {pose}=site(m,origin)
  for(const [x,z,a,h] of [[-3417,2404,.49,3.42],[-3422,2414,.98,4.32],[-3431,2419,-.45,3.49],
    [-3440,2415,.32,3.89],[-3444,2406,-.93,4.04],[-3437,2397,.55,3.32],[-3426,2397,-.14,4.42]]){
    pose(x,z,a,()=>{
      stone(m,-1.25,0,.92,h,1.1,.21)
      stone(m,1.16,0,1.03,h,.86,-.08)
      m.at(0,h-.19,0,0,()=>stone(m,0,0,4.02,.79,1.35,.11))
      stone(m,-2.6,-1.03,1.1,h*.81,.71,1.82)
      stone(m,1.91,1.93,2.36,.81,.99,.24)
    })
  }
  pose(-3430,2407,.4,()=>{
    stone(m,0,0,1.65,5.63,1.11,-1.16)
    stone(m,1.2,0,1.25,4.33,1.35,-1.88)
    stone(m,-1.1,1,2.94,.78,1.05,.22)
  })
  pose(-3467,2410,-.37,()=>{
    m.drum(0xc3bbae,0,-.2,0,1.64,.67,12)
    m.drum(0xbcc2c3,0,.38,0,.25,26,10,.086)
    for(const [i,c] of [0xb62b35,0x254477,0xfaf5eb].entries()){
      const p=(x,j)=>[x,26.21-1.21*j-.12*x+.19*sin(x*1.3),.51*sin(x*1.94)]
      range(16,0,5.625,x=>{
        const f=[p(x,i),p(x,i+1),p(x+.375,i+1),p(x+.375,i)]
        m.finish('canvas',()=>{m.face(c,...f);m.face(c,...f.reverse())})
      })
    }
  })
  pose(-3476,2402.24,-1.7,()=>{
    m.box(iron,0,.12,0,18,.32,1.04)
    for(const a of [0,pi])m.at(0,0,0,a,()=>sign(m,0xf4f3ed,'BELGRADE',0,.29,.14,1.84,.218))
  })
  pier(m)
}
