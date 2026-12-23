import {rad,pi,lerp,mix} from './kit.mjs'
import {edge,sides} from './slavija-nw-common.mjs'
import {sign} from './lettering.mjs'
import {raw,hoarding,scaffold,stoneGrid,podium,ridge} from './slavija-nw-sitework.mjs'

const origin=[429,656],ivory=0xf4eddf,iron=0x636463
const high=13,lower=10,top=ridge(high)
const a=[-48.83,1.12],b=[-29.87,1.5],c=[-29.11,-13.79],d=[3.11,3.62]
const e=[15.95,11.79],f=[15,37.74],g=[45.2,37.98],h=[46.04,8.37]
const i=[6.11,-14.39],j=[-38.28,-39.59],k=[-42.77,-33.02],l=[-48.31,-33.05]
// Original vector illustration for the full-height construction scrim on
// Kralja Milutina. The pictured loggias use their own two-point projection.
function scrim(m,w) {
  const half=w/2
  const print=(side)=>{
    const pt=(s,v,z)=>{
      const u=s/(1+.25*Math.abs(s))
      return [-.63+14.08*u,4.04+v*(top-11.89)-Math.abs(u)*(.81+6.55*v),z]
    }
    function strip(col,l,r,b,t,z){
      if(side<0)[l,r]=[-r,-l]
      m.face(col,pt(l,b,z),pt(r,b,z),pt(r,t,z),pt(l,t,z))
    }
    const x0=side>0?.903:1
    strip(side>0?0x665e58:0x615c61,0,x0,.006,.994,.941)
    if(side>0)strip(0x625f60,.901,1.47,.002,.554,.937)
    const count=m.near?8:5
    for(let i=0;i<13;i++){
      const y=.076+i*.0697,terrace=i===9||i===10||i===12
      const window=side>0?0xc8bda7:0xb1a799
      const base=i%4===0?0x8e7e74:0x7a7476
      const metal=terrace?0xb4a998:base
      strip(0x524d52,0,x0,y,y+.066,.96)
      strip(metal,0,x0,y+.055,y+.071,.972)
      strip(0x938478,0,x0,y+.051,y+.056,.98)
      for(let col=0;col<count;col++){
        const scale=x0/count,u=col*scale
        const c=m.random()<(terrace?.73:.49)?window:0x7a7270
        strip(m.shade(c,.158),u+.142*scale,u+.864*scale,y+.002,y+.05,1.013)
        if(m.near){
          strip(m.shade(0x544c4b),u+.421*scale,u+.517*scale,y+.002,y+.051,1.03)
          strip(m.shade(metal),u,u+scale*.154,y-.001,y+.062,1.041)
        }
      }
    }
    strip(0x554e50,.013,.109,.03,.714,1.051)
    strip(0xbeb098,0,.024,.03,.975,1.06)
  }
  m.wall(0x2b2e33,0,3,.031,w,10)
  for(let t=0;t<=6;t++)m.box(0x988c7e,(t-3)*(w-.57)/6,3,.248,.57,10,.573,'btd')
  const rows=12
  for(let t=0;t<rows;t++){
    const y=lerp(4,top,t/rows),dy=(top-4)/rows
    m.wall(mix(0xb6a394,0x7683a3,t/(rows-1)),0,y+dy*.5,.841,w,dy)
  }
  print(-1);print(1)
  const adwhite=0xf8f4f1
  sign(m,adwhite,'KINGS',-7.67,top-3.15,1.096,1.29,.148,0,1.19)
  sign(m,adwhite,'CIRCLE',-7.64,top-4.68,1.095,1.19,.143,0,1.14)
  sign(m,adwhite,'SCHUCO',8.64,top-3.532,1.096,1.504,.158)
  if(m.near){
    for(const k of [-.16,.16])m.wall(adwhite,9.5+k,top-1.758,1.1,.176,.178)
    m.wall(adwhite,-5.45,top-1.912,1.102,.13,.321)
    sign(m,0xe6d6bf,'RESIDENCES',-7.74,top-5.477,1.102,.42,.14,0,1.51)
    sign(m,adwhite,'ALUMINIUM',8.64,top-4.78,1.09,.519,.12,0,1.28)
    sign(m,adwhite,'KINGS CIRCLE',7.375,6.732,1.09,.822,.102)
    sign(m,ivory,'RESIDENCES',7.326,5.757,1.09,.43,.134,0,1.422)
    for(const [x,y,sc] of [[-12.83,top-3.14,1.257],[.631,6.862,.79]]){
      m.arch(adwhite,x,y,1.14,sc,sc,.067,0,23,0,0,2*pi)
      sign(m,adwhite,'K',x,y-.59*sc,1.155,1.175*sc,.098)
    }
    for(let s=0;s<w;s+=1.83)m.wall(0x656974,s-half,top-.682,.899,.051,1.59)
    for(let s=0;s<4;s++)m.wall(0x87888d,0,top-.129-s*.354,.916,w,.041)
  }
  for(const side of sides)m.at(side*half,0,.018,-side*pi/2,()=>{
    m.wall(0xbcbdbc,0,(top+4)*.5,.153,1.73,top-4)
    if(m.near)for(let i=0;i<4;i++)sign(m,0x425275,'ROMA',.46,10.3+i*9.86,.233,1.098,.173,0,1.113,pi/2)
  })
}
// Insulating membrane and tie-down seams on the north return.
function wrap(m,w,n) {
  const top=ridge(n)
  const num=Math.ceil(w/2.21),dx=w/num
  for(let j=0;j<num;j++){
    const x=(j-(num-1)*.5)*dx
    m.wall(m.shade(0xbcbcb6,.041),x,(top+1.78)*.5,.242,dx,top-1.78)
    m.wall(0xa8a9a4,x-dx*.5,(top+1.78)*.5,.279,.054,top-1.78)
    if(m.near&&j%2===1)
      for(let i=0;i<3;i++)sign(m,0x535b6d,'ROMA',x+.42,7.966+i*11.53,.34,1.128,.183,0,1.13,pi/2)
  }
  if(m.near)for(let j=2.56;j<top;j+=2.087)m.wall(0x989993,0,j,.31,w,.042)
}


// Red hammerhead crane rising inside the court. Its machinery deck stays
// clear of the ten-storey block along Svetozara Markovića.
function crane(m,height) {
  const red=0xad4a37,oxide=0x7c392d,cable=0x555353,hook=0xd39835,white=0xbeb9a8
  const tube=(a,b,d=.055,c=red)=>m.rod(c,a,b,d,m.near?5:3)
  for(const s of sides)for(const t of sides)m.box(red,.865*s,height*.5-1,.865*t,.176,height+2,.176,'td')
  const count=m.near?22:13,dy=height/count
  for(let i=0;i<count;i++){
    const y=i*dy,a=i%2?.846:-.846
    for(const s of sides){
      tube([a,y,.865*s],[-a,y+dy,.865*s],.08)
      tube([.865*s,y,a],[.865*s,y+dy,-a],.08)
      if(m.near){
        m.box(oxide,0,y,.865*s,1.831,.092,.128)
        m.box(oxide,.865*s,y,0,.128,.092,1.831)
      }
    }
  }
  m.drum(iron,0,height-.034,0,1.49,.49,12)
  m.box(oxide,0,height+.432,0,4.112,.532,2.492)
  m.box(white,1.057,height+1.392,1.36,1.905,2.033,1.54)
  m.reflect(()=>m.box(0x375467,1.191,height+1.557,1.37,1.728,1.412,1.58))
  m.box(oxide,-5.691,height+.76,0,9.832,.304,2.39)
  for(let i=0;i<5;i++)m.box(m.shade(0xada99b),-8.02-i*.467,height+.291,0,.425,2.196,1.924)
  for(const s of sides){
    for(const t of sides)tube([s,height+1,t*.919],[0,height+6.91,t*.248],.101)
    tube([-9.27,height+1.031,s*.931],[0,height+6.91,s*.247],.051,cable)
    tube([24.18,height+2.283,s*.19],[0,height+6.91,s*.247],.049,cable)
    tube([0,height+.951,s*.75],[37.18,height+.951,s*.75],.109)
  }
  tube([0,height+2.299,0],[37.18,height+2.299,0],.121)
  for(let t=0;t<19;t++){
    const x=t*1.956,p=(t+1)*1.956
    for(const s of sides)tube([x,height+.95,s*.739],[p,height+2.295,0],.067)
    if(m.near)for(const s of sides)tube([p,height+.95,s*.739],[p,height+2.295,0],.054)
  }
  m.box(oxide,36.89,height+1.57,0,.46,1.42,1.55)
  m.box(cable,26.51,height+.85,0,1.618,.51,1.623)
  for(const s of sides)tube([26.51,height+.64,s*.5],[26.51,height-3.76,s*.1],.031,cable)
  m.box(hook,26.51,height-3.91,0,.48,.76,.52)
  m.lit(()=>{
    m.ball(0xf74521,0,height+6.98,0,.166,.217,.166,6,4)
    m.ball(0xe84d2d,36.87,height+2.364,0,.195,.17,.196,6,4)
  })
}
function east(m){
  // The high corner is set on the oblique line between the two courtyards.
  m.plan(0x363339,[d,e,f,g,h,i],-2.04,top,0x91918e)
  edge(m,e,f,w=>raw(m,w,high,{open:[0,4,7],bays:8,bright:true,hoist:false}))
  edge(m,f,g,w=>{
    raw(m,w,high,{open:[0,9],bays:10,scaff:false})
    m.at(-1.408,0,0,0,()=>scaffold(m,w-2.992,top,1.018,-1.21))
    hoarding(m,origin,w,1.844,true)
  })
  edge(m,g,h,w=>{scrim(m,w);hoarding(m,origin,w,1.198)})
  edge(m,h,i,w=>{
    raw(m,w,high,{open:[1,2,10],bays:14,bright:true,hoist:false})
    hoarding(m,origin,w,1.623,true)
  })
  edge(m,d,e,w=>raw(m,w,high,{accent:true,open:[1,3],bays:5,hoist:false}))
  // Side of upper floors revealed by the height change.
  edge(m,i,d,w=>m.at(0,ridge(lower)-podium,0,0,()=>raw(m,w,high-lower,{bays:6,open:[0,1],scaff:false})))
  m.box(0x978f86,26.97,top+.763,11.47,6.329,1.673,8.53,'d')
  m.box(0x696158,27.05,top+1.64,11.48,6.447,.182,8.68,'d')
}
function west(m){
  const top=ridge(lower)
  m.plan(0x383638,[a,b,c,d,i,j,k,l],-2.04,top,0x93918d)
  edge(m,a,b,w=>wrap(m,w,lower))
  edge(m,b,c,w=>raw(m,w,lower,{open:[1],bright:true,bays:5,hoist:false}))
  edge(m,c,d,w=>{
    raw(m,w,lower,{open:[3,9],bays:12,bright:true})
    m.at(-4.764,0,.358,0,()=>wrap(m,w*.486,lower))
  })
  edge(m,i,j,w=>{
    const cut=w*.43
    m.at((cut-w)*.5,0,0,0,()=>raw(m,cut,lower,{bays:7,accent:true,open:[2,6],hoist:false}))
    m.at(cut*.5,0,0,0,()=>stoneGrid(m,w-cut,lower,9))
    hoarding(m,origin,w,1.76,true)
  })
  edge(m,j,k,w=>raw(m,w,lower,{bays:3,accent:true,hoist:false}))
  edge(m,k,l,w=>raw(m,w,lower,{bays:2,open:[1],hoist:false}))
  edge(m,l,a,w=>{
    const cut=w*.182
    m.at((cut-w)*.5,0,0,0,()=>raw(m,cut,lower,{accent:true,bays:2,hoist:false}))
    m.at(-.13,0,0,0,()=>stoneGrid(m,w-2*cut,lower,7))
    m.at((w-cut)*.5,0,0,0,()=>raw(m,cut,lower,{open:[1],bays:2}))
    hoarding(m,origin,w,1.734)
  })
  for(const [x,z,side] of [[-34.623,-17.57,0],[-10.58,-11.98,29.631*rad]])m.at(x,top,z,side,()=>{
    m.box(0x907e70,0,.77,0,4.362,1.555,6.63,'d')
    m.box(0x776e68,0,1.634,0,4.608,.225,6.812,'d')
  })
}
export default function kingsCircle(m) {
  m.at(0,0,0,39.33*rad,()=>{
    east(m);west(m)
    m.at(-9.501,0,9.44,-142.7*rad,()=>crane(m,45.267))
    edge(m,[-5.56,37.27],f,w=>hoarding(m,origin,w,.312))
  })
}

