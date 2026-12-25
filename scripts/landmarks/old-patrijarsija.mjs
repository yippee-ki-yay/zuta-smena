// Patrijaršija, Kneza Sime Markovića 6. The frame starts at the corner of
// Kralja Petra, x runs along the street front. Sources are in old-town.md.
import {pi,tau,sin,cos,lerp,tint} from './kit.mjs'
import {place,up,grow,band,box4,walls,arched,square,edge,under,barrel,domed,sides} from './old-kit.mjs'
import {cross,mosaic} from './church.mjs'

const X=-650,Z=-862,{at,level}=place(X,Z),A=[-631.58,-846.52],yaw=Math.atan2(-40.08,-37.87),y0=level(...A)+.1
const c0=cos(yaw),s0=sin(yaw),ground=(x,z)=>level(A[0]+c0*x-s0*z,A[1]+s0*x+c0*z)-y0
const white=0xf1eada,shade=0xb9b2a3,sheet=0x87938c,edgeCol=0x5c6660,copper=0x8cc4a6,glass=0x39454a,frame=0x4a372b,flower=0xb4382e
const H=10.8,K=12.5,TOP=14.4
const body=[[0,0],[9.5,0],[9.5,-5.9],[40.2,-5.6],[40.2,0],[55.2,0],[55.2,-9.4],[49.4,-9.4],[49.4,-44.5],[38.9,-44.5],[38.9,-33],[11.9,-33],[11.9,-38.3],[0,-38.2]]
const courts=[[12.3,-24.3,19.4,-15.5],[32,-24.3,38.9,-15.5]].map(([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]])
const W={glass:true,col:glass,trim:undefined,frame,bars:2}

function massing(m){
  walls(m,white,body,-12,H,{roof:sheet,holes:courts})
  // Corner blocks stand higher than the wall between them.
  for(const [a,b] of [[0,9.5],[40.2,55.2]]){
    const q=[[a,0],[b,0],[b,-9.4],[a,-9.4]];walls(m,white,q,H,K,{foot:.6,head:.6});band(m,sheet,q,K-.02,K+.2,.32)
  }
  band(m,sheet,body,H-.02,H+.18,.3)
  const attic=grow(body,-1.35);walls(m,white,attic,H,TOP,{roof:sheet,holes:courts,foot:.8,head:.9})
  // Low hipped sheet roof with a flat middle.
  const e=grow(attic,.5),r=grow(attic,-2.9)
  m.plan(sheet,e,TOP-.05,TOP+.16,sheet,courts);under(m,tint(sheet,.9),e,TOP-.05)
  e.forEach((p,i)=>{const j=(i+1)%e.length;up(m,tint(sheet,i%2?1:.96),[p[0],TOP+.16,p[1]],[e[j][0],TOP+.16,e[j][1]],[r[j][0],TOP+1.35,r[j][1]],[r[i][0],TOP+1.35,r[i][1]])})
  m.plan(sheet,r,TOP+1.3,TOP+1.35,sheet,courts)
  const tall=[[1.4,-1.3],[9.4,-1.3],[9.4,-12],[1.4,-12]];walls(m,white,tall,K,16,{roof:sheet,foot:.6,head:.7});band(m,sheet,tall,15.95,16.15,.4)
  for(const c of courts)c.forEach((p,i)=>edge(m,c[(i+1)%4],p,w=>m.wall(shade,0,TOP/2-1,0,w,TOP+4)))
  if(m.near){
    for(const [x,z,w] of [[6,-28,2.6],[45,-20,1.6],[14,-28,1.4],[44,-36,2]]){m.box(white,x,TOP+1.6,z,w,2.2,.9,'d');m.box(edgeCol,x,TOP+2.75,z,w+.2,.14,1.1)}
    // Standing seams on the two street slopes.
    const seam=(a,b,p,q,n)=>{for(let i=1;i<n;i++){const u=i/n,g=(s,t)=>[lerp(s[0],t[0],u),0,lerp(s[1],t[1],u)],f=g(a,b),h=g(p,q);m.rod(edgeCol,[f[0],TOP+.19,f[2]],[h[0],TOP+1.38,h[2]],.03,3)}}
    seam(e[13],e[0],r[13],r[0],26);seam(e[2],e[3],r[2],r[3],22)
  }
}
// Deep niches with an arched window, a square one below and columns between.
function niches(m,n,gap,{sill=5.2,low=1.5,r=.78}={}){
  for(let i=0;i<n;i++)m.at((i-(n-1)/2)*gap,0,0,0,()=>{
    m.archFill(shade,0,7.35,.03,r,r,m.near?10:5,7.35-low+.4)
    arched(m,0,sill,.05,1.2,2.5,W);square(m,0,low,.05,1.2,2.2,W)
    if(m.near){m.arch(white,0,7.35,.16,r,r,.16,.16,10);m.box(white,0,sill-.25,.12,1.5,.3,.24)}
  })
  for(let i=0;i<n-1;i++){
    const x=(i-(n-2)/2)*gap
    m.lathe(white,x,1,.18,(m.near?[[.34,0],[.34,.2],[.25,.35],[.22,3.9],[.27,4],[.4,4.35],[.42,4.7],[.42,5]]:[[.28,0],[.26,5]]),m.near?10:5)
    m.box(white,x,.2,.2,.85,1.6,.8,'b');if(m.near)m.box(white,x,6.1,.2,.9,.24,.85,'b')
  }
}
const roundel=(m,x,y)=>{if(m.near){m.archFill(0x77736a,x,y,.04,.3,.3,10);m.archFill(0x77736a,x,y,.04,-.3,-.3,10);m.arch(white,x,y,.1,.3,.3,.07,.08,14,0,0,tau)}}
// Twin window over a bracketed flower balcony.
function twin(m){
  m.archFill(shade,0,8.1,.03,1.45,1.35,m.near?12:6,2.7)
  for(const s of sides)arched(m,s*.68,5.5,.05,1,3.1,W)
  m.lathe(white,0,5.4,.12,[[.16,0],[.14,2.1],[.24,2.35],[.24,2.5]],m.near?8:4)
  if(m.near)m.arch(white,0,8.1,.13,1.45,1.35,.16,.13,12)
  m.box(white,0,4.1,.5,3.7,2.2,1,'b');m.box(tint(flower,.9),0,5.3,.62,4,.34,.9,'b')
  if(m.near){
    for(let i=0;i<16;i++)m.ball(i%4?m.shade(flower,.3):0xe7e2d8,-1.9+i*.253,5.42+.1*m.random(),.72+.3*m.random(),.2,.22,.2,5,4)
    for(const s of sides)m.box(white,s*1.65,2.75,.4,.45,.6,.8,'b')
    for(let i=-2;i<3;i++)m.box(shade,i*.4,4.6,1.03,.1,.7,.08,'b')
  }
  m.archFill(shade,0,2.2,.04,1.05,1.05,m.near?10:5,1.6);arched(m,0,.75,.06,1.4,2.2,W)
  square(m,0,-1.2,.05,1.9,.9,{col:0x2a2a28})
}
function street(m){
  m.at(4.2,0,0,0,()=>twin(m));m.at(47.7,0,0,0,()=>twin(m))
  if(m.near)for(const x of [7.4])m.rod(0x2b2c2c,[x,8.2,.5],[x,14.6,.5],.06,5)
  m.box(0x6c675d,8.3,2.3,.05,.95,2.6,.12,'b')
  for(const [a,b,z] of [[9.5,20.9,-5.8],[29,40.2,-5.58]])m.at((a+b)/2,0,z,0,()=>{
    niches(m,4,2.62);for(const x of [-2.6,2.6])roundel(m,x,9)
    // Attic windows sit on the wall behind the ledge.
    for(let i=0;i<3;i++)square(m,(i-1)*3.4,11.7,-1.32,1.5,1.25,W)
  })
}
function entrance(m){
  m.at(25,0,-3.6,0,()=>{
    const g=ground(25,-1)
    walls(m,white,box4(8.1,5.4,0,-.2),-6,5.4,{foot:1,head:.8});band(m,shade,box4(8.1,5.4,0,-.2),5.35,5.55,.18)
    // Deep porch arch between stumpy columns, with broad steps.
    m.at(0,0,2.5,0,()=>{
      const b=g+1
      m.archFill(0x4f4a43,0,2.5,.04,1.85,1.75,m.near?14:7,2.5-b);m.archFill(0x33261e,0,2,.07,1.05,1.1,m.near?10:5,2-b)
      m.arch(white,0,2.5,.42,1.85,1.75,.5,.4,m.near?14:7)
      for(const s of sides){m.box(white,s*2.5,(b-1.2+1)/2,.55,1.3,2.2-b,1.5,'b');m.lathe(white,s*2.1,1,.55,[[.36,0],[.3,.2],[.3,1.1],[.45,1.5]],m.near?9:5)}
      for(let i=0;i<6;i++)m.box(i%2?0xbdb7a9:0xc9c3b5,0,b-.1-i*.17,.7+i*.17,4.1,.17,1.4+i*.34)
      m.box(0x8d877b,0,4.65,.05,1.7,1.3,.16,'b')
      m.box(tint(flower,.9),0,5.55,.1,8,.3,.7,'b')
      if(m.near)for(let i=0;i<30;i++)m.ball(i%7===3?0xe9e5da:m.shade(flower,.3),-3.9+i*.27,5.66+.1*m.random(),.2+.25*m.random(),.2,.22,.2,5,4)
    })
    // Canted bay with the gold mosaic, under its half dome.
    const p=[[-2.8,-1.5],[-1.75,.35],[1.75,.35],[2.8,-1.5]]
    m.plan(white,p,5.4,12.2);band(m,white,p,12.2,12.5,.18,sheet)
    m.at(0,0,.35,0,()=>{
      m.box(white,0,10,.12,2.3,8.4,.24,'b');m.arch(white,0,13.1,.5,.95,.95,.3,.6,m.near?12:6,.5);m.archFill(white,0,13.1,.2,1,1,8,.6)
      m.archFill(0xbf8f35,0,12.9,.27,.55,.55,m.near?10:5,4);if(m.near){m.arch(0x7c5a22,0,12.9,.33,.55,.55,.09,.08,10,4);m.at(0,9.1,.29,0,()=>{m.ball(0x5d2f2a,0,1.4,0,.3,1.25,.05,8,6);m.ball(0xd8a93e,0,3.05,.02,.38,.4,.03,10,5);m.ball(0x8c6040,0,3.02,.05,.2,.26,.04,8,5)})}
      square(m,0,5.6,.26,1,2.7,W)
    })
    for(const s of sides)m.at(s*2.28,0,-.57,s*-1.05,()=>{arched(m,0,9.6,.04,1,1.9,{...W,trim:shade});square(m,0,5.8,.04,.95,2.4,{...W,trim:shade})})
    m.lathe(tint(sheet,.92),0,12.9,-1.5,[[2.75,0],[2.6,.8],[2.05,1.6],[1.1,2.2],[0,2.4]],m.near?18:8);m.lathe(white,0,12.45,-1.5,[[2.9,0],[2.9,.45],[2.7,.5]],m.near?18:8)
    // Wave gable carrying a stone cross; the vault behind runs to the drum.
    const n=m.near?20:8,f=t=>{const u=Math.abs(t);return TOP+.15+(u<.55?3.1*Math.sqrt(1-(u*1.45)**2):1.87*(1-sin((u-.55)/.45*pi/2))*.95+.02)}
    for(let i=0;i<n;i++){
      const a=lerp(-1,1,i/n),b=lerp(-1,1,(i+1)/n),w=5.6,z=-2.6
      m.face(white,[a*w,TOP-1.5,z],[b*w,TOP-1.5,z],[b*w,f(b),z],[a*w,f(a),z]);m.face(white,[a*w,f(a),z],[b*w,f(b),z],[b*w,f(b),z-.5],[a*w,f(a),z-.5])
      up(m,edgeCol,[a*w*1.02,f(a)+.02,z+.25],[b*w*1.02,f(b)+.02,z+.25],[b*w*1.02,f(b)+.02,z-.55],[a*w*1.02,f(a)+.02,z-.55]);m.face(edgeCol,[a*w*1.02,f(a)-.14,z+.25],[b*w*1.02,f(b)-.14,z+.25],[b*w*1.02,f(b)+.02,z+.25],[a*w*1.02,f(a)+.02,z+.25])
    }
    m.box(white,0,17.7,-2.8,.75,.6,.5,'d');m.box(white,0,18.45,-2.8,.3,1.2,.26);m.box(white,0,18.55,-2.8,1,.34,.26)
    barrel(m,0,-2.9,-12.5,4.4,TOP+.1,2.9,{wall:white,roof:sheet,seam:edgeCol})
  })
}
function chapel(m){
  m.at(25.7,0,-19.8,0,()=>{
    walls(m,white,box4(13,13),TOP-3,TOP+.6,{foot:.5,head:.6,roof:sheet})
    barrel(m,0,6.6,-6.6,4.1,TOP+.5,2.5,{wall:white,roof:sheet,seam:edgeCol});m.at(0,0,0,pi/2,()=>barrel(m,0,6.6,-6.6,4.1,TOP+.5,2.5,{wall:white,roof:sheet,seam:edgeCol}))
    m.at(6.6,0,0,-pi/2,()=>{for(const x of [-1.2,0,1.2])arched(m,x,TOP-.8,.05,.55,2.2,{col:0x2d3336})})
    walls(m,white,box4(8,8),TOP+.6,17.4,{foot:.4,head:.4});band(m,sheet,box4(8,8),17.35,17.6,.25)
    domed(m,0,17.6,0,3.55,4.2,{wall:white,trim:shade,roof:copper,cap:edgeCol,rise:3.25,glass:0x2f4147});m.ball(0xd9a936,0,25.05,0,.22,.22,.22,8,5);cross(m,0,25.1,0,2,0xd9a936)
  })
}
// Kralja Petra: a tall arcade over barred openings, stepping down the hill.
function park(m){
  m.at(0,0,0,pi/2,()=>{
    m.at(-3.6,0,0,0,()=>twin(m))
    m.at(-15.2,0,0,0,()=>{niches(m,8,2.25);for(let i=0;i<4;i++)roundel(m,-6.75+i*4.5,9.4)})
    m.at(-27,0,0,0,()=>twin(m))
    for(let i=0;i<3;i++)for(const y of [1.6,5.2])square(m,-35.6+i*2.7,y,.22,1.2,1.9,W)
    m.box(white,-32.9,K/2-3,-4,10.6,K+6,8.3,'bd');m.box(sheet,-32.9,K+.08,-4,11.2,.2,8.9)
    for(let i=0;i<11;i++){const x=-34.5+i*3,y=ground(0,x)+.9;if(y<-.6)square(m,x,y,i>8||i<4?.24:.05,1.3,1.4,{col:0x2b2b29,trim:shade,bars:0})}
    for(let i=0;i<10;i++)square(m,-27+i*2.6,11.9,-1.32,.85,.75,W)
  })
}
export default function build(m){
  m.at(at(...A)[0],y0,at(...A)[1],yaw,()=>{
    massing(m);street(m);entrance(m);chapel(m);park(m)
    // Rear wing towards the river, plain.
    const rear=[[36.6,-44.4],[56.6,-44.4],[62.5,-52],[57.5,-56],[36.6,-55]]
    walls(m,white,rear,-16,11,{roof:sheet});band(m,sheet,rear,10.95,11.15,.35)
    m.at(49.4,0,-27,-pi/2,()=>{for(let i=0;i<8;i++)for(const y of [-2,1.6,5.2])square(m,(i-3.5)*4,y,.04,1.2,1.9,W)})
    m.at(47,0,-56,pi,()=>{for(let i=0;i<5;i++)for(const y of [-6,-2.5,1.2,5,8])square(m,(i-2)*3.6,y,.9,1.2,1.8,W)})
  })
}
