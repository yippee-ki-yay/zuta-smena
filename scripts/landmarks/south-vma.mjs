// Crnotravska 17. Only the low wings occupy the full hospital footprint.
// The split slab sits on piers above the projecting central entrance.
import {pi,cos,sin,range} from './kit.mjs'
import {edge,level,paving,doors,steps} from './istok-kit.mjs'
import {sign} from './lettering.mjs'
import {plot,white,frame,glazing} from './south-kit.mjs'
const anchor=[558,5082],angle=-.58017,stone=0xc9c7bf,metal=0x888982

function rounded(w,d,r,n){
  const points=[]
  for(const [a,x,z] of [[0,1,1],[1,-1,1],[2,-1,-1],[3,1,-1]]){
    for(let i=0;i<=n;i++){
      const t=(a+i/n)*pi/2
      points.push([x*(w/2-r)+cos(t)*r,z*(d/2-r)+sin(t)*r])
    }
  }
  return points
}
function ward(m,x,z,w,d,across){
  m.at(x,0,z,0,()=>{
    const n=m.near?6:2
    const shell=rounded(w,d,3.45,n),inside=rounded(w-.91,d-.91,3,n)
    m.plan(0xa5a29c,shell,26.63,28.01)
    // The overhang exposes the underside of each convex ward slab.
    shell.forEach(([u,v],i)=>{
      const [a,b]=shell[(i+1)%shell.length]
      m.tri(0x989e9d,[0,26.63,0],[u,26.63,v],[a,26.63,b])
    })
    m.plan(0x303c48,inside,28,52.75)
    for(let j=0;j<7;j++){
      const y=28+j*3.56
      m.plan(j%2?0xe3e1da:white,shell,y+1.91,y+3.55,metal)
      if(!m.near)continue
      inside.forEach((_,i)=>edge(m,inside,i,width=>{
        if(width<2)return
        glazing(m,width,y+.94,1.87,0,1.82)
        if(across?width>w*.55:width>d*.6)
          range(Math.round(width/8.4),3.28-width/2,width/2-3.28,u=>m.wall(stone,u,y+.97,.083,.18,1.91))
      }))
    }
    m.plan(white,shell,52.81,53.23,0x818482)
  })
}
function tower(m){
  // Two rounded ends separated by a deep vertical slot. The cross wings
  // terminate behind them, so the open space reads from both approaches.
  for(const s of [-1,1]){
    ward(m,s*14.9,43.6,24.8,60.8,false)
    ward(m,s*32.2,-4.5,51.56,33.44,true)
    m.box(stone,s*14.9,21.21,22.6,4.76,11.7,7.66)
    m.box(stone,s*17.24,21.3,60.78,6.06,12.11,8.33)
    m.box(stone,s*49.21,20.66,-3.32,4.64,14.61,8.02)
    m.box(0x626762,s*14.9,56.04,-.45,27.64,6.18,24.84)
    for(const t of [-1,1]){
      m.box(0x747877,s*14.9+t*6.88,59.4,-.37,9.74,1.67,19.24)
      if(m.near)range(9,-8,8,z=>m.box(0x4c5154,s*14.9+t*6.88,60.27,z,9.46,.14,.36))
    }
    // The pale continuous fins wrap over the underside at each ward end.
    for(const t of [-1,1]){
      m.box(stone,s*14.9+t*2.38,40.3,73.76,.36,25.53,.41)
      m.box(metal,s*14.9+t*2.38,26.65,44,.38,.21,59.8)
    }
    if(m.near){
      range(13,-12.67,12.67,x=>m.box(0x494e52,s*14.9+x,56.1,12.06,.24,5.87,.31))
      for(const dx of [-1,1])m.box(white,s*17.24+dx*2.65,21.59,65.08,.45,10.89,.52)
    }
  }
  m.box(0x575f66,0,40.08,6.28,15.8,25.76,38.17)
  for(let i=0;i<7;i++)m.box(stone,0,30.72+i*3.56,25.51,6.2,1.44,.73)
}
function forecourt(m){
  m.at(-1,0,66.93,0,()=>{
    const floor=2.53
    m.dressed(()=>m.box(0x7c807d,0,3.54,.22,27.97,6.23,.58),9)
    doors(m,0,floor,.53,11.92,8,frame,3.42)
    m.box(white,0,7.24,2.41,31.28,1.3,5.42)
    m.box(frame,0,8.16,1.92,30.23,.6,4.65)
    m.box(stone,0,8.88,2.18,31.51,1.08,4.97)
    steps(m,anchor,20.8,floor,8.32,4.47)
    m.finish('slabs',()=>paving(m,anchor,0,21.6,16.9,26.85,0xaca8a1))
    for(const s of [-1,1]){
      range(4,12.3,31.1,z=>{
        const x=7.23*s,y=level(m,anchor,x,z)
        m.box(0xbab8ad,x,y+.39,z,1.86,.94,2.84)
        m.box(white,x,y+.83,z,1.98,.19,2.97)
        m.finish('foliage',()=>m.box(0x64813e,x,y+1.03,z,1.76,.38,2.74))
        if(m.near)m.finish('flowers',()=>range(6,-1.13,1.13,t=>
          m.ball(t>0?0xe1a129:0xc64730,x,y+1.31,z+t,.64,.21,.29,6,4)))
      })
    }
    for(const s of [-1,1]){
      m.box(0x858687,s*7.88,4.32,3.65,1.29,5.38,1.32)
      m.box(0xb7b3a8,s*15.41,1.92,7.92,9.75,2.08,3.79)
      if(m.near)range(5,11.77,19.18,u=>m.finish('foliage',()=>
        m.ball(m.shade(0x5a7035,.16),s*u,3.49,8.09,1.18,1.46,1.4,9,5)))
    }
    if(m.near){
      sign(m,0xc2a04c,'ВОЈНОМЕДИЦИНСКА АКАДЕМИЈА',0,6.92,5.146,.503,.146)
      m.lit(()=>range(6,-9.55,9.55,x=>m.box(0xfff3d7,x,6.53,2.84,.324,.08,1.16)))
    }
  })
}
export default function vma(m){
  const {plan,low}=plot(anchor,270242952)
  m.plan(0xa5a6a0,plan,low-1.56,15.72,0x7b9190)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    for(let j=0;j<3;j++){
      const y=5.31+3.57*j
      glazing(m,w-.08,y,2.33)
      m.box(white,0,y+1.76,.18,w+.53,1.34,.53,'bd')
    }
    m.box(stone,0,15.48,.34,w+.87,.77,.74)
    if(i===4||i===6){
      const drives=i===4?[[-3.43,6.4]]:[[w/2-26.9,4.4],[w/2-56.25,4.4]]
      for(const [x,width] of drives){
        const y=level(m,anchor,x)+.02
        m.box(frame,x,y+1.83,.19,width+.41,3.84,.47)
        m.box(stone,x,y+3.94,.55,width+.84,.36,1.22)
        if(m.near)range(15,y+.15,y+3.42,t=>m.wall(0x585d5e,x,t,.44,width,.188))
      }
      return
    }
    if(i===10||w<7)return
    const n=Math.floor(w/6.8)
    range(n,(w/n-w)/2,(w-w/n)/2,x=>{
      m.box(stone,x,1.31,.067,.57,5.71,.22,'bd')
      m.wall(frame,x,3.12,.046,w/n-.63,1.41)
    })
  }))
  m.at(0,0,0,angle,()=>{
    // Taller mechanical galleries cap the ends of the low wings.
    for(const [x,w] of [[-69,61],[110,77]]){
      m.box(stone,x,19.21,.36,w,7.32,64.28)
      m.box(white,x,22.94,.36,w+.68,.42,64.76)
      for(const a of [0,pi,pi/2,-pi/2])m.at(x,0,.36,a,()=>{
        const end=Math.abs(a)===pi/2
        m.at(0,0,end?w/2:32.14,0,()=>{
          const width=end?64.28:w,n=Math.round(width/6.98),pitch=width/n
          range(n,(pitch-width)/2,(width-pitch)/2,(u,k)=>{
            m.box(white,u-pitch*.48,19.43,.16,.39,7.55,.44)
            if(k===0||k===n-1){
              m.box(frame,u,19.24,.079,pitch-.87,5.92,.17)
              if(m.near)range(6,u-pitch*.36,u+pitch*.36,v=>m.box(metal,v,19.24,.22,.16,5.98,.21))
            }else{
              for(const j of [-1,0,1]){
                m.wall(frame,u+j*1.68,19.68,.056,1.2,1.5)
                m.box(0x9e9f99,u+j*1.68,16.95,.08,1.13,1.78,.19)
              }
            }
          })
        })
      })
    }
    m.box(0x707c7d,-1,17.4,38.3,34,3.72,43.3)
    m.box(white,-1,18.91,38.3,35.2,1.44,44.08)
    tower(m)
    forecourt(m)
  })
}
