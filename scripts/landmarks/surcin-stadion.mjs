// The national stadium in Surčin as designed: four round terraces planted with
// green, hung on slanting cables round a bowl of three tiers and an open roof.
import {pi,tau,lerp} from './kit.mjs'
import {quad,level} from './gray-kit.mjs'
export const site=[-13511,4324.3]
const WHITE=0xf1f2f0,SEAT=[0xb5282f,0xc6383c,0xa82229],BLUE=0x274c86
const RINGS=[[11,141.5],[20.5,144],[30,145.6],[39.5,144]]
export default function stadion(m){
  const g=level(m,site)+.02,n=m.near?96:32,at=(a,r,y)=>[Math.sin(a)*r,g+y,Math.cos(a)*r]
  // The pitch lies along z; the bowl grows from a soft rectangle to a circle.
  const near=a=>{const x=Math.abs(Math.sin(a))/46,z=Math.abs(Math.cos(a))/65;return 1/Math.pow(x**3.2+z**3.2,1/3.2)}
  const bowl=(a,t)=>lerp(near(a),127,t)
  const strip=(col,t0,y0,t1,y1,up=1,r=bowl)=>{
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n,mid=(a+b)/2
      quad(m,typeof col==='function'?col(i,mid):col,at(a,r(a,t0),y0),at(b,r(b,t0),y0),at(b,r(b,t1),y1),at(a,r(a,t1),y1),up?[-Math.sin(mid)*Math.max(0,y1-y0),(t1-t0)*up*60,-Math.cos(mid)*Math.max(0,y1-y0)]:[-Math.sin(mid),0,-Math.cos(mid)])
    }
  }
  m.lathe(0xb9b5ab,0,g,0,[[147,-.5],[147,.03],[126,.04]],n)
  m.finish('asphalt',()=>m.lathe(0x8a4a3c,0,g,0,[[126,.02],[0,.03]],n))
  // Grass in mown bands, and the lines.
  m.box(0x4c8a3c,0,g+.04,0,76,.08,113,'b')
  for(let k=0;k<15;k++)m.box(k%2?0x4f9440:0x5ba349,0,g+.05,-52.5+3.5+k*7,68,.1,7,'b')
  if(m.near){
    const line=(x,z,w,d)=>m.box(0xf4f6f2,x,g+.09,z,w,.05,d,'b')
    for(const s of [-1,1]){line(0,s*52.5,68,.2);line(s*34,0,.2,105);line(0,s*36,40.3,.2);for(const k of [-1,1])line(k*20.1,s*44.25,.2,16.5);line(0,s*47,18.3,.2);for(const k of [-1,1])line(k*9.1,s*49.75,.2,5.5)
      m.at(0,0,s*52.6,s>0?0:pi,()=>{m.rod(WHITE,[-3.66,g+2.44,0],[3.66,g+2.44,0],.07,5);for(const k of [-1,1]){m.rod(WHITE,[k*3.66,g,0],[k*3.66,g+2.44,0],.07,5);m.rod(WHITE,[k*3.66,g+2.44,0],[k*3.66,g,1.9],.04,4)}})}
    line(0,0,68,.2)
    for(let i=0;i<32;i++){const a=tau*i/32,b=tau*(i+1)/32;m.rod(0xf4f6f2,[Math.sin(a)*9.15,g+.1,Math.cos(a)*9.15],[Math.sin(b)*9.15,g+.1,Math.cos(b)*9.15],.1,3)}
  }
  // Three tiers of seats with white stairs between the blocks.
  const seats=(i,a)=>i%6===0?0xdcdcd8:(Math.abs(Math.sin(a*2))<.3?BLUE:SEAT[(i*7)%3])
  const tier=(t0,y0,t1,y1,k)=>{for(let j=0;j<k;j++)strip(seats,lerp(t0,t1,j/k),lerp(y0,y1,(j/k)**1.12),lerp(t0,t1,(j+1)/k),lerp(y0,y1,((j+1)/k)**1.12))}
  const s=m.near?3:1
  strip(0xe3e4e1,.03,.05,.03,1.4,0);tier(.03,1.4,.38,12,s)
  strip(0xe3e4e1,.38,12,.42,12.1);strip(0x39424a,.42,12,.42,15,0);strip(0xe8e9e6,.36,14.9,.36,16.6,0);tier(.36,16.6,.62,25,s)
  strip(0x39424a,.62,25,.62,28,0);strip(0xe8e9e6,.57,27.8,.57,29.4,0);tier(.57,29.4,1,45.6,s)
  // The skin of the building behind the terraces.
  const skin=()=>m.lathe(0x4f6570,0,g,0,[[128,-.5],[128,46]],n);m.near?m.reflect(skin):skin()
  const R=(y,w,o,i,h=1.1,c=WHITE)=>m.lathe(c,0,g,0,[[i,y-h],[o-.6,y-h],[o,y-h*.4],[o,y],[i,y]],n)
  for(const y of [6,15.5,25,34.5])m.lathe(0xd4d8d7,0,g,0,[[128.1,y-.3],[128.5,y-.3],[128.5,y+.3],[128.1,y+.3]],n)
  if(m.near)for(let i=0;i<n;i++)m.at(0,0,0,tau*i/n,()=>m.box(0xd4d8d7,0,g+22.5,128.1,.22,46,.4,'btd'))
  RINGS.forEach(([y,r],k)=>{
    R(y,0,r,127.5)
    m.lit(()=>m.lathe(0xf6ecd2,0,g,0,[[r-7,y-1.13],[r-6.4,y-1.13]],n))
    // Planting: beds with an uneven top and trailers over the edge.
    const e=m.near?160:32
    m.finish('foliage',()=>{
      for(let i=0;i<e;i++){
        const a=tau*i/e,b=tau*(i+1)/e,h=j=>1.1+.9*Math.abs(Math.sin((j%e)*2.4+k*1.7)),c=[0x7fae58,0x94bd62,0x6c9c50,0xa9c56c][(i*5+k)%4],mid=(a+b)/2,o=[Math.sin(mid),0,Math.cos(mid)]
        quad(m,c,at(a,r+.12,y-.9-1.9*(h(i)-1)),at(b,r+.12,y-.9-1.9*(h(i+1)-1)),at(b,r-.9,y+h(i+1)),at(a,r-.9,y+h(i)),o)
        quad(m,c,at(a,r-.9,y+h(i)),at(b,r-.9,y+h(i+1)),at(b,r-3.6,y+.7*h(i+1)),at(a,r-3.6,y+.7*h(i)),[0,1,0])
        if(m.near)quad(m,c,at(a,r-3.6,y+.7*h(i)),at(b,r-3.6,y+.7*h(i+1)),at(b,r-3.9,y),at(a,r-3.9,y),[-o[0],0,-o[2]])
      }
    })
    if(m.near)for(let i=0;i<48;i++)if((i*7+k*3)%5<2)m.finish('foliage',()=>{const [x,h,z]=at(tau*(i+.5)/48,r-6,y);m.ball(0x86b25c,x,h+2.3,z,1.6,2,1.6,7,5)})
  })
  // Cables lean one way and then the other from terrace to terrace.
  const c=m.near?48:16,stops=[[0,138],...RINGS.map(([y,r])=>[y,r-.8]),[46.6,137.5]]
  for(let i=0;i<c;i++)for(let k=1;k<stops.length;k++){
    const a=tau*(i+(k%2?0:.5))/c,b=tau*(i+(k%2?.5:0))/c,q=tau*(i-(k%2?.5:-1))/c,[y0,r0]=stops[k-1],[y1,r1]=stops[k],w=k===1?.42:.17
    m.rod(WHITE,at(a,r0,y0-.3),at(b,r1,y1-.6),w,m.near?6:3);if(m.near)m.rod(WHITE,at(a,r0,y0-.3),at(q,r1,y1-.6),w,m.near?6:3)
  }
  // The roof covers the stands and leaves the pitch open.
  const roof=(a,t)=>lerp(near(a)*1.02+4,139,t)
  strip(0xf3f4f2,1,48,.55,51.1,-1,roof);strip(0xe7eae9,.55,51.1,0,49.4,-1,roof)
  strip(0xd9dcda,1,46.6,0,48.2,1,(a,t)=>roof(a,t))
  for(let i=0;i<n;i++){
    const a=tau*i/n,b=tau*(i+1)/n,o=[Math.sin((a+b)/2),0,Math.cos((a+b)/2)]
    quad(m,WHITE,at(a,139,46.6),at(b,139,46.6),at(b,139,48),at(a,139,48),o)
    m.lit(()=>quad(m,0xfbf7ea,at(a,roof(a,0),48.2),at(b,roof(b,0),48.2),at(b,roof(b,0),49.4),at(a,roof(a,0),49.4),o.map(v=>-v)))
    if(m.near&&i%2===0){m.rod(0xc9cdcb,at(a,139,48.1),at(a,roof(a,.55),51.25),.16,4);m.rod(0xc9cdcb,at(a,roof(a,.55),51.25),at(a,roof(a,0),49.5),.16,4)}
  }
  // Four gates of glass at the ends of the axes.
  for(let k=0;k<4;k++)m.at(0,0,0,k*pi/2+pi/4,()=>{m.box(WHITE,0,g+3.4,129.4,24,6.8,3.4,'d');m.lit(()=>m.wall(0xf0e2be,0,g+2.7,131.15,21,4.6));if(m.near)for(let x=-10.5;x<=10.5;x+=1.75)m.box(0x3b4348,x,g+2.7,131.2,.14,4.8,.12,'bt')})
}
