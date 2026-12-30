// SC Voždovac. The halls and the two outdoor pools have different axes.
import {pi,range} from './kit.mjs'
import {site,rail} from './hram-kit.mjs'
import {edge,level,paving,doors,steps} from './istok-kit.mjs'
import {up} from './monument-kit.mjs'
import {sign} from './lettering.mjs'
import {plot,glazing,white,frame} from './south-kit.mjs'
const anchor=[1116,5190],brick=0xa64c36,steel=0x696f70,blue=0x3973b4

function hall(m,w,d){
  // Recessed upper glazing behind the deep folded sheet fascia.
  const width=w-10,depth=d-10
  m.box(frame,0,8.17,-d/2,width,3.82,depth)
  for(const a of [0,pi,pi/2,-pi/2]){
    const side=Math.abs(a)===pi/2,b=side?depth:width,l=side?width:depth
    m.at(0,0,-d/2,a,()=>m.at(0,0,l/2,0,()=>{
      glazing(m,b,8.39,3.22,.012,1.44)
      range(13,-b/2,b/2,x=>m.box(steel,x,8.43,.17,.22,3.61,.35))
      if(side)m.box(white,0,10.82,.21,b+1.32,1.85,1.03)
    }))
  }
  const n=6,dx=(width+1.32)/n
  range(n,-2.5*dx,2.5*dx,x=>{
    for(const s of [-1,1]){
      const u=x+s*dx/2,z=-d+4.33,t=-4.33
      up(m,s<0?0xdcdedc:0xb8bcbd,[x,12.97,z],[x,12.97,t],[u,11.73,t],[u,11.73,z])
      for(const end of [t,z]){
        const q=[[x,12.97,end],[u,11.73,end],[u,9.52,end],[x,10.76,end]]
        m.face(s>0?white:0xc9cbc7,...(s*(t===end?1:-1)>0?q.reverse():q))
        if(m.near)m.rod(steel,[x,10.76,end],[u,9.52,end],.074,4)
      }
    }
  })
}

function pool(m,g,w,d){
  const a=w/2,b=d/2,heights=[]
  for(const x of [-a-2,0,a+2])for(const z of [-b-2,0,b+2])heights.push(g(x,z))
  const y=Math.max(...heights)+.19,h=y-Math.min(...heights)+.25
  m.box(0x409cbc,0,y-h/2,0,w,h,d)
  const surface=()=>up(m,0x69bcd9,[-a,y+.018,-b],[-a,y+.018,b],[a,y+.018,b],[a,y+.018,-b])
  if(m.near)m.reflect(surface)
  else surface()
  for(const s of [-1,1]){
    m.box(0xcfccc2,0,y-h/2+.13,s*(b+1.52),w, h,3.04)
    m.box(blue,s*(a+1.52),y-h/2+.13,0,3.04,h,d+6.08)
    m.box(white,0,y+.14,s*b,w,.13,.29)
    m.box(white,s*a,y+.14,0,.29,.13,d)
    if(m.near){
      for(const x of [-a+3,a-3])for(const u of [x-.31,x+.31]){
        m.rod(steel,[u,y+.12,s*(b+.42)],[u,y+.86,s*(b+.42)],.04,6)
        m.rod(steel,[u,y+.86,s*(b+.42)],[u,y+.86,s*(b-.32)],.04,6)
        m.rod(steel,[u,y+.86,s*(b-.32)],[u,y,s*(b-.32)],.04,6)
      }
    }
  }
  range(8,-8.75,8.75,z=>{
    m.box(0x235573,0,y+.029,z,w-3.72,.021,.244)
    for(const s of [-1,1]){
      m.box(0x235573,s*(a-1.84),y+.03,z,.23,.023,1.39)
      m.box(white,s*(a+.46),y+.42,z,.47,.61,.47)
      m.box(blue,s*(a+.44),y+.77,z,.8,.12,.74)
    }
  })
  if(m.near)range(9,-10,10,z=>{
    m.box(white,0,y+.081,z,w,.071,.084)
    for(const s of [-1,1])m.box(0xc84a38,s*(a-2.5),y+.09,z,5,.095,.102)
  })
  // Steps down from the raised basin to the common paved deck.
  m.at(0,0,-b-3.04,pi,()=>steps(m,anchor,10,y+.13,3.71,.45))
  rail(m,0,y+.14,b+2.84,w,1.03,steel)
  for(const s of [-1,1]){
    const x=s*(a-6),z=b+2.13
    // Both sides of the light housings are visible from the concourse.
    m.rod(steel,[x,y,z],[x,y+16,z],.147,7)
    m.box(steel,x,y+15.47,z,2.41,1.38,.32)
    if(m.near)range(22,y+.53,y+14,t=>m.box(steel,x,t,z+.14,.65,.046,.08))
    m.lit(()=>range(3,x-.77,x+.77,u=>m.box(white,u,y+15.47,z,.63,.92,.45)))
  }
}

export default function bazeni(m){
  const {plan,low}=plot(anchor,34585297)
  m.plan(brick,plan,low-.75,6.68,0xababab)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    const lobby=i===9||i===2
    m.box(white,0,6.17,.48,w+1.13,1.22,1.24)
    glazing(m,w-.12,4.99,1.23,.015,1.37)
    if(m.near)range(Math.ceil(w/2),.05-w/2,w/2-.05,x=>m.box(0xc0beb8,x,6.17,1.13,.049,1.21,.06))
    if(i===0||i===5)hall(m,w,71)
    if(lobby||i===12||i===5){
      const y=Math.max(level(m,anchor,-5),level(m,anchor,5))+.26
      // Sills step along the long sloping pool elevation.
      const n=Math.ceil(w/5),dx=w/n
      range(n,(dx-w)/2,(w-dx)/2,u=>{
        const sill=Math.max(level(m,anchor,u-dx/2),level(m,anchor,u+dx/2))+.28
        m.at(u,0,0,0,()=>glazing(m,dx-.15,(4.44+sill)/2,4.44-sill,.05))
      })
      doors(m,0,y,.23,8.95,6,frame,4.36-y)
      steps(m,anchor,10,y,3.5,.23)
      if(m.near)m.lit(()=>sign(m,frame,lobby?'СЦ ВОЖДОВАЦ':'БАЊИЦА',0,5.82,1.18,.74,.15))
      range(Math.ceil(w/5),.14-w/2,w/2-.14,x=>m.box(white,x,2.12,.84,.32,6.91,.37))
    }else if(m.near)range(Math.ceil(w/4),.16-w/2,w/2-.16,x=>m.box(0x8e4336,x,1.6,.022,.082,5.51,.061))
  }))
  const {local}=site(m,anchor)
  m.finish('slabs',()=>{
    local(1111,5240,.2,()=>paving(m,anchor,0,0,32,45,0xbbb7ac))
    local(1156,5298.38,.998,()=>paving(m,anchor,-12,-4,86,42,0xc6c3b9,.064))
    local(1222.78,5269.08,-.5766,()=>paving(m,anchor,-6,0,76,41,0xc6c3b9,.082))
  })
  local(1156,5298.38,.998,g=>pool(m,g,48.4,23.86))
  local(1222.78,5269.08,-.5766,g=>pool(m,g,49,24.94))
}
