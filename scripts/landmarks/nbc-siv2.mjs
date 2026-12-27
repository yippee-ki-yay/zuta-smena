// SIV 2, Omladinskih brigada 1: cream concrete frames, ochre panels under the
// windows, a deep white roof and a low storey set back above it.
import {building,walls,curtain,cornice,pane,inset,tint} from './nbc-kit.mjs'
const X=-3799,Z=-1255,cream=0xe3d6bb,ochre=0xc99c62
export default m=>building(m,X,Z,-2738741,p=>{
  const top=14.6,y=4.5,H=3.35
  m.plan(0xcdbfa2,p,-1.5,top,0x8d8c86)
  walls(m,p,(w,i)=>{
    const n=Math.round(w/(m.near?3.9:7.8)),k=w/n
    m.wall(0xd8d2c4,0,2.1,.05,w,4.4);m.wall(0x8f8b80,0,.35,.09,w,.9)
    for(let j=0;j<n;j++){
      const x=-w/2+k*(j+.5)
      pane(m,tint(0x7f97a3,.85+.3*m.random()),x,2.55,.1,k*.82,1.9)
      for(let f=0;f<3;f++){
        const b=y+f*H
        m.wall(ochre,x,b+.62,.06,k*.9,1.1)
        const blind=m.near&&m.random()<.4
        pane(m,tint(0x55656c,.8+.4*m.random()),x,b+2.08,.08,k*.86,1.75)
        if(!m.near)continue
        for(const e of [-.21,.01,.23])m.wall(0xdad2c0,x+k*e*1.05,b+2.08,.1,.08,1.75)
        if(blind)m.wall(0xd9cfb6,x+(j%2?.22:-.22)*k,b+2.5,.11,k*.38,.9)
        if(m.random()<.09)m.box(0xe2e2dc,x,b+.8,.36,.85,.55,.4,'b')
      }
    }
    for(let j=0;j<=n;j++)m.box(cream,-w/2+k*j,y+1.5*H,.2,.34,3*H,.44,'btd')
    for(let f=0;f<=3;f++)m.box(cream,0,y+f*H,.22,w+.4,f?.36:.62,.5,'b')
    cornice(m,0xefe9dc,w,top-.1,.75,1.15)
  })
  const q=inset(p,7)
  m.plan(0x6d6a62,q,top,top+2.7,0xd9d5ca)
  walls(m,q,w=>{pane(m,0x46525a,0,top+1.6,.06,w-1,1.2);cornice(m,0xe9e4d7,w,top+2.5,.6,2)})
  // Canopy and flagpole of the main entrance on Omladinskih brigada.
  walls(m,p,(w,i)=>{
    if(i!==3)return
    m.box(0xe9e2d3,8,4.3,3.4,18,.55,6.8,'b')
    for(const u of [0,5.3,10.6,16])for(const z of [2.2,6.2])m.box(0xcfc6b3,u,2,z,.42,4.1,.42,'td')
    for(let k=0;k<3;k++)m.box(0xb9b3a6,8,.45-.15*k,.9+.4*k,16,.16,1+.4*k,'bd')
    pane(m,0x2f3c43,8,1.9,.14,14,3)
    m.rod(0xc9cccd,[20,0,5],[20,10.5,5],.07,6)
    m.finish('canvas',()=>{m.face(0x2f6fb5,[20.1,8.6,5],[21.9,8.3,5.3],[21.9,10,5.3],[20.1,10.3,5]);m.face(0x2f6fb5,[21.9,8.3,5.3],[20.1,8.6,5],[20.1,10.3,5],[21.9,10,5.3])})
  })
})
