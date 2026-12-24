// Shop rows, open stalls and gates shared by the Skadarlija and Đeram markets.
import {pi,lerp,mix} from './kit.mjs'
import {edge,word} from './banovo-kit.mjs'
import {up,away,sides} from './monument-kit.mjs'

const glass=0x3b494e,frame=0x4a4f4d,steel=0x8b938f
const produce=[0xe2553a,0xf2ae38,0x93b84a,0xf0e8d2,0xb04a68,0x6ea648,0xf0da48]
const blooms=[0xd8486a,0xf0e4e6,0xe2a32f,0xb04a92,0xd9402f,0xf2d35a]

function awning(m,w,y,col,stripe,reach=1.35){
  m.finish('canvas',()=>cloth(m,w,y,col,stripe,reach))
}
function cloth(m,w,y,col,stripe,reach){
  const n=m.near&&stripe?Math.max(4,Math.round(w/.42)):1
  for(let i=0;i<n;i++){
    const a=w*i/n,b=w*(i+1)/n,c=i%2?stripe:col
    up(m,c,[a,y+.42,.08],[b,y+.42,.08],[b,y,reach],[a,y,reach])
    m.face(c,[a,y-.2,reach],[b,y-.2,reach],[b,y,reach],[a,y,reach])
  }
  away(m,mix(col,0xffffff,.25),[0,40,0],[0,y+.38,.08],[w,y+.38,.08],[w,y-.03,reach],[0,y-.03,reach])
}
// Buckets of flowers on a stepped stand.
export function flowers(m,w,y,z=.45){
  if(!m.near){m.box(0x9c5a68,w/2,y+.4,z+.3,w*.8,.7,.8,'d');return}
  const n=Math.max(2,Math.floor(w/.36))
  for(let r=0;r<3;r++){
    m.box(0x5a5348,w/2,y+.36-r*.12,z+r*.36,w,.72-r*.24,.34,'d')
    for(let i=0;i<n;i++){
      const x=(i+.3+m.random()*.4)*w/n,h=y+.72-r*.24,q=z+r*.36,k=m.random()
      m.drum([0x2f3b36,0xc9c6bb,0x466a52][i%3],x,h+.1,q,.09,.22,5,.12)
      if(k<.8)m.finish('flowers',()=>m.ball(m.shade(blooms[Math.floor(k*83)%6],.16),x,h+.29,q,.19,.16,.18,5,3))
      else m.ball(m.shade(0x46693a,.2),x,h+.27,q,.16,.13,.15,5,3)
    }
  }
}
export function crates(m,w,y,z=.6){
  const n=Math.max(1,Math.floor(w/.62))
  for(let i=0;i<n;i++){
    const x=(i+.5)*w/n
    m.finish('boards',()=>m.box(i%3?0xc9a268:0x3f8a60,x,y+.36,z,.55,.72,.5,'d'))
    if(m.near)m.finish('fruit',()=>m.ball(m.shade(produce[(i*3+7)%7],.1),x,y+.7,z,.26,.16,.24,6,3))
  }
}
// One shop front in the plane z=0 between x=0 and x=w.
export function front(m,w,y,u){
  const top=u.top??2.45
  // Named shops show their stock, the others plain glass.
  const pane=()=>m.wall(u.name?0xf2efe6:glass,w/2,y+top/2+.13,.05,w-.42,top-.3)
  if(u.name)m.finish('shelves',pane);else m.reflect(pane)
  if(u.band!==null)m.box(u.band??0x376b4b,w/2,y+top+.32,.09,w-.06,.54,.2,'b')
  if(u.awning)awning(m,w-.1,y+top-.4,u.awning,u.stripe)
  if(!m.near)return
  const n=Math.max(2,Math.round(w/1.25)),f=u.frame??frame
  for(let i=0;i<=n;i++)m.box(f,.21+(w-.42)*i/n,y+top/2+.13,.08,.07,top-.3,.09,'bd')
  
  if(u.plinth)m.dressed(()=>m.box(u.plinth,w/2,y+.4,.1,w-.1,.7,.12,'b'));else m.box(f,w/2,y+.42,.1,w-.4,.55,.1,'b')
  m.wall(f,w/2,y+top*.76,.1,w-.42,.06)
  if(u.name){
    const h=Math.min(.36,(w-.5)/(u.name.length*1.08))
    m.lit(()=>word(m,u.ink??0xf4f1e6,u.name,w/2,y+top+.32-h/2,.205,h,.16))
  }
  if(u.goods==='flowers')flowers(m,w-.4,y,.4)
  if(u.goods==='crates')crates(m,w-.5,y)
}
// A run of shops from a to b, stepping with the pavement. Fronts look to the
// right of the direction of travel on a map with north upwards.
export function shops(m,{at,level},[ax,az,bx,bz,depth],units){
  const total=units.reduce((s,u)=>s+u.w,0)
  let s=0
  for(const u of units){
    const p=t=>[lerp(ax,bx,t/total),lerp(az,bz,t/total)],a=p(s),b=p(s+u.w)
    s+=u.w
    const y=Math.max(level(...a),level(...b))+.02,h=u.h??3.35
    edge(m,at(...a),at(...b),w=>{
      m.box(u.wall??0xd9d5c8,w/2,y+h/2-1,-depth/2,w,h+2,depth,'td')
      m.finish('sheet',()=>m.box(u.roof??0x8a918d,w/2,y+h+.1,-depth/2+.25,w+.06,.2,depth+.75))
      if(u.crown){
        // Tall painted parapet above the canopies.
        m.finish('sheet',()=>m.box(u.crown,w/2,y+h+.62,.35,w+.04,.9,.12));m.box(0xd7dbd6,w/2,y+h+1.1,.35,w+.06,.07,.18)
      }
      if(m.near)m.rod(0x9aa09c,[.09,y,.12],[.09,y+h,.12],.04,5)
      front(m,w,y,u)
    })
  }
}
// A free-standing market building over a surveyed outline, glazed all round.
export function block(m,{at,level},pts,o){
  const c=pts.reduce((s,p)=>[s[0]+p[0]/pts.length,s[1]+p[1]/pts.length],[0,0])
  const y=Math.max(...pts.map(p=>level(...p)))+.02,h=o.h??3.3,q=pts.map(p=>at(...p)),mid=at(...c)
  const grow=k=>q.map(([x,z])=>{const l=Math.hypot(x-mid[0],z-mid[1]);return [mid[0]+(x-mid[0])*(1+k/l),mid[1]+(z-mid[1])*(1+k/l)]})
  const wall=()=>m.plan(o.wall??0xdedbd1,q,y-2.5,y+h)
  if(o.clad)m.finish('sheet',wall);else wall()
  m.plan(o.roof??0x868c88,grow(.45),y+h,y+h+.2)
  if(o.rise){
    const g=grow(.45)
    m.finish('sheet',()=>{for(let i=0;i<g.length;i++){const a=g[i],b=g[(i+1)%g.length];up(m,o.roof,[a[0],y+h+.2,a[1]],[b[0],y+h+.2,b[1]],[mid[0],y+h+o.rise,mid[1]],[mid[0],y+h+o.rise,mid[1]])}})
  }
  let k=o.seed??0
  for(let i=0;i<pts.length;i++){
    let a=pts[i],b=pts[(i+1)%pts.length]
    const l=Math.hypot(a[0]-b[0],a[1]-b[1])
    if(l<2.3||o.skip?.includes(i))continue
    if(-(b[1]-a[1])*((a[0]+b[0])/2-c[0])+(b[0]-a[0])*((a[1]+b[1])/2-c[1])<0)[a,b]=[b,a]
    const n=m.near?Math.max(1,Math.round(l/(o.bay??3.4))):1
    for(let j=0;j<n;j++){
      const p=t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
      const u=o.units[k++%o.units.length]
      edge(m,at(...p(j/n)),at(...p((j+1)/n)),w=>{
        if(m.near&&j===0)m.rod(0xb9beba,[.1,y,.13],[.1,y+h,.13],.045,5)
        front(m,w,y,u)
      })
    }
  }
}
// Trays along one counter, each with a few small heaps.
export function heaps(m,seed,z,y=1.06){
  for(let j=0;j<4;j++){
    const col=produce[(j*2+seed*3+7)%7],x=-.96+j*.64
    m.finish('boards',()=>m.box(0xa88f66,x,y,z,.56,.07,.8,'d'))
    // One low mound of fruit, with the fruit itself in the texture.
    m.finish('fruit',()=>m.ball(m.shade(col,.1),x,y+.02,z,.29,.17,.42,6,3))
  }
}
// Double rows of stalls below a light pitched canopy on a steel frame.
export function stands(m,{at,level},[x,z,length,yaw],o){
  const c=Math.cos(yaw),s=Math.sin(yaw),n=Math.round(length/3),w=o.width??2.5
  for(let i=0;i<n;i++){
    const d=(i-(n-1)/2)*3,px=x+c*d,pz=z+s*d,[u,v]=at(px,pz)
    m.at(u,level(px,pz),v,yaw,()=>{
      const col=o.roof[i%o.roof.length]
      for(const k of sides){
        const q=[[-1.52,2.35,k*w],[1.52,2.35,k*w],[1.52,3.15,0],[-1.52,3.15,0]]
        m.finish('sheet',()=>up(m,col,...q));away(m,mix(col,0xffffff,.5),[0,30,0],...q.map(([a,b,e])=>[a,b-.05,e]))
        m.box(o.table,0,.38,k*1.15,2.6,1.2,1,'d');m.box(0xb9beba,0,1,k*1.15,2.7,.06,1.1)
        if(!m.near)continue
        m.box(o.trim,0,2.3,k*w,3.04,.16,.05)
        m.rod(o.trim,[-1.5,-.4,k*1.75],[-1.5,2.55,k*1.75],.045,5)
        m.rod(o.trim,[-1.5,3.05,0],[-1.5,2.27,k*w],.035,4)
        if(o.panel)m.wall(o.panel,0,.5,k*1.15+.51,2.3,.7)
        if((i*3+k)%7===3)continue
        heaps(m,i+k,k*1.15)
      }
    })
  }
}
// Asphalt over a four-sided yard, following the ground.
export function yard(m,{at,level},[a,b,c,d],col=0x6a6b69){
  m.finish('asphalt',()=>paved(m,{at,level},[a,b,c,d],col))
}
function paved(m,{at,level},[a,b,c,d],col){
  const n=m.near?12:4,p=(s,t)=>{
    const [x,z]=[0,1].map(i=>lerp(lerp(a[i],b[i],s),lerp(d[i],c[i],s),t)),[u,v]=at(x,z)
    return [u,level(x,z)+.035,v]
  }
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)up(m,m.near?m.shade(col,.05):col,p(i/n,j/n),p((i+1)/n,j/n),p((i+1)/n,(j+1)/n),p(i/n,(j+1)/n))
}
export function parasol(m,{at,level},x,z,col=0xe9e7dd,r=1.7){
  const [u,v]=at(x,z),y=level(x,z)
  m.finish('canvas',()=>m.lathe(col,u,y+2.15,v,[[r,0],[r*.98,.08],[.05,.72],[0,.74]],m.near?8:4,.3,false))
  if(m.near){m.lathe(mix(col,0x505050,.3),u,y+2.13,v,[[0,.6],[r*.97,0]],8,.3,false);m.rod(steel,[u,y-.1,v],[u,y+2.8,v],.035,5)}
}
// Green and white board of the city markets on a steel portal.
export function gate(m,{at,level},a,b,lines,h=3.6){
  const y=Math.max(level(...a),level(...b))
  edge(m,at(...a),at(...b),w=>{
    for(const x of [0,w])m.box(0x3c423f,x,y+h/2-.2,0,.14,h+.4,.14,'d')
    m.box(0xeeeee6,w/2,y+h-.32,0,w+.1,.95,.12);m.box(0x6fae3c,w/2,y+h-.02,0,w+.12,.36,.14)
    if(!m.near)return
    for(const r of [0,pi])m.at(w/2,y+h,0,r,()=>{
      m.lit(()=>{
        const f=(t,v,e,ink)=>word(m,ink,t,0,v,.08,Math.min(e,(w-.3)/(t.length*1.08)),.17)
        f(lines[0],-.13,.24,0xf7f8f2);f(lines[1],-.62,.32,0x3f7a34)
      })
    })
  })
}
