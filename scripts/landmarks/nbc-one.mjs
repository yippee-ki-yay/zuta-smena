// The One, a housing complex beside Roda: brown brick slips between white
// parapets, seven storeys around two courts.
import {building,walls,pane,lobby,cornice,tint} from './nbc-kit.mjs'
const X=-4849,Z=90,brown=0x957a70,white=0xeceae4
export default m=>building(m,X,Z,948404113,p=>{
  const top=24.6,y=4,H=(top-y)/6
  m.plan(brown,p,-1.5,top,0x8d8f8e)
  walls(m,p,(w,i)=>{
    lobby(m,w,3.6,{glass:0x7c9184})
    const plain=w<25,n=Math.round(w/(m.near?3.3:6.6)),k=w/n
    for(let f=0;f<6;f++){
      const b=y+f*H
      if(!plain)m.box(white,0,b+.42,.3,w-2,.95,.6,'b')
      for(let j=0;j<n;j++){
        const x=-w/2+k*(j+.5),r=m.random()
        if(!plain&&j%5===2){
          m.wall(0x34302f,x,b+2.05,.05,k*.8,2.3)
          if(m.near)m.box(0x7f8a8e,x,b+1.05,.5,k*.9,.32,.08,'b')
          continue
        }
        if(r<.24){m.wall(0x5f5651,x,b+2.05,.05,k*.5,1.75);continue}
        pane(m,tint(0x6b8294,.75+.5*m.random()),x,b+2.05,.05,k*.5,1.8)
        if(m.near){m.wall(0xf0efeb,x,b+2.05,.08,.07,1.8);m.wall(0xf0efeb,x-k*.25,b+2.05,.08,.07,1.8)}
      }
    }
    cornice(m,plain?brown:white,w,top-.1,.7,.18)
  })
})
