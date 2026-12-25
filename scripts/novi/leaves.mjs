// Paint the foliage and bark sheet of Novi Beograd's trees. Every leaf is
// drawn here from curves and a seeded generator; no photograph is involved.
//   node scripts/novi/leaves.mjs
// 2048 x 1536, cells of 512: linden, poplar, birch, willow / pine, ash,
// spruce, a hedge (top) above four barks (bottom) / and for the old city
// maple, horse chestnut, pagoda tree and four taller strips of bark.
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'

const S=512,W=S*4,H=S*3,over=2
const out=fileURLToPath(new URL('../../public/textures/novi-leaves.webp',import.meta.url))
let seed=1
const rnd=()=>{seed=seed+0x6D2B79F5|0;let a=seed;a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return((a^a>>>14)>>>0)/4294967296}
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const f=v=>v.toFixed(1)
const hue=(a,b,t,s=1)=>'rgb('+a.map((v,i)=>Math.round(clamp(mix(v,b[i],t)*s,0,255))).join()+')'

/** Leaf outlines along +y from the stalk, one unit long. */
const shapes={
  heart:'M0 0C-.34 -.12 -.62 .2 -.5 .52C-.42 .74 -.16 .84 0 1.06C.16 .84 .42 .74 .5 .52C.62 .2 .34 -.12 0 0Z',
  delta:'M0 0C-.3 0 -.56 .12 -.5 .34C-.4 .62 -.14 .8 0 1.05C.14 .8 .4 .62 .5 .34C.56 .12 .3 0 0 0Z',
  oval:'M0 0C-.36 .2 -.36 .62 0 1C.36 .62 .36 .2 0 0Z',
  lance:'M0 0C-.13 .25 -.11 .7 0 1C.11 .7 .13 .25 0 0Z'
}
// Five pointed lobes, shared by the maples and the plane.
shapes.lobed='M0 0C-.06 .1 -.2 .1 -.42 .06L-.36 .2L-.62 .42L-.42 .48L-.44 .72L-.22 .66L-.14 .84L0 1.08L.14 .84L.22 .66L.44 .72L.42 .48L.62 .42L.36 .2L.42 .06C.2 .1 .06 .1 0 0Z'
shapes.club='M0 0C-.08 .3 -.3 .62 -.2 .84C-.14 .96 -.04 .98 0 1.05C.04 .98 .14 .96 .2 .84C.3 .62 .08 .3 0 0Z'
const half={
  lobed:'M0 0C.06 .1 .2 .1 .42 .06L.36 .2L.62 .42L.42 .48L.44 .72L.22 .66L.14 .84L0 1.08Z',
  club:'M0 0C.08 .3 .3 .62 .2 .84C.14 .96 .04 .98 0 1.05Z',
  heart:'M0 0C.34 -.12 .62 .2 .5 .52C.42 .74 .16 .84 0 1.06Z',
  delta:'M0 0C.3 0 .56 .12 .5 .34C.4 .62 .14 .8 0 1.05Z',
  oval:'M0 0C.36 .2 .36 .62 0 1Z',lance:'M0 0C.13 .25 .11 .7 0 1Z'
}
function leaf(kind,x,y,angle,size,dark,light,t,depth){
  // One half of a folded leaf faces the sky and the other falls in shade.
  const s=mix(.68,1.12,depth)*mix(.9,1.08,rnd()),wide=mix(.62,1,rnd())
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle*57.3-90)}) scale(${f(size*wide*10)/10} ${f(size)})">`+
    `<path d="${shapes[kind]}" fill="${hue(dark,light,t,s*.86)}"/><path d="${half[kind]}" fill="${hue(dark,light,t,s*1.12)}"/></g>`
}
const twig=(x,y,u,v,w,col)=>`<path d="M${f(x)} ${f(y)}Q${f(mix(x,u,.5)+(rnd()-.5)*14)} ${f(mix(y,v,.5)-6)} ${f(u)} ${f(v)}" stroke="${col}" stroke-width="${f(w)}" fill="none" stroke-linecap="round"/>`

/** Leaves over a cloud of small tufts. Each tuft is lit from above, so a
    spray reads as several rounded clumps with dark gaps between them. */
function cloud(kind,lobes,n,size,dark,light,{droop=.4,wood='#4b4030'}={}){
  let s=''
  for(const [x,y] of lobes)if(rnd()<.5)s+=twig(S/2,S*.62,x,y,2.6,wood)
  const items=[]
  for(let i=0;i<n;i++){
    const [cx,cy,rx,ry,near]=lobes[i%lobes.length],a=rnd()*6.283,r=Math.sqrt(rnd())
    items.push([cx+Math.cos(a)*r*rx,cy+Math.sin(a)*r*ry,a,near+rnd()*.25-r*.08,clamp(.62-Math.sin(a)*r*.55+rnd()*.3-.15)])
  }
  items.sort((a,b)=>a[3]-b[3])
  items.forEach(([x,y,a,,sun],i)=>{
    const depth=i/n
    s+=leaf(kind,x,y,a+(rnd()-.5)*1.7+(Math.PI/2-a)*droop*rnd(),size*mix(.7,1.15,rnd()),dark,light,sun*mix(.35,1,depth),depth)
  })
  return s
}
/** Tufts of radius r inside an outline, by dart throwing. */
function tufts(n,r,inside,flat=.8){
  const list=[]
  for(let k=0;k<n*30&&list.length<n;k++){
    const x=rnd()*S,y=rnd()*S,q=r*mix(.75,1.2,rnd())
    if(x<q+8||x>S-q-8||y<q*flat+8||y>S-q*flat-8||!inside((x-256)/256,(y-256)/256)||list.some(([u,v])=>Math.hypot(x-u,(y-v)/flat)<r*.72))continue
    list.push([x,y,q,q*flat,rnd()])
  }
  return list
}
function linden(){
  return cloud('heart',tufts(46,48,(x,y)=>x*x+y*y*1.15<.86),2300,17,[36,58,22],[132,156,60])
}
function poplar(){
  // Upswept plumes: tall and narrow, with a ragged tip.
  return cloud('delta',tufts(40,38,(x,y)=>Math.abs(x)<.62*Math.min(1,(y+1.08)*.72)*(y>.6?1-(y-.6)*.9:1),1.25),2300,14,[38,62,24],[134,162,64],{droop:.1})
}
function birch(){
  let s=''
  for(let i=0;i<74;i++){
    const x=256+(rnd()-.5)*400,y=20+rnd()*mix(290,120,Math.abs(x-256)/200),u=x+(x-256)*.2+(rnd()-.5)*50,v=y+80+rnd()*130
    s+=twig(x,y,u,v,.9,'#54432f')
    for(let j=0;j<24;j++){
      const t=j/24,w=15*(1-t*.5),a=clamp(mix(x,u,t)+(rnd()-.5)*w*2.4,12,500)
      s+=leaf('delta',a,mix(y,v,t)+(rnd()-.5)*w-8*Math.sin(t*3),1.57+(rnd()-.5)*2.4,11*mix(.75,1.15,rnd()),[54,78,30],[164,182,82],clamp(.95-t*.6+rnd()*.3-.15),.35+.65*i/74)
    }
  }
  return s
}
function willow(){
  // Curtains of long shoots. Rows further back are shorter and darker.
  let s=''
  for(let i=0;i<105;i++){
    const depth=i/105,x=16+rnd()*480,y=6+rnd()*mix(30,150,Math.abs(x-256)/256),l=mix(250,430,rnd())*(1-.25*Math.abs(x-256)/256)
    const end=Math.min(504,y+l),sway=(rnd()-.5)*46
    s+=`<path d="M${f(x)} ${f(y)}Q${f(x+sway)} ${f(mix(y,end,.5))} ${f(x+sway*.6)} ${f(end)}" stroke="rgb(110,104,48)" stroke-width="1.1" fill="none"/>`
    for(let j=0;j<34;j++){
      const t=j/34,u=x+sway*(2*t*(1-t)+.6*t*t),v=mix(y,end,t),a=1.57+(j%2?1:-1)*mix(.75,.3,rnd())
      s+=leaf('lance',u,v,a,mix(23,14,t)*mix(.8,1.1,rnd()),[62,82,36],[156,172,84],clamp(.85-t*.35+rnd()*.3-.2),mix(.3,1,depth))
    }
  }
  return s
}
function needles(x,y,angle,r,n,fan,dark,light,depth,width=1.6){
  let s=''
  for(let i=0;i<n;i++){
    const a=angle+(rnd()-.5)*fan,l=r*mix(.7,1.08,rnd())
    s+=`<path d="M${f(x)} ${f(y)}L${f(x+Math.cos(a)*l)} ${f(y+Math.sin(a)*l)}" stroke="${hue(dark,light,rnd(),mix(.72,1.18,depth))}" stroke-width="${width}" stroke-linecap="round"/>`
  }
  return s
}
function pine(){
  // Black pine: brushes of long needles at the ends of level branches.
  let s=''
  const tufts=[]
  for(let i=0;i<150;i++){
    const a=rnd()*6.283,r=Math.sqrt(rnd()),x=256+Math.cos(a)*r*222,y=258+Math.sin(a)*r*172
    tufts.push([x,y,rnd()])
    s+=twig(256+(x-256)*.35,300+(y-262)*.3,x,y,3.4,'#4a3a2c')
  }
  tufts.sort((a,b)=>a[2]-b[2])
  tufts.forEach(([x,y],i)=>{s+=needles(x,y,-1.57+(x-256)/256*.9,31,44,4.4,[18,36,22],[88,116,60],i/150,1.5)})
  return s
}
function ash(){
  // Compound leaves of ash and pagoda tree: pairs of leaflets on a rib.
  let s=''
  const ribs=[]
  for(let i=0;i<330;i++){const a=rnd()*6.283,r=Math.sqrt(rnd());ribs.push([256+Math.cos(a)*r*206,240+Math.sin(a)*r*198,a,rnd()])}
  ribs.sort((a,b)=>a[3]-b[3])
  for(const [x,y] of ribs.slice(0,16))s+=twig(256,320,x,y,2.6,'#574a38')
  ribs.forEach(([x,y,a],k)=>{
    const depth=k/330,dir=a*.5+.785+(rnd()-.5)*1.3,l=mix(34,50,rnd()),sun=clamp(.7-Math.sin(x*.06)*Math.sin(y*.07)*.32+rnd()*.3-.15)
    const tip=n=>[x+Math.cos(dir)*n*l,y+Math.sin(dir)*n*l+n*n*8]
    const [u,v]=tip(1)
    s+=twig(x,y,u,v,.9,'rgb(112,116,54)')
    for(let j=1;j<=5;j++)for(const side of [-1,1]){const [p,q]=tip(j/5.4);s+=leaf('oval',p,q,dir+side*mix(1.15,.7,j/6),15*mix(.8,1.05,rnd()),[42,64,28],[126,150,62],sun,depth)}
    s+=leaf('oval',u,v,dir,15,[42,64,28],[126,150,62],sun,depth)
  })
  return s
}
function spruce(){
  // A flat bough with a hanging fringe on both sides of its rib.
  let s=''
  for(let row=0;row<3;row++){
    const base=150+row*62,depth=.35+row*.3
    for(let i=0;i<46;i++){
      const t=(i+rnd())/46*2-1,x=256+t*mix(232,206,row/2),y=base-46*(1-t*t)+Math.abs(t)*62+rnd()*16
      const l=mix(118,54,Math.abs(t))*mix(.7,1.1,rnd()),a=1.57-t*.8+(rnd()-.5)*.5
      const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l
      s+=twig(x,y,u,v,2.4,'#40382a')
      for(let j=0;j<7;j++)s+=needles(mix(x,u,j/7),mix(y,v,j/7),a,21,9,2.7,[24,46,36],[96,126,88],clamp(depth+(1-j/7)*.25),2.2)
    }
  }
  return s
}
function hedge(){
  // Repeats across the cell, so leaves near one side are drawn on both.
  let s='<rect width="512" height="256" fill="rgb(34,48,22)"/>'
  for(let i=0;i<1500;i++){
    const x=rnd()*512,y=rnd()*270-6,a=rnd()*6.283,depth=i/1500,keep=seed
    for(const o of [-512,0,512]){seed=keep;if(x+o>-30&&x+o<542)s+=leaf('oval',x+o,y,a,20*mix(.7,1.1,rnd()),[42,64,26],[122,148,60],clamp(.55-(y-128)/400+rnd()*.5-.25),depth)}
  }
  return s
}
function maple(){
  // Layers of broad leaves held level, with light between the tufts.
  return cloud('lobed',tufts(40,50,(x,y)=>x*x+y*y*1.1<.88),1750,22,[38,60,24],[136,158,62],{droop:.55})
}
function chestnut(){
  // Hands of seven leaflets, each one drooping from its stalk.
  let s=''
  const hands=[]
  for(let i=0;i<190;i++){const a=rnd()*6.283,r=Math.sqrt(rnd());hands.push([256+Math.cos(a)*r*204,250+Math.sin(a)*r*200,rnd()])}
  hands.sort((a,b)=>a[2]-b[2])
  for(const [x,y] of hands.slice(0,14))s+=twig(256,330,x,y,3.4,'#4d3f31')
  hands.forEach(([x,y],k)=>{
    const depth=k/hands.length,dir=1.57+(x-256)/256*-.8+(rnd()-.5)*.8,size=mix(38,50,rnd()),sun=clamp(.78-(y-120)/520+rnd()*.3-.15)
    for(const j of [-3,3,-2,2,-1,1,0])s+=leaf('club',x,y,dir+j*.44,size*(1-Math.abs(j)*.13),[34,56,22],[120,146,56],sun*mix(.4,1,depth),depth)
  })
  return s
}
function pagoda(){
  // The ash spray again, but thin: half of it is sky, as in a locust.
  let s=''
  const ribs=[]
  for(const [cx,cy,rx,ry] of tufts(24,54,(x,y)=>x*x+y*y<.86,.62))for(let i=0;i<9;i++){
    const a=rnd()*6.283,r=Math.sqrt(rnd());ribs.push([cx+Math.cos(a)*r*rx,cy+Math.sin(a)*r*ry,rnd()])
  }
  ribs.sort((a,b)=>a[2]-b[2])
  for(const [x,y] of ribs.slice(0,22))s+=twig(256,400,x,y,2.4,'#40372c')
  ribs.forEach(([x,y],k)=>{
    const depth=k/ribs.length,dir=1.57+(rnd()-.5)*2.6,l=mix(30,46,rnd()),sun=clamp(.75-(y-256)/600+rnd()*.3-.15)
    const tip=n=>[x+Math.cos(dir)*n*l,y+Math.sin(dir)*n*l+n*n*6],[u,v]=tip(1)
    s+=twig(x,y,u,v,.9,'rgb(116,122,58)')
    for(let j=1;j<=6;j++)for(const side of [-1,1]){const [p,q]=tip(j/6.4);s+=leaf('oval',p,q,dir+side*1.1,12*mix(.8,1.1,rnd()),[54,80,32],[150,176,78],sun,depth)}
  })
  return s
}
const cell=(i,s)=>`<svg x="${i%4*S}" y="${Math.floor(i/4)*S}" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${s}</svg>`
const cells=[linden,poplar,birch,willow,pine,ash,spruce].map((paint,i)=>{seed=71*i+9;return cell(i,paint())})
seed=640
cells.push(`<svg x="${3*S}" y="${S}" width="${S}" height="${S/2}" viewBox="0 0 512 256">${hedge()}</svg>`)
;[maple,chestnut,pagoda].forEach((paint,i)=>{seed=71*i+913;cells.push(cell(8+i,paint()))})
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W*over}" height="${H*over}" viewBox="0 0 ${W} ${H}">${cells.join('')}</svg>`
const {data}=await sharp(Buffer.from(svg),{unlimited:true}).resize(W,H).ensureAlpha().raw().toBuffer({resolveWithObject:true})

// Barks, 128 px a strip: furrowed brown, white birch, grey plates, plane.
const lattice=(x,y,n)=>{const v=Math.sin((((x%n)+n)%n)*127.1+y*311.7)*43758.5453;return v-Math.floor(v)}
function noise(x,y,n){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,s=u*u*(3-2*u),t=v*v*(3-2*v)
  return mix(mix(lattice(i,j,n),lattice(i+1,j,n),s),mix(lattice(i,j+1,n),lattice(i+1,j+1,n),s),t)
}
for(let y=0;y<256;y++)for(let x=0;x<512;x++){
  const strip=x>>7,u=(x&127)/128,v=y/256
  const fine=noise(u*32,v*60,32),ridge=1-Math.abs(2*noise(u*11+.6*noise(u*4,v*9,4),v*(strip===2?9:2.6),11)-1)
  const patch=noise(u*5,v*5,5)*.6+noise(u*12,v*13,12)*.4
  let c
  if(strip===0)c=[92,79,66].map(k=>k*(1.12-.62*ridge**3)*(.82+.32*fine))
  if(strip===1){
    // Horizontal pores and black scars where branches were.
    const pore=noise(u*5,v*74,5)>.72?.6:1,scar=clamp((noise(u*3,v*11,3)*(.7+.3*v)-.66)*9)
    c=[214,211,200].map((k,i)=>mix(k*(.86+.18*fine)*pore,[52,46,42][i],scar))
  }
  if(strip===2)c=[104,88,76].map(k=>k*(1.16-.7*ridge**4)*(.8+.34*fine))
  if(strip===3){const t=clamp((patch-.42)*7);c=[0,1,2].map(i=>mix([122,115,96][i],[158,151,128][i],t)*(.9+.17*fine))}
  const k=((y+768)*W+x+3*S)*4
  for(let i=0;i<3;i++)data[k+i]=clamp(c[i],0,255)
  data[k+3]=255
}

// The old city: peeling plane, black fissured locust, smooth grey maple, and
// the raw wood of a stake.
for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const strip=x>>7,u=(x&127)/128,v=y/256
  const fine=noise(u*32,v*60,32),warp=noise(u*3,v*3,3)
  let c
  if(strip===0){
    // Plates of three ages: fresh cream, grey, and old olive brown.
    const a=noise(u*4+warp,v*2.4,4)*.65+noise(u*9,v*5+warp,9)*.35,b=noise(u*5,v*2.8+9+warp,5)*.6+noise(u*12,v*6+7,12)*.4
    const old=clamp((b-.55)*12),fresh=clamp((a-.55)*12)
    c=[0,1,2].map(i=>mix(mix([163,156,136][i],[122,116,98][i],old),[206,200,176][i],fresh)*(.92+.14*fine))
  }
  if(strip===1){const ridge=1-Math.abs(2*noise(u*9+.9*warp,v*3.2,9)-1);c=[74,65,56].map(k=>k*(1.25-.85*ridge**3)*(.8+.34*fine))}
  if(strip===2){const crack=noise(u*14,v*7,14)*.6+noise(u*6,v*22,6)*.4;c=[112,103,92].map(k=>k*(.78+.36*crack)*(.88+.2*fine))}
  if(strip===3)c=[172,142,100].map(k=>k*(.82+.3*noise(u*24,v*3,24))*(.93+.1*fine))
  const k=((y+1024)*W+x+3*S)*4
  for(let i=0;i<3;i++)data[k+i]=clamp(c[i],0,255)
  data[k+3]=255
}

// Spread leaf colour under the transparent texels, cell by cell, so mipmaps
// and filtering never mix in black. A trace of alpha keeps it in the file.
for(let cy=0;cy<3;cy++)for(let cx=0;cx<4;cx++){
  const x0=cx*S,y0=cy*S,sum=[0,0,0];let n=0
  const color=new Float32Array(S*S*3),known=new Uint8Array(S*S)
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const k=((y0+y)*W+x0+x)*4
    if(data[k+3]<150)continue
    known[y*S+x]=1;n++
    for(let i=0;i<3;i++){color[(y*S+x)*3+i]=data[k+i];sum[i]+=data[k+i]}
  }
  for(let pass=0;pass<14;pass++){
    const grown=[]
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){
      const at=y*S+x
      if(known[at])continue
      let m=0,r=0,g=0,b=0
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const p=x+dx,q=y+dy
        if(p<0||q<0||p>=S||q>=S||!known[q*S+p])continue
        const j=(q*S+p)*3;m++;r+=color[j];g+=color[j+1];b+=color[j+2]
      }
      if(m)grown.push([at,r/m,g/m,b/m])
    }
    for(const [at,...c] of grown){known[at]=1;color.set(c,at*3)}
  }
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const k=((y0+y)*W+x0+x)*4,at=y*S+x
    if(data[k+3]>=150)continue
    for(let i=0;i<3;i++)data[k+i]=known[at]?color[at*3+i]:sum[i]/n
    // A clear rim stops one cell from bleeding into the next in the mipmaps.
    data[k+3]=Math.max(3,data[k+3])
  }
}
const info=await sharp(data,{raw:{width:W,height:H,channels:4}}).webp({quality:80,alphaQuality:82,effort:6}).toFile(out)
console.log(out,info.width,info.height,info.size)
