import {quay,quayBreak,furniture} from '../../src/landmarks/zemun-river.ts'
import {site,iron,sides,cream,sign} from './zemun-kit.mjs'
import {up,away} from './monument-kit.mjs'
import {lerp,pi,sin,cos} from './kit.mjs'
import {ground} from './ground.mjs'

export function bench(m){
  for(const x of [-.76,.76]){
    m.box(iron,x,.23,0,.089,.57,.56)
    m.rod(iron,[x,.26,.21],[x,.946,.39],.046,5)
  }
  for(let i=0;i<4;i++)m.box(i%2?0x794430:0x8c5438,0,.514,i*.146-.216,2.05,.074,.134)
  for(let i=0;i<3;i++)m.box(0x844a2c,0,.632+i*.144,.254+i*.036,2.05,.132,.063)
}
export function lantern(m){
  m.lathe(iron,0,0,0,[[.193,-.3],[.18,.15],[.114,.22],[.11,.96],[.071,1.07],[.06,4.9],[.1,5.05],[0,5.11]],8)
  for(const s of sides){
    m.arch(iron,s*.542,4.34,0,.548,.554,.063,.084,9)
    m.rod(iron,[s*.024,4.03,0],[s*.596,4.85,0],.031,5)
    m.drum(iron,s*1.09,4.18,0,.331,.355,10,.082)
    m.lit(()=>m.ball(0xffe4be,s*1.09,4,0,.218,.149,.218,8,4))
  }
}
function cart(m){
  const blue=0x1c5297
  m.box(blue,0,.591,0,1.8,.95,.81)
  m.box(cream,0,1.063,0,1.88,.094,.86)
  m.rod(iron,[0,1,0],[0,2.73,0],.04,6)
  for(let i=0;i<12;i++){
    const p=j=>[cos(j*pi/6)*1.55,2.24,sin(j*pi/6)*1.55],a=p(i),b=p(i+1),c=i%3?blue:0xd4e3ed
    m.tri(c,a,[0,2.68,0],b)
    m.tri(c,b,[0,2.68,0],a)
    away(m,c,[0,2,0],a,b,[b[0],2.07,b[2]],[a[0],2.07,a[2]])
  }
  for(const s of sides)m.at(0,0,0,s>0?0:pi,()=>{
    sign(m,cream,'SLADOLED',0,.49,.429,.157)
    m.ball(iron,.68,.15,.344,.166,.16,.068,8,4)
  })
}

// Small, open fishing skiffs with painted gunwales and two timber thwarts.
// The Danube mesh is clamped to the game's sea level along this reach.
function boat(m,c){
  const shape=[[-2.67,.66],[-1.78,.85],[.91,.83],[2.04,.58],[2.87,.016]]
  const hull=(i,s,t)=>[shape[i][0],-.19+t*(i===4?.91:.684),shape[i][1]*s*(.73+.27*t)]
  for(const s of sides)for(let i=1;i<shape.length;i++){
    const a=hull(i-1,s,1),b=hull(i,s,1)
    const face=[a,b,hull(i,s,0),hull(i-1,s,0)]
    away(m,c,[0,0,0],...face)
    away(m,0xd8d8c9,[0,0,s*3],...face)
    m.rod(cream,a,b,.055,5)
    if(s===1)up(m,0x616960,...[i-1,i].flatMap((j,k)=>[sides[k],-sides[k]].map(f=>[shape[j][0],.097,shape[j][1]*f*.82])))
  }
  m.box(c,-2.65,.195,0,.083,.55,1.31)
  for(const x of [-1.44,.56])m.box(0xaa7850,x,.377,0,.34,.066,1.558)
  if(m.near){
    m.box(0x303233,-2.79,.46,0,.384,.71,.356)
    m.rod(iron,[-2.78,.33,0],[-2.19,.51,.16],.044)
    m.rod(0x5a5042,[2.72,.63,0],[3.69,.023,-.6],.022,4)
  }
}

export function promenade(m,anchor,section,boats){
  const p=site(m,anchor)
  // Bisect bends so adjacent panels (including the tile break) meet.
  function point(i,r){
    const heading=(j,k)=>Math.atan2(quay[k][1]-quay[j][1],quay[k][0]-quay[j][0])
    const a=heading(Math.max(0,i-1),Math.max(i,1)),b=heading(Math.min(i,quay.length-2),Math.min(i+1,quay.length-1))
    const d=r/cos((b-a)/2)
    return [quay[i][0]-sin((a+b)/2)*d,quay[i][1]+cos((a+b)/2)*d]
  }
  for(let i=section?quayBreak:0;i<(section?quay.length-1:quayBreak);i++){
    const n=Math.ceil(Math.hypot(quay[i][0]-quay[i+1][0],quay[i][1]-quay[i+1][1])/4)
    const vertex=(j,r)=>p.vertex(...point(i,r).map((q,k)=>lerp(q,point(i+1,r)[k],j/n)),.061)
    for(let j=0;j<n;j++)for(const [a,b,c] of [[-4.12,-3.77,0xbeb3a5],[-3.77,0,0x928d89],[0,3.77,0x928d89],[3.77,4.12,0xbeb3a5]]){
      m.finish('asphalt',()=>up(m,m.shade(c,.014),vertex(j,a),vertex(j,b),vertex(j+1,b),vertex(j+1,a)))
    }
  }
  for(const [part,k,x,z,a] of furniture)if(part===section&&(m.near||k===2)){
    p.pose(x,z,a,()=>[bench,lantern,cart][k](m))
  }
  for(const [x,z,a,c] of boats)m.at(x-anchor[0],71.3-ground(...anchor)-.115,z-anchor[1],a,()=>boat(m,c))
  return p
}
