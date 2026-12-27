// B23 Office Park beside the motorway: four blocks of dark glass under one
// waving roof, which steel trees carry across the gaps.
import {building,along,curtain,lobby,tint,pane} from './nbc-kit.mjs'
const X=-2916,Z=-16,glass=0x86a5b5,night=0x22323c,steel=0xe4e7e8
const wave=[[-1,29],[0,30],[18,33.5],[35,37],[54,38.6],[75,38.4],[92,34.6],[104,37],[118,39.6],[130,38.6],[142,36.5],[149.5,34.5]]
const roof=u=>{for(let i=1;i<wave.length;i++){const [a,b]=wave[i-1],[c,d]=wave[i];if(u<=c){const t=(u-a)/(c-a),s=t*t*(3-2*t);return b+(d-b)*s}}return wave.at(-1)[1]}
export default m=>building(m,X,Z,199236729,p=>{
  along(m,p[1],p[2],w=>{
    const D=34.8,at=u=>u-w/2,blocks=[[0,28],[42,68],[82,108],[122,w]]
    // Recessed atriums between the blocks.
    m.box(night,0,13,-D/2,w-2,29,D-10,'d')
    for(const z of [0,-D])m.at(0,0,z,z?Math.PI:0,()=>{
      const flip=z?-1:1
      for(const [a,b] of blocks){
        const x0=Math.min(flip*at(a),flip*at(b)),x1=x0+b-a,h=Math.min(roof(a+1),roof(b-1))-1.6,n=8,H=(h-4)/n
        m.wall(night,(x0+x1)/2,h/2-.75,0,b-a,h+1.5)
        m.at((x0+x1)/2,0,0,0,()=>lobby(m,b-a,3.8,{glass:0x66808c}))
        curtain(m,x0,x1,4,n,H,{glass,band:night,sill:.5,bay:2,split:1,frame:0x7b929e})
      }
      for(const u of [35,75,115]){
        const x=flip*at(u),h=roof(u)
        m.at(x,0,-4.8,0,()=>curtain(m,-6.8,6.8,.5,8,(h-4)/8,{glass:0x5f7f8d,band:0x16232b,sill:.4,bay:2.2,split:1,frame:0x5e737e}))
        // Steel tree: legs meet below the roof and branch under it.
        for(const s of [-1,1]){
          m.rod(steel,[x+s*5.6,-.5,.7],[x+s*1.1,h-7.5,.7],.42,8)
          m.rod(steel,[x+s*1.1,h-7.5,.7],[x+s*6.4,roof(u+s*flip*6.4)-.5,.7],.32,7)
        }
        for(const q of [.35,.62,1])m.rod(steel,[x-5.6+4.5*q,-.5+(h-7)*q,.7],[x+5.6-4.5*q,-.5+(h-7)*q,.7],.2,6)
      }
    })
    // Gables.
    for(const s of [-1,1])m.at(s*w/2,0,-D/2,-s*Math.PI/2,()=>{
      const h=s<0?28.5:33,H=(h-4)/8
      m.wall(night,0,h/2-.75,0,D,h+1.5);lobby(m,D,3.8);curtain(m,-D/2,D/2,4,8,H,{glass,band:night,sill:.5,bay:2.1,split:1,frame:0x7b929e})
    })
    // One continuous roof sheet with a pale edge.
    const n=m.near?46:20,f=1.7,k=-D-1.7
    for(let i=0;i<n;i++){
      const a=-1.5+(w+3)*i/n,b=-1.5+(w+3)*(i+1)/n,A=roof(a),B=roof(b),x=at(a),X1=at(b)
      m.face(0xaeb4b6,[x,A,f],[X1,B,f],[X1,B,k],[x,A,k])
      m.face(0x6f797d,[x,A-1.1,k],[X1,B-1.1,k],[X1,B-1.1,f],[x,A-1.1,f])
      m.face(steel,[x,A-1.1,f],[X1,B-1.1,f],[X1,B,f],[x,A,f])
      m.face(steel,[X1,B-1.1,k],[x,A-1.1,k],[x,A,k],[X1,B,k])
    }
    for(const s of [-1,1]){const u=s<0?-1.5:w+1.5,h=roof(u),x=at(u);m.box(steel,x,h-.55,(f+k)/2,.1,1.1,f-k,'')}
    if(m.near)m.box(0x8c9599,at(131),roof(131)+1.4,-D/2,9,3,12,'d')
  })
})
