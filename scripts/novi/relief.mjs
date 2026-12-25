// The relief painter behind the facade sheets of both banks. Every part of a
// facade is a rectangle with a distance from the wall plane, so loggias,
// parapets and railings get the sky shadow and the normals of their depth.
import sharp from 'sharp'

export const CELL=1254/2,SURF=256
// A cell shows three bays and two storeys. The quarters east of the Sava set
// their own size in metres, so their parts are drawn at true proportions.
export let W=9,H=6
let SX=CELL/W,SY=CELL/H
export const extent=(w,h)=>{W=w;H=h;SX=CELL/w;SY=CELL/h}
const grain=await sharp('public/textures/concrete_wall_004_diff.webp').resize(1024,1024).greyscale().raw().toBuffer()
let mean=0;for(const v of grain)mean+=v;mean/=grain.length
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mod=(a,n)=>((a%n)+n)%n
export const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const hash=(x,y,s=0)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s+17,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
// Value noise which repeats with the 9 x 6 m sheet. nx, ny are cells across it.
export const noise=(x,y,nx,ny,s=0)=>{
  const u=x/W*nx,v=y/H*ny,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b)
  const at=(m,n)=>hash(mod(m,nx),mod(n,ny),s)
  return (at(i,j)*(1-p)+at(i+1,j)*p)*(1-q)+(at(i,j+1)*(1-p)+at(i+1,j+1)*p)*q
}
export const concreteGrain=(x,y)=>{const u=Math.floor(mod(x/W*3,1)*1024),v=Math.floor(mod(y/H*2,1)*1024);return grain[v*1024+u]/mean}
export const hex=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]
export const times=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]

export class Sheet {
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
export const concrete=(col,{rib=0,stain=.2,speck=0,seed=0,cloud=.2}={})=>{
  const c=hex(col)
  return (x,y)=>{
    let f=.72+.28*concreteGrain(x,y)
    f*=1-cloud/2+cloud*noise(x,y,7,5,seed)
    // Rain draws streaks which start at some height and fade downwards.
    const streak=noise(x,y,90,2,seed+3)*noise(x,y,17,3,seed+5)
    f*=1-stain*smooth(streak,.22,.62)
    if(rib){const p=mod(x/rib,1);f*=.84+.22*smooth(Math.abs(p-.5),.1,.4)}
    if(speck){const h=hash(Math.floor(x*48),Math.floor(y*48),seed+9);f*=1-speck*.5+speck*h}
    return times(c,f)
  }
}
export const brick=(palette,seed=0,mortar=[.4816,.43,.387])=>(x,y)=>{
  // Whole bricks and courses, so that the cell still repeats without a seam.
  const n=Math.round(W/.25),rows=Math.round(H/.075),b=W/n,h0=H/rows
  const row=Math.floor(y/h0),i=Math.floor((x+(row%2?b/2:0))/b),u=mod((x+(row%2?b/2:0))/b,1),v=mod(y/h0,1)
  if(u<.05||v<.15)return mortar
  const h=hash(mod(i,n),mod(row,rows),seed),c=hex(palette[Math.floor(h*palette.length)])
  return times(c,(.82+.32*hash(mod(i,n),mod(row,rows),seed+1))*(.93+.14*noise(x,y,9,6,seed)))
}
export const redBrick=[0x8c4735,0x95503c,0x7f4031,0x9d5a45,0x864432],brown=[0x7c5240,0x86604a,0x6e4837,0x8f6a52]
// ---- parts
export const PVC=0xe9ebe9,WOOD=0x6b4a35,OLD=0x9c8f7c
let part=0
export function glass(s,x0,y0,x1,y1,z,seed,lace=hash(seed,1)>.42){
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
export function casement(s,x0,y0,x1,y1,{frame=PVC,n=2,z=-.17,transom=0,seed=++part,sill=0xc9c8c2}={}){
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
export const outdoorUnit=(s,x,y,z=.3)=>{
  s.put(x-.42,y-.29,x+.42,y+.29,z,(X,Y)=>times([.84,.84,.8],.92+.1*noise(X,Y,50,30,4)),{rough:.5})
  const cx=x-.1,r=.225
  s.put(cx-r,y-r,cx+r,y+r,z-.04,(X,Y)=>{const d=Math.hypot(X-cx,Y-y)/r;if(d>1)return;return times([.2,.22,.23],.75+.6*(Math.sin(d*30)>.35)+.2*(d<.18))},{rough:.6})
  s.put(x+.44,y-.5,x+.47,y+.18,.03,0xd8d4c6)
  for(const u of [-.3,.3])s.put(x+u-.02,y-.36,x+u+.02,y-.29,z-.06,0x77776f)
}
export const railing=(s,x0,y0,x1,y1,z,color,gap=.115)=>{
  const o={rough:.5}
  for(let x=x0;x<=x1+.001;x+=gap)s.put(x-.011,y0,x+.011,y1,z,color,o)
  s.put(x0,y1-.03,x1,y1+.025,z+.02,color,o);s.put(x0,y0,x1,y0+.03,z,color,o)
}
/** An open loggia with its door, side walls in shade and something kept on it. */
export function loggia(s,x0,y0,x1,y1,{deep=1.25,wall=0xb8b2a4,parapet=1,rail,panel,glazed=false,seed=++part,z=.02}={}){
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
export const wall=(s,col,opt={},z=0)=>s.put(0,0,W,H,z,concrete(col,opt),{mask:.5})
export const joints=(s,xs,ys,col=0x77756e)=>{
  for(const x of xs)s.put(x-.016,0,x+.016,H,-.03,(X,Y)=>times(hex(col),.8+.4*noise(X,Y,40,40,3)),{rough:.95})
  for(const y of ys)s.put(0,y-.016,W,y+.016,-.03,(X,Y)=>times(hex(col),.8+.4*noise(X,Y,40,40,3)),{rough:.95})
}
// Dirt collects under every ledge and sill.
export const drip=(s,x0,x1,y,h,k=.24,seed=1)=>s.tone(x0,y-h,x1,y,(x,Y,u,v)=>1-k*v*v*smooth(noise(x,Y,90,1,seed),.25,.8)-k*.35*v*v*v)

export function sky(s){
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

/** Writes the colour sheets and one strip with a relief and a mask layer per sheet. */
export async function bake(cells,name,surfaces){
  const sheets=Math.ceil(cells.length/4),surface=Buffer.alloc(SURF*2*SURF*2*sheets*2*3)
  for(let n=0;n<sheets;n++){
    const color=Buffer.alloc(1254*1254*3)
    for(let q=0;q<4;q++){
      const paint=cells[n*4+q]
      if(!paint)continue
      const s=new Sheet();part=n*400+q*100
      paint(s)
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
    await sharp(color,{raw:{width:1254,height:1254,channels:3}}).webp({quality:86}).toFile(`public/textures/${name}${n+1}.webp`)
    console.log('sheet',n+1)
  }
  await sharp(surface,{raw:{width:SURF*2,height:SURF*2*sheets*2,channels:3}}).webp({quality:94,smartSubsample:true}).toFile('public/textures/'+surfaces)
}
