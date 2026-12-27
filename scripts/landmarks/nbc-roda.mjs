// Roda, Milutina Milankovića: a low hall behind dark glass, under a deep blue
// curved canopy, with shop boards on the grey wall above.
import {building,walls,along,pane,text,tint,cornice} from './nbc-kit.mjs'
const X=-4990,Z=41,blue=0x2f6fb4,grey=0xb9bfc3
export default m=>building(m,X,Z,199962127,p=>{
  const h=8.6
  m.plan(grey,p,-1.5,h,0xa3a7a8)
  walls(m,p,w=>{
    if(m.near)for(let j=0;j<=w/3;j++)m.wall(0xa2a8ac,-w/2+j*3,h/2,.05,.06,h)
    m.wall(0x7f868b,0,.4,.06,w,.8);cornice(m,0x8f979c,w,h-.2,.4,.12)
  })
  along(m,p[8],p[9],w=>{
    m.wall(0x141b21,0,2.1,.16,w,4.2)
    const n=Math.round(w/(m.near?3.4:8)),k=w/n
    for(let j=0;j<n;j++)pane(m,tint(0x4c6679,.8+.4*m.random()),-w/2+k*(j+.5),2.3,.21,k-.12,3.8)
    // The canopy swells towards its middle.
    const s=m.near?26:10,z=t=>2.6+4.6*Math.sin(Math.PI*t)
    for(let j=0;j<s;j++){
      const a=j/s,b=(j+1)/s,x=-w/2+w*a,q=-w/2+w*b
      m.face(blue,[x,4.2,z(a)],[q,4.2,z(b)],[q,5.4,z(b)],[x,5.4,z(a)])
      m.face(0x8b9297,[x,5.4,z(a)],[q,5.4,z(b)],[q,5.6,0],[x,5.6,0])
      m.face(0x1a232c,[x,4.2,0],[q,4.2,0],[q,4.2,z(b)],[x,4.2,z(a)])
      if(m.near&&j%3===1)m.lit(()=>m.face(0xf3e9cf,[x+.3,4.18,1.6],[x+.7,4.18,1.6],[x+.7,4.18,2],[x+.3,4.18,2]))
    }
    m.box(0xe5e8ea,-6,7.4,.5,18,3.8,.5,'b')
    text(m,blue,'RODA',-6,7.9,.78,14,2.4);m.box(0xc93536,-6,6.05,.8,12,1.1,.1,'b');text(m,0xffffff,'MEGA',-6,6.05,.88,9,.8)
    let u=6
    for(const [s2,c,i,l] of [['JYSK',0x22408c,0xffffff,8],['PET',0xf2f2ee,0xc6322e,6],['SPORT',0x23272b,0xffffff,8]]){m.box(c,u+l/2,7,.3,l,2.5,.35,'b');text(m,i,s2,u+l/2,7,.5,l*.75,1.3);u+=l+1.4}
  })
})
