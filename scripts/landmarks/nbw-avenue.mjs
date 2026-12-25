// Airport City Business Avenue, Omladinskih brigada 88: the finished office
// tower, the concrete frame of the hotel beside it and the third tower.
import {place,side,curtain,pane,glow,slab,plant,text,tint} from './nbw-kit.mjs'

const ox=-4720,oz=-130,H=3.52,base=4.4
const white=0xe6e8e6,teal=0x2b8580,deep=0x165650,frame=0xa9bdba,raw=0xcac2b1,dark=0x2c3030

/** White cladding with punched windows that shift from floor to floor. */
function grid(m,x0,x1,y0,floors,z,cols){
  const w=x1-x0,p=w/cols
  m.box(white,(x0+x1)/2,y0+floors*H/2,z/2,w,floors*H,z,'b')
  for(let f=0;f<floors;f++)for(let i=0;i<cols;i++){
    const wide=(f*3+i*5+(f>>1))%4,k=wide===0?.5:wide===1?.74:.64
    const u=x0+p*(i+.5)+((f+i)%2?.16:-.16)*p*.6,y=y0+H*f+H*.47
    if(m.near)m.wall(0x5c6a6b,u,y+.04,z+.012,p*k+.1,2.3)
    pane(m,tint(0x35706d,.75+.5*m.random()),u+(m.near?.05:0),y,z+.03,p*k,2.16)
    if(m.near)m.wall(0xc9d2d0,u-p*k*.18,y,z+.045,.06,2.16)
  }
}
/** Pair of white blades which run past the roof. */
function blades(m,x,y0,y1,z=0,gap=1.5){
  for(const s of gap?[-1,1]:[0])m.box(0xf4f5f3,x+s*gap/2,(y0+y1)/2,z+.45,.62,y1-y0,.9,'bd')
}
function lobby(m,w,z=0){
  pane(m,0x274a49,0,base/2,z+.03,w-.2,base-.1)
  if(!m.near)return
  const n=Math.round(w/2.2)
  for(let i=0;i<=n;i++)m.wall(frame,w*(i/n-.5)*.99,base/2,z+.06,.08,base)
  glow(m,0xe9dcb8,0,base-.35,z+.05,w-.6,.14)
}
function roof(m,w,d,y){
  // Stepped crown: a glazed storey set back behind the white parapet.
  m.box(white,0,y+.35,0,w,.7,d,'d')
  m.box(0x7d8584,0,y+.72,0,w-1.6,.06,d-1.6,'d')
  for(let k=0;k<4;k++)side(m,w-4.4,d-4.6,k,s=>{
    pane(m,0x2f7672,0,y+2.1,.02,s,2.8)
    m.box(white,0,y+4.2,.1,s+.4,1.5,.24,'')
  })
  m.box(0x8d9493,0,y+4.7,0,w-4.6,.2,d-4.8,'d')
  plant(m,-w*.18,y+4.8,0,w*.3,d*.42,2.1)
  plant(m,w*.2,y+4.8,-1,w*.2,d*.34,1.5)
}
function finished(m,w,d){
  const floors=14,top=base+floors*H
  m.box(0x2a4a48,0,top/2-.5,0,w-.02,top+1,d-.02,'d')
  // The narrow ends. The street end carries the punched white screen.
  side(m,w,d,1,s=>{
    lobby(m,s)
    curtain(m,-s/2,-6.4,base,floors-1,H,{glass:teal,band:deep,frame})
    curtain(m,6.4,s/2,base,floors-2,H,{glass:teal,band:deep,frame})
    grid(m,-6.4,6.4,base+H,floors-1,.95,5)
    curtain(m,-6.4,6.4,base,1,H,{glass:teal,band:deep,frame})
    m.box(dark,0,1.6,.5,5.2,3.2,1,'b')
    pane(m,0x3c5a5c,0,1.55,1.02,4.4,2.7)
    m.box(white,0,3.45,1.1,6.4,.5,2.2,'b')
    glow(m,0xf1e3bd,0,3.05,1.05,4.2,.12)
  })
  side(m,w,d,3,s=>{
    lobby(m,s)
    curtain(m,-s/2,s/2,base,floors,H,{glass:0x4d9b98,band:0xb9cfcd,frame:0xd5dedc,sill:1.05})
    for(const u of [-s/2+.4,s/2-.4])m.box(white,u,(top+base)/2,.35,.8,top-base+1.4,.7,'bd')
    if(m.near)for(let f=1;f<floors;f+=1)if(f%2)m.box(0xdfe5e3,0,base+f*H+.98,.55,s*.62,.09,1.1,'b')
  })
  for(const k of [0,2])side(m,w,d,k,s=>{
    lobby(m,s)
    // Bays of glass step forward between groups of blades.
    const cuts=[-s/2,-s*.36,-s*.2,-s*.03,s*.13,s*.27,s/2]
    for(let i=0;i<6;i++){
      const a=cuts[i],b=cuts[i+1],lift=i%2?1.1:0,g=k?5-i:i
      const n=floors-(lift?g>3?3:1:0)
      if(lift){
        m.box(deep,(a+b)/2,base+n*H/2,lift/2,b-a,n*H,lift,'b')
        m.box(0xf4f5f3,(a+b)/2,base+n*H+.35,lift/2+.1,b-a+.3,.7,lift+.3,'b')
        curtain(m,a,b,base+n*H,floors-n,H,{glass:teal,band:deep,frame})
      }
      curtain(m,a,b,base,n,H,{glass:teal,band:deep,frame,z:lift+.03})
      if(i)blades(m,a,i%2?0:2.6,top+(i%2?2.2:1.1)-(g>3?2.4*H:0),.1)
    }
  })
  roof(m,w,d,top)
}
/** The hotel tower as it stood on 29 October 2026: bare floors, columns and a
 *  first strip of glass above the street. */
function skeleton(m,w,d){
  const floors=14,h=3.44,first=5.6,top=first+floors*h
  m.box(0x6a665e,-w*.08,top/2+1.5,0,w*.42,top+3,d*.3,'d')
  for(let f=0;f<=floors;f++){
    const y=first+f*h,cut=f>9?1.2:0
    m.box(tint(raw,.96+.08*m.random()),-cut/2,y,0,w-cut,.36,d,'')
    if(m.near)for(let k=0;k<4;k++)side(m,w-cut,d,k,s=>{
      m.box(0xc4bdaf,-cut/2*(k%2?0:1),y+.62,-.25,s,.05,.05,'b')
      m.box(0xc4bdaf,-cut/2*(k%2?0:1),y+1.12,-.25,s,.05,.05,'b')
    })
  }
  const cols=[]
  for(let i=0;i<10;i++)for(const s of [-1,1])cols.push([w*(i/9-.5)*.965,s*(d/2-.75)])
  for(const s of [-1,1])for(const v of [-.18,.18])cols.push([s*(w/2-.9),v*d])
  for(const [x,z] of cols)m.box(tint(raw,1.05),x,top/2,z,.75,top,.75,'td')
  // Dark depth between the floors, so the frame reads from the far lanes too.
  m.box(0x4b4842,0,top/2,0,w*.7,top-.4,d*.42,'td')
  for(let k=0;k<4;k++)side(m,w,d,k,s=>{
    curtain(m,-s/2+.3,s/2-.3,first,3,h,{glass:teal,band:deep,frame,z:-.15,skip:(f,i,n)=>f===2&&(i*7+k)%5>2})
    const n=Math.round(s/6)
    for(let i=0;i<=n;i++)m.box(white,s*(i/n-.5)*.98,first/2+5.2,.12,.5,first+10,.4,'bd')
    if(!m.near)return
    for(let f=3;f<floors;f++)for(let i=0;i<n;i++)if(m.random()<.3){
      const u=s*((i+.5)/n-.5)
      m.wall([0xb1452e,0x8f8a80,0xc9672f,0x9aa0a0][Math.floor(m.random()*4)],u,first+f*h+1.45,-1.1,2+2*m.random(),2.2)
    }
    for(let i=0;i<n*2;i++)m.box(0xb9b1a2,s*((i+.5)/n/2-.5),top+1.1,-.5,.28,2+.7*(i%3),.28,'d')
  })
  if(m.near){
    // Yellow formwork stacks on the top slab and a hoarding at the street.
    for(let i=0;i<6;i++)m.box(0xe2b433,w*.44-i*1.9,top+.7,d*.34,1.5,.9,1.1,'d')
    m.box(0x6d7a78,0,top+1.6,-d*.2,7,2.8,4,'d')
  }
}
function third(m,w,d){
  const floors=14,top=base+floors*H
  m.box(0x2a4a48,0,top/2-.5,0,w-.02,top+1,d-.02,'d')
  side(m,w,d,1,s=>{
    lobby(m,s)
    grid(m,-s/2,s/2,base,6,.3,9)
    grid(m,s*.02,s/2,base+6*H,floors-6,.3,4)
    curtain(m,-s/2,s*.02,base+6*H,floors-6,H,{glass:teal,band:deep,frame,z:.1})
    for(let i=0;i<5;i++)m.box(white,-s/2+.3+i*3.1,base+10*H,.35,.3,8*H-2,.5,'bd')
  })
  side(m,w,d,3,s=>{lobby(m,s);grid(m,-s/2,s/2,base,floors,.3,9)})
  for(const k of [0,2])side(m,w,d,k,s=>{
    lobby(m,s)
    const e=k?-1:1
    curtain(m,-s/2,s/2,base,floors,H,{glass:teal,band:deep,frame,z:.05})
    const a=e*s*.34,b=e*s/2
    grid(m,Math.min(a,b),Math.max(a,b),base,floors,.35,4)
    for(let i=0;i<9;i++)blades(m,e*(s*.3-i*s*.092),i%3?base:0,top+(i%3?.6:1.8),.05,i%2?1.1:0)
  })
  m.box(white,0,top+1.1,0,w,2.2,d,'d')
  m.box(0x838b8a,0,top+2.25,0,w-1.2,.06,d-1.2,'d')
  plant(m,0,top+2.3,0,w*.5,d*.4,2.2)
}
export default m=>{
  const s=place(m,ox,oz)
  // Edge 1 of each ring runs from the street end to the courtyard end.
  for(const [id,draw] of [[1283683676,finished],[1455138432,skeleton],[1432619634,third]])
    s.block(id,longEdge(s.outline(id)),(w,d)=>draw(m,w,d))
}
/** The long side whose direction leads towards Omladinskih brigada. */
function longEdge(p){
  let best=0,most=-1e9
  p.forEach(([x,z],i)=>{const [u,v]=p[(i+1)%p.length],d=(u-x)*.85+(v-z)*.52;if(d>most){most=d;best=i}})
  return best
}
