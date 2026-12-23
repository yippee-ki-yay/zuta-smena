import {sin,cos,tau,pi,lerp} from './kit.mjs'
import {outer,inner} from './marakana-rings.mjs'
import {edge,word,lightbox} from './banovo-kit.mjs'
import {playingField} from './marakana-field.mjs'
import {stand} from './marakana-west.mjs'
import {ground} from './ground.mjs'

// The measured half-way line points 18.009 degrees north of east.
const X=387.17,Z=2980.94,yaw=Math.atan2(-21.43,65.92)
const map=([x,z])=>[(x-X)*cos(yaw)+(z-Z)*sin(yaw),(z-Z)*cos(yaw)-(x-X)*sin(yaw)]
const height=([x,z])=>ground(X+x*cos(yaw)-z*sin(yaw),Z+z*cos(yaw)+x*sin(yaw))
const floor=Math.max(...inner.map(height))+.057
const grade=(x,z)=>height([x,z])-floor
const concrete=0xb9b5ab,roof=0xdad7cf,under=0x928983,scarlet=0xc22d38,white=0xeae7dc

function publicBays(m,p,q,t,j){
  const plan=a=>{const [x,,z]=a.point(a.r,0);return [x,z]}
  const base=(p.base+q.base)*.5
  edge(m,plan(p),plan(q),w=>{
    const x=w*.548,width=w*.742
    // Glimpses of the internal galleries are separated by concrete landings.
    for(let level=0;level<4;level++){
      const h=10.524-4.235*level
      if(h<base+4.179)continue
      const rail=level%2?0x8d4541:0xbeb8ae
      m.box(rail,x,h-.682,.129,width+.605,.74,.32,'b')
      if(!m.near)continue
      for(let i=0;i<6;i++)m.wall(0x938a7c,x+width*(i/5-.5),h+.235,.223,.102,1.427)
      m.wall(0xaaa597,x,h+.912,.248,width,.121)
      if((j+level)%3===0)m.lit(()=>m.wall(0xe3cda6,x,h+.986,.135,width*.483,.102))
    }
    if(!m.near)return
    m.box(j%3?0x7d776e:0x918779,x,base+1.009,.185,width+.376,5.904,.349,'bd')
    const opening=width*.85
    if(j%4===2){
      m.wall(0x565453,x,base+1.122,.389,opening,5.358)
      for(let i=0;i<10;i++)m.wall(0x726d69,x,base-.843+i*.473,.425,opening,.059)
      return
    }
    m.wall(0x302d29,x,base+1.145,.391,opening,5.199)
    const bars=Math.round(opening/.367)
    for(let i=0;i<=bars;i++)m.wall(0x9a4d43,x+opening*(i/bars-.5),base+1.082,.439,.071,5.182)
    m.box(0x883333,x,base+1.063,.449,opening,.097,.139,'b')
    m.box(0x9c3735,x,base+3.787,.444,width,.438,.43,'b')
    if(j%4===1){
      const label=cos(t)>.605?'ЈУГ':cos(t)<-.605?'СЕВЕР':'ИСТОК'
      lightbox(m,x,base+3.74,.673,width*.765,.709,scarlet,label,white,.524)
    }
    if(j%4!==0)return
    m.box(0x5e5552,x,base+4.259,.736,width+.582,.176,1.661,'b')
    m.lit(()=>m.wall(0xe1c997,x,base+4.16,1.58,width*.567,.094))
  })
}

// Replace the outside of the press building by the line of the west stands.
// The street wing itself still uses the entire measured footprint.
const rim=[[-109.3,-59],[-111,-32],[-111.7,0],[-110.1,34],[-106.3,61],[-101.7,77],
  ...outer.slice(15,58),[-100.6,-81]]
function radius(loop,t){
  const a=sin(t),b=cos(t)
  let r=1e3
  for(let i=0;i<loop.length;i++){
    const [x,z]=loop[i],[X,Z]=loop[(i+1)%loop.length]
    const dx=X-x,dz=Z-z
    const det=a*dz-b*dx
    if(Math.abs(det)<1e-8)continue
    const u=(x*b-z*a)/det
    if(u<-.00001||u>1.00001)continue
    const k=(x*dz-z*dx)/det
    if(k>0)r=Math.min(r,k)
  }
  if(r>180)throw Error('Marakana ring did not cross ray '+t)
  return r
}

// One radial sample supplies the seat rake, roof and underside trusses,
// keeping their fascia and aisle endpoints coincident at both resolutions.
function section(t){
  const a=sin(t),b=cos(t)
  const r=radius(rim,t),q=radius(inner,t)
  const point=(radius,h)=>[a*radius,h,b*radius]
  const rise=13.06
  const seat=(s,h=0)=>point(lerp(q,r-5.68,s),1.087+rise*s+h)
  const canopy=(s,h=0)=>point(lerp(r+.338,q+4.292,s),16.711+s*.612+h)
  const base=grade(r*a,r*b)
  return {r,q,base,seat,canopy,point}
}

function stands(m,n){
  const stations=Array.from({length:n},(_,i)=>section(i*tau/n))
  const levels=m.near?16:3
  for(let j=0;j<n;j++){
    const p=stations[j],q=stations[(j+1)%n],t=(j+.5)*tau/n
    const underWest=sin(t)<-.72
    const base=Math.min(p.base,q.base)-1.65
    const outward=(col,b,t,r=0)=>m.face(col,p.point(p.r+r,b),q.point(q.r+r,b),q.point(q.r+r,t),p.point(p.r+r,t))
    const inward=(col,b,t,r=0)=>m.face(col,q.point(q.q+r,b),p.point(p.q+r,b),p.point(p.q+r,t),q.point(q.q+r,t))
    // The running track sits inside a low inner retaining wall.
    inward(0x763833,-.17,1.104)
    if(m.near&&j%2===0)m.lit(()=>inward(j%4===0?0x815157:0x6d8298,.279,.899,-.032))
    for(let k=0;k<levels;k++){
      const u=k/levels,v=(k+1)/levels,lift=m.near?.26:.15
      const fabric=sin(t)>.682?0xe7e5df:scarlet
      const col=m.near?m.shade(fabric,.084):fabric
      m.face(col,p.seat(v),q.seat(v),q.seat(u,lift),p.seat(u,lift))
      m.lit(()=>m.face(fabric===scarlet?0x81212c:0x969390,q.seat(u),p.seat(u),p.seat(u,lift),q.seat(u,lift)))
    }
    if(m.near&&j%2===0){
      const a=section(tau*(j+.132)/n)
      m.face(white,p.seat(1,.385),a.seat(1,.385),a.seat(0,.385),p.seat(0,.385))
      const u=section(tau*(j+.444)/n)
      m.face(0x4c3e3b,a.seat(.882,.396),u.seat(.882,.396),u.seat(.778,.396),a.seat(.778,.396))
    }
    // Concrete concourse and projecting lip underneath the rain canopy.
    outward(0x88837a,base,12.197)
    outward(concrete,12.192,14.336,.113)
    outward(0x514d48,14.302,16.681,-.261)
    m.face(0xa4998b,p.point(p.r+.113,14.344),q.point(q.r+.113,14.344),q.seat(1),p.seat(1))
    m.face(under,p.canopy(1,-.318),q.canopy(1,-.318),q.canopy(0,-.318),p.canopy(0,-.318))
    m.face(roof,p.canopy(0),q.canopy(0),q.canopy(1),p.canopy(1))
    m.face(white,p.canopy(0,-.327),q.canopy(0,-.327),q.canopy(0),p.canopy(0))
    m.face(white,q.canopy(1,-.318),p.canopy(1,-.318),p.canopy(1),q.canopy(1))
    if(!underWest)publicBays(m,p,q,t,j)
    if(!m.near)continue
    // Closed-box ribs and the dark voids between the concrete rakers.
    if(!underWest){
      const a=section(tau*(j+.193)/n)
      m.face(0x453d37,a.point(a.r+.069,base),q.point(q.r+.069,base),q.point(q.r+.069,11.877),a.point(a.r+.069,11.877))
      m.rod(0xa0998d,p.point(p.r-1.214,base),p.point(p.r+.427,13.127),.621,4)
      m.rod(0xd5cfc0,p.point(p.r,13.984),p.point(p.r,16.541),.193,4)
      for(const h of [4.626,8.741])if(h>base+.49){
        outward(0xadaba3,h,h+.452,.265)
        outward(0x6c6257,h-.28,h,.219)
      }
      m.rod(0x737371,p.canopy(0,-.417),p.canopy(1,-.417),.192,4)
      m.rod(0xb7b3a9,p.point(p.r-.155,14.234),p.canopy(.581,-.384),.136,4)
      m.rod(0xb2afa6,p.canopy(.008,.064),p.canopy(.991,.064),.109,4)
      m.lit(()=>m.face(0xf8edca,q.canopy(.991,-.488),p.canopy(.991,-.488),p.canopy(.991,-.219),q.canopy(.991,-.219)))
    }
  }
  if(m.near){
    // The seat mosaic lies directly on the rake. Curve the lettering over
    // the actual stand rather than closing the stadium with a flat panel.
    const onSeats=(t,breadth,ink,label,size,stroke)=>{
      const point=([x,h])=>{
        const s=section(t-x/breadth)
        return s.seat(.311+h/35,.59)
      }
      const surface={face:(col,a,b,c,d)=>m.face(col,point(a),point(b),point(c),point(d))}
      m.lit(()=>word(surface,ink===white?0xc9c4ba:ink,label,0,0,0,size,stroke,1.192))
    }
    onSeats(pi,116,white,'ДЕЛИЈЕ',13.588,.226)
    onSeats(pi/2,81,0x3179af,'ГАЗПРОМ',12.246,.235)
  }
}

function floodlights(m){
  for(const [x,z]of [[-102.451,-91.194],[-96.416,91.236],[76.46,-91.312],[77.723,91.317]]){
    const bottom=grade(x,z)-1.027,h=46.647
    m.at(x,0,z,Math.atan2(x,-z),()=>{
      m.lathe(concrete,0,0,0,[[1.844,bottom],[1.844,bottom+2.86],[1.158,bottom+3.29],[.59,h-4.776]],m.near?10:6)
      m.box(0xa49e94,0,h-.879,-.317,8.527,9.834,.882)
      m.box(0x454643,0,h-.869,.274,8.112,9.529,.341)
      if(!m.near)return m.lit(()=>m.wall(0xeaf6ff,0,h-.846,.521,7.55,9.173))
      m.rod(0x686967,[-1.74,h-7.505,.612],[-1.74,h+4.717,.612],.054,4)
      for(let i=0;i<7;i++)for(let k=0;k<9;k++){
        const u=(i-3)*1.125,y=h-.866+(k-4)*1.046
        m.lit(()=>m.wall((i*31+k*13)%7?0xf5fdff:0xc2ddf1,u,y,.482,.973,.888))
      }
      for(let k=-2;k<=2;k++){
        m.box(0x767573,0,h-.933+k*2.116,-.819,8.629,.209,.357,'f')
        m.box(white,0,h-.842+k*2.116,-1.02,7.997,.186,.152,'f')
      }
      for(const s of [-1,1])m.rod(0x99958d,[0,h-7.471,-.622],[s*3.843,h+3.33,-1.021],.137,4)
      m.lit(()=>m.drum(0xe24136,0,h+4.229,-.268,.185,.403,6))
    })
  }
}

export default function build(m){
  m.at(X-371,floor-ground(371,2982),Z-2982,yaw,()=>{
    m.plan(0x704940,inner,-.924,-.034)
    playingField(m)
    stands(m,m.near?84:36)
    stand(m,grade,map)
    floodlights(m)
  })
}
