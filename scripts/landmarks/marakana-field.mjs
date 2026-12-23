import {sin,cos,tau,pi,lerp} from './kit.mjs'
import {track,lane} from './marakana-rings.mjs'
import {word} from './banovo-kit.mjs'

const white=0xe8e6d6
function stripe(m,col,a,b,c,d,w=.139,h=.12){
  const n=.5*w/Math.hypot(c-a,d-b),x=(d-b)*n,z=(a-c)*n
  m.lit(()=>m.face(col===white?0xb2b89f:0x765044,[a-x,h,b-z],[c-x,h,d-z],[c+x,h,d+z],[a+x,h,b+z]))
}

function arc(m,x,z,r,a,b){
  const count=Math.max(5,Math.round(26*(b-a)/tau))
  let last=[x+r*cos(a),z+r*sin(a)]
  for(let i=1;i<=count;i++){
    const t=lerp(a,b,i/count),next=[x+r*cos(t),z+r*sin(t)]
    stripe(m,white,...last,...next)
    last=next
  }
}

function goal(m,z){
  const depth=Math.sign(z)*2.112
  for(const s of [-1,1]){
    m.box(white,s*3.66,1.311,z,.14,2.49,.14,'d')
    if(!m.near)continue
    m.rod(white,[s*3.66,2.527,z],[s*3.66,.114,z+depth],.039,4)
    m.rod(white,[s*3.66,.114,z],[s*3.66,.114,z+depth],.039,4)
  }
  m.box(white,0,2.566,z,7.445,.14,.14)
  if(!m.near)return
  for(let i=-9;i<=9;i++)m.rod(0xc5c6c0,[i*.405,2.542,z],[i*.405,.16,z+depth],.018,3)
  for(let i=1;i<6;i++){
    const y=lerp(2.555,.16,i/6),v=z+depth*i/6
    m.rod(0xc9cac1,[-3.66,y,v],[3.66,y,v],.016,3)
  }
}

export function playingField(m){
  // Both outlines of the athletics track and the measured football rectangle
  // are projected together, preserving the offset on the tunnel side.
  m.lit(()=>{
    m.plan(0x672f2a,track,-.069,.017)
    m.plan(0x803838,lane,.014,.038)
  })
  const count=m.near?14:8,w=69.32,l=104.714
  for(let j=0;j<count;j++){
    const z=lerp(-l*.5,l*.5,j/count),depth=l/count
    // Low-intensity light baked into the stripes approximates the diffuse
    // contribution of all four lamp arrays without four per-pixel lights.
    m.lit(()=>m.face(j%2?0x375a29:0x406931,[-w/2,.077,z+depth],[w/2,.077,z+depth],[w/2,.077,z],[-w/2,.077,z]))
  }
  for(const s of [-1,1]){
    const z=l*.5*s
    stripe(m,white,s*w/2,-l/2,s*w/2,l/2)
    stripe(m,white,-w/2,z,w/2,z)
    for(const [width,d]of [[40.32,16.5],[18.32,5.5]]){
      const y=z-d*s
      for(const side of [-1,1])stripe(m,white,side*width/2,z,side*width/2,y)
      stripe(m,white,-width/2,y,width/2,y)
    }
    goal(m,z)
    if(m.near){
      const t=-s*pi/2
      arc(m,0,z-11*s,9.15,t-.925,t+.925)
      m.drum(white,0,.119,z-11*s,.165,.033,6)
      // Two red half-barrel player tunnels on the southern bend.
      m.at(-21.6+s*4.227,0,64.774,0,()=>{
        const pt=(i,z)=>[3.824*cos(pi*i/8),.31+2.537*sin(pi*i/8),z]
        for(let j=0;j<8;j++)m.face(0xb71f32,pt(j,-4.2),pt(j+1,-4.2),pt(j+1,4.2),pt(j,4.2))
        m.archFill(0x382b2a,0,.3,4.216,3.75,2.515,9,.4)
      })
    }
  }
  stripe(m,white,-w/2,0,w/2,0)
  arc(m,0,0,9.15,0,tau)
  if(!m.near)return
  m.drum(white,0,.119,0,.213,.032,8)
  for(const s of [-1,1]){
    const y=58.831*s
    const flat={face:(col,...pts)=>m.face(col,...pts.map(([u,v])=>[u*s,.104,y-v*s]))}
    m.lit(()=>word(flat,0xa6a397,s===1?'ЦРВЕНА':'ЗВЕЗДА',2.216,-6.219,0,4.622,.191,1.202))
  }
  // Fine lane lines follow the surveyed straights and bend radii.
  for(let i=0;i<5;i++){
    const r=38.751+1.672*i
    for(const side of [-1,1]){
      stripe(m,0xc18573,side*r,-43.34,side*r,43.34,.089,.061)
      const a=side>0?0:pi
      for(let j=0;j<13;j++){
        const k=a+j*pi/13,u=a+(j+1)*pi/13
        stripe(m,0xc18573,r*cos(k),side*43.34+r*sin(k),r*cos(u),side*43.34+r*sin(u),.092,.061)
      }
    }
  }
}
