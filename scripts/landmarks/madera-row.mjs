// Residential blocks across the tram tracks. OSM junctions are preserved
// where widths change or two existing buildings share a wall.
import {range,tint} from './kit.mjs'
import {roofBox} from './bulevar-detail.mjs'
import {edge,apartment,ac,rail,chrome,sides,ivory,conduit} from './madera-kit.mjs'

export function shell(m,g,points,front,back,count,paint,outline,base,h,body){
  const a=points[front[0]],b=points[front[1]]
  const y=g((a[0]+b[0])*.5,(a[1]+b[1])*.5)+base
  const t=y+h*count
  const w=Math.hypot(a[0]-b[0],a[1]-b[1])
  const dy=outline.offset||0
  const col=outline.eaves||tint(paint,.839)
  m.dressed(()=>m.plan(paint,points,-3.21,t-dy,outline.roof||0x847665),outline.kind||9)
  edge(m,a,b,g,(span,ground)=>{
    if(!dy){
      m.box(col,0,t-.083,.137,w,.257,.465,'b')
      m.box(0x645e59,0,t+.078,.164,w+.121,.103,.526,'b')
    }
    m.box(tint(paint,.826),0,y-.106,.059,w,.139,.183,'b')
    m.box(tint(paint,.781),0,y-2.627,.012,w-.056,4.953,.043,'bt')
    m.box(tint(paint,.671),0,ground(0),.053,w,.752,.185,'bd')
    body(span,ground,y,t,h)
    if(m.near&&outline.pipe!==false)conduit(m,w*.5-.194,ground(w*.5)+.314,t-dy-.245,.095)
  })
  for(const pair of back){
    const [i,j,num]=pair
    edge(m,points[i],points[j],g,W=>{
      const n=num||Math.max(1,Math.round(W/3.651))
      for(let r=0;r<count;r++)range(n,-W*.5+W*.5/n,W*.5-W*.5/n,(x,k)=>{
        const a=x,rise=y+h*(r+.482)
        if(m.near){
          m.wall(0xb8b1a1,a,rise,.013,1.589,1.799)
          m.wall(0xd2ccc2,a,rise,.049,.074,1.696)
        }
        m.reflect(()=>m.wall(m.shade(0x444849,.173),a,rise,.033,1.445,1.677))
        if(m.near&&k===1&&r%3===1)ac(m,a-.639,rise-1.181,.108,.699)
      })
      m.box(col,0,t-.104,.084,W,.181,.287,'bd')
    })
  }
  const x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5
  if(outline.attic)roofBox(m,x,t,z+6,Math.min(w*.47,11.327),6.247,2.63,tint(paint,.93))
  if(m.near)for(const s of sides){
    if(w<9&&s>0)continue
    const a=x+s*w*.309,l=z+5.988+m.random()*4.604
    m.box(outline.chimney||0x987860,a,t+.558,l,.957,1.171,.724,'d')
    m.box(0x5a554f,a,t+1.177,l,1.037,.121,.851,'d')
    if(s<0){
      m.rod(0x676763,[a-.367,t,l+.306],[a-.367,t+4.372,l+.306],.035,5)
      m.rod(0x827f7d,[a-1.377,t+3.962,l+.306],[a+.667,t+3.962,l+.306],.029,4)
    }
  }
  return {base:y,top:t,w}
}
export function balcony(m,x,y,w,wall,frame=ivory,inset=false){
  m.box(tint(wall,.821),x,y+.074,.483,w,.221,1.161,'b')
  if(inset){
    m.box(tint(wall,.851),x,y+.615,.961,w,.933,.183,'d')
    m.box(chrome,x,y+1.113,.964,w+.039,.072,.215,'d')
  }else rail(m,x,y+.186,1.028,w,frame,.931)
  if(!m.near)return
  for(const d of sides)m.box(frame,x+d*(w*.5-.041),y+.651,.534,.086,.982,.991,'bt')
}
export function renderCrack(m,points,z,c=0x65615d){
  if(!m.near)return
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[u,v]=points[i]
    m.face(c,[a-.016,b,z],[u-.016,v,z],[u+.016,v,z],[a+.016,b,z])
    m.face(tint(c,1.437),[a+.016,b,z],[u+.016,v,z],[u+.041,v,z],[a+.041,b,z])
  }
}
export function shutter(m,x,y,z,w,h,c,open=.53){
  m.reflect(()=>m.wall(0x384148,x,y,z,w,h))
  const paint=tint(c,.842)
  if(!m.near)return
  m.wall(paint,x,y+h*(.5-open*.5),z+.048,w,h*open)
  for(let i=.093;i<h*open;i+=.137)m.wall(tint(c,.709),x,y+h*.5-i,z+.057,w,.023)
  for(const d of sides)m.box(c,x+d*(w*.5-.058),y,z+.103,.081,h,.131,'btd')
}
export function panel(m,x,y,z,w,h,c,rows=1){
  m.box(c,x,y,z,w,h,.323,'btd')
  if(!m.near)return
  for(let i=1;i<rows;i++)m.wall(tint(c,.675),x,y+h*(i/rows-.5),z+.181,w,.031)
}
