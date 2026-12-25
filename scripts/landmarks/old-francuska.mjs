// Ambasada Francuske, Pariska 10. Zero is the main terrace, u runs along
// Pariska from its middle (downhill is positive), z to the street.
import {pi,sin,cos,lerp,tint} from './kit.mjs'
import {place,under,around,band,walls,box4,square,figure,sides} from './old-kit.mjs'
import {sign} from './lettering.mjs'

const X=-632,Z=-985,{at,level}=place(X,Z),A=[-616.24,-1014.92],yaw=Math.atan2(40.14,-43.36),c0=cos(yaw),s0=sin(yaw)
const O=[A[0]+29.5*c0,A[1]+29.5*s0],F=level(...O)+6,ground=(u,z)=>level(O[0]+c0*u-s0*z,O[1]+s0*u+c0*z)-F
const white=0xf0e7d9,trim=0xf7f0e4,slab=0xcdc6b8,dark=0xb0a99c,shutter=0x7e4630,glass=0x3f4b52,frame=0x5b3a2a,iron=0x232527,bronze=0x3f7a5f,green=0x3d5a35
const W={glass:true,col:glass,frame,trim:white,out:.06,wide:.12}

// Opening with its roller shutter fully or half let down.
function win(m,x,y,w,h,down=0){
  if(down<1)square(m,x,y,.02,w,h*(1-down),{...W,sill:!down})
  if(down){m.box(shutter,x,y+h*(1-down/2),.05,w,h*down,.08,'b');if(m.near)for(let i=1;i<h*down/.45;i++)m.wall(0x693925,x,y+h-i*.45,.095,w,.03)}
}
function body(m){
  // Middle block with its attic, and lower shoulders.
  const mid=box4(23.4,19,0,-23.5),low=box4(36,19,0,-23.5)
  walls(m,white,low,-2,12.4,{roof:0xb7b0a2});walls(m,white,mid,12.3,14.9,{foot:.5,head:.5,roof:0xb7b0a2})
  band(m,trim,low,12.3,12.5,.1);band(m,trim,mid,14.8,15,.12)
  walls(m,white,box4(13,12,0,-38),-6,8,{roof:0xb7b0a2})
  m.at(0,0,-14,0,()=>{
    m.box(white,0,13.6,0,23.4,2.7,.06,'bd')
    for(const s of sides){
      win(m,s*8.2,.3,1.5,3.6,s>0?.55:1);win(m,s*10.5,.3,1.5,3.6,s>0?1:.25)
      win(m,s*8.2,6.6,1.5,3,s>0?0:1);win(m,s*10.5,6.6,1.5,3,s>0?0:1);win(m,s*14.6,6.8,1.9,2.6,1)
      for(const [x,d] of [[1.9,0],[5.4,.4],[9,1]])win(m,s*x,11.3,1.1,1.1,s>0?d:0)
    }
    if(m.near)m.box(trim,0,12.1,.08,2.6,1.8,.12,'b')
  })
  for(const s of sides)m.at(s*18,0,-23.5,-s*pi/2,()=>{for(const x of [-6,-2,2,6]){win(m,x,.3,1.5,3.4);win(m,x,6.8,1.5,2.6,x>0?1:0)}})
  m.at(0,0,-33,pi,()=>{for(const x of [-15,-11.5,11.5,15])for(const y of [-3,.8,7])win(m,x,y,1.5,2.4)})
  // Three women in green bronze above the middle.
  m.at(0,14.9,-14.6,0,()=>{m.box(0x7a746a,0,.15,0,3,.3,1.3,'d');for(const [x,l,r] of [[-.95,[-.42,.62,.1],[.2,.72,.05]],[0,[-.24,.66,.1],[.24,.66,.1]],[.95,[-.2,.72,.05],[.42,.62,.1]]])figure(m,bronze,x,.3,0,2.7,l,r)})
}
// Half round bay on tall columns.
function bow(m){
  const R=6,k=.72,n=m.near?20:10,p=(a,r=R)=>[r*sin(a),r*cos(a)*k],arc=(r,z=-14)=>Array.from({length:n+1},(_,i)=>{const [x,y]=p(lerp(-pi/2,pi/2,i/n),r);return [x,y+z]})
  const close=r=>[[-r,-14.6],...arc(r),[r,-14.6]]
  m.plan(white,close(R-.55),-1,10.4);m.plan(trim,close(R+.12),-1,.12,trim);m.plan(trim,close(R+.05),10.1,10.5,trim);under(m,trim,close(R+.3),10.1);m.plan(trim,close(R+.3),10.5,10.95,trim);m.plan(white,close(R+.05),10.95,11.2,0xb7b0a2)
  for(const a of [-1.32,-.86,-.29,.29,.86,1.32]){const [x,z]=p(a,R-.3);m.lathe(trim,x,.1,z-14,[[.56,0],[.5,.2],[.5,9.7],[.6,9.9],[.6,10.05]],m.near?14:7)}
  for(const a of [-.575,0,.575]){
    const [x,z]=p(a,R-.62),t=Math.atan2(sin(a)*k,cos(a))
    m.at(x,0,z-14,-t,()=>{
      m.box(tint(white,.96),0,8,.05,2.5,3.6,.1,'bd');win(m,0,.3,1.75,5.5)
      m.archFill(glass,0,8,.12,.62,.62,8);m.archFill(glass,0,8,.12,-.62,-.62,8);m.arch(trim,0,8,.26,.62,.62,.2,.18,m.near?16:8,0,0,2*pi)
      // Relief figures around the round window.
      if(m.near)for(const s of sides){m.ball(trim,s*.88,8.9,.14,.26,.42,.14,6,4);m.ball(trim,s*.9,9.4,.16,.15,.17,.12,6,4);m.ball(trim,s*.85,7.1,.14,.24,.4,.13,6,4);m.ball(trim,s*.45,9.25,.14,.4,.18,.1,6,4)}
    })
  }
}
// Low wing: its inner face turns towards the bay.
function wing(m,s){
  const pts=[[12,-14],[21,-7.6],[25.8,-7.6],[25.8,-24],[12,-24]].map(([x,z])=>[s*x,z]),p=s>0?pts:[...pts].reverse()
  walls(m,white,p,-7,6.9,{roof:0xb7b0a2});band(m,trim,p,6.8,7,.1)
  around(m,p,(w,a,b)=>{
    const face=Math.abs(a[1]-b[1])>.1&&Math.abs(a[0]-b[0])>.1,tip=a[1]===b[1]&&a[1]>-10
    if(tip){
      win(m,0,.1,2.2,4.6,s>0?1:.6);m.box(trim,0,5.6,.06,2.8,1,.12,'b');if(m.near)for(const u of sides)m.ball(trim,u*.6,5.6,.14,.5,.36,.1,7,4)
      if(m.near){for(let i=-6;i<7;i++)m.box(iron,i*.19,.6,.35,.03,1,.03,'btd');m.box(iron,0,1.1,.35,2.4,.05,.05)}
    }else if(face)for(const x of [-2.2,1.2])win(m,x*s,.2,1.6,4,x*s>0?1:.4)
    else if(w>12)for(const x of [-3.5,1])win(m,x,.4,1.6,3.8,1)
    // Openwork panels of the parapet.
    if(tip||face){m.box(trim,0,7.95,-.12,w,.16,.24);for(let i=0,n=Math.max(1,Math.round(w/2.6));i<=n;i++)m.box(white,-w/2+.2+i*(w-.4)/n,7.4,-.12,.4,1,.24,'bt')
      if(m.near)for(let i=0,n=Math.round(w/2.6);i<n;i++){const q=(w-.4)/n,x=-w/2+.2+(i+.5)*q;for(const [u,v] of [[-1,1],[1,-1]])m.rod(trim,[x+u*q*.4,7.05,-.12],[x+v*q*.4,7.88,-.12],.05,4)}}
  })
}
function terrace(m){
  // Basement storey of grey slabs under the terrace, with barred windows.
  const p=[[-21,-5.5],[21,-5.5],[21,-14.5],[-21,-14.5]]
  m.dressed(()=>walls(m,slab,p,-8,0,{roof:0xc9c1b1}));band(m,trim,p,-.35,.02,.14);m.box(trim,0,.3,-5.6,42,.6,.3,'d')
  m.at(0,0,-5.5,0,()=>{
    for(const s of sides)for(const x of [4.6,8.7,12.8,16.9]){square(m,s*x,-2.7,.02,1.15,1.7,{col:0x2c3134,trim:dark,out:.08,wide:.12});if(m.near){for(let i=-3;i<4;i++)m.box(iron,s*x+i*.18,-1.85,.2,.03,1.9,.03,'btd');for(const y of [-2.7,-1.85,-1])m.box(iron,s*x,y,.2,1.3,.04,.04)}}
    m.box(0xd9d8d2,0,-4.6,.06,2,2.7,.1,'b');m.reflect(()=>{for(const s of sides)m.wall(glass,s*.48,-4.4,.13,.8,2)});m.box(iron,0,-3.2,.5,2.8,.1,1)
    m.box(0xe9e5da,0,-1.9,.08,2.7,1.7,.1,'b');if(m.near)['AMBASSADE','DE','FRANCE'].forEach((w,i)=>sign(m,0x6b675f,w,0,-1.5-i*.48,.15,.27))
    for(const [s,c] of [[-1,[0x24408f,0x24408f,0x24408f]],[1,[0x2a3f8c,0xf0efea,0xc23a3a]]]){
      m.rod(0xd9d9d6,[s*1.7,-1.4,.1],[s*3.2,.1,1.5],.04,5)
      for(let i=0;i<3;i++)for(const k of [0,1])m.at(s*(1.95+i*.36),-1.35-i*.02,.45+i*.33,k*pi-s*.75,()=>m.box(c[i],0,-.35,0,.46,1.45,.02))
    }
  })
  // Clipped balls and cones along the edge, with a short balustrade.
  for(let i=0;i<14;i++){const x=lerp(-19.5,19.5,i/13);if(Math.abs(x)<2.5)continue
    m.box(0xc4bcae,x,.2,-6.6,.5,.4,.5,'d');if(i%2)m.lathe(green,x,.35,-6.6,[[.3,0],[.34,.25],[.12,1.15],[0,1.5]],m.near?9:5,0,false);else m.ball(green,x,.7,-6.6,.38,.38,.38,m.near?8:5,m.near?6:4)}
  if(m.near){for(let i=-8;i<9;i++)m.lathe(trim,i*.27,.02,-5.35,[[.07,0],[.1,.25],[.05,.55],[.08,.8]],6);m.box(trim,0,.9,-5.35,4.9,.16,.32)}
}
// Stepped street wall, gate and garage. Tops are measured from the terrace.
const STEPS=[[-29.5,-22,-1.8],[-22,-14.6,-2.9],[-14.6,-7.6,-3.9],[-7.6,-1.6,-4.8],[1.6,7.6,-4.9],[7.6,14.6,-4.2],[14.6,21.5,-3],[21.5,29.5,-1.6]]
function wall(m){
  for(const [a,b,y] of STEPS){
    const lo=Math.min(ground(a,0),ground(b,0))-.8,w=b-a
    m.dressed(()=>m.box(slab,(a+b)/2,(y+lo)/2,-.55,w,y-lo,.7,'d'));m.box(tint(slab,1.12),(a+b)/2,y+.08,-.55,w+.08,.16,.84)
    if(Math.abs(a+b)<16){for(const h of [.15,1.15])m.box(iron,(a+b)/2,y+h+.1,-.55,w,.05,.05);if(m.near)for(let i=0,n=Math.round(w/.2);i<n;i++)m.box(iron,a+(i+.5)*w/n,y+.8,-.55,.03,1.3,.03,'btd');else m.wall(iron,(a+b)/2,y+.75,-.5,w,.14)}
  }
  // Floor of the narrow court and the raised ends behind the wall.
  for(const [a,b,y] of [[-14.6,-7.6,-4.9],[-7.6,7.6,-5.9],[7.6,14.6,-5.9]])m.box(0xaaa396,(a+b)/2,y-1.5,-3,b-a,3,5,'d')
  m.box(0xb0a99b,0,-6.05,-.4,3.2,.34,.9,'b')
  for(const s of sides){
    m.dressed(()=>walls(m,slab,s<0?[[-29.5,-.9],[-21,-.9],[-21,-30],[-29.5,-30]]:[[21,-.9],[29.5,-.9],[29.5,-30],[21,-30]],-11,s<0?-1.95:-1.75,{roof:0xb8b09f}))
    // Stairs with a white balustrade from the terrace to the side yards.
    const x0=s*19.6,x1=s*24.4;for(let i=0;i<10;i++)m.box(i%2?trim:white,lerp(x0,x1,i/9),-1-i*.19,-4.2,.56,2,2.2,'d')
    m.box(trim,(x0+x1)/2,-.35,-3,.3,.1,.1);m.rod(trim,[x0,.95,-3.05],[x1,-.85,-3.05],.11,5);m.box(white,x0,.2,-3.05,.4,1.7,.4,'d')
    if(m.near)for(let i=1;i<12;i++)m.rod(trim,[lerp(x0,x1,i/12),lerp(0,-1.8,i/12),-3.05],[lerp(x0,x1,i/12),lerp(.9,-.9,i/12),-3.05],.055,5)
  }
  for(const s of sides){m.dressed(()=>m.box(slab,s*1.75,(ground(0,0)-3.9)/2-.2,-.5,.5,-3.9-ground(0,0)+.6,.9,'d'));m.box(trim,s*1.75,-3.85,-.5,.7,.14,1.1)}
  if(m.near)for(let i=-7;i<8;i++)m.box(iron,i*.2,-4.95,-.5,.035,1.9,.035,'btd');for(const y of [-5.8,-4.1])m.box(iron,0,y,-.5,3.1,.07,.07)
  // Garage door in the high end, and its rusticated corner.
  const g=ground(24.6,0);m.box(iron,24.6,g+1.25,-.17,4.6,2.6,.12,'b');m.box(dark,24.6,g+2.65,-.12,5,.24,.2,'b')
  for(let i=0;i<14;i++){const y=-2.2-i*.55;if(y>ground(29,0)-.3)m.box(i%2?slab:tint(slab,1.08),28.8-(i%2)*.15,y,-.12,1.4+(i%2)*.3,.44,.24,'b')}
}
export default function build(m){
  const o=at(...O)
  m.at(o[0],F,o[1],yaw,()=>{body(m);bow(m);for(const s of sides)wing(m,s);terrace(m);wall(m)})
}
