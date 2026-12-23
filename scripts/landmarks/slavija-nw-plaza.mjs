import earcut from 'earcut'
import {rad,pi,sin,cos,lerp,tint} from './kit.mjs'
import {ground,sides} from './slavija-nw-common.mjs'
import {beograd} from './slavija-nw-beograd.mjs'

const a=-48.5*rad,c=cos(a),s=sin(a)
const origin=[451,772], datum=ground(...origin)
const toWorld=(u,v)=>[418.11+c*u-s*v,787.48+s*u+c*v]
const floor=(u,v)=>ground(...toWorld(u,v))-datum+.02
// Kralja Milutina drops below the southwest end of the terrace, where
// the raised western edge covers a triangular information pavilion.
const height=(u,v)=>floor(u,v)+.077+2.56*Math.max(0,1-u/77-v/35.28)
const verge=(u,v)=>floor(u,v)+.11+.41*Math.min(1,Math.max(0,(v-6)*.12))
const at=([x,z],y=height,o=0)=>[x,y(x,z)+o,z]
const mid=(a,b,t=.5)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const stone=0xc8c4bf,mortar=0xafaaa2,dark=0x444648,iron=0x4c4e52,oak=0xc19054
const corners=[[0,0],[-.21,16.45],[1.12,23.57],[14.61,35.13],[29,41.83],[34.84,36.7],[70.27,1.85],[79.73,.7],[48.71,-.4],[33,.43]]
function slab(m,poly,y,col,max=6){
  function triangle(a,b,c,d=0){
    const pts=[a,b,c]
    const spans=[dist(a,b),dist(b,c),dist(c,a)]
    const i=spans.indexOf(Math.max(...spans))
    if(spans[i]>max&&d<12){
      const l=pts[i],r=pts[(i+1)%3],q=pts[(i+2)%3],x=mid(l,r)
      triangle(l,x,q,d+1);triangle(x,r,q,d+1);return
    }
    m.tri(col,at(c,y),at(b,y),at(a,y))
  }
  const ind=earcut(poly.flat())
  for(let j=0;j<ind.length;j+=3)triangle(poly[ind[j]],poly[ind[j+1]],poly[ind[j+2]])
}
function strip(m,a,b,y,col,w,off=0,step=2.95) {
  const d=dist(a,b),n=Math.ceil(d/step)
  const ox=(a[1]-b[1])*w*.5/d,oz=(b[0]-a[0])*w*.5/d
  const p=(i,k)=>at([lerp(a[0],b[0],i/n)+k*ox,lerp(a[1],b[1],i/n)+k*oz],y,off)
  for(let i=0;i<n;i++)m.face(col,p(i,-1),p(i,1),p(i+1,1),p(i+1,-1))
}
function curtain(m,a,b,y,col,h,step=2.7){
  const n=Math.ceil(dist(a,b)/step)
  const p=(i,k)=>{
    const [x,z]=mid(a,b,i/n)
    return [x,k===1?y(x,z):typeof h==='function'?h(x,z):y(x,z)-h,z]
  }
  for(let i=0;i<n;i++)m.face(col,p(i,0),p(i+1,0),p(i+1,1),p(i,1))
}
function tumble(m,poly,y,col,d){
  slab(m,poly,y,col,m.near?3:8)
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length]
    curtain(m,a,b,y,col,d);curtain(m,b,a,y,col,d)
  }
}
function rail(m,a,b,y,h=1.05){
  const n=Math.ceil(dist(a,b)/1.22),p=i=>mid(a,b,i/n)
  for(let j=0;j<=n;j++){
    const q=p(j)
    m.rod(dark,at(q,y),at(q,y,h),.026,5)
    if(j<n){
      m.rod(iron,at(q,y,h),at(p(j+1),y,h),.041,6)
      for(const f of [.23,.48,.73])m.rod(0x93999a,at(q,y,h*f),at(p(j+1),y,h*f),.012,3)
    }
  }
}
function garden(m){
  const edge=[[34.84,36.7],[60.35,38.74],[78.09,.82],[70.27,1.85]]
  tumble(m,edge,verge,0x5d6a40,(u,v)=>floor(u,v)-.18)
  for(let i=0;i<4;i++){
    const a=edge[i],b=edge[(i+1)%4],s=mid(a,b,.5)
    const l=mid(a,s,-.003),r=mid(b,s,-.003)
    const dx=(l[1]-r[1])*.032/dist(a,b),dz=(r[0]-l[0])*.032/dist(a,b)
    const t=[l[0]+dx,l[1]+dz],q=[r[0]+dx,r[1]+dz]
    m.dressed(()=>curtain(m,t,q,(u,v)=>verge(u,v)+.048,0xb8b29f,(u,v)=>floor(u,v)-.126))
    strip(m,a,b,verge,stone,.35,.051)
  }
  // Five broad tapering steps at the lower corner of the graded garden.
  for(let k=0;k<5;k++){
    const a=mid([29,41.83],edge[0],k/5),b=mid([29,41.83],edge[0],(k+1)/5)
    const t=mid(a,edge[1],.32),u=mid(b,edge[1],.32)
    const y=(x,z)=>floor(x,z)+.16+k*.094
    tumble(m,[a,b,u,t],y,stone,.156)
    strip(m,a,t,y,0x9e988d,.065,.013)
  }
  if(!m.near)return
  // The planted wedge is divided into long ribbons of herbs, low grasses
  // and white perennials. Low irregular foliage catches light from below.
  for(let n=0;n<1124;n++){
    const t=m.random(),f=m.random(),l=mid(edge[0],edge[3],t),r=mid(edge[1],edge[2],t)
    const [u,v]=mid(l,r,.054+f*.892)
    const idx=(Math.floor((u*.18+v*.27+f-.7*Math.sin(t*7))))%7
    const col=m.shade([0x748052,0xe5e1c1,0x667046,0x844133,0x566138,0xa59458,0x92977d][idx],.151)
    const H=.128+m.random()*.222,w=.283+m.random()*.365
    const h=verge(u,v)
    const peak=[u+.081,h+H*.773,v-.035]
    // Mounded foliage and uneven points of grass avoid rows of identical pots.
    const corner=k=>[u+w*cos(k*pi*.5),h-.031,v+w*sin(k*pi*.5)]
    for(let j=0;j<4;j++){
      m.tri(tint(col,.887+m.random()*.173),corner(j+1),corner(j),peak)
      const r=m.random()*pi*2,dx=sin(r)*w*.298,dz=cos(r)*w*.298
      const x=u+dx*1.53,z=v+dz*1.53
      const l=[x-dz,h+.03,z+dx],b=[x+dz,h+.03,z-dx],p=[x+dx*.51,h+H*(1.05+m.random()*.681),z+dz*.51]
      const top=tint(col,1+.139*m.random())
      m.tri(top,b,l,p)
      m.tri(top,l,b,p)
    }
  }
  // The timber lip doubles as a continuous bench facing the apron.
  for(const [a,b] of [[[38.5,32.3],[67.6,3.72]],[[62.4,35.85],[73.75,11.4]]]){
    const f=(u,v)=>Math.max(floor(u,v)+.485,verge(u,v)+.09)
    strip(m,a,b,f,oak,.755,0,.68)
    curtain(m,a,b,f,oak,.18)
    strip(m,a,b,f,0x947149,.034,.01)
  }
}
function tiers(m) {
  // Split triangular timber treads converge at four points in the paving.
  // The outer edge of each tread contains the recessed linear light.
  const runs=[
    [1.1,5.72,[1.18,8.95]],[5.88,10.58,[2.81,12.02]],
    [10.73,15.17,[5.69,12.39]],[17.09,21.25,[9.78,12.06]],
    [26.39,31.53,[11.69,12.28]],[36.88,41.73,[25.76,13.3]],
    [43.2,48.35,[30.27,13.84]]
  ]
  for(let k=0;k<runs.length;k++){
    const [left,right,p]=runs[k]
    const a=[left,.896+left*.0136],b=[right,.896+right*.0136]
    const y=(u,v)=>height(u,v)+.386-.338*Math.max(0,v-a[1])/(p[1]-a[1])
    tumble(m,[a,b,p],y,m.shade(oak,.046),height)
    if(!m.near)continue
    const n=Math.round((right-left)*5.64)
    for(let i=1;i<n;i++)strip(m,mid(a,b,i/n),p,y,0x946e44,.017,.009)
    strip(m,b,p,y,0xdca96b,.057,.014)
    const end=mid(b,p,.803),L=mid(b,p,.06)
    m.lit(()=>curtain(m,L,end,(u,v)=>y(u,v)-.055,0xffebbc,.082))
  }
}
function information(m) {
  const y=(u,v)=>height(u,v)-.14
  const base=(u,v)=>floor(u,v)-.27
  // The cantilever is above a triangular glazed information room.
  // Exterior normals here face decreasing u and v, towards the streets.
  const foot=[[.48,.712],[.413,15.91],[1.519,22.68],[32.891,.941]]
  for(let i=0;i<4;i++){
    const a=foot[i],b=foot[(i+1)%4]
    curtain(m,a,b,y,0x737572,base)
    if(!m.near||i===2)continue
    const n=Math.ceil(dist(a,b)/1.447)
    for(let j=0;j<n;j++){
      const [x,z]=mid(a,b,j/n),[X,Z]=mid(a,b,(j+1)/n)
      const p=(u,v)=>[u-(i<2?.142:0),v-(i===3?.145:0)]
      const l=p(x,z),r=p(X,Z)
      m.reflect(()=>curtain(m,l,r,y,m.shade(0x8295a0,.078),base))
      m.rod(0xa49a87,at(l,base),at(l,y),.055,5)
      m.rod(0x504d4b,at(l,y,-.284),at(r,y,-.284),.052,5)
    }
  }
  // Fill the taper at the ends of the overhang.
  curtain(m,[1.43,23.18],[2.896,34.54],y,0xaaa8a1,base)
  curtain(m,[67.67,1.94],[32.07,.921],y,0xada9a1,base)
  const bed=[[36.11,-8.86],[35.82,-2.28],[45.98,-1.81],[43.74,-8.88]]
  const hedge=(u,v)=>floor(u,v)+.488
  tumble(m,bed,hedge,0x666b48,base)
  for(let i=0;i<4;i++)strip(m,bed[i],bed[(i+1)%4],hedge,stone,.24,.017)
  if(m.near)for(let j=0;j<101;j++){
    const [x,z]=mid(mid(bed[0],bed[3],.06+m.random()*.88),mid(bed[1],bed[2],.06+m.random()*.88),m.random())
    m.drum(m.shade(j%3===0?0x6d3942:0x5c6637,.14),x,hedge(x,z)+.09,z,.432,.19+m.random()*.182,4,.335)
  }
}
function bust(m){
  const bronze=0x544f41
  m.box(0xb9afa0,0,.04,0,1.7,.18,1.58)
  m.dressed(()=>m.box(0xddd4bd,0,.886,0,1.08,1.63,.963))
  m.box(0xa39e93,0,1.682,0,1.101,.057,.985)
  m.box(0x37352f,0,1.756,0,.83,.107,.58)
  m.lathe(bronze,0,1.78,0,[[.36,0],[.557,.168],[.532,.232],[.269,.336],[.173,.46]],14)
  m.ball(bronze,0,2.465,.022,.236,.306,.232,15,9,.145)
  if(!m.near)return
  for(const side of sides){
    m.ball(bronze,.475*side,1.995,-.022,.191,.157,.192,10,6,.12,-side*.46)
    m.ball(0x574f42,side*.224,2.472,.037,.036,.071,.045,7,4)
    m.ball(0x39372f,side*.098,2.525,.231,.072,.027,.032,8,4,0,side*.19)
    m.ball(0x3f3c36,side*.058,2.359,.252,.08,.04,.048,8,4,0,side*-.39)
    m.rod(0x8a8171,[side*.23,2.157,.235],[0,1.893,.505],.041,4)
  }
  m.ball(0x6f6757,0,2.442,.256,.045,.096,.057,9,5,-.31)
  m.ball(bronze,0,2.305,.13,.177,.154,.118)
  m.ball(0x3d3b32,0,2.643,-.017,.248,.148,.229)
  for(let j=0;j<4;j++)m.wall(0x4c4941,0,1.37-.062*j,.487,j===0?.687:.36,.025)
}
function furnishings(m){
  m.at(23.82,height(23.82,32.01),32.01,pi,()=>bust(m))
  m.at(41,floor(41,43.61)+.02,43.61,0,()=>beograd(m))
  if(!m.near)return
  for(const [u,v] of [[5.1,32.5],[12.4,29],[18.37,9],[23.67,22],[31.15,25],[34,4.35],[38.73,17.16],[45.1,4.57],[51.11,16.6],[59.2,7.12],[23.5,39.5]]){
    const y=height(u,v)
    m.drum(iron,u,y+2.86,v,.097,5.89,7,.067)
    m.drum(0x3e3f3d,u,y+5.746,v,.155,.069,7)
    m.lit(()=>m.drum(0xf6f4e1,u,y+5.953,v,.092,.39,8,.13))
    m.drum(iron,u,y+6.148,v,.147,.049,8)
  }
  for(const [u,v] of [[8,7],[30,6],[31,34],[49.8,8.37],[57.1,4.6]]){
    const y=height(u,v)
    m.box(0x434448,u,y+.538,v,.444,1.058,.36)
    m.box(0x272b2e,u,y+.998,v,.393,.112,.394)
  }
  for(let j=0;j<13;j++){
    const u=49.64+j*2.44
    m.drum(iron,u,floor(u,-9.02)+.41,-9.02,.081,.918,6)
  }
}
function planting(m) {
  const list=[[17.67,23.76],[17.52,14.98],[11.49,31],[23.85,25.9],[25.95,11.74],[34.63,1.22],[59.44,5.32],[48.23,11.41]]
  // OSM trees on the terrace rise with its paving, separate from the taller
  // boulevard trees beside the bus stop.
  for(const [u,v] of list){
    const y=height(u,v)
    m.box(0x404035,u,y+.033,v,1.02,.073,1.02)
    if(m.near)for(const side of sides)m.rod(0x766147,[u+.305*side,y+.025,v],[u+.175*side,y+2.17,v],.037,5)
  }
}
export default function terrace(m){
  m.at(418.11-origin[0],0,787.48-origin[1],a,()=>{
    tumble(m,corners,height,stone,.384)
    information(m)
    if(m.near){
      for(const [a,b] of [[corners[0],corners[1]],[corners[1],corners[2]],[corners[0],corners[9]]])rail(m,a,b,height)
      // Long joints follow the direction of the paving in each triangular field.
      for(const [a,b,c] of [[corners[2],[.71,1],[29.1,.6]],[corners[3],corners[2],[33,.43]],[corners[3],[33,.43],[48.71,.16]],[corners[4],corners[3],[48.71,.16]],[corners[4],[48.71,.16],[69.78,1.86]]]){
        const n=Math.ceil(dist(a,b)/.68)
        for(let j=1;j<n;j++)strip(m,mid(a,c,j/n),mid(b,c,j/n),height,0xb1aea8,.019,.011)
      }
      for(let j=0;j<18;j++){
        const p=mid([2.83,35.05],[12.76,34.66],j/18)
        strip(m,p,[1.12,23.57],height,mortar,.055,.015)
      }
      for(const [a,b] of [[corners[2],[32.98,.47]],[corners[3],[48.71,.16]],[corners[4],[49.03,.32]],[corners[4],[69.78,1.86]]])strip(m,a,b,height,mortar,.051,.019)
    }
    garden(m)
    tiers(m)
    furnishings(m);planting(m)
  })
}
