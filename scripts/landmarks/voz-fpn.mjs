// Fakultet političkih nauka, Jove Ilića 165: six storeys of window strips
// between brown concrete bands, with a deep entrance court and white panels.
import {sign} from './lettering.mjs'
import {level,plot,walls,pose,facing,unit,flight} from './voz-kit.mjs'
import {inset} from './brdo-kit.mjs'
export const site=[1230,4066]
const BAND=0xa5917c,PIER=0x8c7a67,PALE=0xd9d5cb,GLASS=0x4c5b66,FRAME=0xcfcdc6
export default function fpn(m){
  const {plan,low,high}=plot(site,396093123),F=high+.3,G=4.2,FL=3.5,H=F+G+5*FL+.8
  m.plan(0x5a5650,inset(plan,1),low-.8,F+G,0x8a8780);m.plan(BAND,plan,F+G-.5,H,0x8a8780);m.plan(0x9a978f,inset(plan,.5),H,H+.05,0x8a8780)
  m.at(5,0,10,-.285,()=>{m.box(BAND,0,H+1.3,0,13,2.7,16,'d');m.box(PALE,0,H+2.7,0,13.5,.2,16.5)})
  walls(m,plan,(w,i,nx)=>{
    const g=level(m,site),street=nx<-.8
    m.box(PALE,0,H-.1,.3,w+.9,.5,.8,'b')
    // Ground floor: white ribbed panels behind piers on the street, glass elsewhere.
    const n=Math.max(1,Math.round(w/4.6)),k=w/n
    for(let j=0;j<=n;j++)m.box(PIER,-w/2+j*k,(g+F+G)/2-.5,-.3,.7,F+G-g+1,.7,'t')
    for(let j=0;j<n;j++){const x=-w/2+(j+.5)*k
      if(street&&w>40&&j%5!==4||w<9){m.box(0xe9e8e3,x,(g+F+G)/2,-.75,k-.7,F+G-g,.2,'b');if(m.near)for(let y=g+.7;y<F+G-.4;y+=.62)m.box(0xb9b8b2,x,y,-.63,k-.7,.05,.04,'b')}
      else{m.reflect(()=>m.wall(GLASS,x,F+2,-.9,k-.8,3.4));if(m.near)for(const u of [-.25,.25])m.box(FRAME,x+u*k,F+2,-.86,.07,3.4,.06,'b');m.box(0xaaa498,x,(g+F+.3)/2-.3,-.8,k-.7,Math.max(.3,F-g+.6),.2,'b')}
    }
    if(w<2)return
    for(let f=0;f<5;f++){const y=F+G+f*FL
      m.box(BAND,0,y+.35,.16,w+.3,1.35,.36,'b');if(m.near)m.box(PALE,0,y+1.06,.22,w+.3,.09,.5,'b')
      m.reflect(()=>m.wall(GLASS,0,y+2.1,.04,w-.3,1.95));if(!m.near)continue
      const q=Math.max(1,Math.round(w/1.55)),c=w/q
      for(let j=0;j<=q;j++)m.box(j%3?FRAME:PIER,-w/2+j*c,y+2.1,.1,j%3?.09:.34,1.95,j%3?.08:.22,'bt')
      m.box(FRAME,0,y+2.55,.08,w-.3,.06,.06,'b')
      for(let j=0;j<q;j++){const r=m.random();if(r<.2)m.wall(0xe2dfd3,-w/2+(j+.5)*c,y+2.5,.06,c-.12,1.1);else if(r>.93)unit(m,-w/2+(j+.5)*c,y+.45,.34)}
    }
  })
  // The entrance court: canopy, doors, steps, name and three flagpoles.
  pose(m,site,1225.6,4069,facing(-.963,.27),()=>{
    const g=level(m,site,0,6),y=F+3.5
    m.box(PALE,0,y,2.6,14,.5,6);m.box(0xbfb9ad,0,F-.6,1.9,13.6,1.2,4.6,'d');flight(m,0,4.2,F,5.6+Math.max(0,(F-g)*1.1),g+.03,9,0xa5a196)
    for(const x of [-6.3,6.3])m.box(PIER,x,(F+y)/2,5,.5,y-F+.3,.5,'d')
    m.reflect(()=>m.wall(0x33414a,0,F+1.6,.3,12.6,3.1));if(m.near)for(let x=-6;x<=6;x+=1.5)m.box(FRAME,x,F+1.6,.34,.09,3.1,.08,'b');m.lit(()=>m.wall(0xf3e6c2,0,F+2.9,.35,12,.3))
    if(m.near)sign(m,0x29499b,'ФАКУЛТЕТ ПОЛИТИЧКИХ НАУКА',0,y-.15,5.63,.38,.17)
    for(const [x,c] of [[7.6,[0xb8332f,0x244a8c,0xeeeeea]],[9,[0x2450a8,0x2450a8,0x2450a8]],[10.4,[0xd9dadb,0x3a66b0,0xd9dadb]]]){const o=level(m,site,x,8);m.rod(0xc4c7c6,[x,o-.1,8],[x,o+9.5,8],.08,6,.05);for(let k=0;k<3;k++)for(const s of [1,-1]){const p=[[x+k*.28,o+9.2,8],[x+k*.28,o+7.4,8],[x+k*.28+.28,o+7.25,8.1],[x+k*.28+.28,o+9.05,8.1]];m.face(c[k],...(s>0?p:p.slice().reverse()))}}
  })
  // Clipped hedge along the pavement.
  {const a=[1201,4010],b=[1213.6,4055];for(let i=0;i<8;i++){const t=(i+.5)/8;pose(m,site,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,facing(-.963,.27),()=>{const g=level(m,site);m.finish('foliage',()=>m.box(0x3d5a30,0,g+.35,-.2,5.9,.95,.8,'d'))})}}
}
