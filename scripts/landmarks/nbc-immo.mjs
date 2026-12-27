// Immo Outlet Center, Gandijeva 21: a windowless hall of grey sheet metal.
// The supermarket sign and the goods gates are on the north side.
import {building,walls,cornice,lobby,text,tint} from './nbc-kit.mjs'
const X=-5815,Z=227,grey=0x8b8e92
export default m=>building(m,X,Z,189741606,p=>{
  const h=10.6
  m.plan(grey,p,-1.5,h,0xa4a6a6)
  walls(m,p,(w,i)=>{
    const n=Math.round(w/6.2),k=w/n
    m.finish('sheet',()=>m.wall(grey,0,h/2+.4,.05,w,h-.8))
    if(m.near){
      for(let j=0;j<=n;j++)m.wall(0x74777b,-w/2+j*k,h/2,.08,.09,h)
      for(let r=1;r<6;r++)m.wall(0x7d8084,0,r*1.75,.075,w,.045)
      m.wall(0x6a6d70,0,.4,.09,w,.8)
    }
    cornice(m,0x9da0a3,w,h-.2,.45,.12)
    if(i===2){
      // Red letters with a green dot over the i.
      const red=0xc9382c
      m.box(red,-1,3.3,.14,3,5,.12,'b');m.box(0x5fae63,-1,7.6,.14,3,2.2,.12,'b')
      text(m,red,'DEA',11,4.9,.16,17,7.4,false,.3)
      for(const u of [-.36,-.24,-.05].map(v=>v*w-3)){
        m.box(0xbab8b0,u,2.3,.14,3.7,3.8,.14,'b');m.box(0x55585b,u,1.1,1.1,3.4,.35,2,'d')
        if(m.near)for(let r=1;r<8;r++)m.wall(0x9c9a93,u,.5+r*.46,.23,3.6,.05)
      }
      if(m.near)for(const u of [4,16]){m.rod(0xaeb1b3,[u,0,5],[u,6,5],.09,6);m.box(0x7d8184,u,6.1,5,2.2,.35,.5,'')}
      return
    }
    if(i===0||i===3){
      m.at(0,0,.1,0,()=>lobby(m,Math.min(28,w*.4),4.2))
      m.box(0x60656a,0,4.6,1.3,w*.42,.5,2.6,'b')
      text(m,0xf4f4f0,'IMMO OUTLET CENTER',0,7.6,.2,26,1.7)
    }
  })
})
