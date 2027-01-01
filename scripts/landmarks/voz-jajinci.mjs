// The monument in Spomen-park Jajinci, by Vojin Stojić: a polished steel bird
// on a board-marked concrete pillar, above steps, with three flagpoles.
import {lerp} from './kit.mjs'
import {level,quad,flight} from './voz-kit.mjs'
export const site=[2287.9,8760.8]
const STEEL=0xb9c0c4,DARK=0x8d969b,CONC=0x9b9685
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
// A folded blade along a curve: a keel on one side and a flat back, as wide
// and as deep as the lists say at each point.
function blade(m,path,width,depth,side,cols=[STEEL,DARK]){
  const N=m.near?18:6,P=[]
  const at=(list,t)=>{const u=t*(list.length-1),i=Math.min(list.length-2,Math.floor(u)),f=u-i,g=k=>list[Math.max(0,Math.min(list.length-1,k))]
    const mix=(a,b,c,d)=>.5*((2*b)+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
    return Array.isArray(list[0])?[0,1,2].map(k=>mix(g(i-1)[k],g(i)[k],g(i+1)[k],g(i+2)[k])):lerp(g(i),g(i+1),f)}
  for(let i=0;i<=N;i++){
    const t=i/N,p=at(path,t),d=unit(sub(at(path,Math.min(1,t+.02)),at(path,Math.max(0,t-.02)))),s=at(side,t)
    const w=unit(cross(cross(d,s),d)),n=unit(cross(d,w)),a=at(width,t)/2,b=at(depth,t)
    const q=(u,v)=>p.map((c,k)=>c+w[k]*u+n[k]*v)
    P.push([q(-a,0),q(-a*.1,b),q(a,0),q(a*.1,-b*.45)])
  }
  const c=P.map(r=>[0,1,2].map(k=>r.reduce((s,v)=>s+v[k]/4,0)))
  for(let i=0;i<N;i++)for(let k=0;k<4;k++){
    const q=[P[i][k],P[i][(k+1)%4],P[i+1][(k+1)%4],P[i+1][k]],mid=[0,1,2].map(j=>q.reduce((s,v)=>s+v[j]/4,0)-(c[i][j]+c[i+1][j])/2)
    m.reflect(()=>quad(m,cols[k%2],...q,mid))
  }
  for(const e of [0,N]){const d=unit(sub(c[e],c[e?N-1:1]));quad(m,DARK,...P[e],d)}
}
export default function jajinci(m){
  const g=level(m,site),top=g+9.6
  // The pillar is plain and shows the marks of its boards.
  m.at(0,0,0,.1,()=>m.box(CONC,0,g+4.1,0,1.38,10.3,1.38,'d'))
  m.at(0,0,0,.1,()=>{
    m.box(0x7d796c,0,g+9.36,0,1.06,.28,1.06);m.box(0x8b887c,0,g+9.56,0,1.42,.16,1.42)
    if(m.near)for(const r of [0,1,2,3])m.at(0,0,0,r*Math.PI/2,()=>{
      for(const x of [-.42,-.14,.14,.42])m.box(0x87826f,x,g+4.6,.69,.02,9.2,.05,'btd')
      for(let h=1.1,k=0;h<9;h+=.53,k++)m.box(0x8c8775,((k*3)%5-2)*.28,g+h,.69,.27,.02,.04,'b')
    })
    m.box(0xa5a193,0,g+.05,0,2.6,.3,2.6,'d')
  })
  // The bird faces the steps: a waisted body, three blades swept to the left
  // and one upright blade, a fan above and a hoof below, crossing behind them.
  m.at(0,top,0,-Math.PI/2+.17,()=>m.at(0,0,0,Math.PI,()=>{
    blade(m,[[0,0,0],[.06,.55,0],[.12,1.25,.05],[.08,2,.1]],[1.3,.85,.55,.5],[.62,.5,.4,.25],[[1,0,0],[1,0,0],[1,0,.1],[.9,0,.3]])
    // The great wing: a narrow root, a broad hanging edge, a long tip.
    blade(m,[[.15,1.15,.05],[-.05,2.1,.15],[-.85,2.85,.3],[-2.2,2.95,.5],[-3.4,2.75,.65],[-4.3,2.55,.75]],[.45,.85,1.35,1.5,1.05,.1],[.3,.34,.34,.26,.14,.03],[[1,.2,.3],[.85,.6,.3],[.35,1,.35],[-.05,1,.4],[-.1,1,.4],[-.1,1,.4]])
    blade(m,[[.1,1.1,-.1],[-.35,1.85,-.5],[-1.2,1.85,-.95],[-2.05,1.1,-1.3],[-2.45,.55,-1.45]],[.4,.95,1.2,.95,.08],[.25,.3,.24,.14,.03],[[1,.2,-.3],[.7,.8,-.3],[.2,1,-.4],[-.4,.9,-.4],[-.5,.8,-.4]])
    blade(m,[[.2,1.5,.15],[-.05,.95,.3],[-.7,.5,.5],[-1.65,.5,.7]],[.45,.9,1.2,.14],[.28,.3,.24,.04],[[1,0,.3],[.9,-.5,.4],[.5,-1,.4],[.2,-1,.4]])
    blade(m,[[1.25,4.6,-.25],[.85,3.55,-.1],[.55,2.5,0],[.85,1.45,.1],[1.75,.6,.2]],[2.1,1.35,.7,.9,1.2],[.14,.3,.4,.36,.24],[[1,-.3,.25],[1,-.2,.2],[1,.1,.1],[.9,.6,.1],[.75,.75,.1]])
  }))
  // Steps up the bank from the west, between low cheeks.
  m.at(0,0,0,Math.PI/2+.17,()=>{
    const a=g+.06,b=level(m,site,0,15)
    // A paved terrace carries the top of the steps to the monument.
    m.box(0xa39d92,0,a-.55,5.3,8.9,1.1,9,'d')
    flight(m,0,9.7,a,14.6,b+.02,8.4,0x8d897f,.6)
    for(const s of [-1,1])quad(m,0xa39d92,[s*4.45-.25,a+.22,9.4],[s*4.45+.25,a+.22,9.4],[s*4.45+.25,b+.26,14.9],[s*4.45-.25,b+.26,14.9],[0,1,0]),
      [-1,1].forEach(q=>quad(m,0x928d82,[s*4.45+q*.25,a+.22,9.4],[s*4.45+q*.25,b+.26,14.9],[s*4.45+q*.25,b-.5,14.9],[s*4.45+q*.25,a-.5,9.4],[q,0,0])),
      m.box(0x928d82,s*4.45,b-.1,14.9,.5,.72,.06,'b')
  })
  for(const [x,z] of [[17.8,-12.3],[18.8,-15.3],[19.5,-18]])m.at(x,0,z,0,()=>{const y=level(m,site);m.rod(0xd3d6d6,[0,y-.2,0],[0,y+9,0],.075,6,.045);m.ball(0xd3d6d6,0,y+9.05,0,.09,.09,.09,6,4);m.box(0xa5a193,0,y+.02,0,.7,.2,.7,'d')})
}
