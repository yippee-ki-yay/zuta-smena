// Trapezoidal reflecting basin and the two surveyed rows of national flags.
import {rad,tau,range,cos,sin} from './kit.mjs'
import {ground,tricolor} from './novi-kit.mjs'
const plan=[[-13.1,29.1],[13,29.5],[8.9,-33.4],[-8.7,-33.3]]
const h=v=>.536-.01*v
const pt=(p,offset,y=0)=>[p[0]-Math.sign(p[0])*offset,h(p[1])+y,p[1]-Math.sign(p[1])*offset]
export default function basin(m){
  const yaw=31.48*rad,grade=ground(-2652.7,-994.65,yaw)
  m.at(0,0,0,yaw,()=>{
    plan.forEach((a,i)=>{
      const b=plan[(i+1)%4],fill=(s,t,v,w,c)=>m.face(c,pt(a,s,v),pt(b,s,v),pt(b,t,w),pt(a,t,w))
      fill(.114,.114,-1.524,-.216,0xd4cfc4)
      fill(.114,-.061,-.216,-.186,0xa79d93)
      fill(-.061,-.061,-.186,0,0xe8e2d9)
      fill(-.061,.731,0,0,0xf2ede6)
      fill(.731,.731,0,-.521,0x749596)
      if(m.near){
        const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.83)
        for(let j=1;j<n;j++){
          const mid=(s,d)=>pt(a,s,.018).map((v,k)=>v+(j+d)/n*(pt(b,s,.018)[k]-v))
          m.face(0x9a9691,mid(0,-.008),mid(0,.008),mid(.74,.008),mid(.74,-.008))
        }
      }
    })
    m.reflect(()=>m.face(0x45818d,...plan.map(p=>pt(p,.711,-.146))))
    if(m.near)m.reflect(()=>{
      // Broken parallel glints across the wind-rippled surface.
      for(let i=0;i<417;i++){
        const z=-32+60*m.random(),x=(m.random()-.5)*(14.85+(z+32)*.13)
        const a=.075+.417*m.random(),y=h(z)-.129
        m.tri(m.shade(0x658d9b,.121),[x-a,y,z],[x+a,y,z+.034],[x+.243,y,z-.031])
      }
    })
    for(const z of [-18.73,12.91]){
      const y=h(z)-.136
      m.drum(0xafb8b2,0,y,z,.217,.17,9)
      if(!m.near)continue
      m.drum(0x879696,0,y+.166,z,.096,.33,8)
      for(let i=0;i<8;i++){
        const u=5.218*sin(tau*i/8),v=z+5.218*cos(tau*i/8)
        m.drum(0xa0a797,u,h(v)-.142,v,.416,.089,10)
        m.drum(0x818e91,u,h(v)-.086,v,.087,.16,8)
      }
    }
    for(const [n,x1,x2,z1,z2] of [[15,-55.56,-57.47,-34.49,31.05],[14,55.97,55.19,-32.84,27.94]]){
      range(n,z1,z2,(z,i)=>{
        const x=x1+(x2-x1)*i/(n-1)
        tricolor(m,x,grade(x,z)-.108,z,9.66,.949)
      })
    }
  })
}
