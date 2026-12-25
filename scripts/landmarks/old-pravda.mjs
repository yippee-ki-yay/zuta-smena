// Palata pravde, Bulevar kralja Aleksandra I. The frame runs along the
// boulevard: x to the south, z towards the street. North wing round a court,
// an eight storey block at the crossing and a glazed link between them.
import {lerp,tint} from './kit.mjs'
import {place,edge,around,band,walls,sides} from './old-kit.mjs'

const X=-455,Z=562,{at,level}=place(X,Z),O=[-428.11,503.03],yaw=Math.atan2(48.04,-28.87)
const c0=Math.cos(yaw),s0=Math.sin(yaw),ground=(x,z)=>level(O[0]+c0*x-s0*z,O[1]+s0*x+c0*z)-FL
const FL=level(...O)+.35
const panel=0xcdc2ae,edgeCol=0xb9ae9a,joint=0x978c78,pierCol=0xc0b5a1,glass=0x5a6a76,bar=0x3a3d3e,stone=0xb7b3a8,step=0xa7a49b
const rect=(a,b,c,d)=>[[a,d],[b,d],[b,c],[a,c]],shrink=(r,d)=>rect(r[0]+d,r[1]-d,r[2]+d,r[3]-d),R=r=>rect(...r)

// Belt of ribbed concrete panels round a floor.
function belt(m,r,y,h,out=0){
  const p=R(shrink2(r,-out));m.plan(panel,p,y,y+h,edgeCol)
  under(m,p,y)
  if(!m.near)return
  around(m,p,w=>{const n=Math.round(w/1.2);for(let i=1;i<n;i++)m.wall(joint,-w/2+i*w/n,y+h/2,.012,.045,h);m.wall(joint,0,y+h-.2,.014,w,.04)})
}
const shrink2=([a,b,c,d],k)=>[a+k,b-k,c+k,d-k]
const under=(m,p,y)=>m.face(tint(panel,.8),...[...p].reverse().map(([x,z])=>[x,y,z]))
// Openings along one side: broad ribbons, then a narrow window between twin piers.
function rhythm(w,wide){
  const s=2.3,p=.65,corner=(w-(wide+1)*(s+2*p))/(2+wide*2.35),out=[];let x=-w/2
  const add=(l,k)=>{out.push([x,x+l,k]);x+=l}
  add(corner,'glass')
  for(let i=0;i<=wide;i++){add(p,'pier');add(s,'glass');add(p,'pier');add(i<wide?corner*2.35:corner,'glass')}
  return out
}
function storey(m,r,y,h,wide,{deep=.35,col=glass}={}){
  around(m,R(shrink2(r,deep)),(w,p,q,i)=>{
    const n=Array.isArray(wide)?wide[i%2]:wide
    for(const [a,b,k] of rhythm(w,n)){
      if(k==='pier'){m.box(pierCol,(a+b)/2,y+h/2,.06,b-a,h,.3,'btd');continue}
      m.reflect(()=>m.wall(col,(a+b)/2,y+h/2,0,b-a,h))
      if(!m.near)continue
      const g=Math.max(1,Math.round((b-a)/1.5));for(let j=0;j<=g;j++)m.box(bar,lerp(a+.03,b-.03,j/g),y+h/2,.03,.06,h,.08,'btd')
      m.box(bar,(a+b)/2,y+h*.72,.03,b-a,.06,.06,'blr')
    }
  })
}
// Crown of separate boxes: they step out over the broad windows.
function crown(m,r,y,h,wide,holes=[]){
  m.plan(edgeCol,R(shrink2(r,.5)),y,y+h-.7,0xa8a192,holes)
  around(m,R(r),(w,p,q,i)=>{
    const n=Array.isArray(wide)?wide[i%2]:wide
    let glassN=0
    for(const [a,b,k] of rhythm(w,n)){
      if(k==='pier')continue
      const narrow=glassN++%2,x=(a+b)/2,l=b-a+(narrow?1.3:0)+(glassN===1||glassN===2*n+3?.8:0),d=narrow?.5:1.35,top=narrow?h-.75:h
      m.box(panel,x+(glassN===1?-.4:glassN===2*n+3?.4:0),y+top/2,narrow?-.1:.12,l,top,d)
      if(m.near)for(let j=1,g=Math.round(l/1.2);j<g;j++)m.wall(joint,x-l/2+j*l/g,y+top/2,(narrow?-.1:.12)+d/2+.012,.045,top)
    }
  })
}
const NORTH=[0,55.9,-55,0],COURT=[17,39,-38,-16]
function north(m){
  const y=[4.1,8,11.9],oct=(([a,b,c,d],k)=>[[a+k,d],[b-k,d],[b,d-k],[b,c+k],[b-k,c],[a+k,c],[a,c+k],[a,d-k]])(COURT,6)
  // Set-back ground floor behind square piers.
  walls(m,0x8f8573,R(shrink2(NORTH,3)),-3,4.2,{foot:.8,head:.8})
  around(m,R(shrink2(NORTH,2.96)),w=>{for(let i=0,n=Math.round(w/5);i<n;i++){const x=-w/2+(i+.5)*w/n;if(i%3===1)m.box(0xb9853f,x,1.9,.05,w/n-.6,3.6,.1,'b');m.reflect(()=>m.wall(glass,x,2,.12,w/n-1.6,3.2))}})
  around(m,R(shrink2(NORTH,.5)),w=>{for(const [a,b,k] of rhythm(w,3))if(k==='pier')m.box(pierCol,(a+b)/2,0,-.2,.65,8.4,.8,'bt')})
  m.plan(stone,R(NORTH),-4,0,stone)
  for(const h of y){m.plan(panel,R(shrink2(NORTH,.6)),h,h+3.9,edgeCol,[oct]);belt(m,NORTH,h,1.4);storey(m,NORTH,h+1.4,2.5,3)}
  crown(m,NORTH,15.8,2.7,3,[oct])
  oct.forEach((p,i)=>edge(m,oct[(i+1)%8],p,w=>{m.wall(panel,0,11,0,w,14);m.reflect(()=>{for(const h of y)m.wall(glass,0,h+2.6,.03,w-.6,2.3)})}))
  m.plan(0x6f7a5a,oct,3.9,4,0x6f7a5a)
  for(const [x,z,w,d] of [[12,-8,9,5],[46,-26,6,9],[28,-47,12,5]])m.box(0xbdb7a9,x,19,z,w,2.2,d,'d')
}
const TOWER=[62.5,98.5,-17,17.2],WIDE=[59,102.6,-20,20.3]
function tower(m){
  // Open ground floor: paired columns round a glazed hall on the terrace.
  const hall=[68,93,-14,9];m.plan(stone,R([56,103.8,-22,20.3]),-4,0,0x9f9b91);walls(m,0x6d675c,R(hall),0,5.1,{foot:.8,head:.8})
  around(m,R(hall),w=>m.reflect(()=>m.wall(glass,0,2.4,.04,w-2,4)))
  around(m,R([63.5,98,-16,15.6]),w=>{for(let i=0;i<5;i++)for(const s of sides)m.box(pierCol,-w/2+(i+.5)*w/5+s*.75,2.55,0,.65,5.1,.9,'td')})
  if(m.near)around(m,R([61,100.8,-18.3,18.4]),w=>{for(let i=0;i<9;i++)m.box(tint(panel,.86),-w/2+(i+.5)*w/9,4.95,-1.2,.4,.5,3.6,'t')})
  belt(m,WIDE,5.1,1.5);storey(m,WIDE,6.6,2.9,[4,4],{deep:.3});belt(m,WIDE,9.5,1.3,.1)
  storey(m,shrink2(TOWER,1.6),10.8,2.5,2,{deep:.2,col:0x2d3337});m.plan(panel,R(shrink2(TOWER,2)),10.8,13.4,panel)
  for(let i=0;i<5;i++){const y=13.3+i*3.7;m.plan(panel,R(shrink2(TOWER,.5)),y,y+3.7,edgeCol);belt(m,TOWER,y,1.4);storey(m,TOWER,y+1.4,2.3,[2,2])}
  crown(m,TOWER,31.8,2.6,[2,2]);m.box(0xb9ad95,80,34.4,0,20,2.4,17,'d')
}
export default function build(m){
  const o=at(...O)
  m.at(o[0],FL,o[1],yaw,()=>{
    north(m);tower(m)
    // Link, half hidden between the two blocks.
    const link=[55.4,63,-24,-5]
    m.plan(0x6d675c,R(shrink2(link,.6)),-2,4.2);for(let i=0;i<4;i++){const y=[4.1,8,11.9,15.2][i],h=i>2?1.2:1.4;belt(m,link,y,h);if(i<3){m.plan(panel,R(shrink2(link,.6)),y,y+3.9);m.reflect(()=>{const q=R(shrink2(link,.4));around(m,q,(w,a,b,k)=>{if(k%2===0)m.wall(glass,0,y+2.6,0,w,2.5)})})}}
    // Lower wing with a roof garden on the slope behind.
    const low=[52,113,-49,-20];walls(m,panel,R(low),-3,4.3,{roof:0x77705f});band(m,panel,R(low),3.2,4.7,.2)
    around(m,R(low),w=>{for(let i=0,n=Math.round(w/4);i<n;i++)m.reflect(()=>m.wall(glass,-w/2+(i+.5)*w/n,2,.05,2.6,1.7))})
    for(let i=0;i<4;i++)m.box(0x5f7a45,62+i*13,4.8,-35,9,.5,18,'d')
    forecourt(m)
  })
}
function forecourt(m){
  // Broad stairs in front of the north wing, falling with the street.
  for(let i=0;i<7;i++)m.box(i%2?step:stone,17,-.17*i-.6,.8+.36*i,31,1.2,1.6+.72*i,'b')
  if(m.near)for(const x of [7,17,27])m.box(0x4c4b47,x,-.02,2.2,1.4,.04,2.6,'bd')
  m.box(stone,44,-1,3.2,23,2.4,6.4,'b')
  const low=(a,b)=>edge(m,a,b,w=>{m.box(panel,0,1,0,w,.42,.3);m.box(panel,0,.45,0,w,.32,.24);for(let i=0,n=Math.max(2,Math.round(w/3.4));i<=n;i++)m.box(panel,lerp(-w/2+.15,w/2-.15,i/n),.5,0,.32,1.1,.36,'b')})
  low([33,6.2],[50,6.2]);low([103.6,20],[62,20]);low([103.6,-19],[103.6,20])
  for(let i=0;i<10;i++)m.box(i%2?step:stone,56.2,-.17*i-.6,14-.1+.36*i,9,1.2,1+.72*i,'b')
  low([51.5,6.2],[51.5,18])
  // Clipped hedge on a low wall, a dark name slab and flagpoles.
  for(const [a,b,z] of [[34,51,11.5]]){const y=(ground(a,z)+ground(b,z))/2;m.box(0x9b958a,(a+b)/2,y+.1,z,b-a,.9,2.2,'b');m.finish('foliage',()=>m.box(0x5c4f32,(a+b)/2,y+1.1,z,b-a-.3,1.2,1.8,'b'))}
  const s=ground(31.6,11);m.box(0x23272b,31.6,s+1.9,11,1.9,4.2,.25,'b');if(m.near){m.wall(0xdfe2e0,31.6,s+3.3,11.14,.5,.6);for(let i=0;i<9;i++)m.wall(0xaeb3b3,31.45-(i%3)*.05,s+2.6-i*.2,11.14,1.1-(i%3)*.12,.05)}
  for(let i=0;i<4;i++){const x=55.2+i*1.3,y=ground(x,7);m.rod(0xc9ccce,[x,y,5.6],[x,8.6,5.6],.05,6)}
  for(const x of [67,85,101])for(const k of sides)flag(m,x+k*.62,22.3)
}
// Serbian flags in pairs on the lamp standards of the pavement.
function flag(m,x,z){
  const y=ground(x,z),t=x%2>1?1:-1
  if(t>0)m.rod(0x8f9496,[x-.5,y,z],[x-.5,y+5.6,z],.05,6)
  ;[0xb62735,0x24427c,0xf0efea].forEach((c,i)=>m.box(c,x+(i-1)*.27,y+4.2,z,.27,1.7,.03))
}
