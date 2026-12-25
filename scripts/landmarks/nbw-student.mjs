// Studentski grad: dormitory slabs from 1949 to 1955. Deep beige loggias over
// a ground floor in brown stone, two of the pairs under later blue mansards.
import {place,side,pane,glow,cooler,tint} from './nbw-kit.mjs'

const beige=0xc9bb9f,pale=0xd6cab1,brown=0x857660,white=0xe9e7de,blue=0x2c6488
const curtains=[0xe2dbc6,0xcfc3a5,0xe9e5d8,0xb9a988]
export function dorms(m,ox,oz,list){
  const s=place(m,ox,oz)
  for(const {id,floors,H,mansard,balconies,face} of list){
    const pts=s.outline(id)
    let e=0,best=-9
    pts.forEach(([x,z],i)=>{const [a,b]=pts[(i+1)%4],l=Math.hypot(a-x,b-z),k=l<30?-9:(-(b-z)*face[0]+(a-x)*face[1])/l;if(k>best){best=k;e=i}})
    s.block(id,e,(w,d)=>dorm(m,w,d,floors,H,mansard,balconies))
  }
}
function dorm(m,w,d,floors,H,mansard,rail){
  const base=3.1,n=floors-1,top=base+n*H,r=1.25
  // The core stops at the back of the loggias.
  m.box(tint(beige,.72),0,(top+.4)/2,-r/2,w,top+.4,d-r,'d')
  for(let k=0;k<4;k++)side(m,w,d,k,s=>k===0?loggias(m,s,n,base,H,rail,r):k===2?rooms(m,s,n,base,H):gable(m,s,n,base,H,k))
  m.box(pale,0,top+.28,.1,w+.7,.36,d+.9,'')
  if(mansard)attic(m,w,d,top+.46);else{
    m.box(0x9b978b,0,top+.5,0,w,.1,d,'d')
    if(m.near)for(let i=0;i<5;i++)m.box(0xb5ac98,w*(i/5-.4),top+1.2,-2,1.2,1.6,1.8,'d')
  }
}
function groundFloor(m,s,base,z=0){
  m.dressed(()=>m.wall(brown,0,base/2-.4,z,s,base+.8),2)
  const n=Math.round(s/3.6)
  for(let i=0;i<n;i++){
    const x=s*((i+.5)/n-.5)
    if(!m.near){if(i%2)pane(m,0x59686b,x,1.75,z+.03,2.6,1.4);continue}
    m.wall(white,x,1.75,z+.02,2.4,1.5)
    for(const u of [-.76,0,.76])pane(m,0x55656a,x+u,1.75,z+.035,.64,1.32)
    if(m.random()<.35)m.wall(curtains[i%4],x-.38,1.75,z+.045,1.4,1.3)
  }
  m.box(pale,0,base-.05,z+.05,s,.22,.24,'b')
}
function loggias(m,w,n,base,H,rail,r){
  groundFloor(m,w,base)
  const c=Math.round(w/3.62),p=w/c,top=base+n*H
  if(!m.near){
    for(let f=0;f<n;f++){
      m.box(beige,0,base+f*H+.1,-r/2,w,.3,r,'b')
      for(let i=0;i<c;i+=4)pane(m,0x5c6a6c,w*((i+2)/c-.5),base+f*H+H/2,-r+.04,p*3.1,H-.8)
    }
    for(let i=0;i<=c;i+=2)m.box(beige,p*i-w/2,(base+top)/2,-r/2+.03,.5,top-base,r,'btd')
    return
  }
  for(let i=0;i<=c;i++)m.box(i%2?beige:tint(beige,1.03),p*i-w/2,(base+top+.2)/2,-r/2+.05,.3,top+.2-base,r+.06,'btd')
  for(let f=0;f<n;f++){
    const y=base+f*H
    m.box(beige,0,y+.12,-r/2+.04,w,.26,r+.04,'blr')
    // One long top bar; the uprights belong to each room.
    m.box(rail?blue:0x7b8686,0,y+1.18,.02,w,.06,.06,'b')
    for(let i=0;i<c;i++){
      const x=p*(i+.5)-w/2,yc=y+.25+(H-.5)/2,h=H-.55,t=m.random()
      pane(m,0x4b595d,x+.2,yc,-r+.03,2.1,h)
      m.wall(white,x+.2,yc,-r+.05,.1,h);m.wall(white,x-.85,yc,-r+.05,.1,h);m.wall(white,x+1.25,yc,-r+.05,.1,h)
      m.wall(white,x+.2,yc+h/2,-r+.05,2.2,.12)
      if(t<.55)m.wall(curtains[Math.floor(t*7)],x+.2+(t<.28?-.52:.52),yc,-r+.045,.9,h-.1)
      if(rail===2&&i%3!==1)m.wall(tint(blue,.9+.2*t),x,y+.72,.03,p-.34,.86)
      else for(let j=0;j<8;j++)m.wall(rail?blue:0x7b8686,x+(p-.4)*(j/7-.5),y+.7,.02,.05,.94)
      if(t>.8){
        const k=Math.floor(m.random()*5)
        for(let j=0;j<3;j++)m.wall([0xb7524c,0x4b6b91,0xe0d9c6,0xc99a51,0x59645a][(k+j)%5],x-.7+j*.55,y+1.55,-.12,.4,.62)
      }
    }
  }
  for(const e of [-.33,0,.33])m.box(0x3f7fa0,e*w+p*.5,top/2,.12,.13,top+.4,.13,'b')
}
function rooms(m,w,n,base,H){
  groundFloor(m,w,base)
  const top=base+n*H,c=Math.round(w/3.62),p=w/c
  m.wall(beige,0,(base+top+.2)/2,.01,w,top+.2-base)
  for(let f=0;f<n;f++){
    if(m.near)m.wall(tint(beige,.86),0,base+f*H+.1,.02,w,.12)
    for(let i=0;i<c;i++){
      if(!m.near&&i%3)continue
      const x=p*(i+.5)-w/2,y=base+f*H+H/2+.2
      if(!m.near){pane(m,0x5c6a6c,x+p*.5,y,.03,4.4,1.35);continue}
      m.wall(white,x,y,.03,2,1.5)
      for(const e of [-.48,.48])pane(m,0x4b595d,x+e,y,.045,.84,1.34)
      if(m.random()<.3)m.wall(curtains[(i+f)%4],x-.48,y+.2,.055,.8,.9)
      if(m.random()<.08)cooler(m,x+1.35,y-.4,.02)
    }
  }
  if(!m.near)return
  for(const e of [-.25,.25]){
    // Stair windows and the entrances under them.
    const x=Math.round((e+.5)*c)*p-w/2
    m.wall(tint(beige,.8),x,(base+top)/2,.06,2.6,top-base)
    for(let f=0;f<n;f++)for(let j=0;j<2;j++)pane(m,0x61727a,x-.55+j*1.1,base+f*H+H*.5,.075,.95,H-.5)
    m.box(pale,x,2.75,.9,4.2,.2,1.9,'b')
    pane(m,0x36454b,x,1.25,.06,2.6,2.4);glow(m,0xf5dfac,x,2.58,.09,2.2,.1)
    for(const u of [-1.9,1.9])m.box(pale,x+u,1.3,1.6,.24,2.7,.24,'td')
  }
}
function gable(m,s,n,base,H,k){
  m.dressed(()=>m.wall(brown,0,base/2-.4,.01,s,base+.8),2)
  const top=base+n*H
  m.wall(tint(pale,k===1?1:.94),0,(base+top+.2)/2,.01,s,top+.2-base)
  if(!m.near)return
  for(let f=0;f<n;f++){
    pane(m,0x55656a,0,base+f*H+H/2,.03,1.3,H-.7)
    m.wall(white,0,base+f*H+H/2,.045,.08,H-.7)
    m.wall(tint(beige,.85),0,base+f*H+.05,.02,s,.08)
  }
}
/** Blue ribbed mansard with a dormer over every room. */
function attic(m,w,d,y){
  const h=2.9,k=1.25,W=w/2+.25,D=d/2+.3
  m.box(0x587789,0,y+h,0,w-2*k+.6,.14,d-2*k+.7,'d')
  for(let q=0;q<4;q++)side(m,2*W,2*D,q,s=>{
    m.face(tint(blue,1.18),[-s/2,y,0],[s/2,y,0],[s/2-k,y+h,-k],[-s/2+k,y+h,-k])
    if(!m.near)return
    const ribs=Math.round(s/.72)
    for(let i=2;i<ribs-1;i++){
      const x=s*(i/ribs-.5)
      m.face(tint(blue,.82),[x-.035,y+.03,.03],[x+.035,y+.03,.03],[x+.035,y+h,-k+.03],[x-.035,y+h,-k+.03])
    }
    const c=Math.floor((s-3)/3.62)
    for(let i=0;i<c;i++){
      const x=(i-(c-1)/2)*3.62
      m.box(tint(blue,.95),x,y+1.35,-.55,1.35,1.9,1.35,'b')
      pane(m,0x46565d,x,y+1.35,.14,.95,1.4);m.wall(white,x,y+1.35,.15,.06,1.4)
    }
  })
}
