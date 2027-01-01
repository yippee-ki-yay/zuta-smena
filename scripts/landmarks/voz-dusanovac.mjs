// Dušanovačka pijaca by the motorway: dark timber stalls, two small grills,
// the white letters on the fence and the blue footbridge.
import {lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {tilePlots} from './tile-plots.mjs'
import {ground} from './ground.mjs'
import {stands} from './pijaca-kit.mjs'
import {wind,walls,pose,level,quad,guard} from './voz-kit.mjs'
import {shop} from './brdo-kit.mjs'
export const site=[1490,2795]
const YAW=.5017,BLUE=0x1d4fae,DEEP=0x173f8f,WOOD=0x5b4030,place={at:(x,z)=>[x-site[0],z-site[1]],level:(x,z)=>ground(x,z)-ground(...site)+.02}
const raw=tilePlots([[2,5]])
export default function dusanovac(m){
  // Market halls on their mapped outlines.
  for(const [id,h,roof,col,names] of [
    [1373337396,3.3,0x7d4a3c,0xd9cdb6,['РИБА','ЦВЕЋЕ','МЕСО','СИР','ХЛЕБ']],[1112539255,3.9,0xb5532f,0xe4dcc8,['ПЕКАРА','КАФА']],
    [403541718,3,0x4f6f58,0xd6d2c2,['МЕСАРА','ЈАЈА']],[403541719,3,0x4f6f58,0xcfcbbd,['ВОЋЕ']],[403541720,3,0x6a6f6c,0xd6d2c2,['СИР','МЕД','ВОЋЕ']]]){
    const q=raw(site,id),plan=wind(q.plan),t=q.high+h
    m.plan(col,plan,q.low-.6,t,roof)
    const c=plan.reduce((s,p)=>[s[0]+p[0]/plan.length,s[1]+p[1]/plan.length],[0,0]),grow=plan.map(([x,z])=>{const l=Math.hypot(x-c[0],z-c[1]);return [c[0]+(x-c[0])*(1+.5/l),c[1]+(z-c[1])*(1+.5/l)]})
    m.plan(0x5a4a3e,grow,t,t+.16,roof)
    let k=0
    walls(m,plan,w=>{
      if(w<5)return
      const g=level(m,site)+.05,n=Math.max(1,Math.round(w/5))
      for(let j=0;j<n;j++){const x=-w/2+(j+.5)*w/n,s=names[k++%names.length];shop(m,x,g+.1,.03,w/n-.7,2.1);m.box([0x8d2f27,0x2f5b3c,0x3f4f78][k%3],x,t-.45,.1,w/n-.4,.6,.16,'b');if(m.near)sign(m,0xf0ead8,s,x,t-.62,.2,.34,.17)}
    })
  }
  // Stalls in three rows, clear of the two service lanes.
  const o={roof:[0x5e4a3b,0x69523f,0x574536],table:0x7a5c43,trim:0x3c2f27}
  stands(m,place,[1503,2786.6,24,YAW],o);stands(m,place,[1483.5,2791.5,9,YAW],o);stands(m,place,[1478.5,2800.5,12,YAW],o)
  // Two grills by the fence.
  for(const [x,z,roof,word] of [[1526.2,2779,0x4b7a5e,'МЕСАРА'],[1478.6,2753.4,0x8a7467,'ПЕКАРА']])pose(m,site,x,z,YAW,()=>{
    const g=level(m,site);m.box(0xe6e1d4,0,g+1.35,0,5.4,3.3,3.6,'d');m.box(WOOD,0,g+.25,0,5.5,1,3.7,'d')
    for(const s of [-1,1]){quad(m,roof,[-3.1,g+2.85,s*2.3],[3.1,g+2.85,s*2.3],[3.1,g+4,0],[-3.1,g+4,0],[0,1,s]);quad(m,0x4a3a30,[-3.1,g+2.8,s*2.3],[3.1,g+2.8,s*2.3],[3.1,g+3.95,0],[-3.1,g+3.95,0],[0,-1,-s]);const p=[[s*2.7,g+2.9,-1.8],[s*2.7,g+2.9,1.8],[s*2.7,g+3.85,0]];m.tri(0xd9d2c2,...(s>0?[p[1],p[0],p[2]]:p))}
    for(const r of [0,Math.PI])m.at(0,0,0,r,()=>{m.reflect(()=>m.wall(0x34414a,-1.2,g+1.75,1.83,1.9,1));if(m.near){m.box(0xb8392d,.1,g+2.6,1.86,3.4,.42,.08,'b');sign(m,0xf3eee0,word,.1,g+2.47,1.92,.28,.17)}})
    m.rod(0x5d4b42,[1.6,g+3,.6],[1.6,g+5.4,.6],.16,6)
  })
  // The fence and its letters, read from the motorway.
  const A=[1523,2777.2],B=[1481.6,2754.4],L=Math.hypot(A[0]-B[0],A[1]-B[1]),p=t=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t)],word='ДУШАНОВАЧКА ПИЈАЦА'
  const yaw=Math.atan2(B[1]-A[1],B[0]-A[0])
  for(let i=0;i<=16;i++)pose(m,site,...p(i/16),yaw,()=>{const g=level(m,site);m.rod(0x33423b,[0,g-.3,0],[0,g+1.55,0],.045,5)})
  for(const h of [.15,.8,1.5]){const q=t=>{const [x,z]=p(t);return [x-site[0],place.level(x,z)+h,z-site[1]]};for(let i=0;i<4;i++)m.rod(0x3e4f46,q(i/4),q((i+1)/4),.022,4)}
  ;[...word].forEach((c,i)=>{if(c===' ')return;pose(m,site,...p((i+.8)/(word.length+.6)),yaw,()=>{const g=level(m,site);sign(m,0xe9e7e0,c,0,g+.3,.09,1.25,.2);sign(m,0xc9c7be,c,0,g+.3,.06,1.27,.24)})})
  // The footbridge over the motorway, with two stairs at either end.
  const S=[1503.4,2770.4],N=[1521.4,2739.2],W=Math.hypot(S[0]-N[0],S[1]-N[1]),across=Math.atan2(N[1]-S[1],N[0]-S[0])
  pose(m,site,(S[0]+N[0])/2,(S[1]+N[1])/2,across,()=>{
    const y=Math.max(...[-.5,-.25,0,.25,.5].map(t=>level(m,site,t*W,0)))+6.5
    m.box(0x3b3f44,0,y-.12,0,W+2.6,.24,2.5)
    for(const s of [-1,1]){
      m.box(BLUE,0,y+.1,s*1.3,W+2.6,1.5,.16)
      if(m.near){m.box(DEEP,0,y+.86,s*1.3,W+2.6,.08,.3);m.box(DEEP,0,y-.64,s*1.3,W+2.6,.08,.3);for(let x=-W/2;x<=W/2;x+=3.6)m.box(DEEP,x,y+.1,s*1.42,.1,1.5,.14,'b')}
      guard(m,0x2b58b0,[-W/2-1.3,y+.85,s*1.25],[W/2+1.3,y+.85,s*1.25],.4,.9)
    }
    if(m.near)for(let x=-W/2+2;x<W/2;x+=4)m.box(DEEP,x,y-.45,0,.2,.45,2.5)
    for(const e of [-1,1])m.at(e*W/2,0,0,e>0?-Math.PI/2:Math.PI/2,()=>{
      // Here +x runs along the road and +z back towards the span's far end.
      const g=level(m,site,0,0);m.box(BLUE,0,(y+g)/2-.8,0,.95,y-g+.4,.75,'d');m.box(DEEP,0,y-.75,0,3.4,.5,1);m.box(0x8f8b82,0,g+.1,0,1.8,.6,1.6,'d')
      for(const s of [-1,1]){
        const q=[[1.3,y],[5.2,y-2.6],[7.4,y-2.6],[11.3,level(m,site,s*11.3,0)+.1]]
        for(let i=1;i<4;i++){const [x0,h0]=q[i-1],[x1,h1]=q[i]
          for(const z of [-1.15,1.15]){const o=[[s*x0,h0+.75,z],[s*x1,h1+.75,z],[s*x1,h1-.5,z],[s*x0,h0-.5,z]];quad(m,BLUE,...o,[0,0,1]);quad(m,BLUE,...o,[0,0,-1]);m.rod(0x2b58b0,[s*x0,h0+1.1,z],[s*x1,h1+1.1,z],.04,5)}
          quad(m,0x3b3f44,[s*x0,h0-.15,-1.1],[s*x1,h1-.15,-1.1],[s*x1,h1-.15,1.1],[s*x0,h0-.15,1.1],[0,-1,0])
          if(i===2)m.box(0x55585b,s*(x0+x1)/2,h0-.03,0,x1-x0,.1,2.2);else{const k=m.near?14:5;for(let j=0;j<k;j++)m.box(0x66696b,s*lerp(x0,x1,(j+.5)/k),lerp(h0,h1,(j+1)/k)-.02,0,(x1-x0)/k,.16,2.2,'d')}
        }
      }
    })
  })
}
