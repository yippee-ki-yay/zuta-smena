// The two offset pavilions of Dom zdravlja Rakovica, Kraljice Jelene 22.
import {range,pi} from './kit.mjs'
import {edge,doors,level,paving,plate} from './istok-kit.mjs'
import {ribbon,condenser} from './ustanicka-kit.mjs'
import {sign} from './lettering.mjs'
import {bench} from './fort-common.mjs'
import {block,white,steel,offices} from './rak-kit.mjs'

const anchor=[-1480,7183],roof=0x504d4a
function entrance(m){
  const y=2.36,d=10.2,foot=level(m,anchor,0,d)+.08
  doors(m,0,y,.04,4.25,4,0x9e9a92,2.76)
  m.box(white,0,y+2.91,1.83,6.72,.29,4.12)
  m.box(white,0,y+3.58,3.58,6.7,1.04,.35)
  if(m.near){
    sign(m,0xad3228,'ДОМ ЗДРАВЉА РАКОВИЦА',0,y+3.36,3.79,.37,.164,0,.86)
    plate(m,'22',-3,y+2.12,3.77)
    m.lit(()=>m.box(0xfff1d4,0,y+2.738,2.17,1.71,.067,.43))
  }
  paving(m,anchor,0,d/2,10.4,d+.5)
  m.box(0xaba69e,0,y-1.21,1.81,6.43,2.42,3.67,'bd')
  const top=(x,z)=>[x,y+(foot-y)*(z-3.6)/(d-3.6),z]
  m.finish('slabs',()=>m.face(0xb9b4a9,top(-1.63,d),top(1.63,d),top(1.63,3.6),top(-1.63,3.6)))
  for(const s of [-1,1]){
    m.box(0xc5beb2,3*s,y+1.39,3.51,.37,2.83,.42)
    const point=(z,h)=>{const p=top(s*1.58,z);p[1]+=h;return p}
    m.face(0x999589,point(d,0),point(3.6,0),point(3.6,-1.81),point(d,-1.81))
    m.face(0x999589,point(d,-1.81),point(3.6,-1.81),point(3.6,0),point(d,0))
    for(const h of [.18,.54,.94])m.rod(0xbfc2c2,point(3.6,h),point(d,h),.042,7)
    range(5,3.62,d,z=>m.rod(steel,point(z,-.09),point(z,.94),.045,6))
    if(m.near){
      bench(m,4.17*s,level(m,anchor,4.17*s,5.3)+.08,5.3,s*pi/2,2.55)
      const x=s*2.42
      m.drum(white,x,foot+.36,d,.37,.83,10,.53)
      m.ball(0x577832,x,foot+1.07,d,.55,.84,.53,9,5)
    }
  }
}

export default function zdravlje(m){
  const plan=block(m,anchor,392169933,11.68,0xead89d,roof)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.finish('sheet',()=>m.box(roof,0,10.05,.17,w+.39,3.31,.4,'bd'))
    m.box(0x383838,0,11.74,.31,w+.64,.27,.66)
    m.box(0xa29b8d,0,.17,.046,w,3.23,.124,'bd')
    if(w<3.1)return
    const n=Math.max(1,Math.round(w/3.27)),pitch=w/n
    range(n,(pitch-w)/2,(w-pitch)/2,(x,k)=>{
      if(i!==0||Math.abs(x+5.45)>3.64)ribbon(m,x,3.97,1.57,1.77,2,white)
      ribbon(m,x,7.13,1.61,1.81,2,white)
      m.at(x,0,.37,0,()=>ribbon(m,0,9.96,1.43,1.53,2,0x736d62))
      if(m.near&&k%4===1)m.at(x,0,.38,0,()=>condenser(m,.93,9.05))
      if(level(m,anchor,x)<.06)ribbon(m,x,.95,1.34,.82,2)
    })
    if(i===0)m.at(-5.45,0,0,0,()=>entrance(m))
  }))
  for(const [id,h,n,c] of [[404868961,16.76,2,0xd7c6ac],[404799951,24.38,4,0xc7b8a6]]){
    const other=block(m,anchor,id,h,c)
    offices(m,anchor,other,h,n)
  }
}
