// The older teal blocks of Airport City Belgrade, shared by both halves of the
// business park. Every wall is glass between pale piers which run past the roof.
import {side,curtain,pane,glow,plant,text,tint} from './nbw-kit.mjs'

const pier=0xc3c5c4,teal=0x236f69,deep=0x123f3c,frame=0x6f908c,stone=0xb4b5b3
const H=3.45,base=3.6

function column(m,x,top,foot=true,w=.95){
  m.box(pier,x,(top+1.5+(foot?0:base))/2,.22,w,top+1.5-(foot?0:base),.75,'bd')
  if(!m.near)return
  m.box(0xd9dbda,x,top+1.62,.75,w+.25,.09,1.5,'')
  if(foot)m.face(pier,[x-w*.5,0,1.1],[x+w*.5,0,1.1],[x+w*.5,base,.61],[x-w*.5,base,.61])
}
function ground(m,w){
  pane(m,0x1d3233,0,base/2,.04,w,base)
  if(!m.near)return
  const n=Math.max(1,Math.round(w/2.6))
  for(let i=0;i<=n;i++)m.wall(0x596866,w*(i/n-.5),base/2,.07,.08,base)
  glow(m,0xe9d3a0,0,base-.45,.06,w*.94,.1)
}
/** Pale stone bands between ribbon windows. */
function banded(m,x0,x1,floors){
  const w=x1-x0,x=(x0+x1)/2
  curtain(m,x0,x1,base,floors,H,{glass:teal,band:stone,frame,sill:1.18,z:.2,bay:2.4})
  if(m.near)for(let f=0;f<=floors;f++)m.box(stone,x,base+f*H+(f<floors?.55:-.1),.24,w,f<floors?1.1:.6,.32,'b')
}
function bay(m,x0,x1,floors){
  curtain(m,x0,x1,base,floors,H,{glass:teal,band:deep,frame,bay:2.7})
}
/** One wall of a block. Short returns stay plain glass. */
export function facade(m,w,floors,style){
  const top=base+floors*H
  ground(m,w)
  if(w<8){bay(m,-w/2,w/2,floors);return}
  if(style==='end'){
    const c=[-w/2,-w*.22,w*.2,w/2]
    for(let i=0;i<3;i++)bay(m,c[i],c[i+1],floors)
    for(const x of [-w*.4,-w*.22,w*.2,w*.39])column(m,x,top)
  }else{
    const n=Math.max(2,Math.round(w/7.4))
    for(let i=0;i<n;i++){
      const a=w*(i/n-.5),b=w*((i+1)/n-.5)
      if(style==='court'&&i%2===0)banded(m,a,b,floors);else bay(m,a,b,floors)
      if(i)column(m,a,top,true,i%2?.95:.7)
    }
    for(const s of [-1,1])column(m,s*(w/2-.5),top)
  }
}
/** Open steel trellis along the roof edge. */
export function trellis(m,w,y){
  const c=0x5f7471
  m.box(c,0,y+2.6,-.3,w,.14,.14,'');m.box(c,0,y+2.6,-2.7,w,.14,.14,'')
  if(!m.near)return
  m.box(c,0,y+1.3,-.3,w,.08,.08,'')
  const n=Math.max(1,Math.round(w/3))
  for(let i=0;i<=n;i++){
    const x=(w-.2)*(i/n-.5)
    m.box(c,x,y+1.3,-.3,.12,2.6,.12,'d');m.box(c,x,y+2.6,-1.5,.1,.1,2.4,'')
    if(i<n)m.rod(c,[x,y+2.6,-.3],[x+w/n,y+2.6,-2.7],.045,3)
  }
}
/** The two stepped rows of seven or eight storeys beside the promenade. */
export function stepped(m,s,id,floors,court,signs=[]){
  const pts=s.outline(id),y=s.floor(pts),top=base+floors*H
  m.at(0,y,0,0,()=>m.plan(0x17302e,s.local(pts),-1,top+.5,0x77797a))
  s.walls(pts,y,(w,i)=>{
    const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length],dx=(c-a)/w,dz=(d-b)/w
    // Ends face along the promenade, long walls face it or the car park.
    const end=Math.abs(-dz*.857-dx*-.515)>.7||Math.abs(dz*.857-dx*.515)>.7
    const mx=(a+c)/2,mz=(b+d)/2
    facade(m,w,floors,w>8?(end&&w<20?'end':(court(mx,mz)?'court':'park')):'park')
    if(w>8)trellis(m,w-1.4,top)
    for(const q of signs)if(end&&w>8&&-dz*q.dir[0]+dx*q.dir[1]>.8)
      billboard(m,q,top)
  })
  const mid=pts.reduce((q,[x,z])=>[q[0]+(x-s.ox)/pts.length,q[1]+(z-s.oz)/pts.length],[0,0])
  m.at(mid[0],y,mid[1],.541,()=>plant(m,0,top+.5,0,15,8,2.6))
}
export function billboard(m,q,top,w=7.6,h=1.9){
  m.box(q.base,q.x||0,top+1.55,.3,w,h,.3,'')
  text(m,q.ink,q.word,q.x||0,top+1.55,.48,w*.84,h*.62,true,.19)
}
/** Square eleven storey block with pairs of piers on every side. */
export function tower(m,w,d,floors,signs={}){
  const top=base+floors*H
  m.box(0x17302e,0,(top-.5)/2,0,w-.04,top+1.5,d-.04,'td')
  m.box(0x77797a,0,top+.25,0,w-.04,.02,d-.04,'d')
  for(let k=0;k<4;k++)side(m,w,d,k,s=>{
    ground(m,s)
    const c=[-s/2,-s*.33,-s*.2,s*.18,s*.31,s/2]
    for(let i=0;i<5;i++)bay(m,c[i],c[i+1],floors)
    for(let i=1;i<5;i++)column(m,c[i],top,true,.7)
    for(const e of [-1,1])column(m,e*(s/2-.35),top-.4,true,.7)
    trellis(m,s*.72,top)
    if(signs[k])billboard(m,signs[k],top,s*.4,2.3)
  })
  plant(m,0,top+.3,0,w*.5,d*.45,2.8)
}
/** Promenade in two tones: a dark walk between pale slabs. */
export function promenade(m,s,from,to,width,cross=[]){
  const [ax,az]=from,[bx,bz]=to,L=Math.hypot(bx-ax,bz-az),a=Math.atan2(bz-az,bx-ax)
  m.at(ax-s.ox,0,az-s.oz,a,()=>{
    const n=Math.max(1,Math.round(L/24))
    const h=t=>s.level(ax+(bx-ax)*t,az+(bz-az)*t)
    const strip=(col,z0,z1,dy,x0=0,x1=1)=>{
      const k=Math.max(1,Math.round(n*(x1-x0)))
      for(let i=0;i<k;i++){
        const p=x0+(x1-x0)*i/k,q=x0+(x1-x0)*(i+1)/k
        m.face(col,[p*L,h(p)+dy,z1],[q*L,h(q)+dy,z1],[q*L,h(q)+dy,z0],[p*L,h(p)+dy,z0])
      }
    }
    const saved=m.grain;m.grain=a
    m.finish('slabs',()=>{
      strip(0xf2ecdf,-width/2,width/2,.13)
      strip(0xa7a59e,-2.9,2.9,.15)
      for(const t of cross)strip(0xbdb7aa,-width/2,width/2,.145,Math.max(0,t-3/L),Math.min(1,t+3/L))
    })
    m.grain=saved
    if(!m.near)return
    // Curbed beds with clipped shrubs, benches and low lamps.
    const beds=Math.floor(L/13)
    for(let i=0;i<beds;i++){
      const t=(i+.5)/beds,x=t*L,y=h(t)
      if(cross.some(c=>Math.abs(c-t)*L<8))continue
      for(const e of [-1,1]){
        const z=e*(width/2-3.1)
        m.box(0xcac4b6,x,y+.22,z,5.4,.3,2.2,'d')
        m.finish('foliage',()=>{for(let j=0;j<3;j++)m.ball(tint(0x86a457,.8+.35*m.random()),x-1.7+j*1.7,y+.62,z,.95,.55,.85,6,4)})
        if((i+(e>0))%2){
          m.box(0x7a5b3d,x+5,y+.62,z,2.1,.09,.6,'')
          for(const q of [-.8,.8])m.box(0x6b7070,x+5+q,y+.34,z,.1,.5,.5,'d')
        }else{
          m.rod(0xc7cbca,[x+5,y,z],[x+5,y+4.1,z],.06,5)
          m.drum(0xc7cbca,x+5,y+4.2,z,.34,.12,8)
          m.lit(()=>m.drum(0xffeec4,x+5,y+4.09,z,.25,.1,6))
        }
      }
    }
  })
}
