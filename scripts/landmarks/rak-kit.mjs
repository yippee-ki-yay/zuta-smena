import {tilePlots} from './tile-plots.mjs'
import {range} from './kit.mjs'
import {edge,level} from './istok-kit.mjs'
import {ribbon,condenser} from './ustanicka-kit.mjs'

export const plot=tilePlots([[-6,14],[-4,14],[-4,13],[-3,14],[-3,13],[-3,12],[-1,12],[-1,13]])
export const white=0xeeeae0,steel=0x474946,stone=0xaaa598
export function sill(m,anchor,w,z=0){
  return Math.max(level(m,anchor,-w/2,z),level(m,anchor,w/2,z))+.07
}
export function block(m,anchor,id,top,body,cap=0x787573){
  const {plan,holes,low}=plot(anchor,id)
  m.plan(body,plan,low-1.14,top,cap,holes)
  return plan
}
// The side elevations are less visible than the street-facing bays.
// Carry their lintels around the corner, skipping windows below grade.
export function offices(m,anchor,plan,top,floors,omit=[],pitch=3.24){
  plan.forEach((_,i)=>{
    if(omit.includes(i))return
    edge(m,plan,i,w=>{
      if(w<2.1)return
      const n=Math.max(1,Math.floor(w/3.24)),dx=w/n
      m.box(steel,0,top,.08,w+.17,.156,.19,'bd')
      range(n,(dx-w)/2,(w-dx)/2,(x,k)=>{
        for(let j=0;j<floors;j++){
          const y=top-1.77-j*pitch
          if(y<level(m,anchor,x)+1.36)continue
          ribbon(m,x,y,Math.min(2.13,dx*.64),1.65,2,white)
          if(m.near&&(k+3*j)%7===2)condenser(m,x+.47,y-1.22)
        }
      })
    })
  })
}

export function hedge(m,x,y,z,w){
  m.finish('foliage',()=>range(Math.ceil(w/.77),x-w/2,x+w/2,u=>
    m.ball(m.shade(0x567036,.19),u,y+.36,z,.65,.53,.63,7,4)))
}
