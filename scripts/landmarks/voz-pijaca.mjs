// Pijaca Voždovac, Jove Ilića 72: one covered hall with shops round the edge,
// a raised strip of windows along the roof, and stalls on the pavement.
import {pi,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {front,flowers,crates} from './pijaca-kit.mjs'
import {level,plot,walls,quad} from './voz-kit.mjs'
export const site=[892,3394]
const WALL=0xdcd9cf,GREEN=0x3f7f4c,ROOF=0x8c9592
export default function pijaca(m){
  const {plan,low,high}=plot(site,271005445),H=high+4.4
  m.plan(WALL,plan,low-.8,H,ROOF)
  const names=['МЕСАРА','ПЕКАРА','РИБАРНИЦА','ЦВЕЋЕ','МЛЕЧНИ ПРОИЗВОДИ','ВОЋЕ','ЈАЈА','ЗАЧИНИ','СИР','МЕД','КАФА','ПИЉАРА'];let c=0
  walls(m,plan,(w,i,nx,nz)=>{
    const g=level(m,site),n=6,k=w/n,gate=nx>.7||nx<-.7
    m.finish('sheet',()=>m.box(GREEN,0,H-.35,.16,w+.4,.95,.36,'b'))
    for(let j=0;j<n;j++){const x=-w/2+j*k,y=level(m,site,x+k/2,0)+.05
      if(gate&&(j===2||j===3)){if(j===2){m.finish('shelves',()=>m.wall(0xa39c8a,x+k,y+1.7,.06,2*k-.6,3.5));m.lit(()=>m.wall(0xe9e0c6,x+k,y+2.9,.1,2*k-1.4,.35));for(const s of [-1,1])m.at(x+k+s*2.9-1.5,0,.1,0,()=>crates(m,3,y,.35));m.box(GREEN,x+k,y+3.65,.6,2*k,.3,1.4)}continue}
      m.at(x,0,.04,0,()=>front(m,k,y,{name:names[c++%names.length],top:2.5,band:[0x376b4b,0xb5422e,0x2f5d8c][c%3],awning:j%2?0x3f7f4c:0xc9442f,stripe:0xf0ece0,goods:j%3===0?'crates':j%3===1?'flowers':0}))
    }
  })
  m.at(0,0,0,-.4033,()=>{
    // Sheet roof in two slopes with a glazed monitor along the ridge.
    const y=H+.1,w=17.2,d=16.6
    m.finish('sheet',()=>{for(const s of [-1,1])quad(m,ROOF,[s*w,y,-d],[s*w,y,d],[s*4,y+3.1,d],[s*4,y+3.1,-d],[s,1,0])})
    for(const s of [-1,1]){quad(m,WALL,[-w,y,s*d],[w,y,s*d],[4,y+3.1,s*d],[-4,y+3.1,s*d],[0,0,s]);m.at(s*4,0,0,-s*pi/2,()=>{m.reflect(()=>m.wall(0x5b7580,0,y+3.85,.03,2*d-.4,1.4));if(m.near)for(let j=0;j<=14;j++)m.box(0xd4d7d3,lerp(-d,d,j/14),y+3.85,.05,.1,1.4,.08,'b')})}
    m.box(WALL,0,y+3.85,0,7.94,1.55,2*d,'td');m.finish('sheet',()=>{for(const s of [-1,1])quad(m,ROOF,[s*4.6,y+4.6,-d-.4],[s*4.6,y+4.6,d+.4],[0,y+5.5,d+.4],[0,y+5.5,-d-.4],[s,1,0])})
    for(const s of [-1,1])m.tri(WALL,...(s>0?[[-4.4,y+4.6,d],[4.4,y+4.6,d],[0,y+5.4,d]]:[[4.4,y+4.6,-d],[-4.4,y+4.6,-d],[0,y+5.4,-d]]))
    for(const s of [-1,1])m.at(s*w,0,0,-s*pi/2,()=>{m.box(0xeeeee6,0,H+.85,.2,12.5,1.7,.2);m.box(0x6fae3c,0,H+1.55,.24,12.5,.4,.2);if(m.near)sign(m,0x3f7a34,'ПИЈАЦА ВОЖДОВАЦ',0,H+.45,.33,.72,.18)})
    // Flower and fruit stands on the pavement along Jove Ilića.
    m.at(w,0,0,-pi/2,()=>{for(const [x,f] of [[-14.5,flowers],[-8.2,crates],[6.6,crates],[11.6,flowers]])m.at(x,0,1.5,0,()=>f(m,3,level(m,site,1.5,1)+.03,.2))})
  })
}
