import {pi,tint} from './kit.mjs'
import {ground} from './ground.mjs'
import {sign} from './lettering.mjs'

export const cx=1225,cz=1095
export const dark=0x253939,green=0x255748,mint=0x548573,ivory=0xeee6cd,zinc=0x929994
const wood=0x99613c
const base=ground(cx,cz)+.115
export function level(m,x=0,z=0){
  const [u,y,v]=m.here([x,0,z])
  return ground(cx+u,cz+v)-base-y+.041
}
const fruit=[0xd04526,0xd4852d,0x899a47,0x77914b,0x65813e,0x9c3e2c,0xdbbd59,0x635478,0xb34320]
const petal=[0xc45d69,0xd5c293,0xd2a5b8,0x925489,0xe4b446,0xb33331,0xe49556]

// A detached produce case with sloping bins and handwritten price cards.
export function counter(m,width,seed,seafood=false){
  const n=Math.max(2,Math.floor(width/.678)),w=width/n
  m.box(wood,0,.438,0,width,.855,.616,'d')
  m.box(0x704e35,0,.845,0,width+.055,.087,.677)
  for(let r=0;r<4;r++)m.wall(0xbc8c61,0,.19+r*.163,.33,width-.074,.118)
  for(let i=0;i<n;i++){
    const x=(i+.5)*w-width*.5
    m.at(x,0,0,0,()=>{
      const col=fruit[(i*3+seed)%fruit.length]
      m.box(seafood?ivory:0x524636,0,.905,0,w-.039,.128,.548,'d')
      for(let j=0;j<3;j++){
        if(seafood){
          const z=.153*(j-1)
          m.ball(j===1?0x879ba3:0xabc4c2,-.039,.999,z,.216,.067,.072,8,4)
          m.tri(slateBlue,[.15,.985,z],[.281,.989,z+.066],[.269,.997,z-.066])
          m.wall(black,-.152,1.023,z+.046,.035,.028)
        }else{
          for(const side of [-1,1])m.ball(m.shade(col,.057),side*.119,.991,(j-1)*.142,.095,.084,.093,5,2)
        }
      }
      if(i%2===0){
        m.box(ivory,0,1.188,-.102,.332,.184,.025,'d')
        m.wall(0x49382b,0,1.073,-.094,.024,.19)
        sign(m,0x1d2020,seafood?['790','890','690'][i/2%3]:'120',0,1.14,-.064,.097,.141,-.068,1.01)
      }
    })
  }
}
const black=0x202322,slateBlue=0x576971

function bunch(m,x,y,z,r,seed){
  const col=petal[seed%petal.length],leaf=[0x315b37,0x6a8741,0x488048][seed%3]
  for(let i=0;i<5;i++){
    const a=i*2.4,b=a+1.72,d=[Math.cos(a),Math.sin(a)],e=[Math.cos(b),Math.sin(b)]
    const low=[x,y,z],tip=[x+d[0]*r,y+r*(1.04+(i%3)*.168),z+d[1]*r]
    const side=[x+e[0]*r*.86,y+r*1.21,z+e[1]*r*.86]
    m.tri(leaf,low,side,tip)
    m.tri(m.shade(leaf,.23),[x,y+r*1.643,z],tip,side)
    if(i===0||i===2||i===4){
      const u=x+d[0]*r*.57,v=z+d[1]*r*.57,h=y+r*(1.338+(i%3)*.165)
      m.ball(i===2?petal[(seed+1)%petal.length]:col,u,h,v,r*.52,r*.466,r*.495,5,2)
    }
  }
}
export function planter(m,width,seed){
  const n=Math.ceil(width/.393)
  m.box(dark,0,.379,0,width,.724,.621,'d')
  m.box(green,0,.722,0,width+.036,.098,.694)
  m.wall(0xcca780,0,.423,.319,width-.024,.056)
  for(let i=0;i<n;i++){
    const x=(i+.5)*width/n-width*.5
    bunch(m,x,.74,i%2 ? .091 : -.093,.225+.067*((i+seed)%3),seed+i)
  }
}

// Paired produce stands share a roof ridge. Use one shallow steel strip per
// row, then add the individual bays only in the street mesh.
function stand(m,w,i,seed,outer){
  const x=w*.5-.024,bottom=0x567263
  const pigment=fruit[(i+seed*3)%fruit.length],rim=seed%3?0x93613d:0x777056
  m.wall(m.shade(bottom,.094),0,.464,1.267,w-.053,.879)
  m.wall(rim,0,.904,1.306,w-.056,.158)
  m.face(0x6e573c,[x,.876,.406],[-x,.876,.406],[-x,1.264,.406],[x,1.264,.406])
  m.face(0x715735,[-x,.977,1.267],[x,.977,1.267],[x,1.254,.405],[-x,1.254,.405])
  for(let k=0;k<3;k++){
    const l=-x+k*x*2/3+.031,r=l+x*2/3-.054
    const paint=k===1?fruit[(i+seed+2)%fruit.length]:pigment
    const a=[l,.996,1.26],b=[r,.996,1.26],c=[r,1.26,.46],d=[l,1.26,.46]
    const top=[l+(r-l)*(.38+(i%3)*.114),1.234+(k%2)*.07,.845]
    m.tri(m.shade(paint,.118),a,b,top)
    m.tri(tint(paint,.826),b,c,top)
    m.tri(paint,c,d,top)
    m.tri(tint(paint,1.05),d,a,top)
    m.wall(tint(paint,.82),(l+r)*.5,1.001,1.266,r-l,.117)
  }
  if(outer||i%4===1){
    m.wall(0x39302c,-.41,1.335,.679,.401,.263)
    if(outer&&i===0)sign(m,ivory,['70','90','120'][seed%3],-.41,1.286,.705,.111,.136,0,1.038)
    else{
      m.wall(ivory,-.41,1.397,.705,.294,.047)
      m.wall(ivory,-.429,1.298,.705,.154,.028)
    }
  }
  if(outer){
    for(let j=0;j<3;j++){
      m.ball(m.shade(pigment,.071),j*.186+.556,1.116,1.104,.089,.097,.111,5,3)
    }
    for(const s of [-1,1]){
      const u=s*w*.496
      const a=[u,.85,.405],b=[u,.85,1.28],c=[u,.986,1.28],d=[u,1.241,.405]
      if(s>0)m.face(rim,b,a,d,c)
      else m.face(rim,a,b,c,d)
    }
  }
}
function stallRow(m,left,right,v,count,index){
  const span=right-left,pitch=span/count
  m.at((left+right)*.5,0,v,0,()=>{
    const x=span*.5
    const y=level(m)
    const zincRoof=[0x9aa8a7,0x7d908c,0x849692,0xa1aaa6,0x67847a][index%5]
    const eaves=y+2.664,peak=eaves+.432
    if(!m.near)m.box(0x657167,0,y+.324,0,span,.895,2.49,'d')
    for(const yaw of [0,pi])m.at(0,0,0,yaw,()=>{
      const l=[-x,eaves,1.967],r=[x,eaves,1.967]
      const t=[x,peak,0],u=[-x,peak,0]
      m.face(zincRoof,l,r,t,u)
      if(!m.near)return
      m.face(0x58605c,u,t,r,l)
      m.wall(green,0,eaves-.083,1.968,span,.186)
      m.tri(zinc,[x,eaves,-1.967],[x,peak,0],[x,eaves,1.967])
      for(let i=0;i<count;i++){
        const p=pitch*(i+.5)-x
        m.at(p,level(m,p),0,0,()=>{
          if(yaw===0)m.box(0x607969,0,.414,0,pitch,.996,2.493,'d')
          stand(m,pitch,i,index+17*(yaw!==0),i===0||i===count-1)
        })
        if(i%2===0||i===count-1){
          const u=i===count-1?x-.055:p-pitch*.5+.051
          m.box(0x577467,u,y+1.704,1.09,.076,2.185,.071,'td')
          m.wall(zinc,u,eaves-.022,1.99,.112,.183)
          m.lit(()=>m.wall(0xe8c18e,p,eaves-.223,1.651,pitch*.548,.063))
          m.face(0xa4afa5,[u-.051,eaves+.024,1.971],[u+.05,eaves+.024,1.971],[u+.05,peak+.034,0],[u-.051,peak+.034,0])
        }
      }
    })
  })
}
function flowers(m,left,right,n){
  const w=(right-left)/n
  for(let i=0;i<n;i++){
    const u=left+(i+.5)*w
    m.at(u,level(m,u,-53.62),-53.62,pi,()=>{
      m.box(i%2?green:dark,0,1.317,0,w-.017,2.787,2.824,'d')
      m.box(0x7a938c,0,2.67,0,w+.01,.159,3.142,'d')
      if(!m.near)return
      m.reflect(()=>m.wall(0x394b4a,0,1.363,1.429,w-.161,2.077))
      m.at(0,0,1.504,0,()=>planter(m,w-.218,i))
      m.lit(()=>m.wall(0xffd297,0,2.268,1.508,w-.246,.054))
      for(let j=0;j<6;j++){
        const a=-w*.5+j*w/6,b=a+w/6
        m.face((i+j)%2?green:ivory,[a,2.203,2.136],[b,2.203,2.136],[b,2.597,1.461],[a,2.597,1.461])
        m.wall((i+j)%2?mint:ivory,(a+b)*.5,2.114,2.136,w/6,.192)
      }
    })
  }
}

export function marketYard(m){
  m.at(cx,0,cz,Math.atan2(-70.12,92.71),()=>{
    // 246 pairs on either side of the service aisle, plus the 23 florists'
    // bays facing Viška. Counts from Beogradske pijace. The lane outlines
    // match the collision proxies in kalenic.sites.ts.
    const west=[12,12,11,11,10,9,9,8,7,7],east=[21,20,18,17,16,14,13,12,10,9]
    for(let i=0;i<10;i++){
      const v=-46.5+i*6.64
      stallRow(m,-30.5+.211*(v+51),-.75,v,west[i],i)
      stallRow(m,2.75,52-.432*(v+51),v,east[i],13+i)
    }
    flowers(m,-31.2,-.75,9)
    flowers(m,2.75,47.93,14)
  })
}
