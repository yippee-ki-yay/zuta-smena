import {survey,opening} from './ground.mjs'
// SRPC 25. maj. The OSM layer-1 outline includes the cantilever over the
// service road at the Danube end. Do not extrude the full plan to grade.
import { pi, range, ring, lerp, sin, cos, between } from './kit.mjs'
import { edge, level, glass, steps, doors, plate, paving } from './istok-kit.mjs'
import { sign } from './lettering.mjs'

const site=[-424,-2254]
const plan=[[-118.7,-14.8],[-55.7,-15.3],[-49.9,-6.5],[-30.6,-7.3],[-26,-14],[3.5,-14.4],
  [15.2,-33.4],[30,-33.7],[34.4,-40.8],[82,-41.2],[90.5,-55.6],[101.1,-37.4],[111.2,-37.3],
  [113.6,-33.7],[111.3,-30],[119.3,-16.1],[110.8,-15.9],[103.2,-3.1],[76,-2.8],[67.3,-16.7],
  [73.7,-27.5],[34.2,-27.4],[13.9,4.5],[11.1,4.5],[12.4,7.2],[15.3,7.2],[23.7,21.8],
  [32.2,21.6],[13.7,56.3],[-.2,33.3],[-16.1,33.6],[-23.1,26.5],[-31.7,26.6],
  [-24.6,34.4],[-93.5,37.7]]
const shellPlan=[plan[0],plan[1],plan[33],plan[34]]
const body=[...plan.slice(1,9),...plan.slice(21,34)]
// The 900 m² elevated dining room is an equilateral triangle. Its lower
// shop pavilions have separate returns in the composite OSM footprint.
const flower=[plan[19],plan[10],[113.6,-16.1]]
const bridge=[plan[8],plan[9],plan[20],plan[21]]
const concrete=0xc1bdb2,soffit=0x8f8c84,white=0xe2e4df,black=0x293038
const trim=0x70818a,blue=0x184e78,aqua=0x4a747e,glassTone=0x3d5765
const top=10.83

function poolShell(m) {
  // A ruled hyperbolic paraboloid through the two pairs of opposite
  // points, retaining the actual asymmetry of the surveyed rhombus.
  const high=19.96,low=6.2
  const q=shellPlan.map(([x,z],i)=>[x,i%2?high:low,z])
  const pt=(u,v)=>between(between(q[0],q[1],u),between(q[3],q[2],u),v)
  function normal(u,v) {
    const a=pt(u,0),b=pt(u,1),c=pt(0,v),d=pt(1,v)
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
    const X=d[0]-c[0],Y=d[1]-c[1],Z=d[2]-c[2]
    const n=[y*Z-z*Y,z*X-x*Z,x*Y-y*X],len=Math.hypot(...n)
    return n.map(v=>v/len)
  }
  const n=m.near?21:6
  for(let i=0;i<n;i++) for(let j=0;j<n;j++){
    const u=i/n,v=j/n,w=u+1/n,t=v+1/n
    m.face(0xc4c3bd,pt(u,v),pt(u,t),pt(w,t),pt(w,v),
      normal(u,v),normal(u,t),normal(w,t),normal(w,v))
  }
  const seam=(u,v)=>{const [x,y,z]=pt(u,v);return [x,y+.04,z]}
  if(m.near)for(let i=1;i<n;i++){
    const f=i/n
    m.rod(0x9b9c97,seam(f,0),seam(f,1),.052,4)
    if(i%3===0)m.rod(0xb0b0a9,seam(0,f),seam(1,f),.043,4)
  }
  m.plan(soffit,shellPlan,-2.77,3.14,black)
  for(let i=0;i<4;i++)edge(m,shellPlan,i,w=>{
    const y=x=>lerp(q[(i+1)%4][1],q[i][1],x/w+.5)
    const a=-w/2,b=w/2
    const band=(col,z,y0,y1)=>m.face(col,[a,y0(a),z],[b,y0(b),z],[b,y1(b),z],[a,y1(a),z])
    glass(m,()=>band(aqua,.024,()=>2.92,x=>y(x)-.457))
    // Set the steel curtain wall back under the inclined fascia.
    band(white,.625,x=>y(x)-.59,x=>y(x)+.078)
    band(soffit,.052,x=>y(x)-.644,x=>y(x)+.064)
    m.face(concrete,[a,y(a)+.073,.625],[b,y(b)+.073,.625],[b,y(b),0],[a,y(a),0])
    m.face(soffit,[a,y(a)-.59,0],[b,y(b)-.59,0],[b,y(b)-.59,.625],[a,y(a)-.59,.625])
    m.box(concrete,0,3.095,.18,w,.467,.51,'b')
    if(i===1||!m.near)return
    const frames=Math.round(w/1.69),pitch=w/frames
    range(frames+1,a,b,(x,j)=>{
      const h=y(x)-3.524
      if(j%4===0)m.box(0x8e9b9c,x,3.089+h/2,.153,.201,h,.283,'btd')
      else m.wall(0x819293,x,3.089+h/2,.141,.084,h)
      if(j===frames)return
      const top=Math.min(y(x),y(x+pitch))-.753
      if((j+2*i)%7<=1){
        m.lit(()=>m.wall(i===2?0x697e74:0x628788,x+pitch/2,(top+3.36)/2,.079,pitch-.122,top-3.36))
      }
      for(let height=5.48;height<top;height+=2.46){
        m.wall(0x8a9ca1,x+pitch*.5,height,.169,pitch,.086)
      }
      if(j%4===1){
        const u=x+pitch*.51
        m.box(0x7c827f,u,1.129,.093,3.97,2.415,.205,'b')
        const [mid,size]=opening(m,u,1.257,.219,3.652,1.745)
        if(size>=.45){
          glass(m,()=>m.wall(0x38505c,u,mid,.219,3.652,size))
          for(const s of [-1,1])m.wall(0x858b8b,u+s*.657,mid,.266,.072,size+.031)
        }
      }
    })
    m.rod(0x626a6b,[a,y(a)-.612,.613],[b,y(b)-.612,.613],.081,4)
  })
  // Paired inclined abutments and the exposed tie level at the low points.
  for(const k of [0,2]){
    const [x,y,z]=q[k],s=k===0?1:-1
    m.at(x,0,z,.496,()=>{
      m.box(0x888781,3.5*s,0,0,2.96,4.8,3.24,'d')
      for(const d of [-1,1]){
        m.rod(concrete,[s*3.53,.15,d*1.11],[0,y-.218,d*.415],.935,4,.618)
        m.rod(0x9c9c97,[s*6.7,2.78,d*1.24],[s*.3,y-.367,d*.384],.457,4,.629)
      }
      m.box(0xb3b3b0,0,y-.423,0,1.7,.884,1.764,'d')
    })
  }
}

// Original mark above the public entrance. The shared type kit omits 5.
function dateSign(m,x,y,z,s) {
  m.at(x,y,z,0,()=>{
    sign(m,white,'2',-2.36*s,0,0,s,.136)
    const p=[[-.98,1],[-1.62,1],[-1.69,.54],[-1.25,.589],[-1.057,.511],
      [-.976,.327],[-1.053,.097],[-1.256,0],[-1.55,.011],[-1.711,.127]]
    for(let i=1;i<p.length;i++){
      const q=([a,b])=>[a*s,b*s,.018]
      m.rod(white,q(p[i-1]),q(p[i]),s*.076,4,s*.076,true)
    }
    m.wall(white,-.633*s,.045*s,0,.157*s,.157*s)
    sign(m,white,'МАЈ',1.48*s,0,0,s,.141,0,1.069)
  })
}

function flags(m) {
  const banners=[0x305490,0xeeeeea,0x9d2925,0xeeeeea,0x305490]
  for(let i=0;i<5;i++){
    const x=(i-2)*2.17,h=level(m,site,x)
    m.rod(white,[x,h-.32,0],[x,h+8.13,0],.081,6,.043)
    m.drum(soffit,x,h,0,.213,.547,6)
    const v=(u,t)=>[x+u*1.21,h+7.91-t*2.59-.24*u,.128*sin(pi*(u*2.51-t*.439))]
    for(let k=0;k<6;k++)for(let j=0;j<3;j++){
      const a=k/6,b=(k+1)/6,t=j/3,s=(j+1)/3
      const q=[v(a,s),v(b,s),v(b,t),v(a,t)]
      const c=i===2?[0xbb3734,0x224579,white][j]:j===1?banners[(i+1)%2]:banners[i]
      m.face(c,...q)
      m.face(c,...q.reverse())
    }
  }
}

function gate(m,x,front) {
  const y=front?1.78:.36, w=front?15.67:12.22
  m.at(x,0,0,0,()=>{
    paving(m,site,0,front?3.17:4.21,w+.83,front?6.32:8.41,0xaba9a2)
    steps(m,site,w,y,4.56,2.31)
    doors(m,0,y,.419,w-3.19,front?10:8,0x58646a,3.047)
    m.box(concrete,0,y+3.512,1.27,w+.46,.759,3.07,'b')
    m.box(blue,0,y+3.555,2.889,w+.57,.921,.31,'b')
    m.lit(()=>sign(m,0xf3f1dd,'МИЛАН ГАЛЕ МУШКАТИРОВИЋ',0,y+3.338,3.086,front?.475:.426,.13,0,1.02))
    m.box(blue,0,y+4.992,.644,7.61,1.958,.876,'b')
    m.lit(()=>dateSign(m,0,y+4.425,1.133,1.121))
    for(const s of [-1,1]){
      m.box(white,s*(w/2-.441),y+1.58,1.855,.432,3.221,.451,'td')
      m.box(soffit,s*(w/2-.391),y-.327,2.341,.713,1.47,4.296,'b')
      m.rod(0xcbd0cd,[s*(w/2-.451),y+.944,2.16],[s*(w/2-.451),y+.061,4.594],.053,5)
      for(const a of [0,.54,1])m.box(trim,s*(w/2-.451),y+.431-a*.784,2.16+a*2.434,.074,1.093,.074)
      m.lit(()=>m.wall(0xffd194,s*w*.276,y+3.119,3.043,w*.367,.059))
    }
    plate(m,'63',w/2-1.041,y+1.846,.636)
  })
}

// Small shopfronts are measured from the corresponding original way edge.
function shop(m,x,w,name,hue,caron=false) {
  const y=level(m,site,x)+.084
  m.at(x,y,0,0,()=>{
    m.box(0x414447,0,1.359,.229,w,3.213,.535,'b')
    m.reflect(()=>m.wall(glassTone,0,1.317,.543,w-.273,2.337))
    m.lit(()=>m.wall(0x977656,.371*w,1.343,.579,.141*w,2.063))
    range(7,.123-w/2,w/2-.123,u=>m.wall(0x917f69,u,1.283,.602,.088,2.354))
    m.box(hue,0,2.934,.494,w+.115,.821,.883,'b')
    m.lit(()=>{
      const size=Math.min(.417,(w-.431)/name.length*.873)
      sign(m,white,name,0,2.924-size*.5,.981,size,.146,0,1.047)
      if(caron){
        const a=(1-(name.length-1)/2)*1.047*size
        for(const s of [-1,1])m.rod(white,[a,2.924+size*.685,.989],[a+s*.254*size,2.924+.91*size,.989],.028,4)
      }
    })
    m.box(0xb1b6af,-w*.078,1.31,.644,.038,.617,.093,'b')
    m.box(0xc4b9a8,0,-.122,.43,w+.064,.287,1.007,'b')
  })
}

function pavilion(m) {
  m.plan(0xa59d93,body,-2.91,top,0x868782)
  // Concrete service court and saw-tooth gym facing the arrival square.
  m.box(0x80827f,-8.01,top+.982,6.57,15.39,2.21,14.19,'d')
  m.box(white,-8.01,top+2.067,6.57,15.89,.351,14.69,'d')
  for(let i=1;i<=32;i++){
    if((i>7&&i<21)||i===23||i===24)continue
    edge(m,plan,i,w=>{
      glass(m,()=>m.wall(glassTone,0,7.177,.077,w,6.02))
      m.box(concrete,0,top-.381,.253,w+.267,.833,.73,'b')
      m.box(white,0,3.873,.174,w,.631,.573,'b')
      if(!m.near)return
      const count=Math.round(w/1.64)
      range(count+1,.041-w/2,w/2-.041,(x,j)=>{
        m.box(0x84949a,x,7.183,.161,j%4===0?.198:.086,6.214,.225,'btd')
        if(j===count)return
        const u=x+w/(2*count)
        if(j%4===2)m.lit(()=>m.wall(0x8f8973,u,6.15,.121,w/count-.14,3.68))
        m.wall(0x45515a,u,2.235,.127,w/count-.173,2.536)
        if(j%4===0)m.box(0xada99e,x,1.682,.224,.456,4.719,.537,'btd')
      })
      m.wall(0x8c9b9f,0,8.033,.321,w,.113)
      m.box(0x78878c,0,10.335,.393,w,.139,.514,'b')
      if(i===3)shop(m,(.5-.73)*w,4.42,'KAFE PAUZA',0x784834)
      if(i===4)shop(m,(.5-.629)*w,8.15,'MARKONI SPORT',0x245481)
      if(i===5)gate(m,(.5-.701)*w,false)
      if(i===27){
        gate(m,2.71,true)
        m.at(-12.01,0,3.58,0,()=>flags(m))
      }
      if(i===28){
        m.box(blue,0,7.371,.495,17.644,2.426,.487,'b')
        m.lit(()=>dateSign(m,.17,6.559,.803,1.599))
        m.lit(()=>sign(m,white,'СРПЦ',-6.221,7.076,.811,.517))
      }
    })
  }
  if(!m.near)return
  range(7,-14,-2,x=>{
    m.box(0x474f53,x,top+1.05,13.78,1.51,1.047,.38,'b')
    for(const d of [-.319,0,.319])m.wall(0x8b9090,x,top+1.05+d,14.037,1.46,.127)
  })
}

function danubeFlower(m) {
  const hub=[90.46,-29.47]
  // 19 m cantilevers project towards the river above the landing and the
  // access road. A much narrower concrete core carries the enclosed level.
  const hexagon=(r)=>ring(6,a=>[hub[0]+sin(a)*r,hub[1]+cos(a)*r])
  m.plan(0x9c968e,hexagon(7.18),-3.19,6.934)
  m.plan(soffit,flower,6.74,7.361)
  m.plan(glassTone,flower,7.361,11.52)
  m.plan(white,flower,11.52,12.39,0x676d6e)
  m.plan(0x9d9e97,hexagon(6.93),12.35,14.14)
  m.plan(0xaca79e,[[84.6,-26.8],[89.1,-34.6],[93.7,-26.6]],12.31,19.91,copper)
  // The perimeter slab is open below. Supply a soffit separately.
  const fill=(p,y)=>[p[0],y,p[1]]
  for(let i=0;i<flower.length;i++){
    const a=flower[i],b=flower[(i+1)%flower.length]
    m.tri(soffit,fill(hub,6.741),fill(a,6.741),fill(b,6.741))
    edge(m,flower,i,w=>{
      if(m.near){
        const n=Math.max(2,Math.round(w/1.83)),pitch=(w-.094)/n
        range(n,-(n-1)*pitch/2,(n-1)*pitch/2,(u,j)=>{
          if((i+j)%5===0)m.lit(()=>m.wall(0x609889,u,9.431,.039,pitch-.089,4.039))
          else m.reflect(()=>m.wall(m.shade(0x436467,.136),u,9.431,.039,pitch-.089,4.039))
          m.wall(0x919992,u-pitch/2,9.444,.069,.079,4.141)
          m.wall(0x728584,u,10.724,.082,pitch,.096)
          if(j%3===0)m.lit(()=>m.wall(0x9cc1ad,u,11.197,.086,pitch-.111,.068))
        })
        m.box(0x454d4f,0,11.848,.263,w+.27,.344,.63,'b')
        m.box(0xd2cec2,0,7.067,.187,w+.19,.389,.46,'b')
      } else m.wall(0x42636a,0,9.431,.039,w,4.039)
    })
  }
  // Low pavilion fronts stand back from the cantilever and pavement.
  for(const [i,t,w,name,hue,caron] of [
    [14,.302,11.02,'PANTA REI',0x4f4e49,false],
    [17,.757,11.33,'TRADICIJA',0x774d38,false],
    [19,.445,7.34,'DZUMBUS',0x305564,true]
  ])edge(m,plan,i,W=>{
    m.at((.5-t)*W,0,-2.181,0,()=>{
      m.box(0x928d84,0,1.077,-3.461,w+.795,5.789,6.94,'d')
      m.box(0xb4b3ab,0,3.972,-3.422,w+1.164,.433,7.51,'d')
      if(m.near){
        shop(m,0,w,name,hue,caron)
        paving(m,site,0,i===14?4.81:3.19,w+2.93,i===14?9.59:6.36,0xa4a19a)
        const y=level(m,site)
        for(const s of [-1,1])m.at(s*(w/2+.412),0,-3.41,-s*pi/2,()=>{
          m.box(0x393f40,0,y+1.51,.043,5.939,2.78,.151,'b')
          m.reflect(()=>m.wall(0x38545f,0,y+1.54,.14,5.744,2.498))
          range(4,-2.16,2.16,x=>m.wall(0x898575,x,y+1.52,.179,.089,2.603))
          m.wall(0x95948a,0,y+2.403,.189,5.85,.084)
          m.box(hue,0,y+3.16,.054,5.96,.414,.244,'b')
        })
      }
    })
  })
  m.plan(0x747e80,bridge,5.31,10.02)
  m.face(soffit,...bridge.map(p=>fill(p,5.306)))
  m.plan(white,bridge,10.02,10.64,0x707273)
  for(const i of [0,2])edge(m,bridge,i,w=>{
    glass(m,()=>m.wall(0x42646a,0,7.786,.057,w,3.914))
    m.box(concrete,0,5.57,.137,w,.568,.399,'b')
    if(m.near)range(1+Math.round(w/1.72),-w/2,w/2,(u,j)=>{
      m.wall(0xabb1ae,u,7.808,.112,.082,3.947)
      if(j%5===2)m.lit(()=>m.wall(0x758681,u+.846,7.786,.088,1.56,3.82))
    })
  })
  if(!m.near)return
  for(let i=0;i<3;i++){
    const [a,b]=flower[i],[c,d]=flower[(i+1)%3]
    for(const t of [0,.5]){
      const x=lerp(a,c,t),z=lerp(b,d,t)
      const p=(f,y)=>[lerp(hub[0],x,f),y,lerp(hub[1],z,f)]
      m.rod(0xa69e92,p(t?.418:.217,5.92),p(.991,6.726),1.015,4,.096)
    }
  }
  // Concrete V-bents under the raised walkway.
  for(const x of [39,53.6,68.2]){
    for(const s of [-1,1])m.rod(concrete,[x,-2.19,-33.76+s*.72],[x,5.51,-33.76+s*5.27],.74,4,.424)
  }
  edge(m,flower,2,()=>m.lit(()=>sign(m,0xc9e3d7,'WELLNESS SKY',0,11.676,.667,.439,.117,0,1.156)))
  for(const i of [0,1,2])edge(m,[[84.6,-26.8],[89.1,-34.6],[93.7,-26.6]],i,w=>{
    m.wall(0x5b6061,0,18.11,.058,w-.755,1.583)
    range(6,17.46,18.74,h=>m.wall(soffit,0,h,.122,w-.721,.127))
  })
}
const copper=0x626f6a

// The car park (way 193631110) occupies the pale islands between the
// real service lanes. Each batch is centred on the same 2.604 m grid as
// the parking slots in dorcol.sites.ts.
function forecourt(m) {
  const pitch=2.604
  for(const [x,z,yaw,n] of [
    [-36.2,73.25,-.013,16],[18.8,74.01,-.011,19],
    [-42.2,87.78,-.014,19],[18.8,87.12,-.009,23],
    [-42.2,97.51,-.012,19],[18.8,96.86,-.032,23]
  ])m.at(x,0,z,yaw,()=>{
    const p=(x,z,h)=>[x,level(m,site,x,z)+h,z]
    const rect=(c,u,v,w,d,h)=>m.face(c,p(u-w,v+d,h),p(u+w,v+d,h),p(u+w,v-d,h),p(u-w,v-d,h))
    for(let i=0;i<=n;i++){
      const u=(i-.5)*pitch
      if(i<n){
        rect(m.shade(0x7a7a77,.046),u+pitch/2,0,pitch/2,2.521,.044)
        if(i%5===3)for(const s of [-1,1])rect(0x706d68,u+pitch/2+s*.67,.537,.082,1.574,.057)
      }
      rect(0xe2decf,u,0,.049,2.47,.074)
      for(const s of [-1,1])rect(0xd8d4c7,u,2.41*s,.314,.055,.078)
    }
  })
  for(const u of [-40,-18,3,21,45,72]){
    const z=92.63-.019*u,y=level(m,site,u,z)
    m.at(u,y,z,-.012,()=>{
      m.box(0xb8b0a3,0,.111,0,3.95,.335,1.437,'d')
      m.box(0x665841,0,.283,0,3.718,.082,1.274,'d')
      for(const s of [-1,1]){
        m.ball(m.shade(0x506c34,.137),s*1.02,.532,0,.881,.456,.568,7,4)
        m.rod(trim,[0,7.17,0],[.15*s,7.814,s*1.43],.088,5)
        m.box(0x566069,s*.151,7.827,s*1.761,.414,.179,.859)
        m.lit(()=>m.box(0xffda93,s*.151,7.728,s*1.762,.384,.107,.766,'t'))
      }
      m.rod(0x70777b,[0,.259,0],[0,7.429,0],.119,7,.071)
      if(u===3||u===21)for(const s of [-1,1])m.at(0,2.719,s*.131,s<0?pi:0,()=>{
        m.box(white,0,0,0,.887,.947,.081,'b')
        m.wall(0x195f9d,0,0,.063,.812,.877)
        sign(m,white,'P',0,-.304,.088,.599,.203)
      })
    })
  }
}

export default function gale(m) {
  survey(m,...site)
  poolShell(m)
  pavilion(m)
  danubeFlower(m)
  if(m.near)forecourt(m)
}
