import {pi,rad,range} from './kit.mjs'
import {mast} from './towers.mjs'
const cement=0xc6bbab,trim=0xd8cdbf,stain=0xa59b90,dark=0x423e3f,glass=0x46545d,lead=0x555459
const signs=[-1,1]
function drum(m,x,h) {
  const n=m.near?28:14
  m.drum(cement,x,(h-4)*.5,0,4.142,h+4,n)
  m.drum(stain,x,h-.515,0,4.251,.411,n)
  m.drum(trim,x,h,0,4.293,.679,n)
  if(!m.near)return
  for(let j=0;j<Math.floor(h/2.997);j++){
    const base=j*2.997
    m.lathe(stain,x,base,0,[[4.162,0],[4.162,.056]],n)
    const dir=x<0?(x<-20?-1:1):(x>20?1:-1)
    m.at(x,base,0,-dir*pi/2,()=>{
      m.reflect(()=>m.archFill(glass,0,1.529,4.163,.538,.541,8,.479))
      m.arch(dark,0,1.526,4.215,.536,.536,.067,.111,9,.469)
      m.wall(dark,0,2.216,4.164,.228,.353)
    })
  }
}
function block(m,x,w,d,H,count,apt){
  const b=5.986,h=(H-b)/count
  m.at(x,0,0,0,()=>{
    m.box(cement,0,(H+b)/2,0,w,H-b,d)
    m.box(stain,0,H+.117,0,w+.442,.431,d+.418)
    m.reflect(()=>m.box(glass,0,.925,0,w-4.101,10.091,d-3.622))
    for(const s of signs){
      for(const k of signs)m.box(stain,s*(w/2-.929),.97,k*(d/2-1.438),1.763,10.222,2.168)
      m.at(0,0,s*d/2,s===1?0:pi,()=>{
        const n=apt?10:9
        const dw=(w-2.192)/n
        for(let j=0;j<count;j++){
          const y=b+(j+.54)*h
          m.box(m.shade(cement,.095),0,y-h*.376,.265,w-.571,.754,.583,'bt')
          if(m.near){
            for(let k=0;k<n;k++){
              const X=(k-(n-1)*.5)*dw
              const col=apt&&m.random()<.17?0x7f8483:glass
              m.reflect(()=>m.wall(m.shade(col,.197),X,y+.08,.144,dw-.133,h*.577))
              m.wall(trim,X,y+.022,.177,.073,h*.592)
              if(m.random()<.165)m.box(0xc3bbb0,X,y-.832,.627,.82,.47,.351,'b')
            }
            m.wall(stain,0,y+h*.363,.105,w-1.142,.092)
          } else m.reflect(()=>m.wall(m.shade(glass,.134),0,y+.111,.139,w-2.149,h*.596))
        }
        range(n+1,-w/2+1.082,w/2-1.082,(u,i)=>{
          const edge=i===0||i===n
          m.box(edge?trim:stain,u,(H+b)*.5,.295,edge?.387:.143,H-b,.551,'btd')
        })
        if(apt) {
          m.box(stain,0,(H+b)/2,.447,.909,H-b,.688,'b')
          if(m.near){
            for(const k of signs)m.rod(lead,[k*8.471,H,0],[k*8.471,H+4.237,0],.094,5)
            for(let j=0;j<6;j++){
              const u=-8.47+j*2.823
              m.rod(stain,[u,H,.21],[u+2.822,H+4.023,.21],.071,4)
              m.rod(stain,[u+2.822,H,.21],[u,H+4.023,.21],.071,4)
            }
            m.box(lead,0,H+3.98,.147,17.754,.109,.233)
          }
        }
      })
      m.at(s*w/2,0,0,-s*pi/2,()=>{
        if(m.near){
          for(let j=0;j<count;j++){
            const y=b+(j+.36)*h
            m.wall(stain,0,y,.059,d,.082)
            for(const k of signs){
              m.reflect(()=>m.wall(glass,k*5.573,y+.886,.083,1.181,1.389))
              m.box(trim,k*5.563,y+.108,.146,1.317,.213,.354,'b')
            }
          }
        }
        for(const k of [-10.784,-6.484,-4.672,4.672,6.484,10.784])m.box(stain,k,(H+b)*.5,.092,.146,H-b,.214,'btd')
      })
    }
  })
}
function restaurant(m) {
  m.at(8.759,0,0,0,()=>{
    m.drum(cement,0,104.719,0,6.13,5.024,32)
    m.lathe(stain,0,0,0,[[4.012,103.337],[9.518,106.684],[9.583,107.345],[8.856,107.52]],32)
    m.reflect(()=>m.drum(0x35444f,0,108.747,0,8.906,2.921,32))
    m.radial(32,8.861,108.738,()=>m.box(lead,0,0,.023,.145,2.967,.145))
    m.lathe(0x899486,0,0,0,[[9.534,109.862],[9.909,110.169],[9.896,110.68],[5.068,113.254],[3.977,113.847]],40)
    m.drum(cement,0,115.344,0,4.01,4.746,28)
    m.drum(trim,0,117.657,0,4.228,.233,28)
    if(m.near)m.radial(8,4.083,115.852,()=>m.archFill(dark,0,0,0,.36,.365,8,.294))
    mast(m,0,117.144,0,8.716)
  })
}
export default function genex(m) {
  m.at(0,0,0,121.51*rad,()=>{
    block(m,-24.362,22.048,23.502,98.776,31,true)
    block(m,23.531,21.664,23.196,86.043,27,false)
    for(const [x,h] of [[-39.643,100.228],[-9.134,100.668],[8.759,106.977],[38.466,87.619]])drum(m,x,h)
    m.box(cement,0,96.827,0,18.631,6.044,8.277)
    m.box(trim,0,99.958,0,20.227,.56,8.817)
    for(const k of signs){
      m.reflect(()=>m.box(0x32404a,0,97.229,k*4.171,12.108,2.81,.199))
      range(6,-5.94,5.94,u=>m.box(stain,u,97.229,k*4.28,.184,2.931,.157))
    }
    if(m.near)range(5,-3.384,3.384,z=>m.box(stain,0,93.537,z,17.223,.723,.27))
    restaurant(m)
  })
}
