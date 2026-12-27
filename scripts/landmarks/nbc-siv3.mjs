// SIV 3, the brown government building beside SIV 2: ribbed octagonal bays at
// the corners around long bands of bronze glass and washed concrete.
import {building,walls,bands,pane,tint} from './nbc-kit.mjs'
const X=-3699,Z=-1325,concrete=0xa39277,dark=0x6f624e,bronze=0xb9803c
export default m=>building(m,X,Z,-2748745,p=>{
  const top=22.8,y=4.4,H=(top-y)/5
  m.plan(dark,p,-1.5,top,0x7f7a6f)
  walls(m,p,w=>{
    if(w<8.6){
      // A bay: tall bronze panes between concrete fins, under a deep crown.
      const n=w>5?3:w>3?2:1,k=w/n
      m.wall(concrete,0,1.6,.04,w,6.2)
      for(let j=0;j<n;j++)for(let f=0;f<4;f++)pane(m,tint(bronze,.75+.55*m.random()),k*(j+.5-n/2),y+2.4+f*3.5,.05,k-.45,3.2)
      for(let j=0;j<=n;j++)m.box(concrete,k*(j-n/2),11.4,.12,.4,15.5,.4,'btd')
      m.box(concrete,0,top-.6,.3,w+.5,3.6,.6,'b');m.box(tint(concrete,.86),0,top+1.6,.45,w+.7,1.1,.9,'')
      return
    }
    bands(m,-w/2,w/2,y,5,H,{band:concrete,glass:bronze,reveal:0x4a3a26,sill:1.75,out:.7,bay:2.2,frame:0x5b4a33})
    m.wall(0x3b3a36,0,2.2,.05,w,4.4)
    for(let j=0;j<=Math.round(w/6);j++)m.box(concrete,-w/2+j*w/Math.round(w/6),2,.3,.8,4.6,.7,'btd')
    m.box(concrete,0,top+.1,.5,w,1.3,1,'b')
  })
  // Each run of short walls is one bay; its flat crown stands above the roof.
  const long=p.map((a,i)=>{const b=p[(i+1)%p.length];return Math.hypot(b[0]-a[0],b[1]-a[1])>=8.6}),n=p.length
  for(let i=0;i<n;i++)if(long[(i+n-1)%n]&&!long[i]){
    const run=[p[i]];let j=i
    while(!long[j%n]){run.push(p[(j+1)%n]);j++}
    if(run.length>3)m.plan(tint(concrete,.9),run,top-1,top+2,0x8b8375)
  }
  // Five flagpoles on the lawn towards Omladinskih brigada.
  for(let k=0;k<5;k++){
    const x=-58+k*2.6,z=-38+k*-3.9
    m.rod(0xdfe1e0,[x,-1,z],[x,12.5,z],.09,6,.05)
    if(m.near)m.finish('canvas',()=>['#c6363c','#2b4a86','#f4f2ea'].forEach((c,j)=>{const q=parseInt(c.slice(1),16),y1=12.2-j*.5,f=[[x+.1,y1-.5,z],[x+2.1,y1-.75,z+.4],[x+2.1,y1-.25,z+.4],[x+.1,y1,z]];m.face(q,...f);m.face(q,...f.reverse())}))
  }
  m.box(0x8d8371,6,top+1.6,-4,14,3.4,20,'d')
  if(m.near)for(const [x,z] of [[2,-2],[9,-9],[-20,24]])m.rod(0xd7d8d6,[x,top+2,z],[x,top+8,z],.08,5)
})
