// The three restaurants in front of IKEA: McDonald's, KFC and Restoran Balkan,
// each with its own drive, and the tall IKEA pylon by the roundabout.
import {pi} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {sign} from './lettering.mjs'
import {walls,ribbon,ribs,pose,facing,quad,hip,archWindow,shop,inset} from './gray-kit.mjs'
export const site=[7990,10800]
const plot=tilePlots([[15,20],[15,21]])
const GREEN=0x33473d,TERRA=0xb9603f,CREAM=0xe6e2d4,TIMBER=0xc27a35,RED=0xc22a2b,WHITE=0xf1f2ef,WOOD=0x5e3623
/** The two arches of the big M, height h, foot at y. */
function arches(m,x,y,z,h,col=0xffc31f){
  for(const s of [-1,1]){
    const w=h*.27
    for(let i=0;i<8;i++){
      const p=k=>{const a=pi*k/8;return [x+s*w-Math.cos(a)*w*.93,y+h*Math.pow(Math.sin(a),.62),z]}
      m.rod(col,p(i),p(i+1),h*.085,4)
    }
  }
}
function mcdonalds(m){
  const {plan,low,high}=plot(site,1227349266),g=high,T=g+4.9
  m.plan(0x4c524e,plan,low-.5,T-.9,0x8f9492);m.plan(GREEN,inset(plan,-.18),T-1.1,T,0x7d8280)
  walls(m,plan,(w,i,nx,nz)=>{
    const sw=nx<0&&nz>0,se=nx>0&&nz>0,nw=nx<0&&nz<0
    if(sw&&w>13.6){
      // The blank wall with bands of white and terracotta fins at both ends.
      for(let k=0;k<4;k++)m.box(CREAM,-.6,g+.55+k*.68,.08,w-4.4,.6,.12,'b')
      for(const [x,u] of [[-w/2+1,1.9],[w/2-1.1,2.2]]){m.box(TERRA,x,g+1.9,.1,u,3.9,.2,'b');if(m.near)for(let t=-u/2+.12;t<u/2;t+=.24)m.box(0x9a4a2e,x+t,g+1.9,.24,.09,3.9,.08,'btd')}
      m.lit(()=>{sign(m,0xf5f3ea,'McCafé',2.4,g+1.5,.2,.85,.13,.18,.86)})
      if(m.near)for(let x=-w/2+2.6;x<w/2-2;x+=1.7)m.finish('foliage',()=>m.ball(0x5d7a43,x,g+.25,.9,.38,.34,.34,7,4))
    }else if(sw&&w>8){
      shop(m,-1.4,g+.1,.1,w-3.6,2.5,0x2b2f30);m.box(TERRA,-1.4,g+3.1,.4,w-3.6,.75,.9,'b')
      m.box(WHITE,w/2-1.5,g+2.6,.3,2.9,5.5,.6,'d');m.lit(()=>arches(m,w/2-1.5,g+3.2,.68,1.25))
      m.lit(()=>sign(m,WHITE,"McDonald's",-1.8,T-.95,.3,.82,.2,0,.8))
      // Terrace tables behind planters.
      if(m.near)for(let k=0;k<3;k++){const x=-w/2+1.6+k*2.7;m.box(0x7a5236,x,g+.72,2.6,1,.08,1);m.rod(0x33383a,[x,g,2.6],[x,g+.7,2.6],.06,5);for(const s of [-1,1])m.box(0x7a5236,x+s*.85,g+.45,2.6,.4,.07,.5)}
    }else if((se||nw)&&w>12){
      m.box(CREAM,0,g+1.3,.08,w-3,2.1,.12,'b');m.box(TERRA,-w/2+1,g+1.9,.1,1.8,3.9,.2,'b')
      m.lit(()=>{sign(m,WHITE,"McDonald's",w/2-4.2,T-.95,.3,.82,.2,0,.8);arches(m,-w/2+1,g+2.5,.26,1.1)})
    }else if(w>5){
      if(nz<0&&nx>0)ribbon(m,0x3d5058,0,g+1.8,.08,w-1.6,1.9,6,0x2b2f30)
      m.box(TERRA,w/2-.6,g+1.9,.1,1.1,3.9,.2,'b')
    }
  })
  pose(m,site,7920,10736,facing(-.7,.7),()=>{for(const x of [-6,1,6]){m.box(0xa9afb0,x,T+.6,-1,2.4,1.4,1.8,'d')}})
}
function kfc(m){
  const {plan,low,high}=plot(site,1046882860),g=high,T=g+5.4
  const brick=(x,w)=>{m.box(0x8b6d59,x,g+1.5,.08,w,3,.18,'b');if(m.near)for(let y=.2;y<3;y+=.3)m.wall(0x6e5445,x,g+y,.18,w,.03)}
  m.plan(0x7b8184,plan,low-.5,T-.6,0x8f9492)
  const bucket=(x,y,z,k)=>{
    // White board, red stripes, and a sketch of the face.
    m.box(WHITE,x,y,z,k,k,.24);for(const s of [-1,1])m.wall(RED,x+s*k*.34,y,z+.13,k*.17,k*.92)
    m.arch(0x24211f,x,y+k*.06,z+.13,k*.15,k*.2,k*.05,.03,10,k*.08);m.wall(0x24211f,x,y-k*.22,z+.14,k*.05,k*.22);m.box(0x24211f,x,y-k*.1,z+.13,k*.2,k*.04,.03,'b')
  }
  walls(m,plan,(w,i,nx,nz)=>{
    if(nx<0&&nz>0){
      // The front: white panels over glass, a red door, then timber.
      const a=-w/2
      m.box(WHITE,a+4,g+4.1,.12,8.2,2.7,.35,'d');m.box(RED,a+4,T+.12,.14,8.3,.16,.45);shop(m,a+4,g+.1,.1,7.8,2.7,0x2b2f30)
      for(const x of [1.2,3.8,6.4])m.box(0x8b6d59,a+x,g+1.4,.2,.8,2.8,.3,'b')
      m.box(RED,a+9.6,g+1.65,.35,3.4,3.3,.7,'d');shop(m,a+9.7,g+.1,.72,1.9,2.3,RED)
      m.box(TIMBER,a+13.5,g+2.9,.3,8.6,5.9,.6,'d');if(m.near)for(let y=.5;y<5.6;y+=.62)m.wall(0x9d5f26,a+15,g+y,.62,5.4,.035)
      m.box(RED,a+9.6,g+1.65,.45,3.4,3.3,.7,'d');shop(m,a+9.7,g+.1,.82,1.9,2.3,RED)
      m.lit(()=>sign(m,WHITE,'KFC',a+14.6,g+4,.66,1.15,.27,.14,.98))
      m.box(0x62686b,w/2-2.2,g+4,.1,4.4,1.7,.2,'b');if(m.near)for(let y=3.3;y<4.9;y+=.2)m.box(0x858b8e,w/2-2.2,g+y,.24,4.4,.07,.08,'b')
    }else if(nx<0){
      brick(-w/2+4.4,8.8);m.box(TIMBER,0,g+4.2,.14,w,2.8,.35,'d');if(m.near)for(let y=3.2;y<5.5;y+=.62)m.wall(0x9d5f26,0,g+y,.32,w,.035)
      m.lit(()=>bucket(-w/2+3.6,g+4.3,.4,1.9));shop(m,w/2-2.6,g+.1,.1,4.2,2.7,0x2b2f30);m.box(WHITE,w/2-2.6,g+2.95,1.1,5,.3,2.2);for(const s of [-1,1])m.box(WHITE,w/2-2.6+s*2.3,g+1.4,2,.3,2.9,.3,'d')
    }else if(nz<0){ribbon(m,0x3d5058,-w/4,g+1.9,.08,w*.4,1.8,8,0x2b2f30);m.box(TIMBER,-w/2+4,g+4.2,.12,8,2.6,.3,'d');m.lit(()=>bucket(w/2-4,g+4.2,.2,1.8))}
    else{
      m.box(0x4d5356,0,g+4.2,.12,w,1.8,.2,'b');if(m.near)for(let y=3.4;y<5.1;y+=.2)m.box(0x71777a,0,g+y,.26,w,.07,.08,'b')
      m.lit(()=>sign(m,0xd8282c,'KFC',w/2-3,g+3.8,.34,1.1,.27,.14,.98));m.box(0x3a2a28,-w/2+4,g+1.2,.06,1.2,2.3,.12,'b')
    }
  })
  // Its own pylon.
  pose(m,site,7993,10799,facing(-.9,-.3),h=>{
    m.rod(0x4a4f52,[0,h-.3,0],[0,h+10.6,0],.24,8)
    for(const s of [0,pi])m.at(0,0,0,s,()=>m.lit(()=>{bucket(0,h+11.7,.16,2.4);m.box(WHITE,0,h+9.9,.16,2.1,.9,.24);sign(m,0x24211f,'KFC',0,h+9.6,.3,.6,.24,.14,.98)}))
  })
}
function balkan(m){
  // Front, +z, towards the motorway; the river-stone ground floor carries a
  // white upper floor on dark beams.
  pose(m,site,8018.7,10841.9,facing(.71,-.71),()=>{
    const g=.2,wing=(cx,w,d,z)=>m.at(cx,0,z,0,()=>{
      m.box(0xb9a585,0,g+1.2,0,w,4.4,d,'dt');m.box(0xf3f0e8,0,g+5,0,w+.12,3.2,d+.12,'d');m.box(WOOD,0,g+3.35,0,w+.3,.4,d+.3)
      hip(m,0xb5563a,w,d,g+6.9,2.3,1.15)
      for(let s=0;s<4;s++){
        const l=s%2?d:w,o=(s%2?w:d)/2
        m.at(0,0,0,s*pi/2,()=>{
          const n=Math.round(l/3.6)
          for(let k=0;k<n;k++){
            const x=(k+.5)*l/n-l/2
            archWindow(m,x,g+4,o+.1,1,1.7,.5,0x4b2b1c,0x35444c)
            for(const t of [-1,1])m.box(0x7a4a2b,x+t*.85,g+4.75,o+.13,.6,1.4,.08,'b')
            if(m.near)m.finish('flowers',()=>m.box(0xc64040,x,g+3.95,o+.25,1,.2,.22))
            if(k%3!==2)shop(m,x,g+.4,o+.05,l/n*.62,2.3,WOOD)
          }
          for(const x of [-l/2+.2,l/2-.2])m.box(WOOD,x,g+1.6,o+.04,.3,3.4,.16,'b')
          if(m.near)for(let x=-l/2+.3;x<l/2;x+=.92)m.rod(WOOD,[x,g+5.9,o+.05],[x,g+6.65,o+1],.07,4)
        })
      }
    })
    wing(-12.8,11.5,20,0);wing(12.8,11.5,20,0)
    m.box(0xb9a585,0,g+1.3,-1.3,14.4,4.2,17.4,'dt');m.box(WOOD,0,g+3.3,-1.3,14.4,.5,17.5)
    m.at(0,0,-1.3,0,()=>{for(const s of [-1,1])m.finish('tiles',()=>quad(m,0xb5563a,[-7.2,g+3.55,s*9.6],[7.2,g+3.55,s*9.6],[7.2,g+5.7,0],[-7.2,g+5.7,0],[0,1,s]))})
    shop(m,0,g+.2,7.45,10,2.6,WOOD)
    m.box(0x3c2418,0,g+3.35,8.1,11.5,1,.3);m.lit(()=>sign(m,0xf3e3b8,'RESTORAN BALKAN',0,g+3.05,8.27,.6,.13,0,1.18))
    if(m.near)for(let k=0;k<5;k++){const x=-6+k*3;m.box(0x7a4a2b,x,g+.75,-12.2,1.1,.08,.9);m.rod(0x3a3a38,[x,g,-12.2],[x,g+.7,-12.2],.05,5);m.drum(0xa9583c,x+1.4,g+.3,-12.4,.32,.6,8);m.finish('foliage',()=>m.ball(0x56733f,x+1.4,g+.95,-12.4,.45,.5,.45,7,5))}
  })
}
export default function restorani(m){
  mcdonalds(m);kfc(m);balkan(m)
  pose(m,site,7953,10740.5,facing(-.8,.6),g=>{
    m.box(TERRA,0,g+7,0,.7,14.6,.5);m.box(GREEN,0,g+16.2,0,3.2,3.6,.6);m.box(0x5a4a40,0,g+13.4,0,3.2,1.6,.6)
    for(const s of [0,pi])m.at(0,0,0,s,()=>m.lit(()=>{arches(m,0,g+15,.36,2.3);sign(m,WHITE,'McCafé',0,g+13.2,.34,.55,.13,.18,.86)}))
  })
  // A three-sided sign on a lattice mast.
  pose(m,site,8046,10898,facing(-.75,-.66),g=>{
    const H=35.4,r=1.35,p=k=>[Math.sin(k*2*pi/3+pi/3)*r,Math.cos(k*2*pi/3+pi/3)*r]
    for(let k=0;k<3;k++){
      const a=p(k),b=p(k+1);m.rod(0x6a7175,[a[0],g-.4,a[1]],[a[0],g+H,a[1]],.2,6)
      if(m.near)for(let y=0;y<H-1;y+=2.5){const [c,d]=(y/2.5)%2?[a,b]:[b,a];m.rod(0x7d8488,[c[0],g+y,c[1]],[d[0],g+y+2.5,d[1]],.08,4);m.rod(0x7d8488,[a[0],g+y,a[1]],[b[0],g+y,b[1]],.07,4)}
      m.at(0,0,0,k*2*pi/3,()=>{m.box(0x22509e,0,g+H+1.7,2.95,10.4,3.6,.3);m.lit(()=>sign(m,0xffd52a,'IKEA',0,g+H+.55,3.14,2.3,.33))})
    }
    m.lathe(0x5d6468,0,g+H-.1,0,[[0,0],[5.9,.02],[0,.3]],3,pi/3,false)
  })
}
