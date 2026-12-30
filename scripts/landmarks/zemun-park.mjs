// Parking edge, planted school forecourt, kiosk, churchyard and utility wires.
import {axis,point,trees,hedges,posts,fence} from '../../src/landmarks/zemun-park.ts'
import {range,pi,sin} from './kit.mjs'
import {plot,ivory} from './zemun-park-kit.mjs'
import {iron,sides,sign} from './zemun-kit.mjs'
const anchor=[-3863,-3550]
function kiosk(m,p){
  p.shell(0x563c2d,2.96)
  p.face(2,1,w=>{
    m.box(0x392d22,0,2.88,-3.35,8.36,.21,8.96)
    m.box(0x434343,0,3.09,-3.28,8.44,.22,9.05)
    if(!m.near)return
    for(const s of sides)m.box(iron,s*3.39,1.43,.78,.092,3,.088)
    m.box(0xf0ede1,0,3.98,-.131,3.21,1.66,.148)
    m.box(0x253944,0,4.29,-.042,3.08,.767,.063)
    sign(m,ivory,'CHEFINHO',0,4.14,.017,.296,.14)
    for(let j=0;j<4;j++)m.at(0,0,-3.35,pi/2*j,()=>{
      const z=j%2?w/2+.09:3.42
      m.box(0x241d19,0,1.67,z,5.95,1.43,.15,'b')
      m.reflect(()=>m.wall(0x463a2a,0,1.67,z+.102,5.66,1.32))
      for(const x of [-2.81,-1.4,0,1.4,2.81])m.wall(iron,x,1.68,z+.136,.089,1.47)
      m.box(0xa67b54,0,.977,z+.17,6.27,.125,.445,'b')
      range(9,.051,.851,y=>m.wall(0x301f16,0,y,z,6.51,.031))
    })
  })
}
function rail(m,w){
  const green=0x395449
  for(const y of [.17,1.19])m.box(green,0,y,0,w,.047,.054)
  range(17,-w/2,w/2,x=>m.box(green,x,.54,0,.068,1.53,.062,'d'))
  if(m.near)range(143,-w/2,w/2,x=>m.box(green,x,.704,0,.025,1.15,.026,'dt'))
}
export default function park(m){
  const p=plot(m,anchor,1237776425)
  const {pose,vertex}=p.place
  const street=(u,v,a,fn)=>pose(...point(u,v),axis+a,fn)
  m.grain=axis
  kiosk(m,p)
  pose(fence.x,fence.z,fence.angle,()=>rail(m,fence.length))
  for(const [u,v,w] of hedges)street(u,v,.087,()=>{
    m.box(0x827b6d,0,.021,0,w,.252,.84,'d')
    m.finish('foliage',()=>{
      m.box(0x405125,0,.41,0,w-.087,.598,.77,'d')
      if(m.near)range(Math.round(w/.49),-w/2+.28,w/2-.28,x=>{
        m.drum(m.shade(0x657540,.14),x,.709,0,.386,.136+m.random()*.176,6,.311)
      })
    })
  })
  if(!m.near)return
  for(const [u,v] of trees)if(Math.abs(v)<9)street(u,v,0,()=>{
    m.box(0x5e5041,0,-.023,0,1.07,.085,1.04,'d')
    for(const s of sides){
      m.box(0x978c80,0,.026,s*.54,1.23,.059,.092,'d')
      m.box(0x978c80,s*.562,.026,0,.097,.059,1.1,'d')
    }
    if(v<0)for(const s of sides){
      m.rod(iron,[s*.29,.02,0],[s*.29,.91,0],.023,5)
      if(s>0)m.arch(iron,0,.89,.019,.276,.105,.031,.039,7)
    }
  })
  // A broken chain of black and yellow guard posts at the music school.
  for(const [i,u] of posts.entries())street(u,-3.54,0,()=>{
    m.drum(iron,0,.416,0,.063,1,8)
    for(const y of [.188,.628,.87])m.drum(0xf3c138,0,y,0,.067,.116,8)
    if(i)for(const s of sides)m.rod(0xdeb641,[-.82,.562,0],[s*.82-.82,.79,0],.018,5)
  })
  // Service lines over the kerb, clear of the roof line and moving vehicles.
  const line=[[-28,-10.39],[-7,-5.7],[11,-3.91],[42,-3.87],[66,-3.87],[103.7,-3.87],[116,-5.17]]
  for(const [u,v] of line)if(u!==-7)street(u,v,0,()=>{
    m.box(iron,0,7.26,-.65,.082,.097,2.29)
    m.rod(iron,[0,6.65,-1.72],[0,7.26,.27],.036,5)
  })
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i]
    for(const k of [-1,0,1]){
      const pt=t=>vertex(...point(a+(c-a)*t,b+(d-b)*t+k*.346),7.31-.52*sin(pi*t)+k*.086)
      for(let j=0;j<6;j++)m.rod(0x282421,pt(j/6),pt((j+1)/6),.015,4)
    }
  }
  street(-7,-5.7,0,()=>{
    for(const s of sides)m.rod(0x665946,[s*.204,-.21,0],[s*.123,7.54,0],.057,5)
    for(let j=0;j<14;j++){
      const a=j%2?.156:-.156
      m.rod(0x776b5e,[a,j*.525,0],[-a,(j+1)*.525,0],.026,4)
    }
    m.box(0x746857,0,7.231,0,.4,.126,1.54)
  })
}
