// TC Stadion, Zaplanjska 32, with the ground of FK Voždovac on its roof.
// Local x runs north-west along Zaplanjska and z points out to that street.
// The origin is the centre spot of the pitch at the height of the ground.
import {pi,range,atan2} from './kit.mjs'
import {sign} from './lettering.mjs'

const white=0xe3e2dc,grey=0xa9aba9,red=0xb3332b,deep=0x8e2a26,steel=0xb9bdbf,dark=0x3a3d40,concrete=0x9a9993,seat=0xb23a34
const podium=14,deck=19.6,pitch=19.75
const outline=[[125,-6.9],[124.9,43.9],[69.2,44.8],[69.4,42.3],[69.6,36.7],[59.6,37],[59.5,41.1],[-26.3,41.3],[-47.3,41.8],[-54.6,41.6],[-60.4,41],[-60.3,28.9],[-81.9,28.9],[-81.4,-21.6],[-59.9,-21.5],[-60,-36.3],[-48.7,-42.5],[-48.6,-45.8],[-7.4,-44.6],[-.6,-48.1],[8.4,-47.9],[8.7,-41.9],[62.3,-42.1],[62.6,-6.7]]
const upper=[[69.4,-6.8],[69.6,36.7],[59.6,37],[59.5,41.1],[-26.3,41.3],[-54.6,41.3],[-60.4,41],[-60.3,28.9],[-81.9,28.9],[-81.4,-21.6],[-59.9,-21.5],[-60,-36.3],[-48.7,-42.5],[-48.6,-45.8],[-7.4,-44.6],[-.6,-45.8],[8.4,-45.8],[8.7,-41.9],[62.3,-42.1],[62.6,-6.7]]

function front(m){
  const l=-54.4,r=59.3,w=r-l,x=(l+r)/2,z=41.35
  m.wall(0x33363a,x,17.45,z+.12,w,6.6)
  if(m.near){
    // Yellow, blue, red and pale triangles on the dark screen.
    const step=1.62,nx=Math.floor(w/step),tones=[0xd8b23a,0x3f6fa6,0xb8463a,0xd9d5c6,0x4f8a5a]
    for(let i=0;i<nx;i++)for(let j=0;j<4;j++){
      const a=l+(i+.12)*step,b=a+step*.76,y=14.35+j*1.6,up=(i+j)%2,c=tones[(i*7+j*3+i*j)%5]
      if(up)m.tri(c,[a,y,z+.2],[b,y,z+.2],[(a+b)/2,y+1.35,z+.2])
      else m.tri(c,[a,y+1.35,z+.2],[(a+b)/2,y,z+.2],[b,y+1.35,z+.2])
    }
  }else m.wall(0x676253,x,17.45,z+.2,w,5.6)
  for(const y of [14.05,21.05])m.box(white,x,y,z+.18,w+.4,.55,.6,'b')
  m.wall(deep,x,23.95,z+.1,w,5.3)
  if(m.near)range(Math.round(w/2.1)+1,l,r,u=>m.box(0xd9b9b3,u,23.95,z+.22,.12,5.3,.24,'btd'))
  m.box(white,x,26.75,z+.1,w+.6,.34,.8)
  m.lit(()=>{
    sign(m,0xf4f2ec,'STADION',-22.5,22.35,z+.55,3,.24)
    sign(m,0xf4f2ec,'SHOPPING CENTER',14.3,22.6,z+.55,2.35,.12)
  })
  // The dark glass entrance at the north-west end of the long wall.
  m.reflect(()=>m.wall(0x46545a,43.5,5.6,z+.12,31,14.4))
  if(m.near){
    range(14,28,59,u=>m.box(0x7c8285,u,5.6,z+.18,.12,14.4,.14,'btd'))
    for(const y of [3.4,6.3,9.2,12.1])m.box(0x7c8285,43.5,y,z+.18,31,.16,.14,'blr')
  }
  m.lit(()=>m.wall(0xd8b98a,43.5,2.25,z+.2,30.6,.24))
}
function annex(m){
  // The lower part has a red edge and a long rooflight over its hall.
  for(const [x,z,w,d] of [[97,44.45,56.2,.5],[125.1,18.5,.5,51.4]])m.box(red,x,podium-.35,z,w,.75,d)
  const a=[73,podium,40],b=[121,podium,40],c=[118,20.4,33],d=[76,20.4,33],e=[76,20.4,12],f=[118,20.4,12],g=[121,podium,5],h=[73,podium,5]
  m.reflect(()=>{m.face(0x8fa9b8,a,b,c,d);m.face(0x83a0b1,b,g,f,c);m.face(0x83a0b1,h,a,d,e);m.face(0x8fa9b8,g,h,e,f)})
  m.face(0xcfd3d3,d,c,f,e)
  if(m.near)range(17,73,121,x=>{const t=(x-73)/48;m.rod(steel,[x,podium+.05,40.05],[76+42*t,20.45,33.05],.09,4)})
  m.box(white,64.6,19.4,30.4,9.9,11.2,12.6,'d')
  for(const y of [17.2,20.4,23.4])m.reflect(()=>m.wall(0x4a565c,64.6,y,36.75,8.6,1.35))
  m.lit(()=>sign(m,0xc33a30,'INTERSPORT',92,8.6,44.75,2,.24))
}
/** One stand: x along the pitch, rows climbing towards -z from the origin at the front wall. */
function stand(m,{w,rows,rise=.52,run=.86,gaps,roof,masts,box}){
  const depth=1.3+rows*run,top=2+rows*rise
  m.wall(0xb7bab9,0,.95,0,w,1.9)
  m.face(concrete,[-w/2,1.9,0],[w/2,1.9,0],[w/2,1.9,-1.3],[-w/2,1.9,-1.3])
  const cell=w/gaps
  for(let j=0;j<rows;j++){
    const y=2+j*rise,z=-1.3-j*run
    m.wall(concrete,0,y+rise/2-.05,z,w,rise)
    m.face(concrete,[-w/2,y+rise-.05,z],[w/2,y+rise-.05,z],[w/2,y+rise-.05,z-run],[-w/2,y+rise-.05,z-run])
    if(m.near||j%2)range(gaps,-w/2+cell/2,w/2-cell/2,x=>{
      if(box&&x>box[0]-3&&x<box[1]+3&&j>1)return
      const q=cell-1.3,s=y+rise-.05,h=m.near?.42:.8
      m.face(m.shade(seat,.05),[x-q/2,s,z-run*.38],[x+q/2,s,z-run*.38],[x+q/2,s+h,z-run*.62],[x-q/2,s+h,z-run*.62])
    })
  }
  m.box(0x8b2c28,0,top+.9,-depth-.1,w,3,.16,'d')
  if(m.near){
    m.rod(steel,[-w/2,2.9,-.05],[w/2,2.9,-.05],.05,4);m.rod(steel,[-w/2,2.4,-.05],[w/2,2.4,-.05],.03,4)
    range(Math.round(w/3)+1,-w/2,w/2,x=>m.rod(steel,[x,1.9,-.05],[x,2.9,-.05],.04,4))
  }
  // The roof climbs towards the pitch and ends in a red edge.
  const [reach,lift]=roof,b=[-w/2-1,top+2.5,-depth-.9],f=[w/2+1,top+2.5+lift,reach]
  m.face(0xbfc3c4,[b[0],f[1],f[2]],[f[0],f[1],f[2]],[f[0],b[1],b[2]],[b[0],b[1],b[2]])
  m.face(0x55595c,[b[0],b[1]-.3,b[2]],[f[0],b[1]-.3,b[2]],[f[0],f[1]-.3,f[2]],[b[0],f[1]-.3,f[2]])
  m.wall(red,0,f[1]-.15,f[2]+.01,w+2,.34)
  m.at(0,0,b[2],pi,()=>m.wall(red,0,b[1]-.15,.01,w+2,.34))
  const under=z=>b[1]-.35+(z-b[2])/(f[2]-b[2])*lift
  const cols=Math.max(2,Math.round(w/11.5)),z0=-1.5
  range(cols,-w/2+w/cols/2,w/2-w/cols/2,x=>{
    m.rod(steel,[x,1.9,z0],[x,under(z0)-1.5,z0],.24,m.near?8:4)
    if(!m.near)return
    for(const [u,k] of [[-1.5,-1.6],[1.5,-1.6],[-1.5,1],[1.5,1]])m.rod(steel,[x,under(z0)-1.6,z0],[x+u,under(z0+k),z0+k],.08,4)
    m.box(0x6b7073,x,(b[1]+f[1])/2-.55,(b[2]+f[2])/2,.2,.4,.2)
    m.rod(0x6b7073,[x,b[1]-.5,b[2]+.3],[x,f[1]-.5,f[2]-.4],.13,4)
  })
  if(masts)range(masts,-w/2+w/masts/2,w/2-w/masts/2,x=>{
    const z=b[2]+2.4,y=b[1]+lift*2.4/(f[2]-b[2]),h=y+5.6
    for(const s of [-.75,.75]){
      m.rod(steel,[x+s,y,z],[x+s,h,z],m.near?.07:.12,4)
      if(m.near)m.rod(steel,[x+s,y,z-1.9],[x+s,h-.4,z],.06,4)
    }
    m.box(steel,x,h,z,4.2,.14,.2)
    if(m.near)for(let k=0;k<4;k++){const t=h-5.4+k*1.35,s=k%2?1:-1;m.rod(steel,[x-.75*s,t,z],[x+.75*s,t+1.35,z],.035,3)}
    m.lit(()=>{for(let k=0;k<(m.near?6:1);k++)m.box(0xfff1d2,m.near?x-1.85+k*.74:x,h+.32,z+.12,m.near?.52:4,.42,.3)})
  })
  if(box){
    const [l,r]=box,c=(l+r)/2,q=r-l,z=-1.3-2*run
    m.box(0xc4c7c8,c,5.6,z-1.9,q,4.6,3.6,'d')
    m.reflect(()=>m.wall(0x63757a,c,5.3,z-.06,q-.6,2.3))
    if(m.near)range(Math.round(q/1.8)+1,l+.3,r-.3,x=>m.wall(steel,x,5.3,z-.02,.1,2.3))
    m.lit(()=>sign(m,0xf2f0ea,'ФК ВОЖДОВАЦ',c,7,z,.62,.16))
  }
}
function field(m){
  const y=pitch,l=54.4,w=32.5,line=0xe9ebe2
  range(12,-l+l/12,l-l/12,(x,i)=>m.face(i%2?0x4d7a3c:0x47723a,[x-l/12,y,w],[x+l/12,y,w],[x+l/12,y,-w],[x-l/12,y,-w]))
  if(!m.near)return
  const mark=(x,z,a,b)=>m.face(line,[x-a/2,y+.05,z+b/2],[x+a/2,y+.05,z+b/2],[x+a/2,y+.05,z-b/2],[x-a/2,y+.05,z-b/2]),X=51,Z=31
  for(const s of [-1,1]){
    mark(0,s*Z,2*X,.14);mark(s*X,0,.14,2*Z)
    mark(s*(X-16.5),0,.14,40.3);mark(s*(X-5.5),0,.14,18.3)
    for(const t of [-1,1]){mark(s*(X-8.25),t*20.15,16.5,.14);mark(s*(X-2.75),t*9.16,5.5,.14)
      m.rod(0xf0f0ec,[s*X,y,t*3.66],[s*X,y+2.44,t*3.66],.07,5);m.rod(0xd6d8d4,[s*X,y+2.44,t*3.66],[s*(X+2),y,t*3.66],.03,3)}
    m.rod(0xf0f0ec,[s*X,y+2.44,-3.66],[s*X,y+2.44,3.66],.07,5)
  }
  mark(0,0,.14,2*Z)
  for(let i=0;i<28;i++){
    const p=(k,r)=>[Math.cos(k*pi/14)*r,y+.05,Math.sin(k*pi/14)*r]
    m.face(line,p(i,9.08),p(i+1,9.08),p(i+1,9.22),p(i,9.22));m.face(line,p(i,9.22),p(i+1,9.22),p(i+1,9.08),p(i,9.08))
  }
}
export default function(m){
  m.at(0,0,0,atan2(-.7227,-.6912),()=>{
    m.plan(white,outline,-7,podium,grey)
    m.plan(white,upper,podium,deck,grey)
    front(m);annex(m);field(m)
    // North-east over Zaplanjska, south-west with the boxes, and behind both goals.
    m.at(0,deck,33.2,pi,()=>stand(m,{w:104,rows:7,run:.92,gaps:9,roof:[1,1.7],masts:10}))
    m.at(0,deck,-33.2,0,()=>stand(m,{w:100,rows:9,run:.92,gaps:9,roof:[1.2,2.3],masts:10,box:[-14,14]}))
    m.at(-55.6,deck,3.7,pi/2-pi,()=>stand(m,{w:46,rows:16,rise:.5,run:.92,gaps:5,roof:[1.4,3.4]}))
    m.at(55.6,deck,-2,pi/2,()=>stand(m,{w:56,rows:6,run:.86,gaps:6,roof:[1,1.5],masts:6}))
    for(const [x,z,w,d] of [[57.6,37,6,7],[57.6,-38,8,7.6],[-54.7,-38.5,9,6],[-56.6,36.4,7,8]])m.box(red,x,deck+2.1,z,w,4.2,d,'d')
    m.at(54,deck+5.6,33.6,pi*1.2,()=>{m.box(dark,0,0,0,6.2,3.4,.4);m.lit(()=>m.wall(0x4fae5d,0,0,.22,5.7,2.9))})
  })
}
