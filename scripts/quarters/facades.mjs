// node --import tsx scripts/quarters/facades.mjs
// Paints the facade sheets of the old city with the relief painter of Novi
// Beograd. Each cell shows three bays and two storeys at the bay width and
// storey height of its family, so parts are given in real metres. Walls which
// take the tint of a building are painted nearly white. All of it is original.
//
// public/textures/quarter<n>.webp      four cells each, in the order of `cells`
// public/textures/quarter-surfaces.webp  relief and mask, as in novi-surfaces.webp
import {cells} from '../../src/quarters/families.ts'
import {bake,brick,casement,concrete,drip,extent,H,hash,hex,joints,loggia,mix,mod,noise,outdoorUnit,PVC,railing,smooth,times,W,wall,WOOD} from '../novi/relief.mjs'

const TINT={mask:.5}
const old=[WOOD,0x54382a,0x7b5a41],render=0xece9e2
// The shader draws lots for the row of each bay and lays its own weather over
// the whole front, so plain render carries almost none: it would end at the bay.
const plaster={stain:.03,cloud:.03}
// For the same reason an outdoor unit has to fit inside one bay.
// White PVC beside old timber, about half and half.
const frame=(a,b)=>hash(a,b,91)>.5?PVC:old[Math.floor(hash(a,b,92)*3)]
/** The box of the roller above a window, a second skin added in the nineties. */
const box=(s,x0,x1,y,col=0xdcdcd6)=>s.put(x0-.03,y-.02,x1+.03,y+.17,.08,(x,Y,u,v)=>times(hex(col),.86+.16*v),{rough:.5})
const surround=(s,x0,y0,x1,y1,w,z,col,opt=TINT)=>{
  const c=concrete(col,{stain:.16,seed:5})
  s.put(x0-w,y0-w,x1+w,y0,z,c,opt);s.put(x0-w,y1,x1+w,y1+w,z,c,opt)
  s.put(x0-w,y0,x0,y1,z,c,opt);s.put(x1,y0,x1+w,y1,z,c,opt)
}
// Folding shutters with fixed slats, open against the wall.
const louvre=(s,x0,y0,x1,y1,col,z=.05)=>{
  s.put(x0,y0,x1,y1,z,(x,y,u,v)=>times(hex(col),(u<.09||u>.91||v<.03||v>.97||Math.abs(v-.5)<.018?1:.62+.5*mod(y/.055,1))),{rough:.6})
}
const panels=(s,x0,y0,x1,y1,w,h,tone,z=0,opt=TINT,gap=.007)=>{
  s.put(x0,y0,x1,y1,z,(x,y)=>{
    const i=Math.floor(x/w),j=Math.floor(y/h),a=mod(x,w),b=mod(y,h)
    const n=hash(mod(i,Math.round(W/w)),mod(j,Math.round(H/h)),7)
    const edge=Math.min(a,w-a)<gap||Math.min(b,h-b)<gap?.72:1
    return times(tone(x,y),edge*(.93+.12*n))
  },opt)
}
const paint={
  // Brankova 14: smooth taupe render, each opening in a deep cream frame.
  framed(s,a,h){
    wall(s,render,plaster)
    for(const f of [0,1])for(let i=0;i<3;i++){
      const x=i*a+a/2,y=f*h,w=1.06
      surround(s,x-w,y+.95,x+w,y+2.42,.15,.12,0xe6dac0,{rough:.8})
      casement(s,x-w,y+.95,x+w,y+2.42,{n:3,frame:(i+f)%3?old[i]:PVC,z:-.16,sill:0})
      drip(s,x-w-.15,x+w+.15,y+.8,.9,.3,f*3+i)
    }
    outdoorUnit(s,a+.6,.42);outdoorUnit(s,2*a+.65,h+.4)
  },
  // Thin lines at sill and head run over the whole front.
  banded(s,a,h){
    wall(s,render,plaster)
    for(const f of [0,1]){
      const y=f*h
      s.put(0,y+.95,W,y+2.42,-.03,concrete(0xd6d1c8,{...plaster,seed:2}),TINT)
      for(let i=0;i<3;i++){
        const x=i*a+a/2,w=i===1?.75:1.14
        casement(s,x-w,y+.95,x+w,y+2.42,{n:i===1?2:3,frame:frame(i,f),z:-.17,sill:0})
        if((i+f)%3===2)box(s,x-w,x+w,y+2.25)
      }
      for(const t of [.86,2.42])s.put(0,y+t,W,y+t+.12,.1,concrete(0xf1eee6,{stain:.2,seed:8}),TINT)
      drip(s,0,W,y+.86,1.05,.25,f+31)
    }
    outdoorUnit(s,a+.6,.4);outdoorUnit(s,2.86*a,h+.42)
  },
  // Bulevar despota Stefana: flat dirty render of the twenties, French rails.
  plain(s,a,h){
    wall(s,render,plaster)
    for(const f of [0,1])for(let i=0;i<3;i++){
      const x=i*a+a/2,y=f*h,w=.62
      surround(s,x-w,y+.86,x+w,y+2.8,.09,.035,0xdeddd6)
      casement(s,x-w,y+.86,x+w,y+2.8,{n:2,transom:.55,frame:hash(i,f,44)>.4?0xdedbd0:old[(i+f)%3],z:-.2,sill:0xc6c0b4})
      if((i+f)%3===1){railing(s,x-w-.05,y+.84,x+w+.05,y+1.62,.16,0x2f3230,.1);s.put(x-w-.1,y+.74,x+w+.1,y+.84,.2,0xbdb6a8)}
      if((i*2+f)%4===3)box(s,x-w,x+w,y+2.62)
      drip(s,x-w-.12,x+w+.12,y+.76,1.15,.42,f*3+i+50)
    }
    for(const y of [0,h])s.put(0,y-.06,W,y+.07,.06,concrete(0xe2dfd8,{stain:.3}),TINT)
    outdoorUnit(s,a+.6,.42)
  },
  // The common infill of the sixties and seventies with a stack of loggias.
  infill(s,a,h){
    wall(s,render,plaster)
    for(const f of [0,1]){
      const y=f*h
      casement(s,.6,y+.95,a-.6,y+2.34,{n:3,frame:f?PVC:old[0],z:-.14})
      if(f)box(s,.6,a-.6,y+2.2)
      loggia(s,a+.2,y+.12,2*a-.2,y+h-.24,{wall:f?0x6e3128:0xb9b2a2,parapet:.98,deep:1.2,glazed:!f,panel:concrete(0xe2ded5,{stain:.36,seed:f+3})})
      s.put(a+.2,y+1.08,2*a-.2,y+1.13,.06,0x6d6f6c,{rough:.5})
      casement(s,2*a+.42,y+.95,2*a+1.82,y+2.34,{n:2,frame:f?old[1]:PVC,z:-.14})
      casement(s,2*a+2.3,y+1.55,2*a+2.86,y+2.3,{n:1,frame:PVC,z:-.12})
      drip(s,.5,a-.5,y+.9,.8,.28,f);drip(s,a+.2,2*a-.2,y+.1,.5,.3,f+5)
      s.put(0,y-.012,W,y+.012,-.02,0xa9a69e)
    }
    outdoorUnit(s,2*a+2.55,1.1);outdoorUnit(s,.5,h+.42)
  },
  // Brick slab with raw concrete floor edges. White brick by itself, the red
  // one comes from the tint, dark joints and all.
  slab(s,a,h){
    s.put(0,0,W,H,0,brick([0xf0ede8,0xe4e0da,0xf7f4ef,0xdcd7cf],3,[.5,.48,.45]),TINT)
    for(const f of [0,1]){
      const y=f*h
      for(const i of [0,1,2]){
        const x=i*a+a/2,door=i===1,w=door?.95:.7
        casement(s,x-w,y+(door?.16:.95),x+w,y+2.36,{n:door?3:2,frame:PVC,z:-.15,sill:door?0:0xbdb9b0})
        if(!door)for(const q of [x-w-.4,x+w+.04])louvre(s,q,y+.95,q+.36,y+2.36,0xe8e7e1)
      }
      s.put(0,y-.17,W,y+.13,.05,concrete(0xaaa59b,{stain:.45,seed:f+1}),{})
      drip(s,0,W,y-.17+h,.9,.16,f+4)
    }
    outdoorUnit(s,a-.55,.52);outdoorUnit(s,2*a+.5,h+.5)
  },
  // Dunavski kej: pale yellow brick, brown strips and brown recessed balconies.
  terrace(s,a,h){
    s.put(0,0,W,H,0,brick([0xcdbb92,0xd5c49c,0xc4b187,0xd9caa6],5,[.55,.5,.42]),{})
    const brown=concrete(0x4a3228,{stain:.2})
    for(const f of [0,1]){
      const y=f*h
      for(const i of [0,2]){
        const x=i*a+a/2,w=.86
        s.put(x-w-.18,y+.72,x+w+.18,y+.96,.07,brown);s.put(x-w-.18,y+2.3,x+w+.18,y+2.54,.07,brown)
        casement(s,x-w,y+.96,x+w,y+2.3,{n:2,frame:hash(i,f,3)>.3?0x5a3b2a:PVC,z:-.13,sill:0})
      }
      s.put(a+.08,y,2*a-.08,y+h,-.02,concrete(0x573a2e,{stain:.18}))
      loggia(s,a+.2,y+.1,2*a-.2,y+h-.2,{wall:0x4d342a,parapet:.98,deep:1.3,panel:concrete(0x5b3e31,{stain:.2}),glazed:f===1})
    }
    s.tone(a,0,2*a,H,()=>.95)
    outdoorUnit(s,.55,h+.38)
  },
  // Private block of the nineties: pastel field, cream parapets, scored lines.
  investor(s,a,h){
    wall(s,render,plaster)
    for(const f of [0,1]){
      const y=f*h
      for(const [i,w] of [[0,.62],[2,.62]]){
        const x=i*a+a/2
        casement(s,x-w,y+.92,x+w,y+2.18,{n:2,frame:PVC,z:-.1,sill:0xe6e4dc})
        box(s,x-w,x+w,y+2.18,0xeceae4)
      }
      casement(s,a+.42,y+.1,a+1.3,y+2.25,{n:1,frame:PVC,z:-.12,sill:0});casement(s,a+1.38,y+.92,2*a-.4,y+2.25,{n:1,frame:PVC,z:-.12,sill:0})
      s.put(0,y-.02,W,y+.025,.0,0xf6f5f0)
      for(const x of [a*.0,a,2*a])s.put(x-.02,y,x+.02,y+h,.0,0xf2f0ea)
    }
    outdoorUnit(s,a-.5,.55);outdoorUnit(s,2*a+.55,h+.55)
  },
  // Beige limestone panels and pairs of upright windows with rollers.
  stone(s,a,h){
    const lime=concrete(0xefe9dd,{stain:.12})
    panels(s,0,0,W,H,W/16,H/20,lime)
    for(const f of [0,1])for(let i=0;i<3;i++)for(const k of [0,1]){
      const l=i*a+a/2*k,x=l+a/4,w=.48,y=f*h
      casement(s,x-w,y+.84,x+w,y+2.4,{n:1,frame:PVC,z:-.17,sill:0xd9d3c6});box(s,x-w,x+w,y+2.26,0xd8d2c4)
    }
    for(const y of [0,h]){s.put(0,y-.05,W,y+.05,.05,concrete(0xf6f1e6,{stain:.1}),TINT);drip(s,0,W,y+.84,.7,.12,3)}
  },
  // The new blocks by the Temple: veined travertine between smooth white bands.
  travertine(s,a,h){
    const vein=(x,y)=>{const q=noise(x,y*3.2,5,9,1)*.6+noise(x,y,40,120,2)*.4;return times([.8,.74,.66],.8+.34*q)}
    panels(s,0,0,W,H,W/8,h/3,vein,0,{rough:.55})
    for(const f of [0,1]){
      const y=f*h
      loggia(s,a+.02,y+.36,2*a-.02,y+h-.34,{wall:0xcfc6b8,parapet:0,deep:1.5})
      s.put(a+.02,y+.36,2*a-.02,y+1.3,.02,(x,Y,u,v,k)=>mix([s.rgb[3*k],s.rgb[3*k+1],s.rgb[3*k+2]],[.62,.71,.72],v>.97?.9:.36),{rough:.14})
      for(const [x,w] of [[a*.5,1.02],[a*2.27,.56],[a*2.73,.56]])casement(s,x-w,y+.38,x+w,y+2.92,{n:w>1?2:1,frame:0x34393a,z:-.2,sill:0})
      s.put(0,y-.35,W,y+.35,.1,concrete(0xf3f0e9,{stain:.06}),{rough:.7})
    }
  },
  // White stone grid with French windows and glass rails.
  grid(s,a,h){
    s.put(0,0,W,H,-.2,0x33393a)
    const pale=concrete(0xf4f1ea,{stain:.07,seed:2})
    for(const f of [0,1]){
      const y=f*h
      for(let i=0;i<3;i++){
        casement(s,i*a+.24,y+.24,i*a+a-.24,y+h-.24,{n:2,frame:0x3b4040,z:-.3,sill:0})
        s.put(i*a+.24,y+.24,i*a+a-.24,y+1.2,-.05,(x,Y,u,v,k)=>mix([s.rgb[3*k],s.rgb[3*k+1],s.rgb[3*k+2]],[.6,.68,.69],v>.97?.95:.3),{rough:.14})
      }
      panels(s,0,y-.24,W,y+.24,W/9,.48,pale,.1)
    }
    for(let i=0;i<=3;i++)s.put(i*a-.23,0,i*a+.23,H,.1,(x,y)=>times(pale(x,y),mod(y,h/3)<.01?.75:1),TINT)
  },
  // Vojvode Stepe 95: insulation render and dark windows which jump sideways.
  white(s,a,h){
    wall(s,0xf6f5f1,plaster)
    const dark=0x42464a
    for(const f of [0,1])for(let i=0;i<3;i++){
      const y=f*h,x=i*a+(i===2?.42:.35+f*.55),low=i===2,w=low?1.35:.88
      casement(s,x,y+(low?.34:.3),x+w,y+2.5,{n:low?2:1,frame:dark,z:-.14,sill:0})
      s.put(x,y+1.72+.3*hash(i,f,8),x+w,y+2.5,-.1,(u,v)=>times(hex(0x585d61),.9+.16*mod(v/.05,1)),{rough:.5})
      railing(s,x-.02,y+.32,x+w+.02,y+1.25,.05,0x33383b,.11)
    }
    // The outdoor unit sits in a small louvred box of its own.
    s.put(.12,h+.4,.78,h+1.02,.03,(x,y)=>times(hex(0x6a6e71),.7+.45*mod(y/.07,1)),{rough:.5})
  },
  // One-storey street house: tall double casements in a moulded band.
  cottage(s,a,h){
    wall(s,0xe9e4d9,plaster)
    for(const f of [0,1])for(let i=0;i<3;i++){
      const x=i*a+a/2,y=f*h,w=.53
      surround(s,x-w,y+.95,x+w,y+2.68,.14,.05,0xefeadf,{rough:.85})
      s.put(x-w-.22,y+2.82,x+w+.22,y+2.92,.14,concrete(0xe6e0d2,{stain:.2}),{})
      casement(s,x-w,y+.95,x+w,y+2.68,{n:2,transom:.5,frame:[0xd9d6ca,old[0],PVC,old[1],0x9fae9f,0xd9d6ca][i+f*3],z:-.16,sill:0xc9c2b4})
      drip(s,x-w-.2,x+w+.2,y+.86,.8,.34,f*3+i+70)
    }
    outdoorUnit(s,2*a+.5,h+.48)
  },
  // Garden villa: cream walls, dark green shutters.
  villa(s,a,h){
    wall(s,0xf1ede3,plaster)
    for(const f of [0,1])for(let i=0;i<3;i++){
      const x=i*a+a/2,y=f*h,w=.62
      surround(s,x-w,y+.9,x+w,y+2.42,.07,.03,0xf6f2e8,{rough:.8})
      casement(s,x-w,y+.9,x+w,y+2.42,{n:2,transom:.4,frame:0xe8e6dd,z:-.16,sill:0xd6d0c2})
      for(const q of [x-w-.68,x+w+.06])louvre(s,q,y+.9,q+.62,y+2.42,0x24433d)
      drip(s,x-w,x+w,y+.86,.6,.16,f*3+i+80)
    }
  },
  // Family house put up by its owner. Lower row: clay block never rendered,
  // with grey concrete belts. Upper row: the finished house.
  house(s,a,h){
    const clay=[0xb8694a,0xc07352,0xad5f43,0xc67c58]
    s.put(0,0,W,h,0,(x,y)=>{
      const bw=W/Math.round(W/.25),bh=h/Math.round(h/.2),j=Math.floor(y/bh),u=mod(x/bw+(j%2)/2,1),v=mod(y/bh,1)
      if(u<.05||v<.07)return [.55,.52,.47]
      const n=hash(mod(Math.floor(x/bw+(j%2)/2),Math.round(W/bw)),j,3)
      return times(hex(clay[Math.floor(n*4)]),(.86+.12*Math.sin(u*44))*(.92+.14*noise(x,y,20,12,4)))
    })
    s.put(0,h-.3,W,h,.02,concrete(0x9a958e,{stain:.35}),{})
    for(let i=0;i<=3;i++)s.put(i*a-.12,0,i*a+.12,h,.02,concrete(0x9a958e,{stain:.3,seed:2}),{})
    s.put(0,h,W,H,0,concrete(render,plaster),TINT)
    for(const f of [0,1])for(let i=0;i<3;i++){
      const x=i*a+a/2,y=f*h,w=i===1?.85:.66
      casement(s,x-w,y+.92,x+w,y+2.2,{n:2,frame:f?frame(i,7):PVC,z:-.14,sill:f?0xdedbd2:0x9a958e});box(s,x-w,x+w,y+2.2,0xe4e2da)
      if(!f)s.put(x-w-.2,y+2.37,x+w+.2,y+2.5,.03,0x9f9a92)
      else drip(s,x-w,x+w,y+.86,.7,.2,i+90)
    }
  },
  // Kalkan, the blind side of a house whose neighbour stayed low. Lower row
  // common brick, upper row thin old render.
  party(s,a,h){
    s.put(0,0,W,h,0,(x,y)=>times(brick([0x9c7a66,0xa58370,0x916f5c,0xb08d78,0x86614f],21,[.66,.62,.56])(x,y),1-.2*smooth(noise(x,y,60,2,5),.5,.9)),{})
    s.put(0,h,W,H,.01,concrete(0xe4dfd4,plaster),TINT)
  },
  // Pieces sampled directly. Below: rough stone garden wall. Above: hedge,
  // then the front of an outdoor unit, then two scribbles for the shader.
  kit(s,a,h){
    s.put(0,0,W,h,(x,y)=>.05*noise(x,y,40,24,3),(x,y)=>{
      // Uneven courses of split blocks.
      const j=Math.floor(y/h*9),v=mod(y/h*9,1),n=11+j%3,q=x/W*n+hash(j,5)*3,i=Math.floor(q),u=mod(q,1)
      if(u<.035||v<.07)return [.33,.31,.28]
      const t=hash(mod(i,n),j,6)
      return times(mix([.55,.52,.47],[.63,.58,.49],t),(.72+.42*hash(mod(i,n),j,8))*(.82+.3*noise(x,y,70,50,2)))
    },{rough:.95})
    s.put(0,h,6,H,(x,y)=>.16*noise(x,y,46,26,8),(x,y)=>{
      const n=noise(x,y,70,40,11)*.6+hash(Math.floor(x*34),Math.floor(y*34),12)*.4
      return times(mix([.11,.17,.07],[.3,.4,.17],n),.62+.6*noise(x,y,24,14,13))
    },{rough:.95})
    s.put(6,h,7.2,h+1.2,0,0x8a8a84,{});outdoorUnit(s,6.6,h+.6,.02)
    s.put(7.2,h,W,H,0,[1,1,1],{rough:.7})
    // Tag marks: a chain of fat strokes, each with the wobble of a hand.
    const stroke=(pts,col,r)=>{for(let i=0;i+1<pts.length;i++)for(let t=0;t<=1;t+=.02){
      const x=pts[i][0]+(pts[i+1][0]-pts[i][0])*t+.02*Math.sin(t*6+i),y=pts[i][1]+(pts[i+1][1]-pts[i][1])*t+.03*Math.sin(t*3.1+i*2)
      s.put(x-r,y-r,x+r,y+r,0,col,{mask:1,cut:(X,Y)=>Math.hypot(X-x,Y-y)>r})}}
    const w=(W-7.2)/7
    for(const [y,col,r,seed] of [[h+.3,0x22304f,.045,1],[h+1.7,0x8e1f2a,.06,2]]){
      const pts=[];for(let i=0;i<12;i++)pts.push([7.2+w*(.7+i*.5),y+.12+(i%2?.72:.05)*(.55+.6*hash(i,seed,31))])
      stroke(pts,col,r);stroke([[7.3+w*.4,y+.02],[7.2+w*6.3,y+.1+.1*hash(seed,3)]],col,r*.8)
    }
  }
}
await bake(cells.map(c=>s=>{extent(c.axis*3,c.storey*2);paint[c.name](s,c.axis,c.storey)}),'quarter','quarter-surfaces.webp')
