// Draw the tiling surface finishes of the markets, pools and old roofs.
// node scripts/landmarks/finishes.mjs
// Every image is computed here. Photographs were only looked at for pattern,
// proportion and wear. Values multiply the baked colour of the model.
// finishes.json keeps the mean of each image for the plain distant models.
import sharp from 'sharp'
import {mkdirSync,writeFileSync} from 'node:fs'

const N=512,out=new URL('../../public/textures/finish/',import.meta.url)
mkdirSync(out,{recursive:true})
const {sin,cos,PI,floor,min,max,abs,hypot,exp}=Math
let seed=1
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const hash=(a,b)=>{let n=Math.imul(a+47,0x24fa2569)^Math.imul(b+31,0x38511f87);n=Math.imul(n^n>>>16,0x1f123bb5);return((n^n>>>15)>>>0)/4294967296}
// Value noise that repeats at the edge, with a different period on each axis.
function noise(x,y,p,q=p){
  const u=x*p/N,v=y*q/N,i=floor(u),j=floor(v),s=t=>t*t*(3-2*t),a=s(u-i),b=s(v-j)
  const h=(m,n)=>hash((m%p+p)%p+p*17,(n%q+q)%q+q*29)
  return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b
}
const means={}
const wrap=v=>(v%N+N)%N
class Tile{
  constructor(){this.d=new Float32Array(N*N*3)}
  each(fn){for(let y=0;y<N;y++)for(let x=0;x<N;x++){const c=fn(x,y),j=3*(y*N+x);for(let k=0;k<3;k++)this.d[j+k]=c.length?c[k]:c};return this}
  mul(x,y,k){const j=3*(wrap(y)*N+wrap(x));for(let i=0;i<3;i++)this.d[j+i]*=k}
  set(x,y,c){const j=3*(wrap(y)*N+wrap(x));for(let i=0;i<3;i++)this.d[j+i]=c[i]}
  async save(name,quality=80){
    const b=Buffer.alloc(N*N*3);for(let i=0;i<b.length;i++)b[i]=max(0,min(255,Math.round(this.d[i]*255)))
    const r=await sharp(b,{raw:{width:N,height:N,channels:3}}).webp({quality,effort:6}).toFile(new URL(name+'.webp',out).pathname)
    const mean=[0,0,0];for(let i=0;i<b.length;i++)mean[i%3]+=(['shelves','foliage'].includes(name)?(b[i]/255)**2.2:b[i]/255)/(N*N)
    means[name]=mean.map(v=>+v.toFixed(3))
    console.log(name,(r.size/1024).toFixed(1)+' KiB')
  }
}
const crack=(t,x,y,a,len,k)=>{for(let i=0;i<len;i++){a+=(rnd()-.5)*.55;x+=cos(a);y+=sin(a);t.mul(floor(x),floor(y),k);if(rnd()<.35)t.mul(floor(x)+1,floor(y),(1+k)/2)}}

// Profiled sheet: 32 ribs, laps every 2.4 m, rust below the fixings.
async function sheet(){
  seed=11
  const t=new Tile().each((x,y)=>{
    const c=cos(2*PI*x/16),rib=.86+.13*Math.sign(c)*abs(c)**.6
    const streak=.7*noise(x,y,64,3)+.3*noise(x,y,128,9),lap=exp(-((y%256)/3.2))*.3
    const v=rib*(.93+.07*noise(x,y,8))*(1-.17*max(0,streak-.52)*2)-lap*.8
    const rust=max(0,noise(x,y,48,5)-.7)*1.4*max(0,1-(y%256)/150)
    return [v,v*(1-.24*rust),v*(1-.42*rust)]
  })
  for(let j=0;j<2;j++)for(let i=0;i<16;i++)for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])t.mul(i*32+a,j*256+12+b,.55)
  await t.save('sheet')
}
// Woven cloth with seams, soft folds and rain marks along the fall.
async function canvas(){
  await new Tile().each((x,y)=>{
    const fold=.5+.5*sin(2*PI*(x/64+.32*noise(x,y,4,2))),seam=x%128<2?.76:x%128<5?1.05:1
    const weave=((x+y)&1?.985:1.015)*(1+.035*(hash(x,y)-.5))
    const damp=max(0,.62*noise(x,y,40,2)+.38*noise(x,y,96,7)-.56)*.62
    const v=(.87+.11*fold)*seam*weave*(1-damp)*(.96+.05*noise(x,y,6))
    return [v,v*(1-.03*damp),v*(1-.11*damp)]
  }).save('canvas')
}
// Weathered boards 15 cm wide, with staggered joints and grain.
async function boards(){
  await new Tile().each((x,y)=>{
    const row=y>>4,off=floor(hash(row,5)*512),q=(x+off)%512,part=q>>8,id=row*2+part
    const gap=(y&15)===0?.34:(y&15)===1?.72:(y&15)===15?.86:1,butt=(q&255)<2?.45:1
    const g=noise((x+hash(id,9)*512)%512,y,10,256)*.55+noise(x,y,34,128)*.45
    const tone=.74+.26*hash(id,3),knot=hash(id,31)>.62?exp(-(((q&255)-60-130*hash(id,8))**2/42+((y&15)-8)**2/7)):0
    const v=tone*(.8+.26*g)*gap*butt*(1-.5*knot),grey=noise(x,y,5,16)*.12
    return [v,v*(.97+grey*.2),v*(.92+grey*.6)]
  }).save('boards')
}
// Old yard asphalt: open aggregate, patches with tar edges, cracks.
async function asphalt(){
  seed=77
  const patch=Array.from({length:4},()=>({x:rnd()*N,y:rnd()*N,w:50+rnd()*130,h:36+rnd()*90,k:.86+rnd()*.2}))
  const t=new Tile().each((x,y)=>{
    let v=.79+.13*noise(x,y,6)+.1*noise(x,y,22)
    v*=.86+.28*hash(x>>1,y>>1)**2+.09*(hash(x,y)-.5)
    if(hash(x>>1,(y>>1)+900)>.965)v*=1.28
    for(const p of patch){
      const a=wrap(x-p.x),b=wrap(y-p.y),e=1.5*noise(x,y,64)
      if(a<p.w&&b<p.h)v*=min(a,b,p.w-a,p.h-b)<2+e?.77:p.k
    }
    v*=1-.32*max(0,noise(x,y,14)*noise(x,y,31)-.42)
    return [v,v*.995,v*.975]
  })
  for(let i=0;i<13;i++)crack(t,rnd()*N,rnd()*N,rnd()*7,90+rnd()*230,.55)
  await t.save('asphalt',76)
}
// Sawn paving slabs, 60 cm square, with damp joints.
async function slabs(){
  seed=5
  const t=new Tile().each((x,y)=>{
    const row=y>>6,q=(x+(row&1)*32)&511,col=q>>6,a=q&63,b=y&63,e=min(a,b,63-a,63-b)
    const joint=e<1?.52:e<2?.8:1,v=(.8+.19*hash(col,row+40))*(.9+.13*noise(x,y,28)+.07*(hash(x,y)-.5))*joint
    const s=max(0,noise(x,y,9)-.56)*.4
    return [v*(1-s),v*(1-s)*.992,v*(1-s*1.15)*.97]
  })
  for(let i=0;i<4;i++)crack(t,rnd()*N,rnd()*N,rnd()*7,40+rnd()*50,.68)
  await t.save('slabs')
}
// Overlapping leaves, dark between the layers.
async function foliage(){
  seed=404
  const t=new Tile().each((x,y)=>{const v=.2+.09*noise(x,y,30);return [v*.9,v,v*.8]})
  for(let k=0;k<3300;k++){
    const x=rnd()*N,y=rnd()*N,a=rnd()*2*PI,l=7+rnd()*9,w=l*(.34+rnd()*.16),depth=k/3300,v=.36+.6*depth*(.72+.4*rnd()),warm=(rnd()-.5)*.2,c=cos(a),s=sin(a)
    for(let i=-l;i<=l;i++)for(let j=-w;j<=w;j++){
      const r=(i/l)**2+abs(j/w)**1.4/(1.02-.35*i/l)
      if(r>1)continue
      const rib=abs(j)<.7?1.2:j>0?1.03:.88,q=v*rib*(1-.2*r)
      t.set(floor(x+i*c-j*s),floor(y+i*s+j*c),[q*(1+warm),q,q*(.84-warm*.4)])
    }
  }
  await t.save('foliage',74)
}
// Bedding plants. Red holds the light on petals and green the light on
// leaves; blue separates the two, so one image serves every colour of flower.
async function flowers(){
  seed=1804
  const t=new Tile().each((x,y)=>[0,.16+.1*noise(x,y,30),0])
  for(let k=0;k<2100;k++){
    const x=rnd()*N,y=rnd()*N,a=rnd()*2*PI,l=10+rnd()*9,w=l*.4,v=.3+.6*k/2100*(.7+.5*rnd()),c=cos(a),s=sin(a)
    for(let i=-l;i<=l;i++)for(let j=-w;j<=w;j++){
      if((i/l)**2+abs(j/w)**1.4>1)continue
      t.set(floor(x+i*c-j*s),floor(y+i*s+j*c),[0,v*(abs(j)<.8?1.2:j>0?1:.84),0])
    }
  }
  for(let k=0;k<330;k++){
    const x=rnd()*N,y=rnd()*N,r=11+rnd()*9,turn=rnd()*7,v=.72+.28*rnd()
    for(let i=-r-2;i<=r+2;i++)for(let j=-r-2;j<=r+2;j++){
      const q=hypot(i,j),a=Math.atan2(j,i)+turn,edge=r*(.74+.26*abs(cos(a*2.5)))
      if(q>edge+2)continue
      const cx=floor(x+i),cy=floor(y+j)
      if(q>edge){t.mul(cx,cy,.55);continue}
      t.set(cx,cy,[v*(q<r*.2?.45:.62+.38*q/r)*(.86+.14*abs(cos(a*2.5))),.3,1])
    }
  }
  await t.save('flowers',86)
}
// Round fruit heaped in a tray, about nine across.
async function fruit(){
  seed=61
  const t=new Tile().each(()=>.12)
  for(let k=0;k<420;k++){
    const x=rnd()*N,y=rnd()*N,r=25+rnd()*7,v=.7+.34*rnd(),warm=(rnd()-.5)*.16,depth=.5+.5*min(1,k/300)
    for(let i=-r-4;i<=r+4;i++)for(let j=-r-4;j<=r+4;j++){
      const q=hypot(i,j)/r,cx=floor(x+i),cy=floor(y+j)
      if(q>1){if(q<1.14)t.mul(cx,cy,.8);continue}
      const n=.3+.7*Math.sqrt(1-q*q),hi=exp(-((i+r*.3)**2+(j+r*.34)**2)/(r*r*.03))*.22
      const c=v*depth*n*(.95+.1*noise(cx,cy,60))
      t.set(cx,cy,[c*(1+warm)+hi,c+hi,c*(1-warm)+hi])
    }
  }
  await t.save('fruit',82)
}
// Stocked shelves seen through a shop front, ten boards in 4.8 metres.
async function shelves(){
  seed=2026
  const H=N/10,palette=[[.8,.13,.1],[.9,.6,.13],[.22,.5,.2],[.86,.82,.7],[.55,.12,.2],[.16,.3,.6],[.93,.86,.3],[.72,.42,.2],[.95,.93,.9],[.2,.55,.5]]
  const t=new Tile().each((x,y)=>{const f=(y%H)/H,v=.1+.16*f;return [v*1.12,v,v*.86]})
  for(let r=0;r<10;r++){
    const base=Math.round((r+1)*H)-4
    let x=0
    while(x<N-5){
      const kind=floor(rnd()*4),n=2+floor(rnd()*5),col=palette[floor(rnd()*palette.length)],w=kind===0?6+floor(rnd()*3):kind===1?11+floor(rnd()*7):kind===2?8:13,h=[25,20,17,12][kind]+floor(rnd()*9)
      for(let i=0;i<n&&x+w<N;i++,x+=w+1){
        const k=.76+rnd()*.4
        for(let a=0;a<w;a++)for(let b=0;b<h;b++){
          const u=(a+.5)/w*2-1,round=kind===1?.95:.64+.42*(1-u*u)
          // Bottle necks, jar lids and heaps have their own outline.
          if(kind===0&&b>h*.66&&abs(u)>.42)continue
          if(kind===3&&b>h*(1-u*u*.8))continue
          const label=kind!==3&&b>h*.22&&b<h*.55,lid=kind===2&&b>h-4
          const c=lid?[.75,.7,.5]:label?col.map(v=>v*.35+.55):col
          t.set(x+a,base-b,c.map(v=>v*k*round*(.72+.28*b/h)))
        }
      }
      x+=3+floor(rnd()*9)
    }
    for(let q=0;q<N;q++){t.set(q,base+1,[.62,.55,.44]);t.set(q,base+2,[.5,.44,.35]);t.set(q,base+3,[.2,.17,.14]);t.set(q,base+4,[.09,.08,.07])}
  }
  for(let c=0;c<4;c++)for(let y=0;y<N;y++)for(let a=0;a<3;a++)t.set(c*128+a,y,[.4-.08*a,.36-.08*a,.3-.07*a])
  await t.save('shelves',84)
}
// Half-round clay tiles, 16 rows of 32, with lichen and slipped edges.
async function tiles(){
  await new Tile().each((x,y)=>{
    const col=x>>4,shift=floor(hash(col,71)*5),q=(y+shift)&511,row=q>>5,b=q&31,c=(x&15)/16
    const crown=.58+.44*sin(PI*c)**.8,lip=b>28?.5:b>25?1.12:1-.13*(1-b/25)
    const tone=.74+.3*hash(col,row),moss=max(0,noise(x,y,13)-.58)*1.1
    const v=crown*lip*tone*(.94+.1*hash(x,y))
    return [v*(1-.32*moss),v*(.94-.08*moss),v*(.88-.26*moss)]
  }).save('tiles')
}
await Promise.all([sheet(),canvas(),boards(),asphalt(),slabs(),foliage(),shelves(),tiles(),flowers(),fruit()])
writeFileSync(new URL('finishes.json',import.meta.url),JSON.stringify(means,Object.keys(means).sort(),1)+'\n')
