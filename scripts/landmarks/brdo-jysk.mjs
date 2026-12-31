// Endija Vorhola 9 and the Stankom footbridge: turquoise panels between peach
// strips, a painted wall by the road, and a brick gatehouse that carries the
// red and white bridge. After street photos from December 2023.
import {tilePlots} from './tile-plots.mjs'
import {pi,range,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {level,walls,shop,pose,facing,quad,banner,ribbon,inset} from './brdo-kit.mjs'
export const site=[-3795,4635]
const plot=tilePlots([[-8,9],[-8,8]])
const TEAL=0x9fc4bf,PEACH=0xc79b7b,BASE=0xaaa69d,BLUE=0x1f55c0,WHITE=0xf2f2ee,BRICK=0xb8613c,CONC=0x8f8a80
export default function jysk(m){
  const {plan,low}=plot(site,39258384),H=low+12.6
  m.plan(PEACH,plan,low-.6,H,0x8a8882)
  m.plan(0x9b988f,inset(plan,.5),H,H+.08,0x8a8882)
  walls(m,plan,(w,i,nx,nz)=>{
    const g=level(m,site),north=nz<-.7
    m.box(BASE,0,(g+low+4.6)/2-.2,.12,w+.2,low+4.6-g+.6,.28,'b')
    if(w<4)return
    if(north&&w>15){
      // The north end: brick orange with four blue bays.
      m.box(0xc06a3f,0,low+9.3,.05,w,6.6,.1,'b')
      for(let k=0;k<4;k++){const x=-w/2+(k+.5)*w/4;m.box([0x3f6ea6,0x56809f][k%2],x,low+8.4,.14,w/4-1.4,7.2,.12,'b');for(const y of [6.6,10])m.reflect(()=>m.wall(0x33424b,x,low+y,.23,1.1,1.6))}
      return
    }
    // Panels: a wide turquoise sheet, then a peach strip with two windows.
    const n=Math.max(1,Math.round(w/2.95)),k=w/n
    for(let j=0;j<n;j++){
      const x=-w/2+(j+.5)*k
      m.box(TEAL,x-.45,low+8.6,.08,k-.95,7.8,.16,'b');if(m.near)for(const u of [-.55,0,.55])m.box(0x8eb5b0,x-.45+u,low+8.6,.18,.05,7.8,.05,'bt')
      for(const y of [6.7,10.1]){const X=x+k/2-.45;m.reflect(()=>m.wall(0x35444d,X,low+y,.06,.72,1.7));if(m.near){m.box(WHITE,X,low+y+.86,.09,.8,.07,.08);m.box(WHITE,X,low+y-.86,.09,.8,.07,.08);if((j*5+y|0)%4===0)m.box(0xe5e6e2,X-.2,low+y-1.3,.35,.8,.55,.4)}}
    }
    m.box(0xb7b4aa,0,H-.05,.1,w+.1,.26,.34,'b')
  })
  // The shop on the road side.
  pose(m,site,-3803.8,4617.6,facing(-.963,.272),()=>{
    const g=level(m,site,0,1.5);m.box(BLUE,0,g+2.55,.5,6.2,5.2,.9);m.reflect(()=>m.wall(0x2c3b46,0,g+1.5,.97,3.8,2.9));m.lit(()=>m.wall(0xf1e3bd,0,g+2.7,.99,3.6,.3))
    for(const x of [-1.9,-.6,.6,1.9])m.box(WHITE,x,g+1.5,1,.1,3,.08);if(m.near){sign(m,WHITE,'JYSK',0,g+3.6,.98,1.05,.2);}
    for(let i=0;i<3;i++)m.box([0x5b5249,0x3c4246,0x6e6457][i],6+i*2.6,g+.4,1.4,1.7,.8,.9)
  })
  for(let i=0;i<4;i++)pose(m,site,-3818.6+i*2.05,4583.5+i*7.4,facing(-.963,.272),y=>banner(m,y-.2,8.6,BLUE,'',()=>m.at(-.1,1.1,.03,-0,()=>{['J','Y','S','K'].forEach((c,k)=>sign(m,WHITE,c,.02,-.3-k*.74,.03,.56,.2))})))
  // The peach stair tower and the black tile shop at the south end.
  pose(m,site,-3792.6,4637.4,facing(-.963,.272),g=>{m.box(0xcf9a74,0,g+7.6,-3.2,7.4,16.6,7.4,'d');m.box(0x6f5340,0,g+16,-3.2,8,.3,8);m.box(0x2a2c2f,7.2,g+2.2,-1.6,7,4.8,7,'d');if(m.near)sign(m,0x4fb7c4,'PREMOTEX',7.3,g+3.3,1.94,.62,.17);m.reflect(()=>m.wall(0x35444d,7.2,g+1.3,1.92,5.4,2.2))})
  // The wall by the car park, painted from end to end.
  const a=[-3823.4,4577.5],b=[-3813.4,4621.5],n=m.near?22:6,ink=[0xd8d2c4,0xb7473c,0x3d6f9e,0xd9a43a,0x4e8f5a,0x7c4f93,0xe6e2d6,0x2f3236,0xd77fa0]
  for(let i=0;i<n;i++)pose(m,site,lerp(a[0],b[0],(i+.5)/n),lerp(a[1],b[1],(i+.5)/n),facing(-.975,.22),g=>{
    const w=45.2/n;m.box(0xbab4a5,0,g+.45,0,w+.02,1.9,.3,'d');if(!m.near)return
    m.wall(ink[(i*5)%9],0,g+.55,.16,w,1.3);for(let k=0;k<3;k++){const c=ink[(i*3+k*4+1)%9];if((i+k)%3)m.ball(c,(k-1)*.62,g+.45+.22*((i+k)%2),.165,.42,.4,.01,9,6);else m.box(c,(k-1)*.6,g+.6,.17,.3,1,.02,'b')}
  })
  // The bridge. Its deck stays level from the gatehouse to the far slope.
  const A=[-3790.4,4687.4],B=[-3819.8,4697.3],L=Math.hypot(A[0]-B[0],A[1]-B[1]),yaw=Math.atan2(A[1]-B[1],A[0]-B[0])
  let deck
  pose(m,site,(A[0]+B[0])/2,(A[1]+B[1])/2,yaw,()=>{
    deck=Math.max(...[-1,-.5,0,.5,1].map(t=>level(m,site,t*L/2,0)))+7.3;const y=deck
    m.box(CONC,0,y-.85,0,L+1.4,1.5,2.6);m.box(0xa19c91,0,y-.05,0,L+1.4,.18,3.6)
    for(const s of [-1,1]){
      m.box(0x4b4a48,0,y+1.12,s*1.7,L+1.4,.12,.14);m.box(0x4b4a48,0,y+.12,s*1.7,L+1.4,.1,.12)
      const q=m.near?Math.round(L/.62):12;for(let i=0;i<q;i++){const x=-L/2+(i+.5)*L/q;m.box(i%2?0xb23a35:WHITE,x,y+.62,s*1.7,m.near?.36:L/q,.86,.07)}
      m.at(0,y-1.12,s*1.32,s>0?0:pi,()=>{if(!m.near)return;sign(m,0xe0dcd0,'ПЕШАЧКИ МОСТ',-4.2,.05,.02,.62,.17);sign(m,0xe0dcd0,'STANKOM',5,0,.02,.62,.13)})
    }
    if(m.near)for(const x of [-L*.36,L*.1]){m.rod(0x5a5f62,[x,y+1.1,-1.7],[x,y+3.4,-1.7],.05,5);m.lit(()=>m.ball(0xf4efdf,x,y+3.5,-1.7,.2,.2,.2,8,6))}
    // Pier with stairs on the far side of the road.
    const x=-L/2-1.2,g=level(m,site,x,0);m.box(CONC,x,(y+g)/2-1,0,1.8,y-g+.6,3.2);const f=level(m,site,x-1,11),k=m.near?22:7
    for(let i=0;i<k;i++)m.box(0xa19c91,x-1.6,lerp(y-.1,f+.1,(i+.5)/k),1+11*(i+.5)/k,1.9,.3,11/k+.06)
    m.box(CONC,x-1.6,y-.15,0,2,.3,3.4);for(const s of [-1,1])m.rod(0x4b4a48,[x-1.6+s*.9,y+1,1],[x-1.6+s*.9,f+1.1,12],.05,4)
  })
  // Gatehouse of brick with a pale upper floor under a brown roof.
  pose(m,site,-3787.6,4682.8,facing(-.31,-.95),()=>{
    const g=level(m,site),y=deck
    for(const s of [-1,1])m.box(BRICK,s*3.1,(g+y)/2-.5,0,2.6,y-g+.8,6.2,'d')
    m.box(0x3a3532,0,(g+y)/2-.6,0,3.8,y-g+.4,3,'td')
    m.box(0xb8a396,0,y+1.6,0,9.4,3.4,6.8);m.box(0x6b4a3c,0,y+3.5,0,10.6,.5,8);m.box(BRICK,0,y-.2,.02,9.5,.4,6.9)
    for(const r of [0,pi])m.at(0,0,0,r,()=>ribbon(m,0x3a454c,0,y+2.3,3.44,7.6,1,5,0x7b5a48,0))
  })
  // The gallery climbs down behind it on brick arches.
  const P=[[-3784,4680.5],[-3764.6,4675.3],[-3741,4675.8]]
  for(let i=1;i<3;i++){const p=P[i-1],q=P[i],l=Math.hypot(q[0]-p[0],q[1]-p[1]);pose(m,site,(p[0]+q[0])/2,(p[1]+q[1])/2,Math.atan2(q[1]-p[1],q[0]-p[0]),()=>{
    const y0=i===1?deck:deck-1.4,y1=i===1?deck-1.4:level(m,site,l/2,0)+.4,k=5,wd=5.6
    for(const s of [-1,1]){quad(m,0xc3ada0,[-l/2,y0+1.3,s*wd/2],[l/2,y1+1.3,s*wd/2],[l/2,y1-.5,s*wd/2],[-l/2,y0-.5,s*wd/2],[0,0,s]);quad(m,0xb39d90,[-l/2,y0+1.3,s*(wd/2-.2)],[l/2,y1+1.3,s*(wd/2-.2)],[l/2,y1,s*(wd/2-.2)],[-l/2,y0,s*(wd/2-.2)],[0,0,-s]);quad(m,0x6b4a3c,[-l/2,y0+1.3,s*(wd/2+.05)],[l/2,y1+1.3,s*(wd/2+.05)],[l/2,y1+1.3,s*(wd/2-.25)],[-l/2,y0+1.3,s*(wd/2-.25)],[0,1,0])}
    quad(m,0x8d8579,[-l/2,y0,-wd/2],[l/2,y1,-wd/2],[l/2,y1,wd/2],[-l/2,y0,wd/2],[0,1,0]);quad(m,0x776c60,[-l/2,y0-.5,-wd/2],[l/2,y1-.5,-wd/2],[l/2,y1-.5,wd/2],[-l/2,y0-.5,wd/2],[0,-1,0])
    for(let j=0;j<=k;j++){const x=lerp(-l/2+.8,l/2-.8,j/k),h=lerp(y0,y1,j/k)-.5,g=level(m,site,x,0);if(h-g>.4)m.box(BRICK,x,(h+g)/2-.2,0,1.3,h-g+.5,wd-.5,'d')}
  })}
}
