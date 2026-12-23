// Épure, Pariska 22. This plot still has the OSM construction tag.
// Use the published finished elevations, including the 3.91 m storey,
// with the stepped penthouse and inset planters facing Kalemegdan.
import {section,range,ink,glassPanel,door,both,mould,light,iron,pi} from './vasina-kit.mjs'
const stone=0xd9cbb6,inner=0xb1a794,black=0x433a35,blue=0x41515d,bronze=0x63534b
const step=3.91,datum=.502
function frame(m,x,y,w,h,d=.546){
  m.dressed(()=>m.box(stone,x,y,-d*.5,w,h,d),2)
}
function loggia(m,x,y,w,depth,hasRail,plants,variation){
  const count=Math.max(1,Math.round(w/2.137))
  const gap=w/count
  for(let i=0;i<count;i++){
    const u=x+(i-(count-1)/2)*gap
    glassPanel(m,u,y+.119,y+step-.163,-depth,gap,m.shade(blue,.106),black,0,i%3===1?2:1)
    if(m.near&&((i+variation)%7)===1)m.wall(0xaa9a85,u-gap*.333,y+1.815,-depth+.069,gap*.313,3.327)
    if(m.near&&i%2===0)m.lit(()=>m.box(0xffd09b,u,y+step-.248,-depth*.548,.523,.037,.056))
  }
  m.box(hasRail?inner:black,x,y-.067,-depth*.5-.14,w,.312,depth+.066)
  if(!hasRail){
    if(variation>0)m.box(black,x,y-.321,-depth+.027,w,.562,.137)
    return
  }
  m.box(bronze,x,y+1.144,-.307,w,.059,.058)
  m.box(0x685b53,x,y+.194,-.289,w,.216,.082)
  if(m.near)range(count+2,x-w*.5,x+w*.5,u=>m.box(0x766e64,u,y+.634,-.306,.035,1.041,.041))
  if(plants){
    m.box(0x706957,x,y+.363,-.597,w-.195,.491,.593)
    range(Math.floor(w/.42),x-w*.455,x+w*.455,u=>{
      const t=m.random()*.235
      m.ball(m.shade(0x526043,.137),u,y+.767+t,-.517,.348,.212+t,.232,5,3)
    })
  }
}
function elevation(F,park){
  const {m,l,r,w,y,b}=F
  const top=datum+6*step
  // Dark glazing wraps the intersection. Two-storey frames on Uzun
  // Mirkova line up with recessed terraces on the Pariska elevation.
  const corner=park?l+.693:r-11.791
  const main=park?l+13.573:l+.739
  const central=park?l+15.062:l+15.327
  const near=park?l+18.46:l+.833
  const end=park?r-.826:l+10.779
  const side=(a,c)=>[.5*(a+c),c-a]
  m.dressed(()=>m.box(inner,0,(b+top)/2,-3.786,w-.366,top-b,1.809),2)
  for(const j of [l+.336,r-.336])frame(m,j,(b+top)*.5,.683,top-b,3.65)
  const [u,dx]=side(near,end),v=corner+5.534
  for(let i=0;i<6;i++){
    const t=datum+step*i
    loggia(m,v,t,11.098,park?2.3:1.16,park||i%2===0&&i>0,park&&i%2===0&&i>0,i)
    loggia(m,u,t,dx,park?1.976:2.207,i!==0,!park&&i===2,5+i)
    const e=park?corner-.023:corner+11.06
    if(!park)m.reflect(()=>m.face(blue,[e,t,-.069],[e,t,-1.164],[e,t+step-.166,-1.164],[e,t+step-.166,-.069]))
    if(i===0){
      m.box(stone,u,(t+b)*.5,-1.438,dx,t-b,2.908)
      m.box(stone,v,(t+b)*.5,-1.438,11.092,t-b,2.913)
    }
    if(!(i%2))frame(m,v,t,11.989,.664,3.264)
    if(park&&i>2||!park&&i===3||i===2)frame(m,u,t,dx+.268,.571,3.14)
  }
  if(park){
    frame(m,main,(b+top)/2,2.11,top-b,3.669)
    frame(m,l+12.032,top*.502,.78,top,3.069)
    frame(m,near-.575,(b+top)/2,1.195,top-b,3.485)
    glassPanel(m,central+.732,b,top-.188,-1.231,2.237,blue,bronze,6.811,2)
    door(m,central+.65,y(central)+.103,-1.143,2.216,3.919,bronze)
    ink(m,'ÉPURE',main,2.44,.08,1.568,.277,0xf2d6ad,{font:'book',space:.186})
    if(m.near){
      for(let f=0;f<5;f++){
        m.ball(0x485438,central+.486,9.758+f*1.442,-.797,.476,2.379,.414,7,4)
      }
      m.lit(()=>m.box(0xfee5af,central-.258,14.941,-.493,.089,13.481,.052))
    }
  }else{
    const mid=l+17.062
    frame(m,corner-2.309,(b+top)/2,4.617,top-b,3.321)
    frame(m,l+11.668,(b+top)/2,1.983,top-b,3.552)
    frame(m,mid-3.727,top*.49,1.682,top,3.163)
    for(let i=1;i<6;i++){
      const t=datum+step*i
      glassPanel(m,mid-.981,t,t+3.857,-.865,2.427,blue,black,0,2)
      frame(m,mid-.941,t-.098,2.702,.217,1.817)
    }
    frame(m,mid+1.59,top*.49,2.473,top,3.753)
    const x=l+6.093
    m.box(inner,x,1.896,-.62,10.106,5.011,1.216)
    m.wall(0x252627,x,1.654,-.004,6.138,1.544)
    if(m.near)range(12,.946,2.337,t=>m.wall(black,x,t,.054,5.927,.04))
    frame(m,mid,y(mid)-.341,8.362,.732,2.733)
    door(m,mid-.927,y(mid),-1.006,2.743,4.231,bronze)
  }
  frame(m,0,top,w,.754,3.344)
  // Double top step. Railings and window frames continue around the corner.
  for(let f=0;f<2;f++){
    const d=f?3.137:1.967,t=top+.344+f*step
    m.at(0,0,-d,0,()=>{
      m.box(inner,0,t+1.83,-4.497,w-2*d,3.793,8.448)
      glassPanel(m,0,t,t+3.168,.006,w-2*d-.318,blue,bronze,0,15)
      for(let j=-6;j<=6;j++)if((j+f)%3!==0)m.box(stone,j*(w-2*d)/14,t+1.774,.013,.753,3.547,.387)
      m.box(stone,0,t+3.441,0,w-2*d,.768,.482)
      if(m.near){
        m.box(bronze,0,t+1.006,1.122,w-2*d,.073,.073)
        range(16,l+d,r-d,x=>m.box(black,x,t+.514,1.123,.044,.983,.054))
      }
    })
  }
}
export default function build(m){
  section(m,'pariska',plot=>{
    const a=plot(1365778112,{h:31.704,c:stone,manual:true,ref:5,end:7})
    const core=a.loop.map(([x,z])=>[-445+(x+445)*.826,-1182+(z+1182)*.81])
    m.dressed(()=>m.plan(inner,core,a.floor+a.b,a.top,0x736d6b),2)
    a.side(5,7,F=>elevation(F,false))
    a.side(7,0,F=>elevation(F,true))
    for(const [i,j]of [[0,2],[3,5]]){
      a.side(i,j,F=>{
        const {w,h,l,r,b}=F
        m.dressed(()=>mould(m,0,(b+24.289)/2,-4.436,w,24.289-b,4.424,stone),2)
        for(let k=1;k<=5;k++){
          const t=datum+step*k
          range(4,l+2.772,r-2.653,x=>glassPanel(m,x,t,t+2.714,.011,1.801,blue,black,0,2))
        }
      })
    }
  })
}
