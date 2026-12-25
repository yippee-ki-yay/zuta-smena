// node --import tsx scripts/novi/facades.mjs [preview]
// Paints the facade sheets of Novi Beograd. A facade is a relief: every part
// is a rectangle with a distance from the wall plane, so loggias, parapets,
// railings and the bevelled "television" frames get the soft sky shadow and
// the normals that their real depth would give. All of it is original.
//
// public/textures/novi<n>.webp      four families each, 1254 px like the other sheets
// public/textures/novi-surfaces.webp  per sheet: normal XY + roughness, then a mask with
//                                     0 fixed colour, .5 takes the building tint, 1 window opening
import sharp from 'sharp'
import {families} from '../../src/novi/families.ts'

const CELL=1254/2,W=9,H=6,SX=CELL/W,SY=CELL/H,SURF=256
const grain=await sharp('public/textures/concrete_wall_004_diff.webp').resize(1024,1024).greyscale().raw().toBuffer()
let mean=0;for(const v of grain)mean+=v;mean/=grain.length
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mod=(a,n)=>((a%n)+n)%n
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const hash=(x,y,s=0)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s+17,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
// Value noise which repeats with the 9 x 6 m sheet. nx, ny are cells across it.
const noise=(x,y,nx,ny,s=0)=>{
  const u=x/W*nx,v=y/H*ny,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b)
  const at=(m,n)=>hash(mod(m,nx),mod(n,ny),s)
  return (at(i,j)*(1-p)+at(i+1,j)*p)*(1-q)+(at(i,j+1)*(1-p)+at(i+1,j+1)*p)*q
}
const concreteGrain=(x,y)=>{const u=Math.floor(mod(x/W*3,1)*1024),v=Math.floor(mod(y/H*2,1)*1024);return grain[v*1024+u]/mean}
const hex=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]
const times=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]

class Sheet {
  z=new Float32Array(CELL*CELL);rgb=new Float32Array(CELL*CELL*3);rough=new Float32Array(CELL*CELL).fill(.85);mask=new Float32Array(CELL*CELL)
  /** shade(x,y,u,v) gives sRGB 0..1; z is metres in front of the wall. */
  put(x0,y0,x1,y1,z,shade,{rough=.86,mask=0,add=false,cut}={}){
    const col=typeof shade==='number'?hex(shade):shade
    for(let j=Math.round(y0*SY);j<Math.round(y1*SY)||j===Math.round(y0*SY);j++)for(let i=Math.round(x0*SX);i<Math.round(x1*SX)||i===Math.round(x0*SX);i++){
      const x=(i+.5)/SX,y=(j+.5)/SY,u=(x-x0)/(x1-x0),v=(y-y0)/(y1-y0)
      if(cut&&cut(x,y,u,v))continue
      const k=mod(j,CELL)*CELL+mod(i,CELL)
      const c=typeof col==='function'?col(x,y,u,v,k):col
      if(!c)continue
      const d=typeof z==='function'?z(x,y,u,v):z
      this.z[k]=add?this.z[k]+d:d
      this.rgb[3*k]=c[0];this.rgb[3*k+1]=c[1];this.rgb[3*k+2]=c[2]
      this.rough[k]=rough;this.mask[k]=mask
    }
  }
  tone(x0,y0,x1,y1,fn){
    for(let j=Math.round(y0*SY);j<Math.round(y1*SY);j++)for(let i=Math.round(x0*SX);i<Math.round(x1*SX);i++){
      const k=mod(j,CELL)*CELL+mod(i,CELL),x=(i+.5)/SX,y=(j+.5)/SY,f=fn(x,y,(x-x0)/(x1-x0),(y-y0)/(y1-y0))
      for(let q=0;q<3;q++)this.rgb[3*k+q]*=f
    }
  }
}
// ---- finishes
const concrete=(col,{rib=0,stain=.2,speck=0,seed=0}={})=>{
  const c=hex(col)
  return (x,y)=>{
    let f=.72+.28*concreteGrain(x,y)
    f*=.9+.2*noise(x,y,7,5,seed)
    // Rain draws streaks which start at some height and fade downwards.
    const streak=noise(x,y,90,2,seed+3)*noise(x,y,17,3,seed+5)
    f*=1-stain*smooth(streak,.22,.62)
    if(rib){const p=mod(x/rib,1);f*=.84+.22*smooth(Math.abs(p-.5),.1,.4)}
    if(speck){const h=hash(Math.floor(x*48),Math.floor(y*48),seed+9);f*=1-speck*.5+speck*h}
    return times(c,f)
  }
}
const brick=(palette,seed=0)=>(x,y)=>{
  const row=Math.floor(y/.075),off=row%2?.125:0,n=36,i=Math.floor((x+off)/.25),u=mod((x+off)/.25,1),v=mod(y/.075,1)
  if(u<.05||v<.15)return [.56*.86,.5*.86,.45*.86]
  const h=hash(mod(i,n),mod(row,80),seed),c=hex(palette[Math.floor(h*palette.length)])
  return times(c,(.82+.32*hash(mod(i,n),mod(row,80),seed+1))*(.93+.14*noise(x,y,9,6,seed)))
}
const redBrick=[0x8c4735,0x95503c,0x7f4031,0x9d5a45,0x864432],brown=[0x7c5240,0x86604a,0x6e4837,0x8f6a52]
// ---- parts
const PVC=0xe9ebe9,WOOD=0x6b4a35,OLD=0x9c8f7c
let part=0
function glass(s,x0,y0,x1,y1,z,seed,lace=hash(seed,1)>.42){
  const drawn=lace?.25+.75*hash(seed,2):0,side=hash(seed,3)>.5,plant=hash(seed,4)>.72
  s.put(x0,y0,x1,y1,z,(x,y,u,v)=>{
    const sky=smooth(v,.15,1)*.21+.1*noise(x,y,14,5,seed%50)
    let c=mix([.105,.135,.15],[.42,.5,.56],sky*1.35)
    const w=side?u:1-u
    if(w<drawn){const fold=.82+.18*Math.cos(x*52+Math.sin(x*9)*2);c=mix(c,[.68*fold,.68*fold,.63*fold],.5)}
    if(plant&&v<.33&&hash(Math.floor(x*19),Math.floor(y*17),seed)>.5+v*1.2)c=[.12,.2,.1]
    return c
  },{rough:.12,mask:1})
}
function casement(s,x0,y0,x1,y1,{frame=PVC,n=2,z=-.17,transom=0,seed=++part,sill=0xc9c8c2}={}){
  const c=hex(frame),solid=(x,y)=>times(c,.93+.1*concreteGrain(x,y)),o={rough:.45,mask:1}
  s.put(x0,y0,x1,y1,z+.05,solid,o)
  const w=(x1-x0)/n,b=.055
  for(let i=0;i<n;i++){
    const l=x0+w*i+b,r=x0+w*(i+1)-b
    if(transom){glass(s,l,y0+b,r,y1-transom-b*.5,z,seed*7+i);glass(s,l,y1-transom+b*.5,r,y1-b,z,seed*7+i)}
    else glass(s,l,y0+b,r,y1-b,z,seed*7+i)
  }
  if(sill)s.put(x0-.05,y0-.06,x1+.05,y0,.05,sill,{rough:.6})
}
const outdoorUnit=(s,x,y,z=.3)=>{
  s.put(x-.42,y-.29,x+.42,y+.29,z,(X,Y)=>times([.84,.84,.8],.92+.1*noise(X,Y,50,30,4)),{rough:.5})
  const cx=x-.1,r=.225
  s.put(cx-r,y-r,cx+r,y+r,z-.04,(X,Y)=>{const d=Math.hypot(X-cx,Y-y)/r;if(d>1)return;return times([.2,.22,.23],.75+.6*(Math.sin(d*30)>.35)+.2*(d<.18))},{rough:.6})
  s.put(x+.44,y-.5,x+.47,y+.18,.03,0xd8d4c6)
  for(const u of [-.3,.3])s.put(x+u-.02,y-.36,x+u+.02,y-.29,z-.06,0x77776f)
}
const railing=(s,x0,y0,x1,y1,z,color,gap=.115)=>{
  const o={rough:.5}
  for(let x=x0;x<=x1+.001;x+=gap)s.put(x-.011,y0,x+.011,y1,z,color,o)
  s.put(x0,y1-.03,x1,y1+.025,z+.02,color,o);s.put(x0,y0,x1,y0+.03,z,color,o)
}
/** An open loggia with its door, side walls in shade and something kept on it. */
function loggia(s,x0,y0,x1,y1,{deep=1.25,wall=0xb8b2a4,parapet=1,rail,panel,glazed=false,seed=++part,z=.02}={}){
  s.put(x0,y0,x1,y1,-deep,concrete(wall,{stain:.1,seed}),{})
  const w=x1-x0,door=x0+w*.12,sag=.5+.4*hash(seed,14)
  casement(s,door,y0+.02,door+w*.34,y0+2.15,{frame:hash(seed,8)>.45?PVC:WOOD,n:1,z:-deep-.03,sill:0})
  casement(s,door+w*.38,y0+.85,x1-w*.1,y0+2.15,{frame:hash(seed,8)>.45?PVC:WOOD,n:2,z:-deep-.03,sill:0})
  if(hash(seed,9)>.62)for(let i=0;i<5;i++){
    if(hash(seed,40+i)<.3)continue
    // Washing on the line.
    const x=x0+w*(.14+.16*i),c=[0xd9d5cc,0x8f3b35,0x47617f,0xc5b48d,0xe3e3df,0x5d7a62][Math.floor(hash(seed,20+i)*6)]
    s.put(x,y1-.45-sag*(.5+.6*hash(seed,30+i)),x+w*(.05+.08*hash(seed,50+i)),y1-.42,-.45,c)
  }
  if(glazed){casement(s,x0+.02,y0+parapet,x1-.02,y1-.03,{frame:hash(seed,10)>.35?PVC:OLD,n:Math.max(3,Math.round(w/.75)),z:-.06,sill:0})}
  // Loggias are not covered by the roller shutters of the shader.
  for(let j=Math.round(y0*SY);j<Math.round(y1*SY);j++)for(let i=Math.round(x0*SX);i<Math.round(x1*SX);i++){const k=mod(j,CELL)*CELL+mod(i,CELL);if(s.mask[k]===1)s.mask[k]=.03}
  if(panel!==undefined)s.put(x0,y0-.1,x1,y0+parapet,z,panel,{mask:.5})
  if(rail!==undefined)railing(s,x0+.02,y0+.04,x1-.02,y0+parapet,z,rail)
}
const wall=(s,col,opt={},z=0)=>s.put(0,0,W,H,z,concrete(col,opt),{mask:.5})
const joints=(s,xs,ys,col=0x77756e)=>{
  for(const x of xs)s.put(x-.016,0,x+.016,H,-.03,(X,Y)=>times(hex(col),.8+.4*noise(X,Y,40,40,3)),{rough:.95})
  for(const y of ys)s.put(0,y-.016,W,y+.016,-.03,(X,Y)=>times(hex(col),.8+.4*noise(X,Y,40,40,3)),{rough:.95})
}
// Dirt collects under every ledge and sill.
const drip=(s,x0,x1,y,h,k=.24,seed=1)=>s.tone(x0,y-h,x1,y,(x,Y,u,v)=>1-k*v*v*smooth(noise(x,Y,90,1,seed),.25,.8)-k*.35*v*v*v)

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

function sky(s){
  // Share of the sky seen from each point of the relief. The upper half of
  // the view counts most and the ground below reflects a little.
  const n=CELL>>1,h=new Float32Array(n*n),out=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let z=0;for(const a of [0,1])for(const b of [0,1])z+=s.z[(j*2+a)*CELL+i*2+b];h[j*n+i]=z/4}
  const px=W/n,py=H/n,dirs=20,reach=[.03,.07,.13,.21,.32,.46,.65,.9,1.25,1.7,2.3]
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    let sum=0,all=0;const z=h[j*n+i],jitter=hash(i,j)*Math.PI*2/dirs
    for(let d=0;d<dirs;d++){
      const a=d*Math.PI*2/dirs+jitter,c=Math.cos(a),q=Math.sin(a),w=q>0?.55+.6*q:.55+.22*q
      let tan=0
      for(const r of reach){const t=(h[mod(j+Math.round(q*r/py),n)*n+mod(i+Math.round(c*r/px),n)]-z)/r;if(t>tan)tan=t}
      sum+=w/(1+tan*tan);all+=w
    }
    out[j*n+i]=sum/all
  }
  return (i,j)=>out[Math.min(n-1,j>>1)*n+Math.min(n-1,i>>1)]
}
const sheets=Math.ceil(families.length/4),surface=Buffer.alloc(SURF*2*SURF*2*sheets*2*3)
for(let n=0;n<sheets;n++){
  const color=Buffer.alloc(1254*1254*3)
  for(let q=0;q<4;q++){
    const f=families[n*4+q]
    if(!f)continue
    const s=new Sheet();part=n*400+q*100
    paint[f.name](s)
    const ao=sky(s),cx=q%2*CELL,cy=(q>>1)*CELL
    for(let j=0;j<CELL;j++)for(let i=0;i<CELL;i++){
      const k=j*CELL+i,light=.14+.86*ao(i,j)**1.15,o=((cy+CELL-1-j)*1254+cx+i)*3
      for(let c=0;c<3;c++)color[o+c]=Math.round(255*clamp(s.rgb[3*k+c]*light**.62))
    }
    // Normals, roughness and mask at half size. The strip holds each layer
    // bottom row first, as city-surfaces.webp does.
    const step=CELL/SURF,avg=(a,x,y)=>{let t=0,m=0;for(let v=0;v<3;v++)for(let u=0;u<3;u++){t+=a[mod(Math.floor((y+(v+.5)/3)*step),CELL)*CELL+mod(Math.floor((x+(u+.5)/3)*step),CELL)];m++}return t/m}
    const lum=new Float32Array(CELL*CELL);for(let k=0;k<lum.length;k++)lum[k]=(s.rgb[3*k]+s.rgb[3*k+1]+s.rgb[3*k+2])/3
    for(let y=0;y<SURF;y++)for(let x=0;x<SURF;x++){
      const rough=avg(s.rough,x,y),flat=rough<.3?.1:1
      const relief=(a,b)=>clamp((a-b)*5,-.75,.75)
      let nx=relief(avg(s.z,x-1,y),avg(s.z,x+1,y))+(avg(lum,x-1,y)-avg(lum,x+1,y))*.9
      let ny=relief(avg(s.z,x,y-1),avg(s.z,x,y+1))+(avg(lum,x,y-1)-avg(lum,x,y+1))*.9
      nx*=flat;ny*=flat;const len=Math.hypot(1,nx,ny)
      const px=x+(q%2)*SURF,py=y+(1-(q>>1))*SURF,row=p=>((p*SURF*2+py)*SURF*2+px)*3
      const a=row(n*2),b=row(n*2+1)
      surface[a]=Math.round(clamp(128+127*nx/len,1,255));surface[a+1]=Math.round(clamp(128+127*ny/len,1,255));surface[a+2]=Math.round(255*rough)
      surface[b]=surface[b+1]=surface[b+2]=Math.round(255*avg(s.mask,x,y))
    }
  }
  await sharp(color,{raw:{width:1254,height:1254,channels:3}}).webp({quality:86}).toFile(`public/textures/novi${n+1}.webp`)
  console.log('sheet',n+1)
}
await sharp(surface,{raw:{width:SURF*2,height:SURF*2*sheets*2,channels:3}}).webp({quality:94,smartSubsample:true}).toFile('public/textures/novi-surfaces.webp')
