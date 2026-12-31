// Aerodrom Nikola Tesla. Aircraft, jet bridges and walls for the terminal and
// the hangars. An aircraft points along +z with its nose wheel near z = 0.
import {MeshBook,sin,cos,pi,tau,range,lerp,tint} from './kit.mjs'
import {level,edge} from './istok-kit.mjs'
import {ribbon} from './banovo-kit.mjs'
export {level,edge,ribbon}

export const WHITE=0xeef0ef,PANEL=0xc9cdcd,GRAPHITE=0x3d444a,GLASS=0x3c5566
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
/** A quad that shows its face towards `out`. */
export function quad(m,col,a,b,c,d,out){
  const n=cross(minus(c,a),minus(d,b)),s=n[0]*out[0]+n[1]*out[1]+n[2]*out[2]
  if(s>=0)m.face(col,a,b,c,d);else m.face(col,d,c,b,a)
}
/** Rings of an ellipse along z: [z, y, half width, half height]. */
export function hull(m,col,rings,n){
  const pt=([z,y,w,h],a)=>[w*sin(a),y-h*cos(a),z]
  for(let i=1;i<rings.length;i++){
    const p=rings[i-1],q=rings[i],dz=q[0]-p[0],slope=(q[3]-p[3])/dz
    for(let k=0;k<n;k++){
      const a=tau*k/n,b=tau*(k+1)/n,mid=(a+b)/2
      const nor=t=>{const v=[sin(t),-cos(t),-slope],l=Math.hypot(...v);return v.map(x=>x/l)}
      const c=typeof col==='function'?col((p[0]+q[0])/2,-cos(mid)):col
      const [A,B,C,D]=[pt(p,a),pt(p,b),pt(q,b),pt(q,a)],na=nor(a),nb=nor(b)
      const g=cross(minus(C,A),minus(D,B)),o=g[0]*sin(mid)-g[1]*cos(mid)
      if(o>=0)m.face(c,A,B,C,D,na,nb,nb,na);else m.face(c,D,C,B,A,na,nb,nb,na)
    }
  }
}
/** A tapered slab between a root and a tip: [x, y, z of the front edge, chord, thickness]. */
export function wing(m,col,root,tip,upright=false){
  const ends=[root,tip].map(([x,y,z,c,t])=>{
    const o=upright?[t/2,0]:[0,t/2]
    // The leading edge lies forward, at the higher z.
    return {top:[[x+o[0],y+o[1],z-c*.3],[x+o[0]*.2,y+o[1]*.2,z-c]],low:[[x-o[0],y-o[1],z-c*.3],[x-o[0]*.2,y-o[1]*.2,z-c]],nose:[x,y,z]}
  })
  const [r,t]=ends,up=upright?[1,0,0]:[0,1,0],down=up.map(v=>-v)
  quad(m,col,r.top[0],r.top[1],t.top[1],t.top[0],up)
  quad(m,col,r.low[0],r.low[1],t.low[1],t.low[0],down)
  quad(m,tint(col,.96),r.nose,r.top[0],t.top[0],t.nose,[up[0],up[1],.6])
  quad(m,tint(col,.9),r.nose,r.low[0],t.low[0],t.nose,[down[0],down[1],.6])
  quad(m,tint(col,.8),r.top[1],r.low[1],t.low[1],t.top[1],[0,0,-1])
  m.face(col,t.nose,t.top[0],t.top[1],t.low[0]);m.face(col,t.low[0],t.top[1],t.top[0],t.nose)
}
function wheels(m,x,z,r,w,y,pair=.45){
  for(const s of pair?[-1,1]:[0])m.rod(0x25272a,[x+s*pair-w/2,r,z],[x+s*pair+w/2,r,z],r,m.near?12:6,r,true)
  m.rod(0xb9bdc0,[x,r,z],[x,y,z],.13,6)
}
function engine(m,x,y,z,r,l,col){
  const n=m.near?18:9
  hull(m,(zz)=>zz>z-.35?0xc8ccd0:col,[[z-l,y,r*.55,r*.55],[z-l*.45,y,r*.96,r*.96],[z-l*.2,y,r*1.04,r*1.04],[z-.3,y,r,r],[z,y,r*.9,r*.9]],n)
  // The fan, set back in the intake.
  for(let i=0;i<n;i++){
    const a=tau*i/n,b=tau*(i+1)/n,p=t=>[x0+r*.9*cos(t),y+r*.9*sin(t),z-.12]
    const x0=0;m.tri(i%2?0x34383c:0x24282b,[0,y,z-.04],p(a),p(b))
  }
  hull(m,0x5b5f63,[[z-l*1.18,y,r*.2,r*.2],[z-l,y,r*.45,r*.45]],n)
}
// Lengths and spans of the types that stand at Belgrade.
export const types={
  // name: length, span, radius, height of the axis, tail height, engine radius
  a319:{long:33.8,span:34.1,r:1.98,axis:3.75,tail:11.8,engine:1.12},
  a320:{long:37.6,span:35.8,r:1.98,axis:3.75,tail:11.8,engine:1.12},
  a330:{long:58.8,span:60.3,r:2.82,axis:5.2,tail:17.4,engine:1.65},
  atr:{long:27.2,span:27.1,r:1.43,axis:2.35,tail:7.7,prop:true},
}
/** `paint`: fuselage, belly, tail and engines. */
export const liveries={
  serbia:{body:0xf2f3f3,belly:0xdfe2e4,tail:0x1c2f5c,flash:0xb32433,engine:0x1c2f5c},
  white:{body:0xf4f4f2,belly:0xc8ccd0,tail:0xf0f0ee,flash:0x4d7fb0,engine:0xe5e7e8},
  yellow:{body:0xf1f2f1,belly:0xd6d9db,tail:0xe2b52a,flash:0x27457f,engine:0xe9ebec},
  green:{body:0xf3f4f3,belly:0xd8dcda,tail:0x2f7d52,flash:0xf0f0f0,engine:0xeceeed},
  magenta:{body:0xf4f3f4,belly:0xdcdcdf,tail:0xa82a74,flash:0x3b2563,engine:0xa82a74},
}
export function plane(m,site,x,z,yaw,type='a320',livery='serbia',steps=false){
  const {long:L,span:S,r:R,axis:Y,tail:H,engine:E,prop}=types[type],c=liveries[livery]
  m.at(x,0,z,yaw,()=>{
    // The aprons are level enough for one plane through the three legs.
    const g=level(m,site,0,-L*.35)+.02
    m.at(0,g,0,0,()=>{
      const n=m.near?20:10,nose=L*.14,back=z=>nose-z*L
      const body=(zz,up)=>up<-.55?c.belly:zz<back(.86)&&up>-.2?c.tail:c.body
      hull(m,body,[[back(1),Y+R*.72,R*.1,R*.13],[back(.96),Y+R*.62,R*.32,R*.36],[back(.88),Y+R*.38,R*.62,R*.66],[back(.78),Y+R*.13,R*.88,R*.89],[back(.7),Y,R,R],
        [back(.5),Y,R,R],[back(.3),Y,R,R],[back(.12),Y,R,R],[back(.07),Y-.02*R,R*.9,R*.91],[back(.03),Y-.1*R,R*.64,R*.65],[back(.01),Y-.17*R,R*.36,R*.36],[back(0),Y-.2*R,R*.08,R*.08]].map(r=>r),n)
      const root=back(prop?.38:.36),sweep=prop?.02:.46,half=S/2,chord=prop?2.6:L*.185,high=prop?Y+R*.93:Y-R*.55
      for(const s of [-1,1]){
        const tip=[s*half,high+(prop?.1:half*.09),root-(half-R)*sweep-(prop?.4:.8),prop?1.5:chord*.24,.16]
        wing(m,0xc4c9cd,[s*R*.55,high,root,chord,R*.24],tip)
        if(!prop)wing(m,c.tail,[tip[0],tip[1],tip[2],tip[3],.1],[tip[0]+s*.45,tip[1]+2.3,tip[2]-1.4,.7,.06],true)
        const span=S*.175
        wing(m,0xd5d9dc,prop?[0,H-.25,back(.905),2,.22]:[s*R*.3,Y+R*.6,back(.875),L*.095,.3],prop?[s*3.7,H-.25,back(.915),1.2,.12]:[s*span,Y+R*.95,back(.875)-span*.6,L*.035,.12])
        if(prop){
          const ex=s*4.05,ey=high-.45,ez=root+1.9
          m.at(ex,0,0,0,()=>{
            hull(m,c.body,[[ez-5.6,ey+.1,.2,.2],[ez-3.4,ey,.62,.7],[ez-.6,ey,.62,.7],[ez,ey,.36,.38],[ez+.5,ey,.05,.05]],m.near?14:7)
            for(let i=0;i<6;i++){const a=tau*i/6+.2;m.at(0,ey,ez+.12,0,()=>{
              const p=[1.92*cos(a),1.92*sin(a),0],w=[-sin(a)*.14,cos(a)*.14,.05]
              for(const k of [1,-1])m.face(0x33373b,[-w[0]*k,-w[1]*k,-w[2]],[p[0]-w[0]*k,p[1]-w[1]*k,-w[2]],[p[0]+w[0]*k,p[1]+w[1]*k,w[2]],[w[0]*k,w[1]*k,w[2]])
            })}
            wheels(m,s*-2,root-1.6,.42,.26,high-1.4,.25)
          })
        }else{
          const ex=s*(type==='a330'?9.4:5.75),ey=high-E*1.02+Math.abs(ex)*.06,ez=root-(Math.abs(ex)-R)*sweep+E*1.9
          m.at(ex,0,0,0,()=>{
            engine(m,0,ey,ez,E,E*3.3,c.engine)
            m.box(0xc4c9cd,0,ey+E*.95,ez-E*2.6,.3,E*.7,E*3)
          })
          wheels(m,s*(type==='a330'?5.3:3.8),root-chord*.72,type==='a330'?.7:.58,.42,high,.5)
        }
      }
      wheels(m,0,0,prop?.32:.38,.2,Y-R*.7,.22)
      wing(m,c.tail,[0,Y+R*.7,back(prop?.79:.8),prop?4.4:L*.17,.42],[0,H,back(prop?.905:.925),prop?2:L*.06,.2],true)
      if(m.near){
        const at=(s,y,zz,h,w,k=1.012)=>{
          const e=Math.min(1,(y-Y)/R),q=(e2)=>{const a=Math.asin(Math.max(-1,Math.min(1,e2)));return [s*R*k*cos(a),Y+R*k*sin(a)]}
          const [x0,y0]=q(e-h/2/R),[x1,y1]=q(e+h/2/R)
          return [[x0,y0,zz-w/2],[x0,y0,zz+w/2],[x1,y1,zz+w/2],[x1,y1,zz-w/2]]
        }
        for(const s of [-1,1]){
          for(let zz=back(.13);zz>back(.8);zz-=prop?.79:.53)quad(m,0x2a3640,...at(s,Y+R*.24,zz,.34,.24),[s,0,0])
          // Doors, front and rear.
          for(const d of prop?[.12,.8]:[.105,.79])quad(m,tint(c.body,.86),...at(s,Y+R*.12,back(d),1.75,.82,1.007),[s,0,0])
          // The windscreen wraps round the nose.
          m.reflect(()=>quad(m,0x1d2831,[s*R*.1,Y+R*.56,back(.055)+.1],[s*R*.62,Y+R*.3,back(.062)+.05],[s*R*.52,Y+R*.12,back(.041)+.06],[s*R*.1,Y+R*.2,back(.034)+.1],[s*.5,.6,1]))
          // A coloured flash along the rear of the cabin.
          quad(m,c.flash,...at(s,Y+R*.34,back(.835),R*.55,L*.018,1.01),[s,.2,0])
        }
        if(steps)m.at(R+.2,0,back(.105),pi/2,()=>stairs(m,Y-R*.5))
      }
    })
  })
}
/** Passenger steps, climbing towards -z. */
export function stairs(m,top){
  const n=Math.round(top/.2)
  for(let i=0;i<n;i++)m.box(0xb9bdbf,0,(i+.5)*top/n,.6+(n-i-.5)*.29,1.5,top/n,.31,'d')
  m.box(0xb9bdbf,0,top-.1,0,1.9,.2,1.4)
  for(const s of [-1,1])m.rod(0xe8eaea,[s*.78,1,.6+n*.29],[s*.78,top+1,.3],.05,5)
  m.box(0xf0b429,0,.45,.6+n*.14,1.7,.5,n*.22)
}
/** A jet bridge from a door in the wall (local) to the front left door of an aircraft. */
export function bridge(m,site,a,b,floor){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),end=3.2
  m.at(a[0],0,a[1],yaw,()=>{
    const tube=(x0,x1,y0,y1,w,h,col)=>{
      for(const s of [-1,1]){
        quad(m,col,[x0,y0,s*w/2],[x1,y1,s*w/2],[x1,y1+h,s*w/2],[x0,y0+h,s*w/2],[0,0,s])
        const g=()=>quad(m,GLASS,[x0+.3,y0+h*.32,s*(w/2+.03)],[x1-.3,y1+h*.32,s*(w/2+.03)],[x1-.3,y1+h*.8,s*(w/2+.03)],[x0+.3,y0+h*.8,s*(w/2+.03)],[0,0,s])
        m.near?m.reflect(g):g()
      }
      quad(m,WHITE,[x0,y0+h,-w/2],[x1,y1+h,-w/2],[x1,y1+h,w/2],[x0,y0+h,w/2],[0,1,0])
      quad(m,GRAPHITE,[x0,y0,-w/2],[x1,y1,-w/2],[x1,y1,w/2],[x0,y0,w/2],[0,-1,0])
      quad(m,col,[x1,y1,-w/2],[x1,y1,w/2],[x1,y1+h,w/2],[x1,y1+h,-w/2],[1,0,0])
    }
    const mid=l*.52,y=(t)=>lerp(floor,end,t)
    tube(0,mid,y(0),y(.52),3.1,2.9,WHITE)
    tube(mid-1,l-2.4,y(.5),end,2.7,2.55,0xe3e5e5)
    m.box(WHITE,l-1.2,end+1.35,0,3.4,2.8,3.6)
    m.box(GRAPHITE,l+.55,end+1.3,0,.5,2.5,3)
    const g=level(m,site,l-5,0)
    for(const s of [-1,1]){
      m.rod(0x9aa0a4,[l-5,g+.5,s*1.2],[l-5,end,s*1.2],.17,6)
      m.rod(0x25272a,[l-5,g+.5,s*1.2-.2],[l-5,g+.5,s*1.2+.2],.5,m.near?12:6,.5,true)
    }
    m.box(0x9aa0a4,l-5,g+.75,0,.4,.3,2.6)
    m.box(0x9aa0a4,2,(floor+level(m,site,2,0))/2-.2,0,.7,floor-level(m,site,2,0)+1,.7)
  })
}
/** Cut a plan along a line, keeping the side where n·p <= d. */
export function clip(plan,n,d){
  const out=[],side=p=>n[0]*p[0]+n[1]*p[1]-d
  plan.forEach((p,i)=>{
    const q=plan[(i+1)%plan.length],a=side(p),b=side(q)
    if(a<=0)out.push(p)
    if(a<0&&b>0||a>0&&b<0)out.push([lerp(p[0],q[0],a/(a-b)),lerp(p[1],q[1],a/(a-b))])
  })
  return out
}
