// The control tower of 2021, 75 m high, beside the centre of SMATSA. A square
// shaft carries seven white bands with recessed louvres between them.
import {range,pi} from './kit.mjs'
import {level,ribbon,WHITE} from './airport-kit.mjs'
export const site=[-13562,-1063]
/** A square of half-width a with cut corners. */
const octo=(a,c)=>[[a,-a+c],[a,a-c],[a-c,a],[-a+c,a],[-a,a-c],[-a,-a+c],[-a+c,-a],[a-c,-a]]
export default function toranj(m){
  const g=level(m,site)
  const loft=(col,a,b,y0,y1,ca=1,cb=ca)=>{
    const p=octo(a,ca),q=octo(b,cb)
    p.forEach((s,i)=>{const t=p[(i+1)%8],u=q[i],v=q[(i+1)%8];m.face(col,[t[0],g+y0,t[1]],[s[0],g+y0,s[1]],[u[0],g+y1,u[1]],[v[0],g+y1,v[1]])})
  }
  const cap=(col,a,c,y,up)=>{const p=octo(a,c);for(let i=1;i<7;i++){const t=[p[0],p[i],p[i+1]].map(q=>[q[0],g+y,q[1]]);m.tri(col,...(up?[t[0],t[2],t[1]]:t))}}
  const sides=fn=>{for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>fn(i))}
  m.at(0,0,0,.84,()=>{
    m.box(0xb9bab6,0,g+3.4,0,17.4,8.2,16.4)
    sides(()=>{for(const y of [2,5.2])ribbon(m,0x3b5060,0,g+y,8.75,15,1.7,10)})
    m.box(WHITE,0,g+7.6,0,18,.5,17)
    // The shaft, in pale ribbed metal with white corners.
    const a=4.7
    m.box(0xd3d3c9,0,g+26,0,2*a,52,2*a,'dt')
    sides(i=>{
      for(const s of [-1,1])m.box(WHITE,s*(a-.35),g+27,a+.05,.8,40,.2,'bdt')
      if(!m.near)return m.wall(0x8f999c,0,g+27,a+.06,2.8,39)
      range(9,10,44,y=>{
        m.box(0x7f8a8f,0,g+y,a+.05,2.9,3.3,.1,'b')
        for(let k=0;k<7;k++)m.wall(0xb9c0bf,0,g+y-1.4+k*.46,a+.11,2.9,.2)
      })
      for(let k=0;k<14;k++)m.wall(0xc3c4ba,(k%2?1:-1)*(1.75+Math.floor(k/2)*.32),g+27,a+.03,.07,40)
    })
    // An outside gallery below the crown.
    loft(0xc7c9c6,a,6.6,38.4,40.2,.2,1.2);loft(WHITE,6.6,6.7,40.2,41,1.2);cap(0xa5a9aa,6.6,1.2,40.4,true)
    if(m.near)sides(()=>{for(const y of [41.6,42.1])m.box(0xc9cecf,0,g+y,6.55,11,.07,.07);range(9,-5.4,5.4,x=>m.box(0xc9cecf,x,g+41.5,6.55,.07,1.2,.07))})
    // Brackets that carry the lowest band.
    sides(()=>{for(const s of [-1,1])m.rod(0xe4e6e5,[s*4.4,g+43,4.6],[s*6.2,g+47.4,6.4],.26,m.near?6:4)})
    loft(0xb5b9b9,a,6.3,45.8,47.4,.2,1.3)
    // Bands widen upward and step back over the louvres.
    const n=6,p=3.75
    for(let i=0;i<=n;i++){
      const y=47.4+i*p,o=i%2*.22,b=i===n?1.25:1.75
      loft(WHITE,6.35+o,6.95+o,y,y+b,1.3);cap(0xe3e5e4,6.95+o,1.3,y+b,true);cap(0xc5c8c8,6.35+o,1.3,y,false)
      if(i===n)break
      loft(i%2?0xc9cac3:0x9fa6a5,6.25,6.25,y+b,y+p,1.2)
      if(m.near)sides(()=>{
        const w=i%2?5:9.6,h=p-b-.3
        m.box(0x737d82,0,g+y+b+h/2+.12,6.28,w,h,.08,'b')
        for(let k=0;k<5;k++)m.box(0xc3c8c6,0,g+y+b+.24+k*h/5,6.35,w,.13,.1,'b')
        if(!(i%2))m.reflect(()=>m.wall(0x55808f,0,g+y+b+h/2+.12,6.42,2.2,h))
      })
    }
    const top=47.4+n*p+1.25
    cap(0x8f9496,6.8,1.3,top+.02,true)
    if(m.near)sides(()=>{for(const y of [.55,1.05])m.box(0xc9cecf,0,g+top+y,6.7,10.8,.06,.06);range(9,-5.4,5.4,x=>m.box(0xc9cecf,x,g+top+.55,6.7,.06,1.1,.06))})
    // The cabin leans out under a tall white collar.
    const cab=()=>m.lathe(0x3d8796,0,g+top,0,[[4.9,0],[5.75,2.9]],12,pi/12,false)
    m.near?m.reflect(cab):cab()
    if(m.near)m.radial(12,0,0,()=>m.rod(WHITE,[0,g+top,4.93],[0,g+top+2.9,5.8],.08,4),pi/12)
    const roof=75.1-top
    m.lathe(0xe9ebea,0,g+top,0,[[5.75,2.8],[6.35,3.1],[6.75,roof-.7],[6.1,roof],[0,roof-.35]],12,pi/12,false)
    // A lattice mast on one corner of the collar.
    for(const [x,z] of [[-.4,-.4],[.4,-.4],[0,.4]])m.rod(0xc9cecf,[3.9+x,g+71.5,-3.9+z],[3.9+x*.6,g+78,-3.9+z*.6],.07,4)
    if(m.near)for(let y=72;y<78;y+=.8)m.box(0xc9cecf,3.9,g+y,-3.9,.75,.06,.75)
    m.ball(0xc03a2d,3.9,g+78.2,-3.9,.2)
  })
}
