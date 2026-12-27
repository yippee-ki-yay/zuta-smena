// The black office house at Bulevar Milutina Milankovića: dark floor slabs,
// panes which tilt in and out along the front, and a few brass panels.
import {building,walls,pane,inset,soffit,text,tint,plant} from './nbc-kit.mjs'
const X=-3861,Z=-148,black=0x23262b,brass=0x7d6530
export default m=>building(m,X,Z,1085593296,p=>{
  const y=5.2,H=3.85,floors=7,top=y+H*floors,core=inset(p,1.7),edge=inset(p,-.35)
  m.plan(0x171d25,core,-1.5,top,0x3a3d41)
  walls(m,core,w=>{
    const n=Math.max(1,Math.round(w/(m.near?2.7:6))),k=w/n
    pane(m,0x4a5a66,0,2.6,.05,w,4.9)
    if(m.near)for(let j=0;j<=n;j++)m.wall(0x14181d,-w/2+j*k,2.6,.1,.1,4.9)
    for(let f=0;f<floors;f++)for(let j=0;j<n;j++){
      const a=-w/2+j*k,b=a+k,v=y+f*H+.45,u=v+H-.75,t=(j+f)%2
      if(w>5&&(j*7+f*3)%11===4){m.wall(brass,(a+b)/2,(v+u)/2,.5,k*.55,u-v);pane(m,0x4d79aa,(a+b)/2,(v+u)/2,.3,k,u-v);continue}
      // Neighbouring panes lean opposite ways, so they catch different sky.
      const z=(e,h)=>.55+(t===e?.45:-.35)*(h?1:.4)
      m.reflect(()=>m.face(tint(0x5585bd,.75+.5*m.random()),[a,v,z(0,0)],[b,v,z(1,0)],[b,u,z(1,1)],[a,u,z(0,1)]))
    }
  })
  for(let f=0;f<=floors;f++){
    const b=y+f*H-.3
    m.plan(black,edge,b,b+.75,f===floors?0x3c4044:black);soffit(m,0x1a1c20,edge,b)
  }
  walls(m,edge,(w,i)=>{if(w>24)text(m,0xf1f1ec,'ETHIC',w*.1,y+.1,.05,3,.5)})
  plant(m,-6,top+.4,6,11,9,2.2)
})
