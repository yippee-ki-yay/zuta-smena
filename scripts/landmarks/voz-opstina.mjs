// Opština Voždovac, Ustanička 53: white walls under a red hipped roof, a deep
// entrance portico, and broad stairs between two bronze groups.
import {sign} from './lettering.mjs'
import {hip} from './brdo-kit.mjs'
import {level,plot,walls,casement,unit,flight,figure,guard} from './voz-kit.mjs'
export const site=[1340,2456]
const WHITE=0xf1eee6,SHADE=0xe0dcd2,TILE=0xc4532e,STONE=0xb7b1a6,FRONT=[-.449,.894]
export default function opstina(m){
  const {plan,low}=plot(site,262122412),F=.95,E=F+8.5
  m.plan(WHITE,plan,low-.8,E,TILE)
  walls(m,plan,(w,i,nx,nz)=>{
    const g=level(m,site),front=nx*FRONT[0]+nz*FRONT[1]>.9
    m.box(0xd4cfc4,0,(g+F-.5)/2-.4,.06,w+.1,Math.max(.5,F-g+.3),.14,'b')
    // Cornice in three steps.
    m.box(WHITE,0,E-1.02,.07,w+.1,.14,.16,'b');m.box(WHITE,0,E-.42,.16,w+.3,.3,.34,'b');m.box(WHITE,0,E-.12,.3,w+.6,.26,.62,'b')
    if(w<5)return
    if(front&&w>10&&w<13.5)return // the portico below
    const n=Math.max(1,Math.round(w/4.9)),k=w/n
    for(let j=0;j<=n;j++){const x=-w/2+j*k;if(j&&j<n||w>20)m.box(SHADE,Math.max(-w/2+.3,Math.min(w/2-.3,x)),F+3.55,.09,.55,7.4,.2,'bt')}
    for(let j=0;j<n;j++){const x=-w/2+(j+.5)*k
      for(const [y,h] of [[F+1.85,1.75],[F+5.7,2.25]])for(const s of [-1,1])casement(m,x+s*.78,y,.02,1.12,h)
      if(m.near&&(j*3+i)%4===1)unit(m,x+1.9,F+3.5,.04)
      if(g<F-1.3)for(const s of [-1,1])casement(m,x+s*.78,F-.75,.08,1,.62,{leaves:1,bar:0,sill:0})
    }
  })
  m.at(0,0,0,.4654,()=>{
    // Roofs over the long block, both wings and the two projections.
    m.at(4.15,0,-4.2,0,()=>hip(m,TILE,79.4,14,E,4.3,.75,0xe9e5db))
    m.at(-31.1,0,3.1,0,()=>hip(m,TILE,9.6,28,E,3.3,.7,0xe9e5db));m.at(39.1,0,4.8,0,()=>hip(m,TILE,10.1,22.5,E,3.4,.7,0xe9e5db))
    m.at(2.43,0,-1.5,0,()=>hip(m,TILE,11.6,14,E+.9,3.9,.5,0xe9e5db))
    for(const x of [-21,-13.5,16.5,25])m.at(x,E+.9,1,0,()=>{
      m.box(WHITE,0,.45,-.6,3.2,1.1,2.4,'d');casement(m,-.75,.5,.6,1.1,.72,{leaves:1,bar:0});casement(m,.75,.5,.6,1.1,.72,{leaves:1,bar:0})
      hip(m,TILE,3.4,2.8,1,.75,.3,0xe9e5db)
    })
    m.box(0xb9644a,-9,E+4.6,-5,1.1,1.6,.9);m.box(0xb9644a,21,E+4.6,-5,1.1,1.6,.9);if(m.near)m.rod(0x8b9094,[7,E+4,-3],[7,E+9.5,-3],.05,4,.02)
    // Portico: nested piers, a tall frieze with the name, a balcony inside.
    m.at(2.43,0,5.95,0,()=>{
      const w=12.35
      for(const s of [-1,1]){m.box(WHITE,s*(w/2-.55),F+3.55,.55,1.1,7.6,1.3,'d');m.box(WHITE,s*(w/2-1.65),F+3.55,.3,.75,7.6,.9,'d')}
      m.box(WHITE,0,E-.1,.55,w+.1,1.9,1.35);m.box(WHITE,0,E+.95,.65,w+.7,.24,1.8);m.box(WHITE,0,E+.72,.6,w+.4,.22,1.55);m.box(WHITE,0,E-1.08,.6,w+.16,.16,1.5)
      if(m.near)sign(m,0x77736b,'ОПШТИНА ВОЖДОВАЦ',0,E-.32,1.24,.5,.17)
      for(let j=0;j<5;j++)casement(m,(j-2)*1.02,F+5.55,.02,.86,2.9,{bar:.72,leaves:1})
      m.box(WHITE,0,F+3.62,.75,7.6,.24,1.7);guard(m,0xe6e3db,[-3.7,F+3.7,1.5],[3.7,F+3.7,1.5],1,.2)
      for(let j=0;j<4;j++){m.reflect(()=>m.wall(0x39454d,(j-1.5)*1.75,F+1.5,.04,1.35,2.7));if(m.near){m.box(0xefece4,(j-1.5)*1.75,F+2.2,.07,1.4,.08,.08);m.box(0x565d60,(j-1.5)*1.75,F+1.5,.07,.07,2.7,.07)}}
      m.lit(()=>m.wall(0xf6e6bc,0,F+3.2,.05,7,.3))
      m.rod(0xc8c4ba,[3.1,F+4.3,1.6],[3.9,F+5.9,2.7],.035,4)
      const c=[0xb8332f,0x244a8c,0xeeeeea];if(m.near)for(let k=0;k<3;k++)for(const o of [1,-1]){const q=[[3.5-k*.0,F+5.3-k*.36,2.16],[4.3,F+4.9-k*.36,3.1],[4.3,F+4.54-k*.36,3.1],[3.5,F+4.94-k*.36,2.16]];m.face(c[k],...(o>0?q:q.slice().reverse()))}
      // The landing and two flights down to the pavement.
      m.box(STONE,0,F-.9,1.9,w+.2,1.8,3.8,'d')
      const mid=level(m,site,0,11)+1.05,foot=level(m,site,.4,17.4)
      const M=Math.max(foot+.9,Math.min(mid,F-.9))
      flight(m,0,3.8,F,7.6,M,w-.8);m.box(STONE,.2,M-.7,9.1,w+1.6,1.4,3,'d');flight(m,.3,10.6,M,16.8,foot+.03,w+1)
      for(const x of [-1.6,1.9]){guard(m,0x4b4f50,[x,F,4],[x,M+.05,7.6],.95,.9);guard(m,0x4b4f50,[x,M,10.6],[x,foot,16.8],.95,.9)}
      for(const s of [-1,1]){
        m.box(WHITE,s*7.6,(F+M)/2-.35,4.9,2.9,F-M+2.2,3.2,'d');m.box(0xe6e2d8,s*7.6,F+.78,4.9,3.1,.16,3.4)
        m.box(WHITE,s*8,M-.2,8.3,2.1,1.7,3.8,'d')
        m.at(s*7.6,0,4.9,-s*.25,()=>{
          m.box(0x454a46,0,F+.94,0,2.1,.2,1.9)
          for(const [x,z,r,o] of s<0?[[-.45,-.2,.3,{cap:1,arms:[[-.3,.55,.1],[.2,-.5,.35]]}],[.45,.25,-.2,{coat:1,stride:.42,arms:[[-.35,-.4,.4],[.4,-.45,.35]]}]]:[[-.4,.2,.3,{stride:.35,arms:[[-.3,-.3,.45],[.3,.5,.2]]}],[.5,-.2,-.3,{coat:1,arms:[[-.25,-.45,.35],[.35,-.3,.4]]}]])m.at(x,0,z,r,()=>figure(m,F+1.02,1.35,o))
          m.rod(0x454a46,[s*.9,F+1.3,.9],[s*.1,F+2.6,.5],.05,5)
        })
        // Lamps on the landing.
        m.at(s*6.9,0,10.4,0,()=>{m.box(0xddd8cc,0,M+.35,0,.7,.8,.7,'d');m.rod(0x3f4446,[0,M+.7,0],[0,M+4.3,0],.05,5);m.lit(()=>m.ball(0xf6f1e0,0,M+4.5,0,.24,.24,.24,8,6))})
      }
      if(m.near){m.box(0x1f55b5,7.95,M+.35,10.23,1.5,.6,.05);sign(m,0xf4f4ef,'ВОЖДОВАЦ',7.95,M+.27,10.26,.15,.16)}
    })
  })
}
