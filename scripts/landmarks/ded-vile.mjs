// View from Teodora Drajzera. Pale mouldings, rose stucco, a polygonal
// belvedere at the corner, a red-tiled roof and white piers along the garden.
import {range,pi} from './kit.mjs'
import {ribbon} from './banovo-kit.mjs'
import {building,fence,windows,white,slate,tile,hip} from './ded-kit.mjs'
const at=[-94,3542],rose=0xd5a89a

function tower(m,x,z,y){
  m.at(x,y,z,0,()=>{
    m.drum(white,0,6.49,0,3.14,13.58,8,3.14,pi/8,false)
    for(const h of [1.07,4.48,8.37,12.16,13.13])m.drum(white,0,h,0,3.41,.27,8,3.41,pi/8,false)
    m.radial(8,2.925,0,()=>{
      for(const h of [2.78,6.59,10.43]){
        m.wall(rose,0,h,0,1.92,3.36)
        ribbon(m,0x495463,0,h,.054,1.22,2.27,2,white)
      }
    })
    m.drum(tile,0,15.72,0,3.66,5.14,8,.04,pi/8,false)
    m.rod(slate,[0,18.23,0],[0,20.01,0],.055)
    m.ball(0xad8a45,0,18.4,0,.22)
  })
}
export default function villas(m){
  const {high,top}=building(m,at,399310796,12.64,rose,(i,w,y,t)=>{
    for(const h of [y+.69,y+4.44,y+8.38,t-.52,t-.15])m.box(white,0,h,.14,w+.56,.23,.46)
    for(let j=0;j<3;j++)windows(m,w,y+2.64+j*3.87,2.36,3.78,white,true)
    range(7,-w/2+.42,w/2-.42,x=>m.box(white,x,y+6.48,.11,.38,12.21,.31))
    if(i!==0&&i!==3)return
    // Paired arcades above the raised ground floor.
    const x=i===0?1.7:-1.56
    m.box(white,x,y+4.46,1.03,6.67,.38,2.39)
    m.box(white,x,y+8.42,1.03,6.94,.32,2.53)
    for(let k=-1;k<=1;k++)m.drum(white,x+2.83*k,y+6.43,1.96,.23,3.99,10)
    for(const s of [-1,1])for(let k=0;k<10;k++){
      const point=j=>[x+s*1.415+1.39*Math.cos(pi*j/10),y+7.21+.91*Math.sin(pi*j/10),2.12]
      m.rod(white,point(k),point(k+1),.176,6)
    }
    m.box(slate,x,y+5.47,2.13,6.12,.08,.09)
    if(m.near)range(32,x-3,x+3,u=>m.box(slate,u,y+5.06,2.13,.043,.83,.048))
    m.at(x,t,0,0,()=>{
      m.tri(white,[-3.36,0,.6],[3.36,0,.6],[0,2.68,.6])
      m.ball(slate,0,1.22,.64,.4,.4,.06,12,6)
      for(const s of [-1,1])m.rod(tile,[0,2.81,.69],[3.61*s,-.08,.69],.18)
    })
  })
  m.at(-6.04,0,-12.35,-.008,()=>hip(m,23.28,22.16,top,4.1))
  tower(m,-15.97,-4.27,high)
  for(const x of [-14.1,-1.5])m.box(white,x,top+2.38,-12.85,.94,4.77,1.06)
  for(const [id,x,z,w,d,a] of [[399310795,-6.61,12.1,21.68,20.42,-.017],[399310798,36.97,-11.09,39.42,15.85,.15]]){
    const {top}=building(m,at,id,9.48,0xd9c7a8,(_,b,y,t)=>{
      if(b<2)return
      for(let j=0;j<3;j++)windows(m,b,y+1.87+j*3.02,1.75,3.28,white,true)
      m.box(white,0,t-.45,.17,b+.3,.27,.41)
    })
    m.at(x,0,z,a,()=>hip(m,w,d,top,3.24))
  }
  m.finish('foliage',()=>{
    for(const z of [-19,-11,4,13,21])m.box(0x416038,-19.1,.42,z,1.22,1.47,6.99)
  })
  fence(m,at,[-115.2,3513],[-115,3536])
  fence(m,at,[-115,3541],[-114.8,3566])
  m.finish('foliage',()=>{
    for(const z of [-19,-11,4,13,21])m.box(0x416038,-19.1,.42,z,1.22,1.47,6.99)
  })
  fence(m,at,[-115.2,3513],[-91,3516.5])
}
