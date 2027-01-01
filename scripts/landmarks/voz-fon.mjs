// Fakultet organizacionih nauka, Jove Ilića 154: an ochre school wing, a white
// grooved entrance with a round stair tower, and the white annex beside it.
import {lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {level,plot,wind,walls,facing,casement,unit,flight,guard} from './voz-kit.mjs'
import {inset} from './brdo-kit.mjs'
export const site=[1188,4145]
const OCHRE=0xdcc68f,WHITE=0xe9e7e0,GROOVE=0xaeb0ac,TRIM=0xefece3,BLUE=0x2b4c9c,GLASS=0x4b6068,GREY=0xc9c8c2
const grooved=(m,w,y0,y1,z=0)=>{const n=m.near?Math.round((y1-y0)/.62):4;for(let i=1;i<n;i++)m.box(GROOVE,0,lerp(y0,y1,i/n),z+.02,w,m.near?.09:.16,.05,'b')}
export default function fon(m){
  const old=plot(site,392599562),annex=plot(site,810514513),link=plot(site,810514512)
  const A=[1164.1-site[0],4132-site[1]],B=[1180.6-site[0],4158.9-site[1]],L=Math.hypot(B[0]-A[0],B[1]-A[1])
  const F=level(m,site,(A[0]+B[0])/2,(A[1]+B[1])/2)+1.5,FL=3.7,H=F+3*FL+1,T=H+4.4
  // The long front is cut back at its south end for the entrance.
  const d=[(B[0]-A[0])/L,(B[1]-A[1])/L],q=(t,back)=>[A[0]+d[0]*t-(-d[1])*back,A[1]+d[1]*t-d[0]*back]
  const cut=[q(18.6,0),q(19.8,4.6),q(26.2,4.6),q(30.2,1.2)]
  const at=old.plan.findIndex(p=>Math.hypot(p[0]-A[0],p[1]-A[1])<.3),to=old.plan.findIndex(p=>Math.hypot(p[0]-B[0],p[1]-B[1])<.3)
  const plan=old.plan.slice(),next=(at+1)%plan.length===to
  if(next)plan.splice(at+1,0,...cut);else plan.splice(to+1,0,...cut.slice().reverse())
  m.plan(OCHRE,plan,old.low-.8,H,0x8d8b85)
  const near=p=>cut.some(c=>Math.hypot(c[0]-p[0],c[1]-p[1])<.3)||Math.hypot(B[0]-p[0],B[1]-p[1])<.3
  walls(m,plan,(w,i)=>{
    const g=level(m,site)
    m.box(0xbab6ab,0,(g+F)/2-.5,.05,w+.05,Math.max(.4,F-g+.5),.12,'b');m.box(TRIM,0,H-.1,.08,w+.12,.3,.26,'b')
    // The entrance walls are dressed below.
    if(w<3.4||near(plan[i])&&near(plan[(i+1)%plan.length]))return
    const n=Math.max(1,Math.round(w/4.1)),k=w/n
    for(let j=0;j<n;j++){const x=-w/2+(j+.5)*k
      for(let f=0;f<3;f++){const y=F+f*FL+2;if(y<g+1)continue;m.box(TRIM,x,y,.05,2.85,2,.1,'b');casement(m,x,y,.1,2.5,1.65,{leaves:4,bar:.66,glass:GLASS,sill:0});if((j*3+f*2+i)%5===0)unit(m,x+1.7,y-.9,.05)}
      if(g<F-1)for(const s of [-.8,.8]){m.reflect(()=>m.wall(GLASS,x+s,F-.75,.14,1.05,.7));if(m.near)for(const b of [-.3,0,.3])m.box(0x5f6669,x+s+b,F-.75,.17,.03,.7,.03,'b')}
      if(m.near&&j)m.rod(0x8f9698,[x-k/2,g+.3,.16],[x-k/2,H-.2,.16],.06,5)
    }
  })
  // Two set-back floors over the older part.
  const up=inset(old.plan,4);m.plan(WHITE,up,H,T,0x8d8b85);walls(m,up,(w)=>{if(w<5)return;m.box(TRIM,0,T-.1,.06,w+.1,.3,.2,'b');const n=Math.round(w/3.6);for(let j=0;j<n;j++)casement(m,-w/2+(j+.5)*w/n,H+2.1,.03,2.3,1.7,{leaves:3,sill:0,glass:GLASS})})
  // The entrance: grooved white walls meeting behind a round stair tower.
  const face=facing(-d[1],d[0])
  m.at((cut[0][0]+cut[3][0])/2,0,(cut[0][1]+cut[3][1])/2,face,()=>{
    const P=(t,b)=>[t-24.4,.6-b],wall=(a,b,h)=>{const w=Math.hypot(b[0]-a[0],b[1]-a[1]);m.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{m.box(WHITE,0,(F+h)/2-.4,.02,w+.1,h-F+.9,.24);grooved(m,w,F,h-.2,.15);m.box(TRIM,0,h,.05,w+.2,.22,.5)})}
    wall(P(18.5,0),P(19.9,4.6),H+.3);wall(P(19.8,4.6),P(26.2,4.6),H+.3);wall(P(26,4.7),P(30.6,.9),H+.3);wall(P(30.3,1.1),P(31.4,.6),H+.3)
    const n=m.near?28:12,R=2.55,cz=-5
    m.lathe(WHITE,-.9,0,cz,[[R,F+3.4],[R,T+.9],[R+.3,T+1],[R+.3,T+1.25],[0,T+1.3]],n)
    for(let f=1;f<5;f++){const y=F+f*FL+1.3;m.reflect(()=>m.lathe(GLASS,-.9,y,cz,[[R+.03,-.7],[R+.03,.75]],n));if(m.near)for(let k=0;k<5;k++){const a=(k-2)*.5;m.box(TRIM,-.9+(R+.05)*Math.sin(a),y,cz+(R+.05)*Math.cos(a),.1,1.5,.1)}
      m.lathe(WHITE,-.9,y,cz,[[R+.02,-.85],[R+.12,-.8],[R+.12,-.68],[R+.02,-.66]],n);if(m.near)for(const h of [1.1,1.5,1.9])m.lathe(GROOVE,-.9,y+h,cz,[[R+.01,0],[R+.02,.02],[R+.02,.08],[R+.01,.1]],n)}
    // Round canopy over the doors, broad steps, flags and the blue name.
    m.lathe(WHITE,-.9,F,-3.2,[[0,3],[3.5,3.05],[3.6,3.12],[3.6,3.34],[0,3.45]],n);for(const s of [-1,1])m.rod(WHITE,[-.9+s*2.1,F,-2],[-.9+s*2.1,F+3.1,-2],.13,8)
    m.reflect(()=>m.wall(0x38444a,-.9,F+1.5,-4.35,4.4,2.9));if(m.near)for(let k=0;k<5;k++)m.box(0x6b3a2c,-.9+(k-2)*1.05,F+1.5,-4.28,.12,2.9,.1);m.lit(()=>m.wall(0xf4e5bd,-.9,F+2.75,-4.27,4,.25))
    m.box(0xa9a79f,-.6,F-.8,-2.2,9.2,1.6,5.4,'d');const o=level(m,site,-.6,5);flight(m,-.6,.5,F,4.2,o+.03,8.6,0xa09e97)
    for(const x of [-4.6,-1.9,.8,3.4])guard(m,0xbfc4c6,[x,F,.5],[x,o,4.2],.95,1.3)
    if(m.near)for(const x of [-3.2,-.6,2.1]){m.box(0x8c5f4c,x,F-.1,1.3,.9,1,.9);m.finish('foliage',()=>m.ball(0x2f5230,x,F+.95,1.3,.3,.6,.3,7,5))}
    if(m.near){const R=Math.atan2(3.8,4.6);m.at(P(28.3,2.8)[0],0,P(28.3,2.8)[1],-R,()=>{for(const [t,y] of [['ФАКУЛТЕТ',9.1],['ОРГАНИЗАЦИОНИХ',8.1],['НАУКА',7.1]])sign(m,BLUE,t,(-5.1+t.length*.37)/2+.2,F+y,.34,.5,.2)})}
    for(const [x,c] of [[-9.6,0x2b55b0],[-7.9,0xd9a52c],[-6.2,0xb5332e]]){const g=level(m,site,x,5.6);m.rod(0x2f5aa8,[x,g,5.6],[x,g+7.5,5.6],.06,6,.04);for(const s of [1,-1]){const p=[[x,g+7.3,5.6],[x,g+4.4,5.6],[x+.7,g+3.7,5.75],[x+.55,g+6.3,5.75]];m.face(c,...(s>0?p:p.slice().reverse()))}}
  })
  // The annex: white panels with a rounded glass corner.
  {const p=annex.plan,y0=Math.max(...[[1191,4170],[1214,4165],[1219,4189]].map(([x,z])=>level(m,site,x-site[0],z-site[1])))+.1,h=y0+20
  m.plan(0xeeeeec,p,annex.low-.8,h,0x9a9a96);walls(m,p,(w,i)=>{
    const g=level(m,site);m.box(0x3a3f42,0,(g+y0+3.2)/2,.05,w,y0+3.2-g+.3,.1,'b')
    if(w<6.5&&w>1.1||w<=1.1){m.reflect(()=>{for(let f=1;f<5;f++)m.wall(0x54707f,0,y0+f*3.8+1.6,.07,w*.99,2.9)});if(m.near)m.box(0xdfe3e4,0,y0+11.4,.1,.07,15,.07,'b');return}
    const n=Math.round(w/2.1);for(let j=0;j<=n;j++)if(m.near)m.box(0xd6d6d2,-w/2+j*w/n,y0+11.6,.03,.03,16.6,.05,'b')
    for(let f=1;f<5;f++){const y=y0+f*3.8+1.6;if(m.near)m.box(0xd6d6d2,0,y+1.9,.03,w,.03,.05,'b');m.reflect(()=>m.wall(0x54707f,w*.17,y,.07,w*.56,f===4?1.5:2.5));if(m.near)for(let j=0;j<6;j++)m.box(0xe5e8e8,w*.17-w*.28+j*w*.112,y,.1,.06,2.5,.06,'b')}
  })
  m.plan(0x64808c,wind(link.plan),link.low-.5,y0+7,0x8d8b85)}
}
