// Autokomanda: sign gantry on the flyover and the stop below it. Sources are in autokomanda.md.
import {pi} from './kit.mjs'
import {edge,word} from './banovo-kit.mjs'
import {place,sides} from './monument-kit.mjs'
import {ground} from './ground.mjs'

const X=560,Z=2165,P=place(X,Z),{at,level}=P
const steel=0xb4b8b5,green=0x0d6b45

function gantry(m){
  // The deck of way 195144117 is at 97.77 m here. The legs stand on the
  // outer edges, behind the guard rails, and the beam clears the lanes by 5.7 m.
  const [x,z]=at(547,2187.6),y=97.77-ground(X,Z),l=-7.45,r=7.55,H=6.1
  m.at(x,y,z,.236,()=>{
    for(const s of [l,r]){
      const k=s<0?1:-1
      m.box(0x8f9491,s,-.35,0,.7,.9,.7);m.rod(steel,[s,0,0],[s,H-.75,0],.2,m.near?10:5,.18)
      m.rod(steel,[s,H-.78,0],[s+k*.75,H,0],.18,m.near?10:5)
    }
    m.rod(steel,[l+.72,H,0],[r-.72,H,0],.18,m.near?10:5)
    const board=(u,w,h,col,ink,lines,rim)=>m.at(u,H,.3,0,()=>{
      m.box(0x8b8f8c,0,.15,-.05,w+.1,h+.1,.06);m.box(col,0,.15,.02,w,h,.07,'b')
      if(!m.near)return
      for(const s of sides){m.box(rim,s*(w/2-.07),.15,.062,.05,h-.12,.01,'b');m.box(rim,0,.15+s*(h/2-.07),.062,w-.12,.05,.01,'b')}
      m.lit(()=>lines.forEach(([t,v,e])=>word(m,ink,t,0,v,.07,Math.min(e,(w-.35)/(t.length*1.08)),.16)))
      // Lane arrow.
      const v=.15-h/2+.18
      m.rod(ink,[0,v+.42,.07],[0,v+.12,.07],.035,4);m.tri(ink,[-.14,v+.17,.075],[0,v,.075],[.14,v+.17,.075])
    })
    board(-3,1.5,1.35,0xe9e9e3,0x2b2f2f,[['ЦЕНТАР',.5,.2],['CENTAR',.2,.2]],0x2b2f2f)
    board(3.9,2.9,2.1,green,0xf2f4ee,[['ШИД',.82,.21],['ŠID',.53,.21],['НОВИ САД',.17,.21],['NOVI SAD',-.12,.21]],0xf2f4ee)
    // Pair of traffic cameras above the beam.
    m.rod(steel,[.6,H,0],[.6,H+.75,0],.05,5);m.rod(steel,[-.1,H+.7,0],[1.3,H+.7,0],.04,5)
    for(const s of [0,1.2])m.box(0x3f4444,s,H+.86,.05,.24,.22,.5)
  })
}
function stop(m){
  // Three cabins with peaked roofs beside the ramp. The game draws the shelter.
  const cabins=[[572,2132.6,576,2136.7,4.1,'МОЈ КИОСК',0xc9a04a],[577.4,2136.8,580.2,2139.7,3.2,'',0xb98a3a],[581,2139.8,582.9,2141.8,2.4,'',0xc9a04a]]
  for(const [ax,az,bx,bz,depth,name,roof] of cabins)edge(m,at(ax,az),at(bx,bz),w=>{
    // The hatch faces the platform, on the far side from the flyover.
    const y=Math.max(level(ax,az),level(bx,bz))+.02
    m.at(w,0,-depth,pi,()=>{
      m.finish('boards',()=>m.box(0x86694c,w/2,y+.9,-depth/2,w,3.8,depth,'d'))
      m.reflect(()=>m.wall(0x3b494e,w/2,y+1.6,.04,w-.5,1.3));m.box(0x7a5f3e,w/2,y+2.55,.1,w-.1,.42,.18,'b')
      m.finish('sheet',()=>m.lathe(roof,w/2,y+2.8,-depth/2,[[(Math.max(w,depth)/2+.75)*Math.SQRT2,0],[(Math.max(w,depth)/2+.7)*Math.SQRT2,.16],[.2,1.35],[0,1.4]],4,pi/4,false))
      if(!m.near)return
      m.box(0x6f665a,w/2,y+.88,.25,w-.3,.08,.45);for(let i=0;i<=3;i++)m.box(0x35302a,.25+(w-.5)*i/3,y+1.6,.07,.06,1.3,.08)
      if(name)m.lit(()=>word(m,0xf3ead2,name,w/2,y+2.44,.2,Math.min(.24,(w-.4)/(name.length*1.08)),.16))
    })
  })
}
export default function build(m){gantry(m);stop(m)}
