// Four tiling pictures for walls seen from close by, painted here in numbers.
// They follow the twenty landmark finishes, see masonry.wesl.
const N=512
function dice(seed:number){return()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const wrap=(i:number)=>i&(N-1),field=()=>new Float32Array(N*N)
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
/** Smooth noise that repeats, across and down with its own number of cells. */
function noise(seed:number,cu:number,cv=cu){
  const r=dice(seed),g=Float32Array.from({length:cu*cv},r),f=field()
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x*cu/N,v=y*cv/N,i=Math.floor(u),j=Math.floor(v);let a=u-i,b=v-j;a*=a*(3-2*a);b*=b*(3-2*b)
    const at=(p:number,q:number)=>g[(q%cv)*cu+p%cu]
    f[y*N+x]=(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b
  }
  return f
}
const layers=(seed:number,first:number,count:number,keep=.5,tall=1)=>{
  const f=field();let sum=0
  for(let k=0,w=1;k<count;k++,w*=keep){const n=noise(seed+k,first<<k,Math.max(1,Math.round((first<<k)*tall)));for(let i=0;i<f.length;i++)f[i]+=n[i]*w;sum+=w}
  for(let i=0;i<f.length;i++)f[i]/=sum
  return f
}
/** Spread a field evenly, so that a threshold of .8 keeps a fifth of it. */
function even(f:Float32Array){
  const order=Array.from(f.keys()).sort((a,b)=>f[a]-f[b]),out=field()
  order.forEach((i,k)=>{out[i]=k/(N*N-1)});return out
}
function blur(f:Float32Array,times=1){
  for(let t=0;t<times;t++){const g=f.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++)
    f[y*N+x]=(g[y*N+x]*4+g[y*N+wrap(x+1)]+g[y*N+wrap(x-1)]+g[wrap(y+1)*N+x]+g[wrap(y-1)*N+x])/8}
  return f
}
/** Slopes of a height field given in texels, as the other finishes store them. */
function pack(h:Float32Array,b:(i:number)=>number,a:(i:number)=>number,strength=1){
  const out=new Uint8Array(N*N*4),byte=(v:number)=>Math.round(clamp(v)*255)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=y*N+x,dx=(h[y*N+wrap(x+1)]-h[y*N+wrap(x-1)])/2*strength,dy=(h[wrap(y+1)*N+x]-h[wrap(y-1)*N+x])/2*strength,l=Math.hypot(dx,dy,1)
    out[i*4]=Math.round(128-127*dx/l);out[i*4+1]=Math.round(128-127*dy/l);out[i*4+2]=byte(b(i));out[i*4+3]=byte(a(i))
  }
  return out
}
/** Put a round brush down, over the edges too. */
function dab(x:number,y:number,r:number,draw:(i:number,d:number)=>void){
  for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){const d=Math.hypot(i-x,j-y);if(d<=r)draw(wrap(j)*N+wrap(i),d/r)}
}

/** Render, 1.6 m: slopes, tone, hairline cracks. */
function render(){
  const r=dice(11),h=layers(21,4,3,.6),broad=layers(31,3,4),grit=noise(41,256),pits=field(),crack=field()
  for(let i=0;i<h.length;i++)h[i]*=3
  // Every sweep of the trowel leaves a flat and a low ridge along one side.
  for(let k=0;k<420;k++){
    let x=r()*N,y=r()*N,turn=r()*6.283;const bend=(r()-.5)*.05,wide=12+r()*16,lift=(r()-.5)*.9,long=26+r()*44
    for(let s=0;s<long;s+=2){
      const ends=Math.sin(Math.PI*s/long)
      for(let w=-wide;w<=wide;w+=.8){
        const i=wrap(Math.round(y+Math.cos(turn)*w))*N+wrap(Math.round(x-Math.sin(turn)*w)),t=w/wide
        const to=lift+.55*ease(.6,.95,t)*(1-ease(.95,1,t));h[i]+=(h[i]*.72+(to+2.4)*.28-h[i])*ends*(1-ease(.9,1,-t))
      }
      x+=Math.cos(turn)*2;y+=Math.sin(turn)*2;turn+=bend
    }
  }
  blur(h,3)
  for(let k=0;k<340;k++)dab(r()*N,r()*N,1+r()*r()*3.4,(i,d)=>{pits[i]=Math.max(pits[i],1-d*d)})
  for(let i=0;i<h.length;i++)h[i]+=grit[i]*.34+r()*.16-pits[i]*.6
  // Cracks wander, fork and thin out.
  const split=(x:number,y:number,turn:number,left:number,force:number)=>{
    for(let s=0;s<left;s++){
      turn+=(r()-.5)*.44;x+=Math.cos(turn);y+=Math.sin(turn)
      const i=wrap(Math.round(y))*N+wrap(Math.round(x));crack[i]=Math.max(crack[i],force*(1-s/left*.6))
      if(r()<.007&&left>50)split(x,y,turn+(r()<.5?-.9:.9),left*.45,force*.8)
    }
  }
  for(let k=0;k<9;k++)split(r()*N,r()*N,r()*6.283,150+r()*210,1)
  const soft=blur(crack.slice(),1)
  for(let i=0;i<h.length;i++)h[i]-=soft[i]*1.5
  return pack(h,i=>.5+(broad[i]-.5)*.55+(grit[i]-.5)*.16-pits[i]*.17,i=>Math.max(crack[i]*.8,soft[i]*1.5),.62)
}
/** Weather, about 7 m: blotches, runs of water, lost plaster, repairs. */
function weather(){
  const blot=even(layers(101,3,5,.55)),run=layers(121,58,3,.75,.045),broken=layers(141,6,6,.62),r=dice(151),fix=field()
  const low=noise(161,5,3),lost=even(broken),wet=even(run)
  for(let k=0;k<7;k++){
    // Repairs are squarish, with a wavering hand-drawn edge.
    const cx=r()*N,cy=r()*N,w=14+r()*34,t=14+r()*40,tone=.45+.55*r(),wave=noise(170+k,24)
    for(let j=-60;j<=60;j++)for(let i=-60;i<=60;i++){
      const at=wrap(Math.round(cy+j))*N+wrap(Math.round(cx+i)),d=Math.max(Math.abs(i)/w,Math.abs(j)/t)+(wave[at]-.5)*.34
      if(d<1)fix[at]=Math.max(fix[at],tone*ease(1,.94,d))
    }
  }
  const out=new Uint8Array(N*N*4)
  for(let i=0;i<N*N;i++){out[i*4]=blot[i]*255;out[i*4+1]=255*clamp(wet[i]*(.55+.9*low[i])-.08);out[i*4+2]=lost[i]*255;out[i*4+3]=fix[i]*255}
  return out
}
/** Metal under paint, 1.1 m: slopes of brush and dents, dust, scratches. */
function paint(){
  const r=dice(201),h=layers(211,3,3),brush=noise(221,180,7),dust=even(layers(231,7,5,.6)),cut=field()
  for(let i=0;i<h.length;i++)h[i]=h[i]*3+brush[i]*.3
  for(let k=0;k<70;k++){
    let x=r()*N,y=r()*N;const turn=r()*6.283,long=8+r()*r()*90,force=.35+.65*r()
    for(let s=0;s<long;s++){x+=Math.cos(turn);y+=Math.sin(turn);const i=wrap(Math.round(y))*N+wrap(Math.round(x));cut[i]=Math.max(cut[i],force*Math.sin(Math.PI*s/long))}
  }
  for(let k=0;k<46;k++)dab(r()*N,r()*N,1+r()*r()*5,(i,d)=>{cut[i]=Math.max(cut[i],(d<.7?1:.5)*(.6+.4*r()))})
  for(let i=0;i<h.length;i++)h[i]-=cut[i]*.55
  return pack(h,i=>dust[i],i=>cut[i],.5)
}
/** Sixteen tags, four by four: the line in R, its outline in G. Scrawls that only look like writing. */
function tags(){
  const line=field(),halo=field(),S=N/4
  for(let k=0;k<16;k++){
    const r=dice(900+k*37),ox=k%4*S,oy=(k>>2)*S,signs=3+Math.floor(r()*4),fat=k%5===0?6.2:1.7+r()*1.5,lean=(r()-.3)*.5,step=(S-34)/signs
    const pts:[number,number,number][]=[]
    for(let s=0;s<signs;s++){
      // Loops, hooks and zigzags between two lines, drawn in one go.
      const kind=Math.floor(r()*5),tall=s===0||r()<.24?1:.58+.16*r(),x0=s*step,w=step*(.8+.4*r())
      for(let q=0;q<=26;q++){
        const t=q/26,a=t*6.283;let x=0,y=0
        if(kind===0){x=.5-.45*Math.cos(a);y=.5+.5*Math.sin(a+.6)}
        else if(kind===1){x=t;y=Math.abs((t*2.5+.1)%2-1)}
        else if(kind===2){x=.5+.42*Math.sin(a*.8+.5);y=1-t}
        else if(kind===3){x=t<.5?.15+t*.5:.4+(t-.5)*1.2;y=t<.5?1-t*2:(t-.5)*2}
        else{x=t;y=.5+.48*Math.sin(a*1.5)}
        pts.push([x0+x*w,y*tall,q===0&&r()<.35?0:1])
      }
    }
    if(r()<.55){const from=r()*.3,y=-.16-.1*r();for(let q=0;q<=30;q++)pts.push([(from+q/30*(1.02-from))*(S-40),y+.06*Math.sin(q*.35),q?1:0])}
    let px=0,py=0,n=0
    for(const [u,v,pen] of pts){
      const high=S*.5,x=ox+17+clamp(u+v*lean*26,-6,S-26),y=oy+S*.3+v*high*.92
      if(pen&&n){const d=Math.hypot(x-px,y-py),m=Math.max(1,Math.ceil(d*1.6))
        for(let q=0;q<=m;q++){const X=px+(x-px)*q/m,Y=py+(y-py)*q/m,R=fat*(.82+.3*Math.sin(n*.21))
          dab(X,Y,R+1,(i,e)=>{const c=clamp((1-e)*(R+1));line[i]=Math.max(line[i],c)})
          if(fat>5)dab(X,Y,R+4.5,(i,e)=>{halo[i]=Math.max(halo[i],clamp((1-e)*(R+4.5)))})}}
      px=x;py=y;n++
    }
    // Paint that ran.
    for(let q=0;q<2+r()*4;q++){const at=pts[Math.floor(r()*pts.length)],x=ox+17+clamp(at[0],0,S-34),y=oy+S*.3+at[1]*S*.46,l=8+r()*22
      for(let s=0;s<l;s++)dab(x,Math.max(oy+3,y-s),1.5-s/l*.8,(i,e)=>{line[i]=Math.max(line[i],clamp((1-e)*1.6)*.85)})}
  }
  const out=new Uint8Array(N*N*4)
  for(let i=0;i<N*N;i++){out[i*4]=line[i]*255;out[i*4+1]=halo[i]*255;out[i*4+2]=0;out[i*4+3]=255}
  return out
}
export const masonry=()=>[render(),weather(),paint(),tags()]
