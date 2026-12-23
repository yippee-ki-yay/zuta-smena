import {panels,mast} from './towers.mjs'
import {range,tint} from './kit.mjs'
const plan=[[-31.32,-21.03],[-25.44,-16.18],[-18.64,7.80],[11.72,33.59],[30.83,20.52],[7.40,-40.30],[-3.03,-36.98],[-19.53,-24.03],[-24.54,-28.59]]
const tower=[[-25.44,-16.18],[-18.64,7.80],[-.99,22.64],[12.46,12.95],[3.86,-9.65],[-13.34,-23.95]]
const bronze=0x655c58, shadow=0x282525, glass=0x554e50
export default function beogradjanka(m){
  m.reflect(()=>m.plan(0x655f5b,plan,-4,23.791,0x5a5657))
  panels(m,plan,(w)=>{
    const n=Math.ceil(w/1.719)
    for(let j=0;j<6;j++){
      const y=2.001+3.953*j
      m.reflect(()=>m.wall(m.shade(0x8f8880,.085),0,y,.091,w,3.626))
      m.box(bronze,0,y+1.894,.113,w,.291,.286,'b')
    }
    range(n+1,-w*.5,w*.5,x=>m.wall(0xbfa86b,x,12.043,.286,.095,23.893))
    if(!m.near||w<11.08)return
    m.box(0x444342,0,4.013,1.168,w,.364,2.442)
    for(let j=0;j<n;j++){
      const x=-w*.5+w/n*(j+.5)
      m.reflect(()=>m.wall(m.shade(0x394048,.193),x,1.897,.316,w/n-.109,3.735))
    }
    m.box(0x262625,0,4.573,.361,w,.633,.646,'b')
  })
  m.reflect(()=>m.plan(glass,tower,-4,100.966,0x464247))
  const step=96.781/22
  panels(m,tower,(w)=>{
    m.reflect(()=>m.wall(glass,0,47.361,.437,w,107.154))
    const n=Math.round(w/1.592)
    const pitch=w/n
    for(let j=0;j<22;j++){
      const y=4.123+step*(j+.5)
      const dark=j===5||j===21
      const col=dark?0x302e2f:glass
      for(let k=0;k<(m.near?n:1);k++){
        const width=m.near?pitch:w
        const x=(k+.5)*width-w/2
        m.reflect(()=>m.wall(m.shade(col,.123),x,y,.479,width-.031,step-.258))
        if(!m.near)continue
        m.wall(tint(col,.77),x,y-.628,.521,width,.131)
        m.wall(bronze,x,y-1.168,.532,width,.123)
        const edge=y+1.635
        m.face(0x332e2d,[x-width*.5,edge,.51],[x,edge+.118,.51],[x,edge+.116,.817],[x-width*.5,edge,.761])
        m.face(0x332e2d,[x,edge+.121,.51],[x+width*.5,edge,.51],[x+width*.5,edge,.761],[x,edge+.118,.817])
        for(const s of [-1,1]){
          const X=x+s*width*.5
          m.face(0x827776,[x,edge+.115,.816],[X,edge,.754],[X,y+2.1,.754],[x,y+2.099,.816])
          m.face(0x827776,[X,edge,.754],[x,edge+.115,.816],[x,y+2.099,.816],[X,y+2.1,.754])
        }
      }
      if(!m.near)m.wall(0x7d7371,0,y+1.964,.568,w,.479)
    }
    range(n+1,-w/2,w/2,x=>m.box(bronze,x,50.417,.622,.086,101.01,.344,'btd'))
    m.box(shadow,0,4.192,1.726,w,.453,3.138,'b')
    m.box(0x776f68,0,100.957,.282,w,.244,1.215,'b')
  })
  mast(m,-7.093,100.718,-3.108,11.437)
  mast(m,-13.301,100.831,-9.951,7.763)
  m.box(0x665f5c,-6.731,101.804,-2.622,8.613,1.755,12.486)
}
