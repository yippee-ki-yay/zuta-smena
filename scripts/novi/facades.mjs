// node --import tsx scripts/novi/facades.mjs [preview]
// Paints the facade sheets of Novi Beograd. A facade is a relief: every part
// is a rectangle with a distance from the wall plane, so loggias, parapets,
// railings and the bevelled "television" frames get the soft sky shadow and
// the normals that their real depth would give. All of it is original.
//
// public/textures/novi<n>.webp      four families each, 1254 px like the other sheets
// public/textures/novi-surfaces.webp  per sheet: normal XY + roughness, then a mask with
//                                     0 fixed colour, .5 takes the building tint, 1 window opening
import {families} from '../../src/novi/families.ts'
import {bake,brick,brown,casement,concrete,drip,H,hash,hex,joints,loggia,mix,mod,noise,outdoorUnit,PVC,railing,redBrick,times,W,wall,WOOD} from './relief.mjs'

const paint={
  // Blok 3, 38, 33, 1: continuous strips of windows between clad parapets.
  ribbon(s){
    wall(s,0x55524c,{},-.1)
    for(const f of [0,1]){
      const y=f*3
      for(let i=0;i<3;i++){
        const x=i*3,open=f&&i===2
        if(open)loggia(s,x+.12,y+.05,x+2.88,y+2.62,{deep:1.2,wall:0xa9b0ae,parapet:0})
        else for(let k=0;k<2;k++)casement(s,x+.1+k*1.42,y+1.06,x+1.48+k*1.42,y+2.56,{n:2,frame:hash(i+f*3,k,5)>.4?PVC:k?0xbfc6c9:WOOD,z:-.13,sill:0})
        s.put(x-.1,y+1,x+.1,y+2.62,.0,concrete(0xc6cacb,{rib:.1}),{mask:.5})
      }
      s.put(0,y-.4,W,y+1,.12,(x,Y)=>times(concrete(0xd5d8d8,{rib:.115,stain:.1,seed:2})(x,Y),1),{mask:.5,rough:.62})
      s.put(0,y+.97,W,y+1.03,.17,0xa9adac,{rough:.5})
      drip(s,0,W,y+.97,1.2,.11,f+4)
    }
    outdoorUnit(s,1.5,.62,.5);outdoorUnit(s,5.1,3.55,.5);outdoorUnit(s,8.2,.6,.5)
  },
  // Blok 11, 8, 9a: a concrete frame with brick parapets.
  brickgrid(s){
    s.put(0,0,W,H,-.05,brick(redBrick),{})
    for(const f of [0,1]){
      const y=f*3
      for(let i=0;i<3;i++)for(let k=0;k<2;k++){
        const x=i*3+.18+k*1.36
        casement(s,x,y+1.08,x+1.28,y+2.62,{n:2,frame:hash(i,k+f*2,12)>.35?PVC:WOOD,z:-.16,sill:0xb5b0a4})
      }
      s.put(0,y+2.68,W,y+3.02,.07,concrete(0xb4ada0,{stain:.25,seed:f}),{mask:.5})
      drip(s,0,W,y+1.02,.9,.16,f)
    }
    for(let i=0;i<=3;i++)s.put(i*3-.13,0,i*3+.13,H,.07,concrete(0xb7b0a3,{stain:.25,seed:6}),{mask:.5})
    outdoorUnit(s,2.4,.55);outdoorUnit(s,6.8,3.52);outdoorUnit(s,4.1,.58)
  },
  // Blok 4, 21, 2: piers of red brick between pale parapets.
  brickrib(s){
    wall(s,0xd2cdc0,{stain:.28})
    for(const f of [0,1]){
      const y=f*3
      for(let i=0;i<3;i++){
        const x=i*3
        if(!f&&i===1)loggia(s,x+.31,y+.05,x+2.69,y+2.62,{parapet:0,wall:0xb9b2a2})
        else casement(s,x+.36,y+1.05,x+2.64,y+2.6,{n:3,frame:hash(i,f,3)>.4?PVC:WOOD,sill:0xbcb7aa})
      }
      s.put(0,y,W,y+.98,.0,concrete(0xd2cdc0,{stain:.24}),{mask:.5})
      s.put(0,y+2.65,W,y+2.98,.05,concrete(0xc9c4b7,{stain:.3,seed:3}),{mask:.5})
      drip(s,0,W,y+.98,.95,.27,f+7)
    }
    for(let i=0;i<=3;i++){
      s.put(i*3-.31,0,i*3+.31,H,.2,brick(redBrick,4),{})
      for(const y of [2.72,5.72])s.put(i*3-.31,y,i*3+.31,y+.17,.21,concrete(0xd4cfc2),{mask:.5})
    }
    outdoorUnit(s,2.1,.5);outdoorUnit(s,8,3.5)
  },
  // Blok 61 to 64: ribbed concrete and tall windows behind steel rails.
  ribs61(s){
    s.put(0,0,W,H,0,concrete(0xa9a69b,{rib:.16,stain:.34}),{mask:.5})
    for(const f of [0,1]){
      const y=f*3
      const tall=(x,w,rail)=>{casement(s,x,y+.34,x+w,y+2.62,{n:2,transom:.5,frame:PVC,z:-.2,sill:0});railing(s,x,y+.38,x+w,y+1.28,.04,rail)}
      tall(.75,1.5,f?0xb9973f:0xd9d9d2)
      if(f)loggia(s,3.4,y+.12,5.6,y+2.7,{rail:0xa88c44,parapet:1.05,wall:0x8d897e,deep:1.4})
      else loggia(s,3.4,y+.12,5.6,y+2.7,{panel:concrete(0xc6c3b8,{rib:.14}),glazed:true,parapet:1.05})
      casement(s,6.9,y+.98,8.3,y+2.45,{n:2,frame:f?PVC:0x9fb0ad,z:-.18})
      s.put(6.6,y+2.6,8.6,y+2.95,.02,concrete(0x9a978c,{stain:.4}),{mask:.5})
      drip(s,6.7,8.5,y+.95,.9,.42,f+2)
      s.put(0,y+2.93,W,y+2.99,.03,0x86837a)
    }
    for(let i=0;i<=3;i++)s.put(i*3-.25,0,i*3+.25,H,.2,concrete(0xb3b0a4,{rib:.125,stain:.36,seed:7}),{mask:.5})
    outdoorUnit(s,2.5,2.35,.42);outdoorUnit(s,6.45,4.1,.42);outdoorUnit(s,8.62,.62,.42)
  },
  // Blok 23: raw concrete with timber shutters and deep beams.
  raw23(s){
    wall(s,0x9a8f7f,{stain:.36})
    const timber=(x0,y0,x1,y1)=>s.put(x0,y0,x1,y1,-.12,(x,y)=>times(hex(0x6e4127),(.72+.42*(mod(y/.075,1)>.22))*(.86+.3*noise(x,y,30,9,2))),{rough:.7})
    for(const f of [0,1]){
      const y=f*3
      for(let i=0;i<3;i++){
        const x=i*3+.18,left=(i+f)%2
        const a=left?x+1.02:x,b=left?x:x+1.72
        casement(s,a,y+.55,a+1.62,y+2.55,{n:2,frame:hash(i,f,2)>.35?PVC:WOOD,z:-.17,transom:.45,sill:0})
        if(i===1&&f)s.put(b,y+.55,b+.92,y+2.55,-.05,concrete(0xc9c1b0,{stain:.2}),{mask:.5});else timber(b,y+.55,b+.92,y+2.55)
        s.put(x-.28,y+.42,x-.02,y+2.6,.06,concrete(0x968b7b,{stain:.35,seed:4}),{mask:.5})
      }
      s.put(0,y-.42,W,y+.42,.12,concrete(0xa2978700>>8,{stain:.42,seed:8}),{mask:.5})
      s.put(0,y-.03,W,y+.0,.09,0x5d564c)
      drip(s,0,W,y+.42,.84,.3,f+11)
      for(const x of [1.5+f*3,7.6-f*1.2])s.put(x-.12,y-.4,x+.12,y+.75,.32,concrete(0x8e8474,{stain:.3}),{mask:.5})
    }
    outdoorUnit(s,5.6,.8,.35)
  },
  // Blok 28: pebbledash and the bevelled frames that named the Televizorke.
  tv28(s){
    s.put(0,0,W,H,0,concrete(0x9b9079,{speck:.62,stain:.2}),{mask:.5,rough:.95})
    joints(s,[0,4.5],[2.92,5.92],0x6e685a)
    const set=(cx,cy,seed)=>{
      const w=.5,h=.6,l=cx-w-.17,r=cx+w+.17,b=cy-h-.17,t=cy+h+.17
      const f=concrete(0xb3b1a9,{stain:.3,seed})
      const edge=(x,y)=>Math.min(x-l,r-x,y-b,t-y)
      const corner=(x,y)=>Math.min(x-l,r-x)+Math.min(y-b,t-y)<.17
      s.put(l,b,r,t,(x,y)=>.34-Math.max(0,edge(x,y)-.05)*1.9,(x,y)=>times(f(x,y),y>cy+h?.72:y<cy-h?1.13:.95),{cut:(x,y)=>corner(x,y),rough:.8})
      casement(s,cx-w+.03,cy-h+.03,cx+w-.03,cy+h-.03,{n:2,z:-.12,frame:hash(seed,4)>.3?PVC:0xb9b5a8,sill:0})
    }
    for(const f of [0,1])for(let i=0;i<3;i++)for(let k=0;k<2;k++){
      if((i*2+k+f*3)%7===5)continue
      set(i*3+.78+k*1.44,f*3+1.68,i*2+k+f*6)
    }
    outdoorUnit(s,2.24,.5);outdoorUnit(s,6.7,3.5);outdoorUnit(s,3.76,3.52)
    for(let f=0;f<2;f++)drip(s,0,W,f*3+.8,.8,.18,f)
  },
  // Blok 44, 29, 70: storey-high white panels with sealed joints.
  panel(s){
    wall(s,0xdddcd6,{stain:.15})
    joints(s,[0,3,6],[0,3],0x8c8a83)
    for(const f of [0,1]){
      const y=f*3
      casement(s,.8,y+.98,2.2,y+2.4,{n:2})
      if(f)loggia(s,3.2,y+.1,5.8,y+2.72,{panel:concrete(0xd0cfc8,{stain:.26}),parapet:1.0,wall:0xb8b1a2});else loggia(s,3.2,y+.1,5.8,y+2.72,{panel:concrete(0xcfcec7,{stain:.3}),parapet:1.0,glazed:true})
      if(f)casement(s,6.95,y+.98,8.05,y+2.4,{n:2,frame:WOOD});else casement(s,6.7,y+.98,8.3,y+2.4,{n:2})
      drip(s,.7,2.3,y+.92,.85,.2,f);drip(s,6.7,8.3,y+.92,.85,.22,f+3)
    }
    // A striped awning pulled over one of the loggias.
    s.put(3.2,5.05,5.8,5.72,(x,y,u,v)=>.6*(1-v),(x)=>mod(x/.32,1)>.5?hex(0xc4633a):hex(0xd9cdb6),{rough:.9})
    outdoorUnit(s,2.6,1.25);outdoorUnit(s,6.45,4.6)
  },
  // Blok 45, 70: long stained parapets in front of continuous loggias.
  band45(s){
    wall(s,0x7a776f,{},-.35)
    for(const f of [0,1]){
      const y=f*3
      for(let i=0;i<3;i++){
        const x=i*3
        if((i+f)%3===0)loggia(s,x+.1,y+.05,x+2.9,y+2.72,{parapet:0,wall:0x9d978b,deep:1.3})
        else if((i+f)%3===1)casement(s,x+.12,y+1.08,x+2.88,y+2.56,{n:4,z:-.28,frame:PVC,sill:0})
        else{
          s.put(x+.1,y+1,x+1.35,y+2.7,-.05,concrete(0xcbc9c1,{stain:.24}),{mask:.5})
          casement(s,x+1.42,y+1.08,x+2.88,y+2.56,{n:2,z:-.28,frame:WOOD,sill:0})
        }
        s.put(x-.09,y+1,x+.09,y+2.72,.02,concrete(0xb5b2a8,{stain:.3}),{mask:.5})
      }
      s.put(0,y-.3,W,y+1.03,.2,concrete(0xd0cec6,{stain:.28,seed:f+3}),{mask:.5})
      for(let x=1.5;x<W;x+=3)s.put(x-.012,y-.3,x+.012,y+1.03,.17,0x807d75)
      drip(s,0,W,y+1.03,1.33,.25,f+21)
    }
    outdoorUnit(s,5.2,.5,.5);outdoorUnit(s,7.6,3.45,.5)
  },
  // Blind end walls: brick with a white line at each floor slab.
  brickend(s){
    s.put(0,0,W,H,0,brick(redBrick,9),{})
    for(const y of [0,3])s.put(0,y-.13,W,y+.13,.05,concrete(0xdedad0,{stain:.25}),{mask:.5})
    for(const y of [2.87,5.87])drip(s,0,W,y,1.1,.14,5)
  },
  panelend(s){
    wall(s,0xcfccc2,{stain:.12,seed:12})
    joints(s,[0,3,6],[0,3],0x7f7c73)
    for(const y of [2.98,5.98])drip(s,0,W,y,1.2,.1,9)
  },
  // A Blok, Belvil, Blok 19a, West 65: render, brown brick and tall windows.
  modern(s){
    wall(s,0xf0eee8,{stain:.04})
    s.put(3,0,6,H,.0,brick(brown,3),{})
    const dark=0x3f4447
    for(const f of [0,1]){
      const y=f*3,o=f*.36
      casement(s,.38+o,y+.5,1.18+o,y+2.62,{n:1,frame:dark,sill:0});casement(s,1.75+o*.4,y+.5,2.55+o*.4,y+2.62,{n:1,frame:dark,sill:0})
      loggia(s,3.35,y+.08,5.65,y+2.7,{rail:0x51585b,parapet:1.02,wall:0xd9d5cb,deep:1.35})
      s.put(3.36,y+.12,5.64,y+1,.0,(x,Y,u,v,k)=>mix([s.rgb[3*k],s.rgb[3*k+1],s.rgb[3*k+2]],[.55,.64,.66],.34),{rough:.2})
      casement(s,6.42+o*.5,y+.5,7.22+o*.5,y+2.62,{n:1,frame:dark,sill:0})
      if(f)s.put(7.95,y+.5,8.35,y+2.62,.015,0x8d2a30,{});casement(s,8.35-(f?0:.25),y+.5,8.85-(f?0:.05),y+2.62,{n:1,frame:dark,sill:0})
      s.put(0,y-.03,W,y+.0,-.02,0xc4c0b6)
    }
  },
  // Blok 7, 9, 34: rendered houses of the fifties with painted loggias.
  loggia50(s){
    wall(s,0xd3c8b1,{stain:.22})
    for(const f of [0,1]){
      const y=f*3
      for(let k=1;k<4;k++)for(const [a,b] of [[0,3.1],[5.9,9]])s.put(a,y+k*.75-.008,b,y+k*.75+.008,-.012,0xb1a690,{mask:.5})
      casement(s,.8,y+1,2.2,y+2.5,{n:2,frame:f?PVC:0xd8d2c2,transom:.42})
      loggia(s,3.2,y+.12,5.8,y+2.75,{wall:f?0xd28a35:0x4e7f77,rail:f?0xc9c4b4:0x8b9a93,parapet:.95,deep:1.2,z:-.02})
      s.put(3.05,y-.06,5.95,y+.13,.06,concrete(0xc6bca7),{mask:.5})
      if(f){
        // The stair light, a lattice of small concrete openings.
        for(let r=0;r<7;r++)for(let c=0;c<5;c++)s.put(6.75+c*.31,y+.45+r*.3,6.98+c*.31,y+.67+r*.3,-.16,[.17,.2,.2],{rough:.3})
      }else casement(s,6.8,y+1,8.2,y+2.5,{n:2,frame:WOOD,transom:.42})
      drip(s,.7,2.3,y+.94,.8,.24,f)
    }
    for(const x of [3.1,5.9])s.put(x-.1,0,x+.1,H,.08,concrete(0xcfc5af),{mask:.5})
    outdoorUnit(s,2.55,4.1)
  }
}
await bake(families.map(f=>paint[f.name]),'novi','novi-surfaces.webp')
