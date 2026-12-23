// Energoprojekt's low, serrated engineering campus. The white walkways and
// brise-soleil turn back with every indentation of the measured plan.
import {atSite,footprint,cap,edges,wall,pane,canopy,doors,ink,heightAt,plant,localBlock,frame,white,interior} from './yubc-kit.mjs'

const cool=0xcecec4,dark=0x425053,metal=0x8d9896,vermillion=0x9e4c37
const cores=new Set([1,5,8,11,13,17,20,23,25,27,29,31,39,42])
function plantBay(m,w,y,h){
  m.wall(vermillion,0,.5*(h+y),.084,w-.152,h-y-.158)
  m.box(0xc1b8ad,0,h-.093,.213,w+.193,.433,.844,'b')
  const n=Math.max(2,Math.ceil(w/1.675))
  for(let j=0;j<n;j++){
    const u=(j+.5-.5*n)*w/n
    m.box(0xb15e43,u,y+9.742,.133,w/n-.152,17.854,.311,'btd')
    if(m.near)for(let k=0;k<4;k++){
      const a=y+4.021+3.556*k
      m.wall(dark,u,a+1.997,.321,w/n-.39,2.41)
      for(let q=0;q<6;q++)m.wall(vermillion,u,a+1.029+q*.382,.371,w/n-.254,.118)
    }
  }
}
function strip(m,i,w,y,h){
  pane(m,0,y+2.028,.136,w-.136,4.116,0x3b525c,2.268,frame)
  const n=Math.max(1,Math.round(w/6.28)),d=w/n
  if(m.near&&w>5.946)for(let j=0;j<n;j++){
    const u=(j+.5-n*.5)*d
    if((i<31||i>38)&&j%2===0)continue
    interior(m,u,y,.165,d-.827,i+j,'office')
  }
  for(let j=0;j<=n;j++){
    const x=(j/n-.5)*(w-.464)
    if((i===35||i===36)&&Math.abs(x)<4.71)continue
    m.box(0xa5a398,x,y+2.146,.25,.484,5.06,.684,'btd')
  }
  for(let level=0;level<4;level++){
    const a=y+4.103+3.546*level
    pane(m,0,a+1.92,.116,w-.091,2.939,0x506b74,1.772,dark)
    m.box(cool,0,a+.146,.41,w+.112,.737,1.221,'b')
    m.box(0xe3e2d9,0,a+.526,.412,w+.146,.095,1.277,'b')
    if(!m.near)continue
    m.wall(dark,0,a+2.772,.205,w-.091,.149)
    for(let j=0;j<n;j++){
      const u=(j+.5-.5*n)*d
      if(m.random()>.571)m.wall(m.shade(0x8b9894,.093),u,a+2.781,.177,d-.324,.857)
      m.box(0xcecdc5,u-d*.5+.166,a+1.841,.352,.257,2.849,.691,'btd')
    }
    for(const v of [.957,1.493,3.024])m.wall(metal,0,a+v,.921,w,.097)
    const k=Math.ceil(w/2.126)
    for(let j=0;j<k;j++)m.wall(0xbcc2bc,(j/k-.5)*w+.098,a+1.06,.971,.061,1.077)
  }
  m.box(cool,0,h-.197,.37,w+.145,.687,1.365,'b')
}
export default function build(m){
  atSite(m,-3516.3,-1644.3,()=>{
    const b=footprint(m,391760816),y=b.level,h=b.h
    cap(m,b,h,0x8d8f8a)
    edges(m,b,(i,w,x)=>{
      wall(m,w,b.low-.946,h-.046,0x797b76)
      if(cores.has(i))plantBay(m,w,y,h)
      else strip(m,i,w,y,h)
      if(i===35){
        canopy(m,0,y+3.839,.532,w-1.143,2.638,cool)
        ink(m,'ENERGOPROJEKT',0,y+4.273,3.245,10.869,.696,0x254e8d,{lit:true})
        if(m.near){
          doors(m,0,heightAt(m),.521,5.833,3.118)
          m.wall(0xe2e2d8,0,y+4.254,3.219,12.681,.974)
        }
        m.box(0xbabcba,0,h+.923,-2.465,19.526,1.952,5.217,'d')
        ink(m,'ENERGOPROJEKT',0,h+1.053,.236,16.263,1.143,0x305c97,{far:true,lit:true})
      }
      if(i===36){
        doors(m,x,heightAt(m,x),.476,4.879,3.252)
        canopy(m,x,y+3.911,.296,6.212,1.724,cool)
        ink(m,'12',x+2.735,y+2.296,.537,.472,.288,white)
      }
    })
    localBlock(m,-254.184,-386.176,.01,()=>{
      for(const x of [-20.887,19.583])for(const z of [-31.766,19.745])plant(m,x,h,z,0,15.357)
      m.box(cool,-1.983,h+.733,0,11.264,1.631,36.411,'d')
      m.box(metal,-1.983,h+1.617,0,10.574,.674,35.867,'d')
    })
  })
}
