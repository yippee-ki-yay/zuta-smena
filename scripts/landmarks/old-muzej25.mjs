// Muzej 25. maj with its stairs, the paved basin and fountain below, and the
// Kuća cveća behind. x runs along the front, z out of it. Sources in old-town.md.
import {pi,tau,sin,cos,lerp,tint} from './kit.mjs'
import {place,up,under,box4,walls,band,sides} from './old-kit.mjs'

const X=-622,Z=2462,{at,level}=place(X,Z),O=[-598.15,2451.43],yaw=Math.atan2(-36.45,-47.6),c0=cos(yaw),s0=sin(yaw)
const ground=(x,z)=>level(O[0]+c0*x-s0*z,O[1]+s0*x+c0*z),L=60
// The ground climbs under the building, so the floor clears it at the back wall.
const F=ground(0,-5)+.1
const slab=0xcdd3d6,edge=0xe2e6e7,stone=0xb3b0a6,pale=0xc9c6bc,glass=0x46565c,metal=0xb9c0c2,curtain=0xd6d8d4,ink=0x3a3936,cobble=0x75736f,step=0x4b4b4a
// The front is a shallow curve: its ends stand 2.2 m in front of the middle.
const N=12,bend=x=>2.2*((x-L/2)/(L/2))**2-2.2,xs=Array.from({length:N+1},(_,i)=>L*i/N)
const plate=(out,back,wide=0)=>[...xs.map(x=>[x===0?-wide:x===L?L+wide:x,bend(x)+out]).reverse(),[-wide,back],[L+wide,back]].reverse()

// One stroke of the drawing in the stone, and a standing figure made of them.
const stroke=(m,[ax,ay],[bx,by],w=.075)=>{const d=Math.hypot(bx-ax,by-ay)*2/w,u=(ay-by)/d,v=(bx-ax)/d;m.face(ink,[ax+u,ay+v,.05],[ax-u,ay-v,.05],[bx-u,by-v,.05],[bx+u,by+v,.05])}
function person(m,x,[e,h]){
  const l=(a,b,w)=>stroke(m,[x+a[0],a[1]+.3],[x+b[0],b[1]+.3],w)
  for(const u of sides){l([u*.2,0],[u*.25,1.3],.16);l([u*.18,.03],[u*.4,.03],.12);l([u*.42,2.4],[u*e[0],e[1]],.13);l([u*e[0],e[1]],[u*h[0],h[1]],.12);l([u*.13,2.62],[u*.13,3.05],.09)}
  for(const u of [-.34,-.12,.12,.34])l([u*.9,1.25],[u,2.45],.1)
  for(const [w,y] of [[.42,2.45],[.36,1.3],[.13,3.08]])l([-w,y],[w,y],.1)
  l([0,2.5],[0,2.9],.07)
}
// Pane standing on height b.
const pane=(m,col,x,b,z,w,h)=>m.wall(col,x,b+h/2,z,w,h)
function museum(m){
  const back=-30.3
  // Set-back ground floor behind the columns, and the closed rear parts.
  walls(m,pale,box4(L-1.6,-back-5,L/2,(back-5)/2),-2.5,3.7,{foot:.5,head:0});m.box(0x9d9b93,L/2,-1,-2.4,L+.6,2,5.4,'d')
  walls(m,edge,[[20.3,back+.2],[46.6,back+.2],[46.6,-40.6],[41.4,-40.6],[41.4,-49],[20.3,-49]],-1,8,{roof:0x9a9a94})
  m.at(0,0,-4.96,0,()=>{
    m.reflect(()=>{for(let i=0;i<20;i++)if(i!==9&&i!==10)pane(m,glass,2.4+i*2.9,.9,.03,2.6,2)})
    pane(m,0x23282a,L/2,0,.05,6,2.95);m.reflect(()=>{for(const x of [-2.2,-.75,.75,2.2])pane(m,glass,L/2+x,.1,.08,1.3,2.7)})
    if(m.near){for(let i=0;i<=20;i++)m.box(metal,.95+i*2.9,1.9,.05,.08,2.1,.08,'bt');for(const y of [.88,2.92])m.box(metal,L/2,y,.05,L-2,.08,.1)}
  })
  for(let i=0;i<11;i++){const x=2+i*5.6;m.lathe(0x8f9190,x,-1.2,bend(x)-.8,[[.36,0],[.36,2],[.36,4.9]],m.near?14:7,0,false)}
  // Upper floor between two thin slabs.
  m.plan(edge,plate(.7,back,.7),3.6,4.05,slab);under(m,tint(slab,.8),plate(.7,back,.7),3.6)
  m.plan(edge,plate(1.5,back,1.6),7.75,8.2,0xa8a9a4);under(m,tint(slab,.8),plate(1.5,back,1.6),7.75)
  for(let i=0;i<N;i++){
    const a=xs[i],b=xs[i+1],za=bend(a)-.1,zb=bend(b)-.1,w=Math.hypot(b-a,zb-za),mosaic=a>19&&b<41
    m.at((a+b)/2,0,(za+zb)/2,Math.atan2(zb-za,b-a),()=>{
      m.box(pale,0,4.45,-.2,w+.04,.9,.4,'bd')
      if(mosaic)return
      m.box(curtain,0,6.3,-.5,w,3,.04,'bt');m.reflect(()=>pane(m,glass,0,4.9,-.06,w,2.85))
      // Curtains show as pale bands behind the panes.
      for(const [u,v] of [[-.36,.2],[.1,.26],[.4,.16]])pane(m,curtain,u*w,4.95,-.045,v*w,2.75)
      if(m.near){for(let k=0;k<=3;k++)m.box(metal,-w/2+k*w/3,6.33,0,.09,2.9,.12,'bt');m.box(metal,0,6.55,0,w,.06,.1);m.box(metal,0,4.92,0,w,.07,.12)}
    })
  }
  m.box(0xb4b0a5,L/2,5.88,bend(L/2)+.1,20.2,3.7,.5,'d')
  m.at(L/2,4.05,bend(L/2)+.36,0,()=>{
    // Three men with rifles, a broken sign and three with raised hands.
    for(const x of [-6.8,-5.05,-3.3])person(m,x,[[.62,1.75],[.3,1.4]]);for(const x of [3.5,5.2,6.9])person(m,x,[[.68,1.95],[.55,2.75]])
    for(const [x,y,l,a] of [[-5,1.95,4.6,.05],[-1.3,2,1.9,-.95],[-.6,1.7,1.5,.75],[.3,1.55,1.9,-1.05],[.95,1.9,2.3,1.35],[.45,2.4,1.2,.6],[-.2,1.05,.6,1.1]])stroke(m,[x-cos(a)*l/2,y-sin(a)*l/2],[x+cos(a)*l/2,y+sin(a)*l/2],.17)
  })
  for(const s of [0,1])m.at(s*L,0,-15,s?-pi/2:pi/2,()=>{walls(m,edge,box4(29,.4),4,7.75);m.reflect(()=>{for(let i=-3;i<4;i++)pane(m,glass,i*4,4.9,.24,3.6,2.7)})})
  // Glazed box on the roof under its own projecting slab.
  const r=box4(22,9,L/2,-11.5);m.plan(pale,r,8.2,8.7);m.plan(curtain,box4(21,8,L/2,-11.5),8.6,11);m.reflect(()=>m.plan(glass,r,8.7,11.1))
  if(m.near)for(let i=0;i<=11;i++)m.box(metal,L/2-11+i*2,9.9,-6.95,.08,2.4,.1,'bt')
  m.plan(edge,box4(25.4,12.4,L/2,-11.5),11.1,11.45,0xa8a9a4);under(m,tint(slab,.8),box4(25.4,12.4,L/2,-11.5),11.1)
}
function flight(m,z0,z1,w,n,y0=ground(30,z0)+.12){
  const y1=ground(30,z1)+.12,k=m.near?n:Math.ceil(n/3)
  for(let i=0;i<k;i++)m.box(i%2?step:tint(step,1.12),L/2,lerp(y0,y1,(i+.5)/k)-.55,lerp(z0,z1,(i+.5)/k),w,1.1,Math.abs(z1-z0)/k+.04,'d')
  for(const s of sides){const x=L/2+s*(w/2+.22);m.face(stone,...[[x-.2,y0+.3,z0],[x+.2,y0+.3,z0],[x+.2,y1+.3,z1],[x-.2,y1+.3,z1]]);for(const e of sides)m.face(tint(stone,.85),...(e*(z1-z0)>0?[[x+e*.2,y0-1,z0],[x+e*.2,y1-1,z1],[x+e*.2,y1+.3,z1],[x+e*.2,y0+.3,z0]]:[[x+e*.2,y1-1,z1],[x+e*.2,y0-1,z0],[x+e*.2,y0+.3,z0],[x+e*.2,y1+.3,z1]]))}
}
// Six-sided cobbled hollow and the fountain of six fluted cones.
const HEX=[[-608.45,2395.73],[-592.8,2407.86],[-573.95,2399.53],[-571.99,2380],[-588.91,2368.21],[-605.75,2376.14]]
function basin(m){
  const c=[-590.3,2387.9],ring=k=>HEX.map(([x,z])=>[c[0]+(x-c[0])*k,c[1]+(z-c[1])*k]),lay=(col,k0,k1,h)=>{
    const a=ring(k0),b=ring(k1),q=(p,l)=>{const o=at(...p);return [o[0],level(...p)+l,o[1]]}
    a.forEach((p,i)=>{const j=(i+1)%6,n=6;for(let e=0;e<n;e++){const L0=(u,v,t)=>[lerp(u[0],v[0],t),lerp(u[1],v[1],t)];up(m,col,q(L0(p,a[j],e/n),h),q(L0(p,a[j],(e+1)/n),h),q(L0(b[i],b[j],(e+1)/n),h),q(L0(b[i],b[j],e/n),h))}})
  }
  for(let i=0;i<4;i++)lay(i%2?tint(cobble,.93):cobble,.22+i*.18,.4+i*.18,.07);lay(stone,.94,1,.1)
  lay(0x5d5c59,.02,.22,.06)
  const o=at(...c),b=level(...c);m.at(o[0],b,o[1],.35,()=>{
    for(let i=0;i<6;i++){const a=i*tau/6,x=cos(a)*2,z=sin(a)*2,n=m.near?18:9
      m.lathe(i%2?0xbab4a8:0xc4beb2,x,-.3,z,[[1.25,0],[1.12,.9],[.92,1.9],[.95,2.1],[.86,2.15],[.8,2.02],[0,1.98]],n)
      // Flutes drawn as thin darker ribs.
      if(m.near)for(let k=0;k<n;k++){const t=k*tau/n;m.rod(0xa39d91,[x+cos(t)*1.24,0,z+sin(t)*1.24],[x+cos(t)*.95,1.55,z+sin(t)*.95],.035,3)}
    }
    m.lathe(0xaea89c,0,-.3,0,[[1.6,0],[1.2,1.2],[0,1.3]],m.near?12:6)
  })
}
function flowers(m){
  // Kuća cveća: one level, white, with a glass ridge along the middle.
  const y=ground(-29,-130)+.2,p=[[-14.65,-164],[-14.4,-123.6],[-43.6,-123.2],[-44,-163.5]].reverse(),x=-29
  walls(m,0xe4e2db,p,y-3,y+4,{roof:0x85847c});band(m,0xf0eee8,p,y+3.6,y+4.05,.5,0x85847c)
  m.at(x,y,-123.35,0,()=>{m.reflect(()=>{for(let i=-5;i<6;i++)pane(m,glass,i*2.5,.3,.06,2.2,2.7)});for(let i=-5;i<=6;i++)m.box(0x9a7b45,i*2.5-1.25,1.7,.08,.14,2.9,.12,'b')})
  m.at(-14.5,y,-143.8,-pi/2,()=>{m.reflect(()=>{for(let i=-6;i<7;i++)pane(m,glass,i*2.9,.7,.08,2,2.2)})})
  m.reflect(()=>{for(const s of sides)up(m,0x8fa7ab,[x,y+6.3,-133],[x+s*2.6,y+4.1,-133],[x+s*2.6,y+4.1,-150],[x,y+6.3,-150]);for(const z of [-133,-150])m.tri(0x8fa7ab,...(z>-140?[[x-2.6,y+4.1,z],[x+2.6,y+4.1,z],[x,y+6.3,z]]:[[x+2.6,y+4.1,z],[x-2.6,y+4.1,z],[x,y+6.3,z]]))})
}
export default function build(m){
  const o=at(...O)
  m.at(o[0],0,o[1],yaw,()=>{
    m.at(0,F,0,0,()=>museum(m));flight(m,.4,20,16,20,F);flight(m,26,34,24,12);flowers(m)
    up(m,stone,...[[20,26.1],[40,26.1],[40,19.9],[20,19.9]].map(([x,z])=>[x,ground(x,z)+.13,z]))
    for(const [x,z] of [[17,8],[43,8],[14,25],[46,25]]){const y=ground(x,z);m.lathe(0x8f979a,x,y,z,[[.09,-.3],[.06,3.4],[.05,4.1]],m.near?6:4);m.lathe(0x55595a,x,y+4.1,z,[[.1,0],[.34,.4],[.4,.45],[.1,.65]],m.near?8:4)}
  })
  basin(m)
}
