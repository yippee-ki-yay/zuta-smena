// Sveta Petka in Ovča: brick and stone under dark metal, a dome over the
// crossing and a bell tower to the west. Local +x points east.
import {pi} from './kit.mjs'
import {archWindow,cross,quad,level,railing,thuja} from './gray-kit.mjs'
export const site=[2970,-8066]
const BRICK=0xdcae94,STRIPE=0xb87a60,TRIM=0xecc9b0,METAL=0x4b3c37
export default function ovca(m){
  const g=level(m,site),n=m.near?18:9
  const vault=(x0,x1,w,y,col=METAL)=>{
    // Half a barrel of sheet metal along x.
    const k=m.near?12:6,r=w/2+.3,p=(i,x)=>{const a=pi*i/k;return [x,y+Math.sin(a)*r*.5,-Math.cos(a)*r]}
    for(let i=0;i<k;i++){const a=pi*(i+.5)/k;quad(m,col,p(i,x0),p(i,x1),p(i+1,x1),p(i+1,x0),[0,Math.sin(a),-Math.cos(a)])}
    for(const [x,s] of [[x0,-1],[x1,1]])for(let i=0;i<k;i++){const a=[x-s*.25,y,0],q=[p(i,x-s*.25),p(i+1,x-s*.25)];m.tri(BRICK,a,...(s>0?[q[1],q[0]]:q))}
    if(m.near)for(let x=x0+1;x<x1;x+=1)for(let i=0;i<k;i++)m.rod(0x3d302c,p(i,x),p(i+1,x),.035,3)
  }
  const bay=(x,z,w,h,s)=>{
    // Blind arches frame each window.
    archWindow(m,x,g+1.5,z+.03,w*.36,h*.62,w*.18,0x3a2c27,0x3f4a50)
    m.arch(TRIM,x,g+h-w*.42,z+.14,w*.38,w*.38,.2,.16,m.near?12:6,h-w*.42-.6)
    if(m.near)m.arch(STRIPE,x,g+h-w*.42,z+.18,w*.38+.2,w*.38+.2,.09,.1,12,0)
  }
  m.at(0,0,0,.012,()=>{
    const W=8.4,E=5.5
    // Nave from the tower to the altar, arms under the dome.
    m.box(BRICK,.6,g+E/2-.3,0,16.6,E+.6,W,'dt')
    m.box(0xa89a88,.6,g-.05,0,16.8,1.1,W+.2,'d')
    vault(-7.4,9,W,g+E)
    for(const s of [0,pi])m.at(0,0,0,s,()=>{
      m.box(TRIM,.6*(s?-1:1),g+E-.15,W/2+.06,16.8,.28,.3,'b')
      if(m.near)for(const y of [1,3.4])m.box(STRIPE,.6*(s?-1:1),g+y,W/2,16.7,.1,.05,'b')
      for(const x of [-5.6,-3,-.5])bay(x*(s?-1:1),W/2,2.5,4.6)
      // A round apse on each arm.
      m.at(3.1*(s?-1:1),0,W/2,0,()=>{
        m.box(BRICK,0,g+3.2,-1.2,6.4,6.4,3,'db');m.box(TRIM,0,g+6.4,-1.2,6.8,.24,3.4)
        m.lathe(BRICK,0,g,0,[[2.6,-.6],[2.6,4.7]],n,0);m.lathe(TRIM,0,g,0,[[2.65,4.5],[2.95,4.75],[2.95,4.9]],n,0)
        m.lathe(METAL,0,g,0,[[3,4.85],[2.6,5.7],[1.6,6.5],[0,6.9]],n,0)
        for(const a of [-.75,0,.75])m.at(0,0,0,a,()=>{archWindow(m,0,g+1.5,2.58,.75,2.5,.37,0x3a2c27,0x3f4a50);if(m.near)m.arch(TRIM,0,g+3.65,2.68,.55,.55,.16,.14,10,2.4)})
      })
    })
    m.at(8.9,0,0,-pi/2,()=>{
      m.lathe(BRICK,0,g,0,[[2.7,-.6],[2.7,4.7]],n,0);m.lathe(TRIM,0,g,0,[[2.75,4.5],[3.05,4.75],[3.05,4.9]],n,0)
      m.lathe(METAL,0,g,0,[[3.1,4.85],[2.6,5.8],[1.6,6.6],[0,7]],n,0)
      for(const a of [-.75,0,.75])m.at(0,0,0,a,()=>archWindow(m,0,g+1.5,2.68,.75,2.5,.37,0x3a2c27,0x3f4a50))
    })
    const drum=(x,r,y0,y1,k,w)=>{
      const ph=pi/k
      m.lathe(BRICK,x,g,0,[[r,y0],[r,y1]],k,ph,false);m.lathe(TRIM,x,g,0,[[r+.02,y1-.3],[r+.35,y1],[r+.35,y1+.16]],k,ph,false)
      m.lathe(METAL,x,g,0,[[0,y1+.12],[r+.4,y1+.13],[r*.94,y1+r*.42],[r*.62,y1+r*.76],[0,y1+r*.94]],m.near?k*2:k,ph)
      m.radial(k,0,0,()=>{archWindow(m,0,g+y0+.45,r*Math.cos(pi/k)+.03,w,y1-y0-.95,w/2,0x3a2c27,0x39444b);if(m.near)m.arch(TRIM,0,g+y1-.5-w/2,r*Math.cos(pi/k)+.12,w*.62,w*.62,.14,.12,10,y1-y0-1.5)})
    }
    m.at(3.1,0,0,0,()=>{
      m.box(BRICK,0,g+7.2,0,6.4,3.4,6.4,'d');m.box(TRIM,0,g+8.9,0,6.9,.26,6.9);m.box(METAL,0,g+9.08,0,7,.12,7)
      drum(0,2.95,9.1,12.9,8,1)
      cross(m,0,g+15.6,0,2,0xd8dcdd,pi/2)
    })
    m.at(-8,0,0,0,()=>{
      m.box(BRICK,0,g+5.2,0,5,11,5,'d');m.box(TRIM,0,g+7.2,0,5.2,.22,5.2);m.box(TRIM,0,g+10.7,0,5.5,.26,5.5);m.box(METAL,0,g+10.9,0,5.6,.14,5.6)
      for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>{
        archWindow(m,0,g+7.7,2.53,.9,2.3,.45,0x3a2c27,0x39444b);if(m.near)m.arch(TRIM,0,g+9.6,2.64,.75,.75,.17,.14,10,1.8)
        if(i!==3&&i!==1)m.arch(TRIM,0,g+4.6,2.64,1.15,1.15,.24,.16,12,4.2)
      })
      m.at(0,0,0,pi/2,()=>{m.archFill(0x4f2f22,0,g+3,2.54,.95,.95,12,2.9);m.arch(TRIM,0,g+3,2.7,1,1,.3,.2,12,2.9);for(let k=0;k<2;k++)m.box(0xb9b0a2,0,g+.1-k*.16,3.1+k*.35,3+k*.6,.3,1.4,'d')})
      drum(0,2.05,10.9,14.1,8,.85)
      cross(m,0,g+15.9,0,1.8,0xd8dcdd,pi/2)
    })
    // Thujas between the church and the fence.
    for(const [x,z] of [[-6.8,-5.6],[-4.2,-5.7],[-1.8,-5.7],[7.6,-6],[-5.2,5.8],[-.6,5.8]])thuja(m,x,level(m,site,x,z),z,2.5+Math.abs(x)*.08)
  })
}
