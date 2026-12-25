// Shared parts for the historic buildings of the old town. Church windows are
// plain dark panes, so a church needs a single draw and stays dark at night.
import {pi,tau,sin,cos,lerp,tint} from './kit.mjs'
import {place,up,away} from './monument-kit.mjs'
import {edge,under} from './novi-kit.mjs'
import {around} from './nbe-kit.mjs'
export {place,up,away,edge,around,under}
export const sides=[-1,1]

const area=p=>p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0)
// Plan moved outwards by d, with mitred corners. Neighbouring points must differ.
export function grow(pts,d){
  const s=area(pts)>0?1:-1,n=pts.length
  const normal=i=>{const [x,z]=pts[i],[u,v]=pts[(i+1)%n],l=Math.hypot(u-x,v-z);return [s*(v-z)/l,s*(x-u)/l]}
  return pts.map(([x,z],i)=>{
    const [a,b]=normal((i+n-1)%n),[c,e]=normal(i),k=d/Math.max(.3,1+a*c+b*e)
    return [x+(a+c)*k,z+(b+e)*k]
  })
}
// Moulding or eave around a plan, with a visible underside.
export function band(m,col,pts,y0,y1,out,roof=col){
  const p=grow(pts,out);m.plan(col,p,y0,y1,roof)
  if(out>.12&&y0>1)under(m,tint(col,.9),p,y0)
}
export const box4=(w,d,x=0,z=0)=>[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]]
const pane=(m,glass,fn)=>glass?m.reflect(fn):fn()

// Round-headed window: pane, frame bars and a stone surround.
export function arched(m,x,b,z,w,h,{col=0x26292b,trim,frame,glass=false,out=.12,wide=.16,bars=3,sill=true}={}){
  const r=w/2,y=b+h-r
  pane(m,glass,()=>m.archFill(col,x,y,z+.02,r,r,m.near?10:5,h-r))
  if(trim!==undefined&&m.near)m.arch(trim,x,y,z+out,r,r,wide,out,10,h-r)
  if(!m.near)return
  if(frame!==undefined){
    m.wall(frame,x,b+h/2,z+.05,.07,h);for(let i=1;i<=bars;i++)m.wall(frame,x,b+(h-r)*i/bars,z+.045,w,.06)
  }
  if(sill&&trim!==undefined)m.box(trim,x,b-.08,z+.12,w+.4,.16,.26,'b')
}
export function square(m,x,b,z,w,h,{col=0x26292b,trim,frame,glass=false,out=.1,wide=.14,bars=2,sill=true}={}){
  pane(m,glass,()=>m.wall(col,x,b+h/2,z+.02,w,h))
  if(!m.near)return
  if(trim!==undefined){
    for(const s of sides)m.box(trim,x+s*(w+wide)/2,b+h/2,z+out/2,wide,h,out,'btd')
    m.box(trim,x,b+h+wide/2,z+out/2,w+2*wide,wide,out,'b')
    if(sill)m.box(trim,x,b-.07,z+.1,w+.36,.14,.24,'b')
  }
  if(frame!==undefined){
    m.wall(frame,x,b+h/2,z+.05,.07,h);for(let i=0;i<=bars;i++)m.wall(frame,x,b+h*i/(bars||1),z+.045,w,.06)
  }
}
export function clock(m,x,y,z,r,face=0xe9e6dc,hands=0x23211f,rim=hands){
  m.archFill(face,x,y,z,r,r,m.near?12:6);m.archFill(face,x,y,z,-r,-r,m.near?12:6)
  if(!m.near)return
  m.arch(rim,x,y,z+.05,r*.96,r*.96,r*.12,.06,20,0,0,tau)
  for(let i=0;i<12;i++){const a=tau*i/12;m.rod(hands,[x+sin(a)*r*.7,y+cos(a)*r*.7,z+.02],[x+sin(a)*r*.86,y+cos(a)*r*.86,z+.02],.035*r,3)}
  for(const [a,l] of [[-.96,.5],[.62,.74]])m.rod(hands,[x,y,z+.03],[x+sin(a)*r*l,y+cos(a)*r*l,z+.03],.045*r,3)
}
export function urn(m,col,x,y,z,s=1){
  m.box(col,x,y+.14*s,z,.62*s,.28*s,.62*s,'d')
  const p=[[.2,.28],[.14,.42],[.36,.72],[.42,1.05],[.33,1.24],[.36,1.32],[.12,1.52],[.1,1.66],[0,1.74]]
  m.lathe(col,x,y,z,(m.near?p:[p[0],p[3],p[8]]).map(([r,h])=>[r*s,h*s]),m.near?10:5)
}
// Skin through a stack of [scale,height,colour] with one plan shape. The
// colour of a level belongs to the course below it; it may depend on the side.
export function loft(m,x,y,z,shape,levels){
  const n=shape.length
  for(let j=1;j<levels.length;j++){
    const [a,h]=levels[j-1],[b,k,col]=levels[j]
    for(let i=0;i<n;i++){
      const p=shape[i],q=shape[(i+1)%n],c=typeof col==='function'?col(i):col
      const A=[x+p[0]*a,y+h,z+p[1]*a],B=[x+q[0]*a,y+h,z+q[1]*a],C=[x+q[0]*b,y+k,z+q[1]*b],D=[x+p[0]*b,y+k,z+p[1]*b]
      if(a>.001)m.tri(c,A,B,C)
      if(b>.001)m.tri(c,A,C,D)
    }
  }
}
// Unit square with cut corners, each long side in k strips. Counter-clockwise
// from above, as loft expects.
export function chamfer(k=1,cut=.3){
  const c=1-cut,out=[]
  for(let s=0;s<4;s++){
    const a=s*pi/2,C=Math.round(cos(a)),S=Math.round(sin(a))
    for(let i=0;i<=k;i++){const u=lerp(-c,c,i/k);out.push([C*u+S,-S*u+C])}
  }
  return out
}
// Standing robed figure. Arms: [x,y,z] of each hand in figure units, y up to 1.
export function figure(m,col,x,y,z,h,left=[-.16,.42,.1],right=[.16,.42,.1],turn=0){
  m.at(x,y,z,turn,()=>{
    const n=m.near?9:5,p=[[.19,0],[.17,.14],[.13,.44],[.1,.6],[.15,.74],[.13,.82],[.05,.855],[0,.86]]
    m.lathe(col,0,0,0,(m.near?p:[p[0],p[2],p[4],p[7]]).map(([r,k])=>[r*h,k*h]),n)
    m.ball(col,0,.92*h,.01*h,.058*h,.078*h,.065*h,m.near?8:5,m.near?6:4)
    if(!m.near)return
    for(const [s,q] of [[-1,left],[1,right]]){
      const a=[s*.13*h,.78*h,0],b=[q[0]*h,q[1]*h,q[2]*h],e=[lerp(a[0],b[0],.5)+s*.05*h,lerp(a[1],b[1],.5)-.03*h,lerp(0,b[2],.4)]
      m.rod(col,a,e,.045*h,5,.036*h);m.rod(col,e,b,.036*h,5,.024*h)
    }
  })
}
// Iron railing between piers on a low stone wall, following the ground.
export function fence(m,at,level,pts,{wall=.9,rail=1.45,step=4,stone=0xd8d2c4,cap=tint(stone,1.06),iron=0x2b2e30,pier=.62,gap=.24,tip=0,closed=true}={}){
  for(let i=1;i<pts.length;i++){
    const p=pts[i-1],q=pts[i],n=Math.max(1,Math.round(Math.hypot(p[0]-q[0],p[1]-q[1])/step))
    for(let k=0;k<n;k++){
      const f=t=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)],a=f(k/n),b=f((k+1)/n),ya=level(...a),yb=level(...b),y=Math.max(ya,yb),lo=Math.min(ya,yb)
      edge(m,at(...a),at(...b),w=>{
        m.box(stone,0,(y+wall+lo-.6)/2,0,w,y+wall-lo+.6,.42,'d');m.box(cap,0,y+wall+.05,0,w,.1,.54)
        const post=u=>{m.box(stone,u,(y+wall+rail+lo-.6)/2,0,pier,y+wall+rail-lo+.6,pier,'d');m.box(cap,u,y+wall+rail+.06,0,pier+.2,.14,pier+.2)}
        if(pier){post(-w/2);if(closed&&i===pts.length-1&&k===n-1)post(w/2)}
        if(!rail)return
        for(const h of [.14,rail-.22])m.box(iron,0,y+wall+h+.05,0,w,.05,.05,'b')
        if(!m.near){m.wall(iron,0,y+wall+rail/2,.01,w,.1);return}
        const c=Math.floor((w-pier)/gap)
        for(let j=0;j<c;j++){
          const u=-w/2+pier/2+(j+.5)*(w-pier)/c
          m.box(iron,u,y+wall+rail/2,0,.03,rail-.02,.03,'btd')
          if(tip)m.tri(tip,[u-.035,y+wall+rail-.02,0],[u+.035,y+wall+rail-.02,0],[u,y+wall+rail+.15,0])
        }
      })
    }
  }
}
// Walls in courses, so that shade below an eave or at the ground stays there
// and does not spread over the whole height.
export function walls(m,col,pts,b,t,{foot=1.1,head=1.3,roof=col,holes=[],cols=5,skip}={}){
  const rows=[b,...(b+foot<t-head?[Math.max(b+foot,foot),t-head]:[]),t].filter((v,i,a)=>!i||v>a[i-1])
  m.plan(col,pts,t-.02,t,roof,holes)
  around(m,pts,(w,p,q,i)=>{
    if(skip?.(i,p,q))return
    const n=m.near?Math.max(1,Math.round(w/cols)):1
    for(let j=1;j<rows.length;j++)m.wall(col,0,(rows[j-1]+rows[j])/2,0,w,rows[j]-rows[j-1],n,1)
  })
}
// Moulding drawn along a line of [x,y] on a front, from a profile of [dy,dz].
// Short levels of the profile are left out far away.
export function mould(m,col,line,profile){
  const p=m.near?profile:profile.filter((_,i)=>!i||i===profile.length-1||i%2)
  for(let i=1;i<line.length;i++)for(let j=1;j<p.length;j++){
    const f=(k,l)=>[line[k][0],line[k][1]+p[l][0],p[l][1]]
    m.face(col,f(i-1,j-1),f(i,j-1),f(i,j),f(i-1,j))
  }
}
// Points of a flat arch between x-w/2 and x+w/2 rising by h over y.
export const bow=(x,y,w,h,n=12)=>Array.from({length:n+1},(_,i)=>{
  const r=(w*w/4+h*h)/(2*h),u=lerp(-w/2,w/2,i/n);return [x+u,y+Math.sqrt(r*r-u*u)-r+h]
})
// Wall below a line of points on the plane z.
export function fill(m,col,line,b,z=0){
  for(let i=1;i<line.length;i++){const [p,q]=[line[i-1],line[i]];m.face(col,[p[0],b,z],[q[0],b,z],[q[0],q[1],z],[p[0],p[1],z])}
}
// Round sheet roof along z from z0 back to z1, with its end walls.
export function barrel(m,x,z0,z1,r,y,h,{wall,roof,seam=tint(roof,.8)}){
  const n=m.near?14:6,p=(i,z)=>[x+r*cos(pi*i/n),y+h*sin(pi*i/n),z]
  for(let i=0;i<n;i++)up(m,tint(roof,i%2?1:.94),p(i,z0),p(i+1,z0),p(i+1,z1),p(i,z1))
  if(m.near)for(let i=1;i<n;i++)m.rod(seam,p(i,z0),p(i,z1),.035,3)
  m.at(x,0,z0,0,()=>{m.archFill(wall,0,y,.01,r,h,n);m.arch(wall,0,y,.16,r-.3,h-.3,.42,.2,n)})
  m.at(x,0,z1,pi,()=>m.archFill(wall,0,y,.01,r,h,n))
}
// Row of small hanging arches from a to b, two [x,y] points on a front.
export function hanging(m,col,a,b,z,step=.62){
  if(!m.near)return
  const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step)),w=(b[0]-a[0])/n,r=w/2-.07
  for(let i=0;i<=n;i++){
    const x=a[0]+i*w,y=lerp(a[1],b[1],i/n)
    m.box(col,x,y-.42,z+.09,.15,.62,.18,'t')
    if(i<n){const v=lerp(a[1],b[1],(i+.5)/n);m.arch(col,x+w/2,v-.36,z+.17,r,r,.12,.17,6);m.box(col,x+w/2,v-.02,z+.09,w,.22,.18,'btlr')}
  }
}
// Eight-sided drum of radius R and wall height h, with scalloped eaves under
// a ribbed dome.
export function domed(m,x,y,z,R,h,{wall,trim,roof,cap=tint(roof,.7),rise=R*.9,glass=0x26292b,window=R*.17,phase=pi/8,sill=.9,arch=.84}){
  const f=R*cos(pi/8),n=m.near?8:4,s=2*R*sin(pi/8)/2
  m.at(x,y,z,0,()=>{
    m.lathe(wall,0,0,0,[[R+.15,0],[R+.15,.3],[R,.35],[R,h]],8,phase,false)
    m.radial(8,f,0,()=>{
      m.archFill(wall,0,h-.2,.02,s*.96,s*.78,n);m.arch(cap,0,h-.2,.42,s*.97,s*.79,.14,.5,n)
      arched(m,0,sill,.05,window,h*arch-sill,{col:glass,trim,out:.1,wide:.14})
      if(m.near)m.arch(trim,0,h-.35,.12,s*.75,s*.66,.1,.1,10,h*.7)
    },phase-pi/8)
    m.radial(8,R,0,()=>m.lathe(wall,0,.4,0,[[.17,0],[.13,.3],[.13,h-.9],[.24,h-.6]],m.near?7:4),phase)
    const d=[[R+.28,h-.1],[R*.98,h+rise*.31],[R*.8,h+rise*.62],[R*.52,h+rise*.85],[R*.2,h+rise*.97],[0,h+rise]]
    m.lathe(roof,0,0,0,d,m.near?24:12,phase)
    if(m.near)m.radial(16,0,0,()=>{for(let i=1;i<d.length;i++)m.rod(tint(roof,.86),[0,d[i-1][1]+.02,d[i-1][0]],[0,d[i][1]+.02,d[i][0]],.05,3)},pi/16)
  })
}
// Hipped roof over any plan, flat in the middle once the slopes have run in.
export function hip(m,col,pts,y,{out=.5,run=3,rise=1.4}={}){
  const e=grow(pts,out),r=grow(pts,-run)
  m.plan(tint(col,.85),e,y-.12,y+.08,col);under(m,tint(col,.7),e,y-.12)
  e.forEach((p,i)=>{const j=(i+1)%e.length;up(m,tint(col,i%2?1:.95),[p[0],y+.08,p[1]],[e[j][0],y+.08,e[j][1]],[r[j][0],y+rise,r[j][1]],[r[i][0],y+rise,r[i][1]])})
  m.plan(col,r,y+rise-.05,y+rise,col)
}
// Hipped roof with a ridge along x over a w by d rectangle.
export function ridge(m,col,w,d,y,{out=.5,rise=2,hipped=true}={}){
  const a=w/2+out,b=d/2+out,k=hipped?Math.max(.05,a-b):a
  for(const s of sides){
    up(m,tint(col,s>0?1:.95),[-a,y,s*b],[a,y,s*b],[k,y+rise,0],[-k,y+rise,0])
    if(hipped)up(m,tint(col,.97),[s*a,y,-b],[s*a,y,b],[s*k,y+rise,0],[s*k,y+rise,0])
  }
  under(m,tint(col,.7),box4(2*a,2*b),y-.12);m.plan(tint(col,.85),box4(2*a,2*b),y-.12,y,col)
}
