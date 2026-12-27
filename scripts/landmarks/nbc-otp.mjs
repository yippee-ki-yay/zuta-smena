// OTP banka in Blok 19a: warm stone, a curved front of dark glass over an
// open loggia, solar panels and a green sign on the edge of the roof.
import {building,walls,pane,lobby,curtain,cornice,text,tint,roof} from './nbc-kit.mjs'
const X=-2674,Z=-504,stone=0xcdb9a0,glass=0x52779c,green=0x3aa655
export default m=>building(m,X,Z,196504071,p=>{
  const top=22,y=4.2,H=(top-1.4-y)/5
  m.plan(stone,p,-1.5,top,roof)
  walls(m,p,(w,i)=>{
    const bow=i===3||i===1
    if(m.near){for(let v=2;v<top;v+=1.5)m.wall(tint(stone,.93),0,v,.03,w,.04)}
    if(!bow){
      const n=Math.round(w/3.3),k=w/n
      for(let f=0;f<6;f++)for(let j=0;j<n;j++){
        const x=-w/2+k*(j+.5),strip=j===2||j===3||j===n-4,b=f?y+(f-1)*H:.6
        pane(m,tint(glass,.8+.5*m.random()),x,b+1.75,.07,strip?k*.86:1.5,strip&&f?H-.3:1.9)
        if(m.near&&!strip)m.wall(tint(stone,1.12),x,b+.75,.1,1.8,.12)
      }
      cornice(m,tint(stone,1.08),w,top-.2,.8,.3)
      m.box(green,-w*.05,top+1.3,.1,w*.56,2,.4,'');text(m,0xffffff,'OTP BANKA',-w*.05,top+1.3,.32,18,1.6)
      m.box(green,w/2-3,10.4,.15,2.1,2.1,.25,'b')
      return
    }
    // Two open storeys, three glazed ones swelling outwards.
    m.wall(0x3b4045,0,4,.04,w*.86,7.2);pane(m,0x3e5262,0,2,.07,w*.82,3.4)
    m.box(stone,0,4.7,1.1,w*.9,1.2,2.2,'b')
    const n=m.near?12:6,l=w*.8,c=t=>1.2+2.4*Math.sin(pi*t),b=8,e=top-3
    for(let j=0;j<n;j++){
      const a=j/n,q=(j+1)/n,x=-l/2+l*a,x1=-l/2+l*q
      for(let f=0;f<3;f++){const v=b+(e-b)*f/3,u=b+(e-b)*(f+1)/3-.18;m.reflect(()=>m.face(tint(glass,.8+.5*m.random()),[x+.05,v,c(a)],[x1-.05,v,c(q)],[x1-.05,u,c(q)],[x+.05,u,c(a)]));m.face(0xc7ccce,[x,u,c(a)+.02],[x1,u,c(q)+.02],[x1,u+.18,c(q)+.02],[x,u+.18,c(a)+.02])}
      m.face(stone,[x,6.8,c(a)+.3],[x1,6.8,c(q)+.3],[x1,b,c(q)+.3],[x,b,c(a)+.3]);m.face(tint(stone,.8),[x,6.8,0],[x1,6.8,0],[x1,6.8,c(q)+.3],[x,6.8,c(a)+.3])
      m.face(stone,[x,b,c(a)+.3],[x1,b,c(q)+.3],[x1,b,0],[x,b,0]);m.face(stone,[x,e,c(a)+.3],[x1,e,c(q)+.3],[x1,e+.7,c(q)+.3],[x,e+.7,c(a)+.3])
      m.face(tint(stone,1.1),[x,e+.7,c(a)+.3],[x1,e+.7,c(q)+.3],[x1,e+.7,0],[x,e+.7,0])
    }
    for(const s of [-1,1])m.box(stone,s*w*.45,top/2,.9,w*.1,top,1.8,'bd')
    for(const u of [-.28,-.09,.09,.28])m.drum(tint(stone,1.05),w*u,3.4,1.9,.42,6.8,12)
    cornice(m,tint(stone,1.08),w,top-.2,.8,.5)
    // Panels tilt above the roof edge.
    for(let k=0;k<5;k++){const x=w*(-.4+k*.2);m.face(0x28344a,[x-2,top+.8,.6],[x+2,top+.8,.6],[x+2,top+2.1,-1.6],[x-2,top+2.1,-1.6]);m.face(0x9a9fa2,[x-2,top+2.1,-1.6],[x+2,top+2.1,-1.6],[x+2,top+.8,.6],[x-2,top+.8,.6])}
    m.box(green,-w*.45+.2,top-1.6,1.9,1.7,1.7,.2,'b')
  })
})
const pi=Math.PI
