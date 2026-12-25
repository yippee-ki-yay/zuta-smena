// Konak kneza Miloša and the Topčider church in the park below it. In both x
// runs along the front and z out of it. Sources are in old-town.md.
import {pi,tau,tint} from './kit.mjs'
import {place,up,around,band,box4,walls,arched,square,mould,fill,hip,ridge,sides} from './old-kit.mjs'

const X=-1332,Z=3236,{at,level}=place(X,Z)
const white=0xe9e7df,line=0xf6f4ed,brown=0x3b2a22,glass=0x3f4a50,timber=0x4a3023,tile=0xa35a46,stone=0xcbbfa3,pale=0xddd3bb,dark=0x2c2622,copper=0x7fa68f,gold=0xd2a63c

// Residence: a white block with a corner room jutting out at each long side.
function residence(m){
  const O=[-1392.12,3291.35],yaw=Math.atan2(-24.11,16.4),o=at(...O),F=level(-1403.5,3281.8)+1,H=8.2
  const pts=[[0,0],[29.16,0],[29.13,-10.31],[26.94,-10.31],[26.92,-19.57],[2,-19.57],[2,-9.34],[0,-9.34]]
  const win=(x,y,w,h)=>{square(m,x,y,.03,w,h,{col:glass,trim:line,frame:brown,bars:3,out:.05,wide:.16})}
  m.at(o[0],F,o[1],yaw,()=>{
    walls(m,white,pts,-2.2,H);for(const y of [.35,3.95])band(m,line,pts,y,y+.12,.07)
    around(m,pts,(w,a,b)=>{
      if(w<3)return
      const n=Math.max(2,Math.round(w/2.9)),d=w/n,door=a[0]>1&&a[0]<3&&b[0]<3,low=a[1]&&b[1]
      for(let i=0;i<n;i++){
        const x=(i+.5-n/2)*d
        win(x,5,1.25,1.95);if(!door||i!==n>>1)win(x,1.15,1.2,1.85)
        if(i%2&&m.near&&low&&!door)arched(m,x,-.75,.03,.8,.75,{col:dark})
      }
      if(door){
        // Arched stone door under a small gable and the painted arms.
        const x=((n>>1)+.5-n/2)*d,g=[[-1.35,2.75],[0,3.4],[1.35,2.75]]
        m.box(pale,x,1.1,.06,2.7,3.6,.12,'b');m.at(x,0,.12,0,()=>{fill(m,pale,[[-1.35,2.8],[0,3.4],[1.35,2.8]],2.6,.01);mould(m,pale,g,[[0,0],[.12,.05],[.14,.16],[0,.2]])})
        m.archFill(timber,x,1.45,.15,.95,.95,m.near?12:6,2.1);m.arch(tint(pale,.92),x,1.45,.24,.95,.95,.2,.12,m.near?12:6,2.1)
        if(m.near){m.box(0x2b1b14,x,.3,.17,.06,2.2,.05);m.ball(gold,x,4.95,.06,.42,.6,.06,10,6);m.ball(0xb6353a,x,4.85,.1,.26,.36,.05,8,5);m.box(line,x,4.85,.14,.4,.07,.04);m.box(line,x,4.85,.14,.07,.6,.04)}
        for(let i=0;i<5;i++)m.box(i%2?0xb5ab97:0xc0b6a2,x,-.4-i*.2,.3+i*.32,2.4+i*.3,.24,.6+i*.64)
      }
    })
    // Deep boarded eaves on a low tiled roof, and tall white chimneys.
    const eave=(k,y,c)=>m.plan(c,box4(29.2+k,19.6+k,14.58,-9.8),y,y+.14,c)
    eave(2.6,H-.02,timber);m.at(14.58,0,-9.8,0,()=>{ridge(m,tile,29.2+2.8,19.6+2.8,H+.12,{out:0,rise:4.1,hipped:true})
      for(const [x,z] of [[-7,4],[2,-5],[8,3],[-3,2]]){m.box(white,x,H+3.4,z,1,3.4,.8,'bd');m.box(line,x,H+5,z,1.3,.25,1.1);m.box(tile,x,H+5.25,z,1.1,.3,.9,'d')}})
    if(m.near)for(const z of [.6,-20.2])for(let i=0;i<30;i++)m.box(0x3d271d,.1+i,H-.1,z,.12,.14,1.2)
  })
}
// Church of the Apostles Peter and Paul: a stepped tower over the west front.
function church(m){
  const O=[-1287.54,3195.37],yaw=Math.atan2(11.5,.88),o=at(...O),F=level(...O)+.35,W=11.5,H=7.6
  m.at(o[0],F,o[1],yaw,()=>m.at(W/2,0,0,0,()=>{
    const nave=[[-W/2,0],[W/2,0],[W/2+.1,-16],[4.4,-19.4],[1.6,-21],[-1.6,-21],[-4.2,-19.2],[-W/2+.1,-16]]
    m.dressed(()=>walls(m,stone,nave,-2.4,H));band(m,pale,nave,H,H+.45,.35);hip(m,tile,nave.map(p=>[...p]),H+.45,{out:.4,run:4.4,rise:2.6})
    around(m,nave,(w,a,b)=>{if(w>12)for(const x of [-5,0,5]){arched(m,x,2.6,.03,1.15,3.1,{col:glass,frame:brown,trim:pale,bars:3,out:.1,wide:.22});m.box(tint(stone,.94),x+2.5,3,.1,.8,H+1,.2,'b')}else if(w<4&&w>3&&a[1]<-20)arched(m,0,2.8,.03,.9,2.4,{col:glass,frame:brown,trim:pale,out:.08,wide:.18})})
    // Upper stage of the front with curled shoulders.
    m.dressed(()=>{walls(m,stone,box4(8.9,2.4,0,-1.2),H+.4,H+3,{roof:tile});m.box(pale,0,H/2-.6,.12,4.7,H+1.2,.26,'b');for(const s of sides)m.box(pale,s*5.45,H/2-.6,.1,.6,H+1.2,.22,'b')})
    band(m,pale,box4(8.9,2.4,0,-1.2),H+2.75,H+3.05,.25)
    for(const s of sides){m.at(0,0,-.35,0,()=>fill(m,pale,s<0?[[-4.1,H+3.1],[-3.4,H+3.9],[-2.4,H+4.6]]:[[2.4,H+4.6],[3.4,H+3.9],[4.1,H+3.1]],H+2.9,.02));m.rod(pale,[s*4.05,H+3.3,-.1],[s*4.05,H+3.3,-.6],.3,m.near?10:5)}
    const stage=(w,b,t)=>{const p=box4(w,w,0,-w/2+.18);m.dressed(()=>walls(m,pale,p,b,t));band(m,tile,p,t,t+.13,.42);band(m,pale,p,t-.3,t,.28);return p}
    stage(4.7,H+.3,14.3);stage(4,14.3,21.4)
    // Openings from the door up to the clock.
    const w={col:brown,trim:tint(stone,.95),out:.14,wide:.24}
    m.at(0,0,.26,0,()=>{
      arched(m,0,-.1,.02,1.75,3.5,{...w,col:dark,wide:.36});m.box(pale,0,3.95,.14,3.2,.18,.36);if(m.near)m.box(timber,-.45,1.2,.06,.7,2.5,.05)
      m.archFill(dark,0,5,.03,.36,.36,8);m.archFill(dark,0,5,.03,-.36,-.36,8);m.arch(tint(stone,.95),0,5,.12,.36,.36,.16,.1,m.near?14:7,0,0,tau)
      arched(m,0,6,.02,1.15,2.1,{...w,wide:.3})
    })
    const blinds=(y,h)=>{arched(m,0,y,.03,1.05,h,{...w,wide:.3});if(m.near)for(let i=1;i<h*4;i++)m.wall(0x241914,0,y+i*.25,.05,.9,.04)}
    m.at(0,0,-2.17,0,()=>m.radial(4,2.35,0,i=>{if(i!==2)blinds(11.2,2.1)}))
    m.at(0,0,-1.82,0,()=>m.radial(4,2,0,()=>{blinds(16.6,2);m.archFill(0x34302b,0,20.2,.05,.62,.62,m.near?14:7);m.archFill(0x34302b,0,20.2,.05,-.62,-.62,m.near?14:7);m.arch(pale,0,20.2,.14,.62,.62,.13,.1,m.near?18:8,0,0,tau);if(m.near){m.box(0xd9cfb4,.1,20.3,.09,.4,.06,.02);m.box(0xd9cfb4,0,20.4,.09,.06,.5,.02)}}))
    // Saints in mosaic on both sides of the door.
    for(const s of sides)m.at(s*3.8,0,.02,0,()=>{
      arched(m,0,4.9,.03,1.15,2.2,{col:0xc9c4b4,trim:pale,out:.14,wide:.2})
      if(m.near){m.box(0x4f6470,0,5.12,.05,1.1,.4,.02,'b');m.ball(0x7d6358,0,5.85,.06,.28,.68,.04,8,6);m.ball(0xc9b06a,0,6.66,.06,.22,.24,.03,10,6);m.ball(0x9a7258,0,6.64,.09,.12,.16,.04,8,5)}
    })
    // Bell-shaped copper cap, lantern, gilt ball and cross.
    m.lathe(copper,0,21.5,-1.82,[[3.35,0],[2.7,.45],[2.1,1.2],[1.1,1.75],[.45,2],[.4,3],[.62,3.1],[.34,3.5],[.1,4.1],[0,4.2]],4,pi/4,false)
    m.ball(gold,0,25.9,-1.82,.26,.26,.26,8,6);m.box(gold,0,26.9,-1.82,.1,1.7,.1);m.box(gold,0,27.1,-1.82,.95,.1,.1)
    // Two olive trees in timber boxes by the door.
    for(const s of sides){m.box(0x7a452c,s*4.2,-.05,3.2,1.5,1,1.5,'d');m.rod(0x5b4c3d,[s*4.2,.4,3.2],[s*4.25,1.6,3.2],.13,5);m.finish('foliage',()=>{for(const [x,y,z,r] of [[0,2.2,0,.85],[.5,1.9,.3,.55],[-.5,2,-.2,.6]])m.ball(0x7b8a68,s*4.2+x,y,3.2+z,r,r*.8,r,m.near?10:6,m.near?7:4)})}
  }))
}
// Stone slabs of the court before the door, laid on the ground.
function court(m){
  const [ox,oz]=[-1392.12,3291.35],yaw=Math.atan2(-24.11,16.4),c=Math.cos(yaw),s=Math.sin(yaw)
  const p=(x,z)=>{const X=ox+c*x-s*z,Z=oz+s*x+c*z,q=at(X,Z);return [q[0],level(X,Z)+.05,q[1]]}
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){const x=1.9-i*3,z=-19.6+j*3.3;up(m,(i+j)%2?0x9b9488:0xa59e91,p(x-3,z+3.3),p(x,z+3.3),p(x,z),p(x-3,z))}
}
export default function build(m){residence(m);court(m);church(m)}
