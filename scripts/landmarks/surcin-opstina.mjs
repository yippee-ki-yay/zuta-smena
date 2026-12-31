// The middle of Surčin: the town hall on the corner, the balconies beside it,
// and Šećer sokak with its corner tower, glass bay and baroque gable.
import {pi} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {sign} from './lettering.mjs'
import {walls,ribbon,mansard,archWindow,shop,pose,facing,quad,hip,level,inset} from './gray-kit.mjs'
export const site=[-15002,2063]
const WHITE=0xf0f0ec,CREAM=0xefe6d2,TILE=0x7d5f50,GLASS=0x5a6d78,plot=tilePlots([[-30,4],[-30,3],[-29,4]])
const flat=(m,x,y,z,w,h,n)=>ribbon(m,GLASS,x,y,z,w,h,n,0xe8eaea)
/** Colonnade below, two white balconies with cast railings above. */
function balconies(m,g,x,w){
  const n=Math.round(w/3.4),k=w/n
  for(const y of [3.1,6]){m.box(WHITE,x,g+y,.9,w,.24,2);m.box(WHITE,x,g+y+1,1.8,w,.1,.1)}
  for(let i=0;i<=n;i++)m.box(WHITE,x-w/2+i*k,g+4.2,1.7,.26,8.4,.26,'t')
  for(let i=0;i<n;i++){
    const u=x-w/2+(i+.5)*k
    shop(m,u,g+.2,.06,k*.8,2.5)
    for(const y of [4.6,7.5]){m.box(0xe8eaea,u,g+y,.05,k*.72,2.1,.1,'b');flat(m,u,g+y,.12,k*.62,1.9,3)}
    if(m.near)for(const y of [3.2,6.1])for(let t=-k/2+.25;t<k/2-.1;t+=.27)m.box(WHITE,u+t,g+y+.45,1.8,.06,.85,.04,'td')
  }
}
const dormer=(m,x,y,z)=>m.at(x,y,z,0,()=>{
  m.box(CREAM,0,.6,-1,1.7,1.3,2.2,'d');m.reflect(()=>m.wall(GLASS,0,.6,.12,1.3,.85))
  m.finish('tiles',()=>{for(const s of [-1,1])quad(m,TILE,[s*1.1,1.15,.35],[s*1.1,1.15,-2.2],[0,1.75,-2.2],[0,1.75,.35],[s,1,0])});m.tri(CREAM,[-1,1.2,.13],[1,1.2,.13],[0,1.72,.13])
})
function hall(m){
  const {plan,low,high}=plot(site,351483843),g=high,E=9
  m.plan(WHITE,plan,low-.6,g+E,0x8c867e);mansard(m,TILE,plan,g+E,2.5,3.9,.4,0x837d75)
  walls(m,plan,(w,i,nx,nz)=>{
    if(w<4)return
    if(nz>.7&&w>25){
      // Seen from the crossing: the hall on the left, balconies on the right.
      balconies(m,g,w/2-8.4,16.4)
      for(let k=0;k<4;k++)dormer(m,w/2-2.6-k*3.9,g+E+.35,-.9)
      m.at(-w/2+7.2,0,0,0,()=>{
        const W=14.4,H=13.4
        m.box(WHITE,0,g+H/2-.3,-4.6,W,H+.6,10.4,'d');m.box(0xd6d8d6,0,g+H+.1,-4.6,W+.3,.24,10.7)
        flat(m,-.4,g+10.2,.66,8.6,1.7,7);m.arch(0x4c5357,.2,g+12.3,.68,.42,.42,.16,.06,12,0);if(m.near)for(let k=0;k<8;k++)m.rod(0x4c5357,[.2,g+12.3,.7],[.2+Math.cos(k*pi/4)*.6,g+12.3+Math.sin(k*pi/4)*.6,.7],.05,3)
        // The blue-grey portal carries the name.
        m.box(0xc9d6de,0,g+7.4,1.6,11.2,1.7,1.9);for(const s of [-1,1])m.box(0xc9d6de,s*5.1,g+3.7,1.6,1,7.4,1.9,'t')
        m.lit(()=>sign(m,0x2b4d74,'ОПШТИНА СУРЧИН',0,g+7.05,2.6,.68,.17,0,1.02))
        m.box(WHITE,0,g+3.9,1.7,9,.9,1.8);flat(m,0,g+5.4,.68,8.6,1.9,8);shop(m,0,g+.15,.68,8.4,2.7,0xb4562c)
        // Flags on the balcony.
        ;[[0xc6363c,0x27457f,0xeeeeec],[0x27457f,0xeeeeec,0x27457f]].forEach((c,k)=>{const x=3+k*1.3;m.rod(0xd9dcdc,[x,g+4.3,2.6],[x+.5,g+6.6,3.5],.05,5);c.forEach((h,j)=>{const y=g+6.3-j*.36;quad(m,h,[x+.45-j*.07,y,3.4-j*.12],[x+1.4-j*.07,y-.3,3.7-j*.12],[x+1.4-j*.07,y-.66,3.65-j*.12],[x+.45-j*.07,y-.36,3.3-j*.12],[0,0,1]);quad(m,h,[x+.45-j*.07,y,3.39-j*.12],[x+1.4-j*.07,y-.3,3.69-j*.12],[x+1.4-j*.07,y-.66,3.64-j*.12],[x+.45-j*.07,y-.36,3.29-j*.12],[0,0,-1])})})
        for(let k=0;k<2;k++)m.box(0xb7b2a9,0,g+.05-k*.15,3+k*.4,9+k*.8,.3,4.4+k*.6,'d')
      })
      return
    }
    // The other sides: shops below, long windows above.
    const n=Math.max(1,Math.round(w/5.2))
    for(let k=0;k<n;k++){
      const x=(k+.5)*w/n-w/2;shop(m,x,g+.15,.06,w/n*.76,2.6)
      if(nx<-.5&&k%3===1){for(const y of [3.4,6.3]){m.box(WHITE,x,g+y+.35,1,w/n*.95,1,2.1);flat(m,x,g+y+1.7,.08,w/n*.6,1.5,3)}}
      else for(const y of [4.8,7.6])flat(m,x,g+y,.08,w/n*.74,1.5,4)
      if(k%2===0&&w>16)dormer(m,x,g+E+.35,-.9)
    }
    m.box(0xdcdad3,0,g+3.2,.12,w,.3,.3,'b')
  })
}
function sokak(m){
  const {plan,low,high}=plot(site,351483847),g=high,E=9.4
  m.plan(CREAM,plan,low-.6,g+E,0x8c867e);mansard(m,0xa35a40,plan,g+E,1.5,3,.12,0x837d75)
  const pane=(x,y,w,h,z=.05)=>{archWindow(m,x,y,z,w,h,w/2,0x6b3f2c,0x5c6a72,3)}
  walls(m,plan,(w,i,nx,nz)=>{
    if(w<4)return
    if(nz>.7&&w>12&&w<20){
      const a=-w/2
      // The corner tower with a lantern on its tiled cap.
      m.at(a+2.6,0,-1.9,0,()=>{
        m.box(CREAM,0,g+6,0,5.4,12.6,5.4,'dt');m.box(0xe2d6bd,0,g+12.2,0,5.9,.3,5.9);m.box(0xe2d6bd,0,g+12.27,0,6.4,.1,6.4);m.box(0xe2d6bd,0,g+15.83,0,2.8,.1,2.8)
        for(let s=0;s<4;s++)m.at(0,0,0,s*pi/2,()=>{
          pane(0,g+8.6,1.7,2.7,2.73)
          m.box(0x6b3f2c,0,g+5.6,2.72,2.2,2.4,.1,'b');m.reflect(()=>m.wall(0x8d7a80,0,g+5.6,2.79,2,2.2))
          m.finish('tiles',()=>{quad(m,0xa94f33,[-3.2,g+12.3,3.2],[3.2,g+12.3,3.2],[1.2,g+14.2,1.2],[-1.2,g+14.2,1.2],[0,1,1])})
          m.box(CREAM,0,g+15,0,2,1.7,2,'d');m.wall(0x5c6a72,0,g+15,1.02,.8,1)
          m.finish('tiles',()=>m.tri(0xa94f33,[-1.4,g+15.8,1.4],[1.4,g+15.8,1.4],[0,g+17,0]))
        })
        m.box(0x202428,0,g+10.2,3.3,4.6,2.7,.4);m.lit(()=>{m.wall(0x23356a,0,g+10.2,3.52,4.3,2.4);sign(m,0xe14a52,'BALKAN BET',0,g+9.9,3.55,.44,.2,0,.95)})
        if(m.near){m.wall(0x8f959a,-.2,g+1.5,2.74,2.8,2.7);for(let k=0;k<9;k++)m.box(0x7c8287,-.2,g+.4+k*.28,2.76,2.8,.04,.04,'b')}
      })
      // Glass between the two, bulging into a half dome.
      m.at(a+8.1,0,.1,0,()=>{
        const n=m.near?10:5
        flat(m,0,g+7.6,.05,5.4,3.2,6);flat(m,0,g+4.6,.05,5.4,2.6,6);shop(m,0,g+.15,.06,5.2,2.8,0x8a6a4c)
        const glass=()=>m.lathe(0x9fb0b4,0,g,-.4,[[2.7,E],[2.55,E+1.1],[2,E+2.1],[1.1,E+2.8],[0,E+3]],n*2,0,false)
        m.near?m.reflect(glass):glass()
        m.lathe(CREAM,0,g,-.4,[[0,E-.3],[2.75,E-.3],[2.75,E+.02],[0,E+.03]],n*2,0,false)
        if(m.near)for(let k=0;k<n*2;k+=2){const t=k*pi/n;m.rod(0x9a8058,[Math.sin(t)*2.72,g+E,Math.cos(t)*2.72-.4],[Math.sin(t)*2.02,g+E+2.12,Math.cos(t)*2.02-.4],.045,3)}
        for(const y of [3.3,6.2]){m.lathe(CREAM,0,g,.2,[[0,y-.25],[2,y-.25],[2.1,y],[0,y+.02]],n*2,0);if(m.near)for(let k=0;k<13;k++){const t=(k-6)*pi/13;m.rod(0x6b3f2c,[Math.sin(t)*2,g+y,.2+Math.cos(t)*2],[Math.sin(t)*2,g+y+.95,.2+Math.cos(t)*2],.025,3)}}
      })
      // The gable, stepped and curled.
      m.at(w/2-2.75,0,.35,0,()=>{
        const W=5.5,o=[[2.75,0],[2.75,E],[2.35,E+.35],[2.2,E+1.3],[1.75,E+2.2],[1.05,E+2.7],[.9,E+3.4],[.45,E+3.5],[0,E+4]]
        m.box(CREAM,0,g+E/2-.3,-.4,W,E+.6,1,'dt')
        for(let k=2;k<o.length;k++)for(const s of [1,-1]){
          const [r,y]=o[k-1],[q,h]=o[k];quad(m,CREAM,[-r*s,g+y,.1],[r*s,g+y,.1],[q*s,g+h,.1],[-q*s,g+h,.1],[0,0,1]);quad(m,CREAM,[-r*s,g+y,-.7],[r*s,g+y,-.7],[q*s,g+h,-.7],[-q*s,g+h,-.7],[0,0,-1])
          quad(m,0xd9ccb1,[s*r,g+y,.22],[s*r,g+y,-.8],[s*q,g+h,-.8],[s*q,g+h,.22],[s,.7,0]);break
        }
        for(let k=2;k<o.length;k++){const [r,y]=o[k-1],[q,h]=o[k];quad(m,0xd9ccb1,[-r,g+y,.22],[-r,g+y,-.8],[-q,g+h,-.8],[-q,g+h,.22],[-1,.7,0]);if(k>2){quad(m,CREAM,[-r,g+y,.1],[r,g+y,.1],[q,g+h,.1],[-q,g+h,.1],[0,0,1]);quad(m,CREAM,[-r,g+y,-.7],[r,g+y,-.7],[q,g+h,-.7],[-q,g+h,-.7],[0,0,-1]);quad(m,0xd9ccb1,[r,g+y,.22],[r,g+y,-.8],[q,g+h,-.8],[q,g+h,.22],[1,.7,0])}}
        for(const s of [-1,1]){pane(s*1.2,g+7.3,1.5,2.4,.13);m.box(0x6b3f2c,s*1.2,g+4.7,.12,1.5,2.3,.1,'b');m.reflect(()=>m.wall(0x7c747c,s*1.2,g+4.7,.18,1.35,2.15))}
        m.lit(()=>sign(m,0xd23b48,'ABCE',.3,g+6.2,.2,.62,.2))
        // The bakery in front.
        m.at(.3,0,2.2,0,()=>{
          m.box(0x4a4f52,0,g+1.4,0,5.6,2.8,3.4,'dt');m.box(0xf0f0ec,0,g+.7,.06,5.7,1.2,3.5,'bd');m.box(0x25282b,0,g+2.78,.1,6,.72,3.7);m.lit(()=>sign(m,WHITE,'PEKARA',0,g+2.5,1.98,.42,.18));hip(m,0xa95a3e,5.6,3.4,g+3.4,.9,.3)
        })
      })
      return
    }
    const n=Math.max(1,Math.round(w/3.6))
    for(let k=0;k<n;k++){const x=(k+.5)*w/n-w/2;shop(m,x,g+.15,.05,w/n*.7,2.5,0x6b3f2c);for(const y of [4.7,7.6]){m.box(0x6b3f2c,x,g+y,.05,1.7,2,.1,'b');m.reflect(()=>m.wall(0x5c6a72,x,g+y,.12,1.5,1.8))}}
    m.box(0xe2d6bd,0,g+3.3,.1,w,.25,.26,'b')
  })
}
export default function opstina(m){
  hall(m);sokak(m)
  const G=0x5f8046
  // The monument on the square.
  pose(m,site,-14997.7,2091.7,facing(.2,1),g=>{
    m.box(0x9a948a,0,g+.2,0,3.4,.9,2.8,'d');m.box(0xb0aaa0,0,g+1.2,0,2.4,1.5,1.8,'d')
    const b=0x3f4a43;m.ball(b,-.3,g+2.7,0,.5,.85,.45,8,6);m.ball(b,.45,g+2.6,.1,.42,.75,.4,8,6);m.ball(b,-.3,g+3.7,.1,.2,.25,.2,7,5);m.ball(b,.45,g+3.45,.15,.19,.24,.19,7,5);m.rod(b,[-.6,g+3,.2],[-1.2,g+3.9,.3],.12,5);m.rod(b,[.8,g+2.9,.2],[1.3,g+2.3,.4],.11,5)
  })
  // Planters with yellow and purple shrubs along the main street.
  for(let k=0;k<7;k++){
    const x=-15009+k*7.4,z=2102.6-k*1.93
    pose(m,site,x,z,-.255,g=>{
      m.box(0xb1aca3,0,g+.1,0,5.2,.5,1.7);m.box(0x5a4534,0,g+.37,0,4.8,.06,1.3)
      m.finish('foliage',()=>{for(let i=0;i<5;i++)m.ball([G,0xb9a63c,0x6d4a50][(i+k)%3],-2+i,g+.75,(i%2-.5)*.4,.5,.55,.48,m.near?7:5,4)})
    })
  }
}
