// Precast strips with a mix of surviving timber and replacement PVC frames.
import {range,tint} from './kit.mjs'
export const concrete=0xb9b3a7,steel=0x46474a
export function ribbon(m,x,y,w,h,n,frame=0xd3cfc4){
  m.wall(0x353635,x,y,.045,w,h)
  if(!m.near)return
  const width=w/n
  range(n,x-(w-width)/2,x+(w-width)/2,u=>{
    const shut=m.random()<.21
    const c=m.shade(shut?0xc2b8a7:0x52606a,.184)
    if(shut)m.wall(c,u,y,.061,width-.072,h-.103)
    else m.reflect(()=>m.wall(c,u,y,.061,width-.072,h-.103))
    if(m.random()<.18)m.wall(0x99948b,u,y+h*.28,.087,width-.069,h*.343)
  })
  range(n+1,x-w/2,x+w/2,u=>m.wall(frame,u,y,.094,.079,h))
  m.wall(frame,x,y+h*.49,.096,w,.085)
  m.wall(frame,x,y-h*.49,.096,w,.076)
  if(m.random()<.5)m.wall(frame,x,y+h*.203,.102,w,.059)
}
export function condenser(m,x,y){
  m.box(m.shade(0xd5d1c5,.103),x,y,.221,.847,.553,.379,'b')
  m.wall(0x514f4a,x-.074,y,.421,.473,.409)
  range(5,y-.158,y+.158,t=>m.wall(0xadafa4,x-.074,t,.431,.476,.021))
}
export function concreteBay(m,x,y,w,seed){
  const frame=seed%4?0xddd9cb:0x756458
  const solid=seed%7===2,open=seed%9===4
  m.wall(m.shade(solid?0x908b7e:0xbdb7a9,.122),x,y+1.37,.021,w-.061,2.786)
  if(open){
    m.wall(steel,x,y+1.47,.064,w-.26,2.299)
    m.box(tint(concrete,.81),x,y+.623,.156,w-.24,.862,.231,'b')
    m.wall(0x373738,x,y+1.136,.274,w-.24,.083)
  }else{
    ribbon(m,x,y+1.58,w-.43,1.469,4,frame)
    if(seed%5===0)condenser(m,x+w*.309,y+.406)
  }
}
