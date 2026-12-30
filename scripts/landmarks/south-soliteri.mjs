// The five concrete towers between Paunova and Bahtijara Vagabzade.
import {pi,range} from './kit.mjs'
import {edge,doors,level} from './istok-kit.mjs'
import {plot,white,frame} from './south-kit.mjs'
import {condenser} from './ustanicka-kit.mjs'

const anchor=[1135,5622],concrete=0xada497,shadow=0x554e48
const blocks=[[308016274,27],[308016275,23],[308016276,24],[308016277,25],[308016278,21]]
const panels=[0xab9d94,0x995646,0x948983,0x705a52,0xb0a697]
function front(m,w,base,n,pitch){
  const top=base+n*pitch
  m.box(0x857971,0,(base+top)/2,.31,13.33,top-base,.71,'bd')
  // Projecting concrete flanks, with sloping returns on the upper levels.
  for(const s of [-1,1]){
    const u=s*(w/2-1.52)
    m.box(concrete,u,(base+top)/2-5.96,.29,3.06,top-base-11.84,.63,'bd')
    m.box(0x918679,s*7.42,(base+top)/2,.44,.64,top-base,.95,'bd')
    if(m.near)range(n-4,base,top-14,y=>m.wall(0x8e847a,u,y,.62,3.03,.054))
  }
  for(let i=0;i<n;i++){
    const y=base+(i+.52)*pitch
    if(!m.near){
      m.wall(i>=n-7?frame:0x535052,0,y,.72,12.66,1.53)
      continue
    }
    const crown=i>=n-7
    for(let k=0;k<5;k++){
      const x=(k-2)*2.53,c=crown?0x463f3b:panels[Math.floor(m.random()*panels.length)]
      m.wall(c,x,y-.12,.71,2.43,2.88)
      const blind=m.random()<.19
      const pane=()=>m.wall(m.shade(blind?0xb7af9f:0x51595e,.22),x,y+.47,.744,2.08,1.44)
      if(blind)pane()
      else m.reflect(pane)
      m.wall(white,x-.18,y+.47,.77,.071,1.44)
      m.wall(white,x,y-.29,.78,2.16,.079)
      if((i*7+k*11)%23===1)m.at(x,0,.75,0,()=>condenser(m,0,y-.85))
    }
    if(crown)m.box(0xb6afa4,0,y-1.17,.91,12.97,.19,.69,'bd')
  }
  // Square attic panels with round openings over the dark top bays.
  for(const side of [-1,1])m.box(shadow,side*6.71,top-7.42,1.08,.33,23.12,1.06)
  range(5,-5.08,5.08,u=>{
    for(const y of [top+.82,top+2.65]){
      m.box(0x746e66,u,y,.55,2.35,1.69,.85,'bd')
      m.rod(white,[u,y,.99],[u,y,1.119],.67,m.near?12:6,.67,true)
      m.rod(0x343639,[u,y,1.121],[u,y,1.16],.499,m.near?12:6,.499,true)
    }
  })
  const floor=level(m,anchor,0,1.64)+.22
  doors(m,0,floor,.8,4.02,4,frame)
  m.box(0x786c61,0,floor+3.14,1.39,6.84,.24,3.46)
}
function tower(m,id,n){
  const {plan,high,low}=plot(anchor,id)
  const depth=Math.hypot(plan[1][0]-plan[0][0],plan[1][1]-plan[0][1])
  const pitch=2.94,base=high+3.18,top=base+n*pitch
  edge(m,plan,1,w=>m.at(0,0,-depth/2,0,()=>{
    m.box(concrete,0,(top+low-13.11)/2,0,w,top-low-10.91,depth)
    const shoulder=top-12.01
    // Narrow the outer floor plates as the shoulders meet the roof.
    for(let j=0;j<4;j++)m.box(concrete,0,shoulder+1.51+j*3,0,w-2.23*(j+1),3.04,depth)
    m.box(0x69645f,0,top+.06,0,w-8.7,.34,depth+.23)
    m.box(0x8c8479,0,top+1.77,0,13.66,3.64,depth+.21)
    m.box(0x68635e,0,top+3.61,0,14.09,.24,depth+.64)
    m.rod(frame,[2,top+3,0],[2,top+6.5,0],.085,5)
    for(const s of [-1,1]){
      m.at(0,0,s*depth/2,s===1?0:pi,()=>front(m,w,base,n,pitch))
      m.at(s*w/2,0,0,-s*pi/2,()=>{
        for(const t of [-1,1]){
          m.box(0xb8b1a4,t*depth*.361,(low+shoulder)/2,.11,depth*.268,shoulder-low,.33,'bd')
          m.box(0x8e8378,t*depth*.212,(low+shoulder)/2,.03,.37,shoulder-low,.22,'bd')
        }
        for(let i=0;i<n-4;i++){
          const y=base+i*pitch+1.72
          m.wall(0x736a60,0,y-.96,.045,depth-.12,.073)
          for(const t of [-1,1]){
            const x=t*depth*.118
            m.wall(0x504d4a,x,y,.06,2.92,1.71)
            if(m.near){
              m.reflect(()=>m.wall(0x465467,x,y,.085,2.68,1.57))
              m.wall(white,x,y,.091,.09,1.58)
            }
          }
        }
      })
    }
  }))
}
export default function soliteri(m){
  for(const [id,n] of blocks)tower(m,id,n)
}
