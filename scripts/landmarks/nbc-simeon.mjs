// Church of Saint Simeon the Myrrh-streamer, Antifašističke borbe: white
// walls, five dark domes on arcaded drums, and the long parish house.
import {building,walls,pane,cornice,pi,tint} from './nbc-kit.mjs'
const X=-2740,Z=-692,white=0xece9e2,shade=0xcfcabf,lead=0x4c5660,gold=0xd2a63c
function dome(m,x,y,z,r,h){
  const n=m.near?20:12
  m.lathe(white,x,y,z,[[r*1.08,0],[r*1.08,.3],[r,.35],[r,h],[r*1.13,h+.12],[r*1.13,h+.4]],n)
  m.lathe(lead,x,y+h+.35,z,[[r*1.15,0],[r*1.08,r*.36],[r*.86,r*.72],[r*.5,r*1],[r*.13,r*1.14],[0,r*1.2]],n)
  if(m.near)m.at(x,y,z,0,()=>m.radial(8,r,0,()=>{
    pane(m,0x33424c,0,h*.5,.06,r*.3,h*.62);m.archFill(0x33424c,0,h*.81,.06,r*.15,r*.15,8)
    m.arch(0x8a5a48,0,h*.81,.1,r*.16,r*.16,.1,.05,8)
  }))
  const t=y+h+.35+r*1.2
  m.ball(gold,x,t+.1,z,.2);m.box(gold,x,t+1,z,.1,1.7,.1);m.box(gold,x,t+1.15,z,.1,.1,.85)
}
export default m=>{
  building(m,X,Z,411475407,p=>{
    m.plan(white,p,-1.5,13.6,0x5c656d)
    walls(m,p,(w,i)=>{
      m.wall(shade,0,.5,.05,w,1);cornice(m,shade,w,13.2,.55,.35)
      m.box(shade,0,6.6,.08,w,.25,.16,'b')
      const n=Math.max(1,Math.round(w/4.6))
      if(w>2)for(let j=0;j<n;j++){const x=w*((j+.5)/n-.5);for(const [v,h] of [[3.8,3],[9.6,2.2]]){pane(m,0x34424b,x,v,.07,.85,h);m.archFill(0x34424b,x,v+h/2,.07,.42,.42,8);if(m.near)m.arch(0x9a6a55,x,v+h/2,.12,.44,.44,.13,.07,8)}}
    })
    // The axis runs from the west door to the apse.
    m.at(-3.7,3.2,-6.9,-.21,()=>{
      m.box(white,-3,12,0,20,4,8.4,'d');m.box(white,-1,12,0,9,4,18,'d')
      for(const s of [-1,1])m.at(-1,0,s*9.1,s>0?0:pi,()=>m.archFill(white,0,14,0,4.5,1.9,12))
      m.box(lead,-3,14.1,0,20.4,.3,8.8,'d');m.box(lead,-1,14.1,0,9.4,.3,18.4,'d')
      m.box(white,-1,14.9,0,8.6,1.8,8.6,'d')
      dome(m,-1,15.6,0,3.7,4.2)
      for(const [x,z] of [[-9.5,-6.3],[-9.5,6.3],[7,-6.1],[7,6.1]]){m.box(white,x,11.6,z,4.6,4,4.6,'d');dome(m,x,13.5,z,1.75,2.9)}
    })
  })
  building(m,X,Z,411475410,p=>{
    m.plan(0xe4e2de,p,-1.5,9.8,0x767a7c)
    walls(m,p,w=>{
      m.wall(0xb9b7b2,0,.4,.05,w,.9);cornice(m,0xd1cfca,w,9.5,.5,.6)
      if(w<3)return
      const n=Math.round(w/2.6),k=w/n
      for(let f=0;f<3;f++)for(let j=0;j<n;j++){
        const x=-w/2+k*(j+.5),glazed=w>25&&j>=Math.floor(n*.36)&&j<n*.45
        pane(m,glazed?0x7d8d91:0x4a5964,x,1.9+f*3,.07,glazed?k:.95,glazed?2.8:1.45)
        if(m.near&&!glazed)m.wall(0xf4f3ef,x,1.12+f*3,.1,1.15,.1)
      }
    })
    m.gable(0xe4e2de,-1,9.8,6,8,1.6,5,0x767a7c)
  })
}
