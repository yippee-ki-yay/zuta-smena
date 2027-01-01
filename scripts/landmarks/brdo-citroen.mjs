// Radnička 22: a round glass showroom under a red ring, with the service
// building behind it, and the roofed steel footbridge over Radnička.
import {pi,tau,range,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {level,pose,facing,ribbon,shop,ribs,guard} from './brdo-kit.mjs'
export const site=[-3949,3030]
const WHITE=0xe6e7e4,CREAM=0xdcd6c8,RED=0xc92f28,GREY=0x5c6468,STEEL=0x3a3330
export default function citroen(m){
  pose(m,site,-3939.3,3018.1,facing(-.68,-.73),g=>{
    const n=m.near?40:16,R=14.3
    m.lathe(0x8d9294,0,g,0,[[R+.1,-1],[R+.1,.5]],n)
    m.reflect(()=>{for(const [a,b] of [[.5,4.1],[4.7,8.4],[9,12.2]])m.lathe(a>8?0x7f98a6:0x486273,0,g,0,[[R-.25,a],[R-.25,b]],n)})
    for(const y of [4.4,8.7,12.4])m.lathe(WHITE,0,g,0,[[R-.25,y-.35],[R+.12,y-.32],[R+.12,y+.32],[R-.25,y+.35]],n)
    if(m.near)range(40,0,tau,a=>m.at(0,0,0,a,()=>{for(const [y,h] of [[2.3,3.6],[6.5,3.7],[10.6,3.2]])m.box(0xc5c9c8,0,g+y,R-.2,.1,h,.14,'bt')}))
    // The ring flares out over the top floor.
    m.lathe(RED,0,g,0,[[R-.2,12.7],[R+1.7,13.4],[R+1.8,14.2],[R+.2,14.35],[R-1,14]],n);m.lathe(0xa9adab,0,g,0,[[R-1,13.9],[0,13.95]],n)
    m.box(RED,2,g+4.6,R-.1,5.6,1,1,'b');m.box(0x2d6b3f,-6.4,g+4.5,R-1.9,3.6,.7,.9)
    if(m.near)sign(m,0xffffff,'MAXUS',2,g+4.28,R+.45,.62,.18)
    m.box(0xf0f1ee,0,g+1.4,R-.2,4,2.8,.7,'d');m.reflect(()=>m.wall(0x31414b,0,g+1.4,R+.18,3.4,2.5))
  })
  // Stair block and workshops, set along Radnička.
  pose(m,site,-3964.6,3064.5,facing(-.816,-.577),g=>{
    const w=60,d=36.4
    m.box(CREAM,0,g+3.7,0,w,8.8,d,'d')
    m.box(0xc8c1b2,0,g+8.1,0,w+.3,.4,d+.3,'d')
    const z=d/2;m.box(GREY,14,g+5.4,z+.1,20,5.2,.3,'b');ribs(m,0x4b5357,20,g+2.9,5,z+.26,.9)
    if(m.near)sign(m,0xe9ebea,'SERVIS',12,g+5.7,z+.36,1,.15)
    for(let x=-27;x<3;x+=3.7){m.reflect(()=>m.wall(0x3a4952,x,g+6.2,z+.03,1.7,1.1));if(m.near)m.box(WHITE,x,g+5.6,z+.08,1.9,.1,.16)}
    for(let x=-26;x<27;x+=7.4){m.box(0x9da4a6,x,g+1.9,z+.06,4.4,3.7,.12,'b');if(m.near)for(let k=1;k<5;k++)m.box(0x7e8689,x,g+k*.75,z+.14,4.4,.05,.05)}
    m.at(0,0,0,pi,()=>{ribbon(m,0x4a5a64,0,g+6,z+.04,w-6,1.4,22,0xe6e7e4,0);for(let x=-24;x<27;x+=8)m.box(0x9da4a6,x,g+1.9,z+.06,4.4,3.7,.12,'b')})
    for(const s of [-1,1])m.at(0,0,0,s*pi/2,()=>ribbon(m,0x4a5a64,0,g+5.8,w/2+.04,d-8,1.4,12,0xe6e7e4,0))
  })
  pose(m,site,-3949.5,3037.3,facing(-.816,-.577),g=>{m.box(0xe9e5da,-.5,g+6.6,0,9,14.4,10,'d');m.box(WHITE,-.5,g+13.9,0,9.4,.3,10.4);for(const y of [4,7.4,10.8])m.reflect(()=>m.wall(0x3a4952,-.5,g+y,5.04,1.2,1.5))
    if(m.near)for(const x of [-3,-1.5,2])m.rod(0xb9bdbb,[x,g+14,-2],[x,g+18,-2],.07,5)})
  // The bridge: girders with rounded openings, a tin roof and stairs back along
  // the pavements.
  const A=[-3961.5,2945],B=[-3935,2972.2],L=Math.hypot(B[0]-A[0],B[1]-A[1])
  pose(m,site,(A[0]+B[0])/2,(A[1]+B[1])/2,Math.atan2(B[1]-A[1],B[0]-A[0]),()=>{
    const y=Math.max(...[-1,-.5,0,.5,1].map(t=>level(m,site,t*L/2,0)))+5.7,w=1.5,h=3
    m.box(STEEL,0,y,0,L+3,.7,2*w+.2);m.box(0x57504a,0,y+.37,0,L+3,.06,2*w)
    m.at(0,y+h+.1,0,0,()=>{m.box(0x2c2726,0,0,0,L+3.6,.2,2*w+1);if(m.near)for(let x=-L/2;x<L/2;x+=1.3)m.box(0x443d3a,x,-.14,0,.1,.12,2*w+.8)})
    const n=Math.round((L+3)/2.4),k=(L+3)/n
    for(const s of [-1,1]){
      m.box(STEEL,0,y+.55,s*w,L+3,.42,.14);m.box(STEEL,0,y+1.62,s*w,L+3,.26,.14)
      for(let i=0;i<=n;i++){const x=-(L+3)/2+i*k;m.box(STEEL,x,y+1.1,s*w,.36,.9,.14,'bt');m.box(STEEL,x,y+2.4,s*w,.12,1.4,.12,'bt')
        if(m.near&&i<n)for(const u of [.18,k-.18])for(const v of [.78,1.47])m.box(STEEL,x+u+(u<1?.1:-.1),y+v,s*w,.2,.14,.12)}
    }
    for(const e of [-1,1]){
      for(const s of [-1,1])for(const o of [.2,2.6]){const x=e*(L/2+1.3-o),b=level(m,site,x,s*w);m.box(STEEL,x,(y+b)/2-.3,s*(w-.1),.3,y-b+.4,.3)}
      const b=level(m,site,e*L/2,0);if(m.near)for(const s of [-1,1]){m.rod(STEEL,[e*(L/2+1.1),b,s*w],[e*(L/2-1.3),y-.3,s*w],.06,4);m.rod(STEEL,[e*(L/2-1.3),b,s*w],[e*(L/2+1.1),y-.3,s*w],.06,4)}
      if(m.near)m.box(0xe2792c,e*(L/2-1.3),b+1.6,w+.08,.36,1.6,.06)
      // Stairs run to the north-east on both sides.
      m.at(e*L/2,0,-w,0,()=>{
        const run=12,f=level(m,site,0,-run),st=m.near?18:6
        for(const s of [-1,1]){m.rod(STEEL,[s*1.15,y,0],[s*1.15,f+.1,-run],.16,4);guard(m,0x5b524d,[s*1.15,y+.2,0],[s*1.15,f+.3,-run],1.05,.5)}
        for(let i=0;i<st;i++)m.box(0x6d655f,0,lerp(y+.2,f+.2,(i+.5)/st),-run*(i+.5)/st,2.2,.08,m.near?.5:1.6)
        const mid=(y+f)/2,q=level(m,site,0,-run/2);for(const s of [-1,1])m.box(STEEL,s*1.05,(mid+q)/2,-run/2,.18,mid-q,.18)
      })
    }
  })
}
