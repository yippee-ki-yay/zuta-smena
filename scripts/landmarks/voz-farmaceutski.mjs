// Farmaceutski fakultet, Vojvode Stepe 450: low white blocks with dark glazing
// that step down the slope, slim stair towers and a ribbed windowless hall.
import {pi} from './kit.mjs'
import {sign} from './lettering.mjs'
import {level,unit,quad} from './voz-kit.mjs'
export const site=[2722,6962]
const WHITE=0xe6e5df,SHADE=0xcfcec7,GLASS=0x39444b,FRAME=0x565f63,ROOF=0x8f908b
export default function farmaceutski(m){
  m.at(0,0,0,-.5035,()=>{
    const E=level(m,site,10,0)+.25,floor=(u0,u1,v0,v1)=>Math.min(...[u0,(u0+u1)/2,u1].flatMap(u=>[v0,(v0+v1)/2,v1].map(v=>level(m,site,u,v))))
    // A block with strips of dark glass on the sides listed: n e s w.
    const block=(u0,u1,v0,v1,top,sides='',o={})=>{
      const b=floor(u0,u1,v0,v1),w=u1-u0,d=v1-v0,x=(u0+u1)/2,z=(v0+v1)/2,H=E+top
      m.box(o.col??WHITE,x,(b+H)/2-.5,z,w,H-b+1,d,'d');m.box(ROOF,x,H+.02,z,w-.6,.05,d-.6);if(m.near||w>12)for(const s of [-1,1]){m.box(WHITE,x,H+.2,z+s*(d/2-.15),w,.45,.3);m.box(WHITE,x+s*(w/2-.15),H+.2,z,.3,.45,d-.5)}
      for(const [c,px,pz,yaw,len] of [['s',x,v1,0,w],['n',x,v0,pi,w],['e',u1,z,-pi/2,d],['w',u0,z,pi/2,d]])if(sides.includes(c))m.at(px,0,pz,yaw,()=>{
        const g=level(m,site,0,1),fl=o.fl??3.5,L=len-(o.margin??1.8)
        if(o.ribs&&m.near)for(let t=-len/2+.5;t<len/2;t+=1)m.box(SHADE,t,(g+H)/2,.06,.14,H-g,.1,'bt')
        if(L<1.5)return
        for(let y=H-.9;y-2.3>g;y-=fl){
          const h=o.glass??2.55;m.reflect(()=>m.wall(GLASS,0,y-h/2,.05,L,h));if(!m.near)continue
          const n=Math.max(1,Math.round(L/1.7));for(let j=0;j<=n;j++)m.box(FRAME,-L/2+j*L/n,y-h/2,.08,.07,h,.07,'bt');m.box(FRAME,0,y-h*.42,.08,L,.06,.06,'b');m.box(SHADE,0,y-h-.1,.1,L+.3,.12,.25,'b')
          for(let j=0;j<n;j++){const r=m.random();if(r<.16)m.wall(0xcfcabb,-L/2+(j+.5)*L/n,y-.75,.065,L/n-.1,1.3);else if(r>.965)unit(m,-L/2+(j+.5)*L/n,y-h-.5,.05)}
        }
      })
    }
    const stair=(u0,u1,v0,v1,top,sides)=>{block(u0,u1,v0,v1,top,sides,{margin:Math.min(u1-u0,v1-v0)*.55,glass:1.5,fl:3.5});m.box(ROOF,(u0+u1)/2,E+top+.9,(v0+v1)/2,1.6,.9,1.6)}
    // West wing by the trees, tallest where the ground falls away.
    block(-29.7,10.1,-49.4,-26,3.9,'new');block(-29.7,10.1,-26,-7,7.4,'ew');block(-26,6,-34,-18,10.6,'nesw')
    stair(-32.2,-28,-48.9,-40.2,8.6,'nw');stair(-29,-19.5,-52.3,-47.9,7.4,'n');stair(2,9.7,-51.7,-47.5,7.4,'n');stair(9.7,14.5,-48.9,-40.3,8.6,'ne')
    // Lowest wing, and the block that joins it on.
    block(-75.2,-52,-26.3,14,1.4,'nsw');block(-52,-36.9,-26.3,14.6,4.9,'nes');block(-70,-48,-16,6,8.4,'nesw');block(-36.9,-29.7,-20.3,-7,4.9,'ns')
    stair(-78.2,-73.9,-26.8,-19,5.4,'nw');stair(-74.9,-66.1,-29.4,-26.2,5.4,'n');stair(-77.9,-73.7,6,13,5.4,'sw');stair(-74.9,-67.7,13,16.4,5.4,'s')
    // Lecture rooms, library and laboratories to the south.
    block(-11.8,-1.3,-7,13,4.2,'ew');block(-19.5,21.6,12.3,29.3,4.2,'nsw');block(21.6,54,9.7,39.5,4.2,'e');block(54,62,16.7,25.1,6.2,'e')
    block(10.1,64.5,38.5,62.5,7.4,'nesw');block(26,52,44,58,10.6,'nesw');block(17.3,45.5,62.5,76,4.2,'esw');stair(34.1,37.2,72,76.1,7.8,'s');stair(17.3,24,76,78.4,6,'s')
    // The great hall: white ribs and no windows.
    block(30,50.6,-7.3,9.6,10.4,'nesw',{ribs:1,fl:99,glass:.01,margin:99});block(22.1,30,-2.9,9.7,4.2,'n')
    // Entrance: a canopy with the name on two piers, brick at either side.
    m.at(10.5,0,12.3,pi,()=>{
      const y=E+3.5;m.box(0x7b5040,-9.6,E+1.5,.05,2.4,3.4,.2,'b');m.box(0x7b5040,9.3,E+1.5,.05,2.6,3.4,.2,'b')
      m.box(WHITE,0,y+.35,2.6,12.6,1.05,5.6);for(const s of [-1,1])m.box(WHITE,s*5.8,(E+y)/2-.4,4.9,.7,y-E+1,.8,'d')
      m.reflect(()=>m.wall(0x2c373d,0,E+1.55,.08,12.4,3.1));if(m.near)for(let x=-6;x<=6;x+=1.5)m.box(0x8b6a4b,x,E+1.55,.12,.1,3.1,.1,'b');m.lit(()=>m.wall(0xf3e6c2,0,E+2.85,.13,11.6,.3))
      if(m.near)sign(m,0x2f3436,'ФАРМАЦЕУТСКИ ФАКУЛТЕТ',0,y+.14,5.43,.48,.19)
      m.box(0xb4aea0,0,E-.35,3.4,13.4,.72,7,'d')
    })
    // Paved walk from the car park, with yellow rails and clipped hedges.
    const U=17,n=m.near?10:4,at=(u,v)=>[u,level(m,site,u,v)+.06,v]
    for(let i=0;i<n;i++){const a=-46+40*i/n,b=-46+40*(i+1)/n;quad(m,0xa79c88,at(U-.5,a),at(U+6,a),at(U+6,b),at(U-.5,b),[0,1,0]);m.finish('foliage',()=>{for(const u of [U+7.1])m.box(0x3c5831,u,at(u,(a+b)/2)[1]+.45,(a+b)/2,1.2,1.1,b-a,'d')})}
    if(m.near)for(const v of [-40,-28,-16])for(const u of [U-.8,U+6.2]){const y=at(u,v)[1];for(const z of [-1,1])m.rod(0xd9a92c,[u,y-.1,v+z],[u,y+1.1,v+z],.04,5);for(const h of [.5,1.1])m.rod(0xd9a92c,[u,y+h,v-1],[u,y+h,v+1],.035,5)}
  })
}
