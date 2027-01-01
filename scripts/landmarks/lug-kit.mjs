// Street details common to the two hillside settlements.
import {range,pi,between} from './kit.mjs'
import {plot} from './east-plots.mjs'
import {edge,level,skin} from './istok-kit.mjs'
import {site} from './zemun-kit.mjs'
import {roof,shop} from './zemun-centre-kit.mjs'
import {ribbon,condenser} from './ustanicka-kit.mjs'
import {rail} from './hram-kit.mjs'

const iron=0x474747,render=0xe7dbc6
// Front wall index follows the tile ring. Keep a level eave and step
// each shop, garage and garden entrance independently on the slope.
export function house(m,anchor,id,front,floors,col,store='',bare=false){
  const {plan,low,high}=plot(anchor,id)
  const pitch=3.12,top=high+floors*pitch+.38+(store ? .53 : 0)
  skin(m,()=>m.plan(col,plan,low-.9,top,0x89614f))
  const lengths=plan.map(([x,z],i)=>{
    const [a,b]=plan[(i+1)%plan.length]
    return Math.hypot(a-x,b-z)
  })
  const longest=lengths.indexOf(Math.max(...lengths))
  edge(m,plan,longest,w=>{
    const [x,z]=plan[longest],[a,b]=plan[(longest+1)%plan.length]
    const d=Math.max(...plan.map(([u,v])=>((v-z)*(a-x)-(u-x)*(b-z))/w))
    roof(m,w,d,top,Math.min(2.85,d*.31),id%2?0xb85a36:0x974932,.76)
  })
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    const face=i===front
    if(w<2)return
    const foot=high+.14
    m.box(0x95897d,0,(low+foot)/2-.36,.04,w,foot-low+.72,.11,'bd')
    if(bare&&m.near){
      range(Math.floor((top-foot)/.236),foot+.14,top-.16,y=>m.wall(0xc28968,0,y,.017,w,.022))
      range(3,-w/2+.13,w/2-.13,x=>m.box(0xb3a79a,x,(foot+top)/2,.035,.26,top-foot,.1,'bd'))
    }
    const n=Math.max(1,Math.floor(w/3.22)),dx=w/n
    for(let j=0;j<floors;j++){
      const y=top-j*pitch-3.16
      if(bare||j)m.box(bare?0xb5a795:0xd1c4b3,0,y,.051,w+.06,.2,.15,'bd')
      if(face&&store&&j===floors-1){
        const t=Math.max(level(m,anchor,-w/2),level(m,anchor,w/2))+.08
        m.at(0,t,0,0,()=>shop(m,0,w-.18,store,id%2?0x8b342c:0x395361,y+3.07-t))
        continue
      }
      range(n,(dx-w)/2,(w-dx)/2,(x,k)=>{
        if(face&&j===floors-1&&k===0){
          const g=level(m,anchor,x)+.05
          m.box(iron,x,g+1.23,.07,dx*.83,2.5,.19,'bd')
          if(m.near)range(12,g+.16,g+2.34,h=>m.wall(0x998b79,x,h,.18,dx*.79,.17))
          return
        }
        const balcony=face&&j<floors-1&&k>0
        ribbon(m,x,y+(balcony?1.32:1.63),Math.min(dx*.65,1.96),balcony?2.26:1.49,2)
        if(m.near&&face&&j===0&&k===0)condenser(m,x+.37,y+.56)
      })
      if(face&&n>1&&j<floors-1){
        const x=dx*.46,b=w-dx-.2
        m.box(0xd9cfc1,x,y+.086,.64,b+.22,.21,1.42)
        rail(m,x,y+.16,1.27,b,1,iron)
        for(const s of [-1,1])m.at(x+s*b/2,y+.16,.68,pi/2,()=>rail(m,0,0,0,1.19,1,iron))
      }
    }
    if(m.near)m.box(iron,w/2-.14,(top+low)/2,.136,.096,top-low,.113,'bd')
  }))
}

// Short sections keep the concrete plinth buried at both ends.
export function fence(m,anchor,a,b,col=iron,h=1.32,solid=.42){
  const {local}=site(m,anchor)
  const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz),n=Math.ceil(w/2.64),d=w/n
  local(...a,Math.atan2(dz,dx),g=>{
    for(let j=0;j<=n;j++){
      const x=d*j,y=g(x)
      m.box(col,x,y+h/2-.13,0,.115,h+.34,.115,'d')
      if(!j)continue
      const u=x-d/2,t=g(u)
      m.box(0xa49988,u,t+solid/2-.32,0,d,solid+.64,.21,'d')
      m.box(col,u,t+h-.06,0,d,.075,.075)
      if(m.near)range(13,x-d+.13,x-.13,k=>m.box(col,k,t+(h+solid)/2,0,.032,h-solid,.033,'td'))
    }
  })
}

export function power(m,anchor,poles){
  const {vertex,pose}=site(m,anchor)
  poles.forEach(([x,z],i)=>{
    pose(x,z,0,()=>{
      m.rod(0x8e887d,[0,-.35,0],[0,8.92,0],.175,8,.105)
      for(const y of [7.16,8.34]){
        m.box(iron,0,y,0,1.55,.103,.108)
        for(const s of [-.65,.65])m.drum(0x39474a,s,y+.13,0,.089,.22,6)
      }
    })
    if(!i||!m.near)return
    for(const h of [7.35,8.53])for(const s of [-.65,.65]){
      const a=vertex(...poles[i-1],h),b=vertex(x,z,h)
      const pt=t=>{
        const p=between(a,b,t)
        p[0]+=s
        p[1]-=t*(1-t)*(h>8?1.86:2.58)
        return p
      }
      for(let k=0;k<6;k++)m.rod(0x302d29,pt(k/6),pt((k+1)/6),.019,4)
    }
  })
}
