// Street front of Novo groblje in Ruzveltova. Sources are listed in groblje.md.
import {pi,tau,sin,cos,lerp,round} from './kit.mjs'
import {edge,word} from './banovo-kit.mjs'
import {cupola} from './ornament.mjs'
import {cross,litWindow} from './church.mjs'
import {ground} from './ground.mjs'

const X=1995,Z=20
const at=(x,z)=>[x-X,z-Z]
const level=(x,z)=>ground(x,z)-ground(X,Z)
const brick=0xffe3b2,pale=0xe6d6b4,red=0xb87359,copper=0x6da28b,stone=0xa39a89,dark=0x2d2723,iron=0x33302d
const sides=[-1,1]
const striped=(m,fn)=>m.dressed(fn,4)

// A real opening: piers, spandrels and both faces around a round arch.
function opening(m,x0,x1,cx,r,spring,top,depth,base){
  striped(m,()=>{
    for(const [a,b]of [[x0,cx-r],[cx+r,x1]])if(b-a>.02)m.box(brick,(a+b)/2,(base+top)/2,-depth/2,b-a,top-base,depth,'d')
    const n=m.near?12:5
    for(let i=0;i<n;i++){
      const a=pi*i/n,b=pi*(i+1)/n,p=[cx+r*cos(a),spring+r*sin(a)],q=[cx+r*cos(b),spring+r*sin(b)]
      m.face(brick,[q[0],q[1],0],[p[0],p[1],0],[p[0],top,0],[q[0],top,0])
      m.face(brick,[p[0],p[1],-depth],[q[0],q[1],-depth],[q[0],top,-depth],[p[0],top,-depth])
    }
  })
  m.arch(red,cx,spring,.05,r,r,.3,depth+.1,m.near?12:5)
  if(m.near){
    m.arch(pale,cx,spring,.1,r+.3,r+.3,.16,.12,12)
    for(const s of sides)m.box(pale,cx+s*(r+.24),spring-.1,-depth/2,.62,.2,depth+.24)
  }
}
function eaves(m,w,y,z,depth){
  m.box(pale,w/2,y-.17,z,w+.36,.34,depth+.36)
  m.box(copper,w/2,y+.09,z,w+.72,.18,depth+.72)
}
// Cream canvas half dome over a shop doorway.
function awning(m,x,y,r){
  const n=m.near?8:4,p=(i,k)=>{const a=pi*i/n;return [x+r*cos(a),y+r*sin(a)*cos(k),r*sin(a)*sin(k)*.92+.09]}
  for(let i=0;i<n;i++)for(const [a,b]of [[0,.52],[.52,1.04],[1.04,1.56]])m.face(i%2?0xd8c49b:0xe2d2ae,p(i+1,b),p(i,b),p(i,a),p(i+1,a))
}
function arcade(m,w,base,count,spring,r,covered){
  for(let i=0;i<count;i++){
    const x=w*(i+.5)/count
    m.reflect(()=>m.archFill(0x2f302e,x,spring,.05,r,r,m.near?12:6,spring-base-.3))
    if(m.near){
      m.arch(red,x,spring,.13,r,r,.34,.14,12)
      m.arch(pale,x,spring,.17,r+.34,r+.34,.13,.14,12)
      for(const s of sides){
        m.box(stone,x+s*(r+.13),(base+spring)/2,.12,.36,spring-base,.32,'d')
        m.box(pale,x+s*(r+.13),spring-.05,.14,.6,.23,.44)
      }
      m.wall(iron,x,spring-.02,.1,r*2,.1)
      m.wall(iron,x,(base+spring)/2,.1,.08,spring-base)
    }
    if(covered(i))awning(m,x,spring,r*1.04)
  }
}

function offices(m){
  // Administration between the main gate and Kapela Svetog Đorđa.
  edge(m,at(2057.68,-19.3),at(2030.42,5.2),w=>{
    const b=level(2044,-7),h=b+7.6
    striped(m,()=>m.box(brick,w/2,(b+h-1.6)/2,-5.45,w,h-b+1.6,10.9,'d'))
    m.box(stone,w/2,b-.3,-5.4,w+.24,1.7,11.05,'d')
    eaves(m,w,h,-5.45,10.9)
    m.plan(copper,[[1.4,-1.4],[w-1.4,-1.4],[w-1.4,-9.5],[1.4,-9.5]],h+.18,h+.8)
    arcade(m,w,b+.55,8,b+3.05,1.42,i=>i%3===1)
    // Continuous band of small upper windows with air-conditioning units.
    m.reflect(()=>m.wall(0x3a4448,w/2,b+6.12,.04,w-2.2,.96))
    if(!m.near)return
    for(let i=0;i<=24;i++)m.box(i%2?0x8b7156:pale,1.1+(w-2.2)*i/24,b+6.12,.09,i%2?.12:.36,.98,.12,'b')
    m.box(pale,w/2,b+5.5,.1,w,.16,.24,'b')
    for(const i of [5,11,16,21])m.box(0xd6d5cf,1.1+(w-2.2)*(i+.5)/24,b+5.8,.3,.8,.5,.36,'b')
    for(let i=0;i<3;i++){
      const x=w-8.5+i*1.5
      m.rod(0xcfd2d2,[x,b-.1,3],[x,b+7.4,3],.04,5)
      if(i!==1)for(const [k,c]of [[0,0xb52d38],[1,0x294c85],[2,0xe2e0da]])m.wall(c,x+.45,b+6.8-k*.38,3,.86,.38)
    }
  })
}
function gate(m){
  edge(m,at(2064.82,-25.4),at(2057.68,-19.3),w=>{
    const b=level(2061,-22)-.15
    m.at(0,0,.35,0,()=>{
      opening(m,0,3.3,1.72,.66,b+2.6,b+4.9,1.3,b-.8)
      opening(m,3.3,8.3,5.95,2.1,b+3.45,b+6.3,1.5,b-.8)
      opening(m,8.3,w,8.85,.36,b+2.6,b+4.9,1.3,b-.8)
      // Round copper hood over the carriage arch.
      m.arch(pale,5.95,b+3.75,.22,2.62,2.72,.24,1.9,m.near?16:7)
      m.arch(copper,5.95,b+3.75,.34,2.86,2.96,.13,2.1,m.near?16:7)
      for(const [x,k]of [[1.56,3.1],[8.85,1.1]])m.box(copper,x,b+5,-.65,k+.3,.18,1.75)
      if(!m.near)return
      // Wrought gates stand open inside the passage.
      for(const s of sides)for(let i=0;i<8;i++)m.rod(iron,[5.95+s*2.02,b,-1.6-i*.24],[5.95+s*2.02,b+3+.05*i,-1.6-i*.24],.024,4)
      for(let i=0;i<5;i++)m.rod(iron,[1.18+i*.27,b,-.7],[1.18+i*.27,b+2.9,-.7],.022,4)
    })
  })
}
function shops(m){
  // Flower shops and service rooms between the gate and the large chapel.
  edge(m,at(2095.14,-52.8),at(2064.82,-25.4),w=>{
    const b=level(2080,-39),h=b+7.35
    striped(m,()=>m.box(brick,w/2,(b+h-1.6)/2,-6,w,h-b+1.6,12,'d'))
    m.box(stone,w/2,b-.35,-6,w+.2,1.6,12.1,'d')
    eaves(m,w,h,-6,12)
    m.plan(copper,[[2,-2],[w-2,-2],[w-2,-10],[2,-10]],h+.18,h+.72)
    arcade(m,w,b+.45,9,b+2.95,1.42,i=>i%2===0)
    if(!m.near)return
    for(let i=0;i<9;i++){
      const x=w*(i+.5)/9
      m.arch(pale,x,b+5.75,.12,.4,.4,.13,.12,10,0,0,tau)
      m.reflect(()=>m.archFill(0x343c3e,x,b+5.75,.05,.4,.4,8))
      m.reflect(()=>m.archFill(0x343c3e,x,b+5.75,.05,-.4,-.4,8))
    }
    // Flower stands in front of three open doors.
    for(const i of [2,4,6])for(let k=0;k<7;k++){
      const x=w*(i+.5)/9+(k-3)*.4
      m.drum(0x55605a,x,b+.32,1.5+(k%2)*.3,.15,.44,6,.18)
      m.ball(m.shade([0xd9b53c,0xb6413e,0xe4ddd0,0xc06c92][(i+k)%4],.12),x,b+.72,1.5+(k%2)*.3,.22,.2,.22,6,4)
    }
    // Museum banner beside the carriage gate.
    m.box(0xb9b9b4,w-2.1,b+4.7,.16,1.9,4.1,.1,'b')
    m.lit(()=>{word(m,0x3b3c3c,'НОВО',w-2.1,b+6,.23,.31,.17);word(m,0x3b3c3c,'ГРОБЉЕ',w-2.1,b+5.5,.23,.25,.17)})
  })
}
function largeChapel(m){
  edge(m,at(2092.69,-70.01),at(2085.44,-63.46),w=>{
    const b=level(2091,-65),h=b+9.6
    striped(m,()=>{
      m.box(brick,w/2,(b+h-1.6)/2,-6.6,w,h-b+1.6,13.2,'d')
      m.box(brick,w/2+.6,(b+h-3.6)/2,-17.6,w+3,h-b-.4,9.4,'d')
    })
    m.box(stone,w/2,b-.2,-6.6,w+.22,2,13.4,'d')
    eaves(m,w,h,-6.6,13.2)
    m.box(copper,w/2+.6,h-1.9,-17.6,w+3.5,.18,9.9)
    // Three tall windows share one broad blind arch on each street side.
    for(const [x,z,a]of [[w/2,0,0],[w,-6.6,-pi/2],[0,-6.6,pi/2]])m.at(x,0,z,a,()=>{
      for(const k of [-1,0,1])litWindow(m,k*1.75,b+2.4,.02,1.14,k?3.7:4.7,pale,0x2b3331,false)
      m.arch(red,0,b+5.4,.17,3.1,3.1,.38,.2,m.near?16:7,3.5)
      if(m.near)m.arch(pale,0,b+5.4,.22,3.48,3.48,.15,.2,16)
    })
    m.lathe(brick,w/2,h,-6.6,[[4.35,0],[4.35,1.9]],m.near?24:10)
    m.lathe(pale,w/2,h,-6.6,[[4.35,1.62],[4.68,1.72],[4.68,1.98],[4.1,2.05]],m.near?24:10,0,false)
    cupola(m,copper,w/2,h+2,-6.6,4.4,3.7,12)
    if(m.near)m.at(w/2,h+2.6,-6.6,0,()=>m.radial(8,4.12,0,()=>{
      m.box(copper,0,.35,-.2,1.1,1,.9,'b')
      m.reflect(()=>m.archFill(0x262c2b,0,.36,.27,.36,.36,8,.3))
      m.arch(0x7aa591,0,.36,.33,.36,.36,.12,.1,8,.3)
    }))
    cross(m,w/2,h+5.6,-6.6,1.8,0x9ab4a0)
  })
}
function smallChapel(m){
  // Greek-cross chapel at the crossing with Preradovićeva.
  const b=level(2015,4),[x,z]=at(2017.05,6.8)
  m.at(x,b,z,2.369,()=>{
    const e=7.35
    m.box(stone,0,.25,0,9.62,2.1,5.5,'d');m.box(stone,0,.25,0,5.5,2.1,9.62,'d')
    striped(m,()=>{m.box(brick,0,e/2,0,9.45,e,5.3,'d');m.box(brick,0,e/2,0,5.3,e,9.45,'d')
      for(const a of [0,pi/2])m.at(0,0,0,a,()=>m.gable(brick,0,e,4.725,5.3,1.75,9.45,copper))})
    m.radial(4,4.725,0,()=>{
      litWindow(m,0,2.9,.02,.9,2.75,pale,0x2d3432,false)
      if(m.near){
        m.arch(red,0,5.2,.1,.68,.68,.26,.12,10)
        m.wall(pale,0,4.2,.17,.1,2.5)
      }
      for(const s of sides)m.rod(copper,[s*2.86,e-.1,.12],[0,e+1.86,.12],.13,4)
      m.box(pale,0,e-.2,.05,5.45,.16,.2,'b')
      cross(m,0,e+1.85,-.1,.7,0x86a695)
    })
    striped(m,()=>m.lathe(brick,0,e+.8,0,[[2.42,0],[2.42,4.55]],8,pi/8,false))
    m.radial(8,2.235,e+.8,()=>{
      litWindow(m,0,1.35,.02,.62,2.55,pale,0x28302e,false)
      m.arch(pale,0,3.95,.14,.72,.6,.2,.34,m.near?8:4)
    })
    m.lathe(pale,0,e+5.15,0,[[2.42,0],[2.72,.12],[2.72,.3],[2.4,.38]],m.near?24:8,0,false)
    cupola(m,copper,0,e+5.45,0,2.56,2.05,8)
    cross(m,0,e+7.45,0,1.45,0x86a695)
  })
  // Open arcade towards the offices.
  edge(m,at(2030.42,5.2),at(2022.3,7.1),w=>{
    const y=level(2026,6)-.1
    for(let i=0;i<3;i++)opening(m,w*i/3,w*(i+1)/3,w*(i+.5)/3,1.02,y+2.75,y+4.75,.8,y-.9)
    m.box(pale,w/2,y+4.86,-.4,w+.1,.24,1.05);m.box(copper,w/2,y+5.05,-.4,w+.2,.15,1.35)
  })
}

// Both boundary walls step down Ruzveltova in short level panels.
export const wall=[[2009.5,5.9],[1950,58.7],[1916.8,88.2],[1903,100.7],[1888.8,113.7],[1866.5,134.2]]
function panels(m,p,q,size,draw){
  const n=Math.max(1,round(Math.hypot(q[0]-p[0],q[1]-p[1])/size)),u=t=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)]
  for(let i=0;i<n;i++){
    const a=u(i/n),b=u((i+1)/n)
    edge(m,at(...a),at(...b),w=>draw(w,Math.min(level(...a),level(...b)),i,n))
  }
}
function pinkWall(m){
  panels(m,wall[0],wall[1],3.3,(w,b)=>{
    m.box(0xc9b39d,w/2,b+.1,0,w,1.3,.36,'d')
    m.box(0xecd0b9,w/2,b+1.7,0,w,1.9,.24,'td')
    m.box(0xdfc6b0,w/2,b+2.72,0,w,.2,.44)
    m.box(0xeed5bd,.05,b+1.4,0,.42,3.3,.5,'d')
    if(!m.near)return
    for(let k=0;k<4;k++)m.box(k%2?0xdcab99:0xd59d8b,w/2+.03,b+1.02+k*.42,.15,w-.56,.21,.07,'b')
    m.box(0xb8a28e,.05,b+3.12,0,.54,.14,.62)
  })
}
function stoneWall(m){
  for(let j=2;j<wall.length;j++)panels(m,wall[j-1],wall[j],5,(w,b,i,n)=>{
    m.dressed(()=>m.box(0xc0aa8a,w/2,b+1.5,0,w,4.4,.7,'d'))
    for(const y of [1.35,2.1])m.box(0x8f5c46,w/2,b+y,0,w,.14,.74,'td')
    // Pitched clay tile coping.
    m.at(w/2,b+3.7,0,pi/2,()=>m.finish('tiles',()=>m.gable(0xc98a66,0,0,w/2,1.15,.42,w,0xdc8c62)))
    if(m.near)for(let k=0;k<3;k++){
      const x=w*(k+.5)/3
      m.archFill(0x7e6b56,x,b+2.6,.365,.56,.56,9,1.05)
      m.arch(0x96604a,x,b+2.6,.45,.56,.56,.17,.12,9)
      for(const s of sides)m.box(0xb7a88f,x+s*.67,b+2.06,.41,.2,1.1,.16,'b')
    }
    m.box(0xa7967c,0,b+1.7,0,.8,4.9,.96,'d')
    m.box(0xb7a88f,0,b+4.2,0,.98,.2,1.14)
    if(i===0||(n>4&&i===4)){
      // Domed turrets mark the bends and the middle of the long section.
      m.box(0xa7967c,0,b+2.2,-.2,2.1,6,2.1,'d')
      m.box(0xb7a88f,0,b+5.15,-.2,2.45,.24,2.45)
      m.lathe(0x9d8b72,0,b+5.2,-.2,[[1,0],[1,.6]],8,pi/8,false)
      cupola(m,0x91856e,0,b+5.8,-.2,1.12,.85,8)
      if(m.near)m.ball(0xb7a88f,0,b+6.75,-.2,.15,.2,.15,6,4)
    }
  })
}
function memorial(m){
  // Memorial gate of the Liberators of Belgrade, opposite the main entrance.
  const white=0xcbbd9f,warm=0xb8a988
  edge(m,at(1990.4,-63),at(2029.7,-97.5),w=>{
    const b=Math.max(level(2010,-80),level(2000,-70)),h=b+6.3,c=w/2
    const piece=(col,...a)=>m.dressed(()=>m.box(col,...a))
    m.box(0x9c9484,c,b-.5,1.2,w+2,1.16,6.4,'d')
    piece(white,c,h-.75,0,25,1.7,1.7)
    for(let i=0;i<=5;i++)piece(i%5?white:warm,c+(i/5-.5)*22.4,(b+h-1.5)/2,0,i%5?1.25:2.6,h-1.5-b,1.6,'td')
    for(const s of sides){
      const x=c+s*(12.5+(w/2-12.5)/2),k=w/2-12.5
      piece(warm,x,b+2.2,0,k,4.5,1.15,'d')
      if(!m.near)continue
      // Frieze of advancing figures, reduced to shallow carved forms.
      m.box(0xd8d0bd,x,b+2.7,.6,k-1.1,2.35,.07,'b')
      for(let i=0;i<13;i++){
        const u=x+(i/12-.5)*(k-2),t=.78+m.random()*.22,l=(m.random()-.3)*.45
        m.rod(0xcfc6b1,[u-.18,b+1.65,.68],[u+l*.5,b+2.5*t+.28,.72],.13,5,.2)
        m.rod(0xc9bfa9,[u+.22,b+1.65,.67],[u+l*.5,b+2.35,.7],.11,5)
        m.ball(0xd6cdb9,u+l*.6,b+2.95*t+.25,.74,.17,.2,.12,7,5)
        m.rod(0xc4baa3,[u+l*.5,b+2.6,.74],[u+l+.45,b+2.9,.76],.075,5)
      }
    }
    if(m.near)word(m,0x5d5445,'ОСЛОБОДИОЦИМА БЕОГРАДА 1944',c,h-.98,.87,.55,.13,1.16)
  })
}

export default function build(m){
  offices(m);gate(m);shops(m);largeChapel(m);smallChapel(m);pinkWall(m);stoneWall(m);memorial(m)
}
