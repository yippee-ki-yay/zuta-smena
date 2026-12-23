/**
 * Short-wheelbase 125 cc delivery scooter. The cast wheels, trailing
 * transmission, step-through floor and two-piece upholstery are original
 * traffic geometry. The rider is mounted separately, in these same metres.
 */
import { Model, PI, sin, cos, abs, min, max, sat, mix, v, dx, dy, dz, signs, shade,
  white, black, rubber, silver, BODY, MATTE, STEEL, BRAKE, PLATE, LOW_BEAM, DRL } from './kit.mjs'

const TURN=41,MIRROR=42
const forward=-.694,aft=.645,deck=.257
const silverEdge='d8dcdf', alloy='8d9093', graphite='353639',iron='4c4c50',seal='17191b'
const blend=(a,b,t)=>a.clone().lerp(b,t)
const shape=(c,k=.68)=>abs(c)<1e-9?0:Math.sign(c)*abs(c)**k

// Rounded, pressed cross sections defined by ordinate, lower and upper
// extremities, and half-width. Preserve hard seams at the floor and saddle.
const legshield=[
  [.192,-.408,-.242,.12],[.239,-.416,-.268,.17],[.299,-.426,-.315,.182],
  [.402,-.463,-.339,.183],[.512,-.536,-.354,.178],[.577,-.641,-.373,.208],
  [.686,-.707,-.393,.219],[.802,-.71,-.418,.224],[.887,-.665,-.431,.204],
  [.942,-.605,-.434,.151],[.973,-.556,-.441,.078]
]
const housing=[
  [-.026,.333,.562,.067],[-.004,.277,.645,.117],[.039,.232,.684,.142],
  [.104,.207,.691,.155],[.204,.206,.708,.174],[.292,.255,.717,.192],
  [.372,.359,.733,.205],[.454,.489,.764,.208],[.571,.522,.777,.209],
  [.677,.544,.782,.19],[.765,.577,.765,.151],[.838,.616,.718,.089],[.852,.645,.703,.052]
]
const seat=[
  [-.021,.664,.717,.034],[-.004,.661,.741,.104],[.051,.667,.759,.136],
  [.122,.674,.771,.149],[.223,.68,.774,.155],[.292,.694,.782,.168],
  [.358,.718,.808,.18],[.445,.728,.826,.188],[.589,.75,.835,.179],
  [.692,.749,.821,.138],[.737,.744,.803,.085],[.748,.758,.792,.04]
]
const bars=[
  [.962,-.571,-.408,.085],[.99,-.611,-.354,.132],[1.029,-.627,-.334,.181],
  [1.067,-.609,-.335,.198],[1.098,-.552,-.348,.188],[1.12,-.473,-.365,.123]
]
function section(rows,q){
  let i=1
  while(i<rows.length-1&&q>rows[i][0])i++
  const a=rows[i-1],b=rows[i],t=sat((q-a[0])/(b[0]-a[0]))
  return a.map((x,j)=>mix(x,b[j],t))
}
function shellPoint(rows,s,u,q,vertical,delta=0){
  const [,lo,hi,w]=section(rows,q)
  const x=s*shape(sin(PI*u))*(w+delta)
  const h=mix(lo-delta,hi+delta,.5-.5*shape(cos(PI*u)))
  return vertical?v(x,q,h):v(x,h,q)
}
function shell(m,level,shapeRows,vertical,body,style,rear=false){
  // Both seat and lower fairing must continue through the rider's
  // contact stations even when the mesh is simplified at distance.
  const keep=shapeRows===seat?[0,3,6,9,11]:shapeRows===housing?[0,3,6,10,12]:
    shapeRows===legshield?[0,3,7,10]:[0,shapeRows.length>>1,shapeRows.length-1]
  const rows=shapeRows.filter((_,i)=>level===0||keep.includes(i)||level===1&&i%2===0)
  const n=level===0?12:level===1?6:3
  for(const s of signs){
    const hint=u=>vertical?v(s*sin(PI*u),0,-cos(PI*u)):v(s*sin(PI*u),-cos(PI*u),0)
    const point=(u,q)=>shellPoint(rows,s,u,q,vertical)
    const start=rear?.62:0
    m.grid(n,rows.length-1,(u,t,i,j)=>point(u,rows[j][0]),
      (u,t)=>shade(body,vertical?.75+.25*sat(t*1.63):.68+.32*sat(u*1.4)),hint,style)
    if(rear&&level!==2){
      m.grid(n/2,rows.length-1,(u,t,i,j)=>shellPoint(rows,s,mix(start,1,u),rows[j][0],vertical,.004),
        u=>shade(rubber,.71+.29*u),u=>hint(mix(start,1,u)),MATTE)
    }
    for(const e of [-1,1]){
      const q=e<0?rows[0][0]:rows.at(-1)[0]
      const center=.5*(section(rows,q)[1]+section(rows,q)[2])
      m.grid(n,1,(u,t)=>{
        const p=point(u,q)
        return blend(vertical?v(0,q,center):v(0,center,q),p,t)
      },body,vertical?dy(e):dz(e),style)
    }
  }
}

// Round tube with degree of taper and sealed ends. Basis vectors follow
// the axis so a brake hose and swingarm can use the same small primitive.
function tube(m,p,q,r,col,kind=MATTE,b=r,n=8){
  const axis=q.clone().sub(p).normalize()
  const x=axis.clone().cross(abs(axis.y)>.93?dz():dy()).normalize()
  const y=axis.clone().cross(x).normalize()
  const ring=(u,t,d=1)=>blend(p,q,t).addScaledVector(x,d*cos(2*PI*u)*mix(r,b,t))
    .addScaledVector(y,d*sin(2*PI*u)*mix(r,b,t))
  m.grid(n,1,(u,t)=>ring(u,t),col,u=>x.clone().multiplyScalar(cos(2*PI*u)).addScaledVector(y,sin(2*PI*u)),kind)
  for(const end of [0,1])m.grid(n,1,(u,t)=>ring(u,end,t),col,axis.clone().multiplyScalar(2*end-1),kind)
}

function wheel(m,level,axle,r){
  const front=axle===forward,near=level===0,far=level===2
  const n=near?24:far?7:11
  if(!far)m.pivot=[r,axle]
  const p=(x,a,d)=>v(x,r+cos(a)*d,axle+sin(a)*d)
  const q=(a,d,x=0)=>p(x,a,d)
  function roll(x1,x2,r1,r2,col,kind=MATTE){
    m.grid(n,1,(u,t)=>p(mix(x1,x2,t),PI*2*u,mix(r1,r2,t)),col,
      u=>v(r1-r2,(x2-x1)*cos(PI*2*u),(x2-x1)*sin(PI*2*u)),kind)
  }
  const w=front?.048:.056
  roll(-w*.53,w*.53,r,r,'282a2f')
  for(const s of signs){
    const rings=near?[[.53*w,r],[.826*w,r-.009,'242629'],[w,r-.022,'22242a'],[w,.187,'26272c'],
      [.913*w,.166,'19191b'],[.945*w,.162,silver,STEEL],[.94*w,.154,silverEdge,STEEL],
      [.833*w,.144,iron,STEEL],[.826*w,.137,'292d31',STEEL]]:
      far?[[.53*w,r],[w,.132,rubber],[w,0,'747579',STEEL]]:
      [[.53*w,r],[w,.217,'24262a'],[w,.153,rubber],[w,.135,silver,STEEL],[.02,0,'434348',STEEL]]
    for(let j=1;j<rings.length;j++){
      const [x,d,col,kind]=rings[j],[a,b]=rings[j-1]
      if(s>0)roll(a,x,b,d,col,kind)
      else roll(-x,-a,d,b,col,kind)
    }
  }
  if(near){
    roll(w*.83,-w*.83,.137,.137,iron,STEEL)
    roll(-.048,.048,.049,.049,iron,STEEL)
    for(const s of signs){
      if(s>0){
        roll(.048,.05,.049,.033,alloy,STEEL)
        roll(.05,.05,.033,0,graphite)
      }else{
        roll(-.05,-.048,.033,.049,alloy,STEEL)
        roll(-.05,-.05,0,.033,graphite)
      }
      for(let i=0;i<5;i++)for(const t of signs){
        const a=i*PI*.4+.08
        m.grid(2,3,(u,f)=>p(s*(.033-.008*f),a+.077*f+t*mix(.063,.202,f)+mix(.31,.055,f)*(u-.5),mix(.042,.141,f)),
          (u,f)=>u===.5?silverEdge:alloy,dx(s),STEEL)
      }
    }
    if(front){
      // Stainless drilled rotor. Only the disc and fasteners rotate.
      roll(.051,.051,.108,.067,'b8b5b1',STEEL)
      roll(.05,.05,.067,.04,graphite)
      for(let i=0;i<20;i++){
        const a=PI*i/10
        m.grid(1,1,(u,t)=>q(a+u*.059,.093+t*.006,.052),black,dx(1))
      }
    }
    for(const s of signs)for(let j=0;j<23;j++){
      const a=j*2*PI/23
      m.grid(1,1,(u,t)=>q(a+.036*t+.127*u,r+.0006-.007*u,s*w*(.23+.56*u)),'17181b',
        v(s*.4,cos(a),sin(a)))
    }
  }
  m.pivot=null
}

function chassis(m,level,r){
  const near=level===0,far=level===2
  for(const z of [forward,aft])wheel(m,level,z,r)
  // Steered front mudguard, set clear of both the tyre and fairing.
  const mudguard=(u,t,d=0)=>{
    const a=mix(-1.237,.918,t),w=.08*(.74+.26*sin(PI*t))
    const radius=.292-.031*abs(2*u-1)**2-d
    return v((2*u-1)*w,r+cos(a)*radius,forward+sin(a)*radius)
  }
  const hint=(u,t)=>v(u-.5,cos(mix(-1.237,.918,t)),sin(mix(-1.237,.918,t)))
  m.grid(near?12:far?3:5,near?15:far?3:5,(u,t)=>mudguard(u,t),white,hint,BODY)
  if(near){
    m.grid(12,15,(u,t)=>mudguard(u,t,.009),iron,(u,t)=>hint(u,t).negate())
    for(const e of [0,1]){
      m.grid(15,1,(u,t)=>mudguard(e,u,.009*t),'e2e2e2',dx(2*e-1),BODY)
      m.grid(12,1,(u,t)=>mudguard(u,e,.009*t),'f3f3f3',dz(2*e-1),BODY)
    }
  }
  for(const s of signs){
    const foot=v(s*.072,.209,forward-.008),crown=v(s*.078,.733,-.568)
    if(near){
      const cut=q=>blend(foot,crown,q)
      tube(m,foot,cut(.46),.025,graphite,STEEL,.022,10)
      tube(m,cut(.44),cut(.49),.026,black)
      tube(m,cut(.485),crown,.016,silverEdge,STEEL)
      tube(m,v(.043*s,r,forward),v(.101*s,r,forward),.014,silver,STEEL,.014,6)
      tube(m,v(.062*s,r,aft),v(.128*s,r,aft),.013,silver,STEEL,.013,6)
    }else if(!far)m.rod(foot,crown,.046,alloy,STEEL)
  }
  if(far){
    m.rod(v(0,.241,forward),v(0,.738,-.55),.064,graphite)
    m.rod(v(0,.271,.179),v(0,.246,aft),.144,graphite)
    return
  }
  // Rear subframe, CVT on the left and exhaust on the right.
  for(const s of signs){
    m.rod(v(.093*s,.255,.153),v(.093*s,.241,aft),.061,graphite)
    const p=v(.085*s,.296,.654),q=v(.111*s,.588,.474)
    if(near){
      tube(m,p,q,.015,alloy,STEEL)
      const axis=q.clone().sub(p).normalize(),other=axis.clone().cross(dx()).normalize()
      function coil(u,t){
        const angle=u*17*PI
        return blend(p,q,.112+.795*u).addScaledVector(dx(),.026*cos(angle))
          .addScaledVector(other,.026*sin(angle)).addScaledVector(axis,.007*t)
      }
      m.grid(84,1,coil,'9b3830',u=>dx(cos(u*17*PI)).addScaledVector(other,sin(u*17*PI)),STEEL)
    }else m.rod(p,q,.032,alloy,STEEL)
  }
  const motor=[
    [.166,.154,.314,.061],[.241,.127,.343,.081],[.31,.145,.302,.069],
    [.476,.171,.277,.051],[.605,.165,.338,.063],[.695,.179,.314,.056],[.752,.204,.28,.033]
  ]
  const start=m.verts.length
  shell(m,level,motor,false,graphite,STEEL)
  for(let j=start;j<m.verts.length;j++)m.verts[j].p.x-=.107
  const pipeStart=v(.135,.18,.347),pipeEnd=v(.145,.329,.859)
  if(!near){
    m.rod(pipeStart,pipeEnd,.104,iron,STEEL)
    return
  }
  tube(m,pipeStart,pipeEnd,.055,'45444a',STEEL,.072,14)
  tube(m,pipeEnd,v(.145,.338,.89),.069,alloy,STEEL,.049,14)
  tube(m,v(.145,.338,.889),v(.145,.34,.894),.035,black,MATTE,.031,14)
  m.grid(10,6,(u,t)=>{
    const p=blend(pipeStart,pipeEnd,mix(.304,.894,u))
    return p.add(v(.069+.007*sin(u*PI)-.023*(2*t-1)**2,.107*(t-.5),0))
  },silverEdge,dx(1),STEEL)
  for(const u of [.393,.823]){
    const p=blend(pipeStart,pipeEnd,u)
    tube(m,p.clone().addScaledVector(dx(),.067),p.clone().addScaledVector(dx(),.08),.008,iron,STEEL,.007,6)
  }
  for(const z of [.216,.633]){
    tube(m,v(-.136,.239,z),v(-.178,.239,z),.079,'4c4c4e',STEEL,.067,14)
    for(let i=0;i<6;i++){
      const angle=i*PI/3
      const p=v(-.177,.239+.057*cos(angle),z+.057*sin(angle))
      tube(m,p,p.clone().addScaledVector(dx(-1),.007),.006,silver,STEEL,.006,5)
    }
  }
  m.box(.064,.267,forward+.082,.04,.083,.058,'9e3026',STEEL)
  m.rod(v(.079,.307,forward+.087),v(.081,.607,forward+.142),.008,black)
  m.rod(v(-.112,.185,.13),v(-.124,.133,.383),.018,iron,STEEL)
}

function body(m,level){
  const near=level===0,far=level===2
  shell(m,level,legshield,true,white,BODY,true)
  shell(m,level,housing,false,white,BODY)
  shell(m,level,seat,false,'252429',MATTE)
  m.box(0,.21,-.113,.348,.087,.507,black)
  // A ribbed, flat rubber floor. Shoes have clearance between the saddle
  // and the back of the leg shield, including at the leading toe.
  m.box(0,deck-.005,-.107,.354,.01,.493,'323136')
  for(const s of signs){
    if(!far){
      m.grid(near?10:3,near?4:1,(u,t)=>{
        const x=.156+.029*t-.009*t*t
        return v(s*x,mix(.155,.239,t)+.012*(2*u-1)**4,mix(-.367,.201,u))
      },white,dx(s),BODY)
    }
    if(!near)continue
    for(let j=0;j<5;j++){
      const x=.049+j*.026
      m.box(x*s,.256,-.131,.009,.002,.403,'17181c')
    }
    const cheek=(u,t,o)=>shellPoint(housing,s,.352+.129*t,.193+u*.527+.058*t,false,o)
    m.grid(14,2,(u,t)=>cheek(u,.5+(t-.5)*sin(PI*u),.005),seal,dx(s))
    m.grid(14,1,(u,t)=>cheek(u,.48+.19*t*sin(PI*u),.008),silver,dx(s),STEEL)
    // Passenger grab rail sweeps up into a small rack behind the seat.
    const rail=t=>v(s*(.21-.095*t**4),.746+.095*sin(PI*t*.894),.474+.351*t)
    for(let i=0;i<8;i++)tube(m,rail(i/8),rail((i+1)/8),.016,alloy,STEEL,.016,6)
    const seam=(u,t)=>shellPoint(seat,s,.596+t*.033,mix(-.004,.741,u),false,.003)
    m.grid(20,1,seam,'71675c',dx(s))
    // Amber blade embedded in a separate lens on each side of the apron.
    const lamp=(u,t,scale,o)=>{
      const h=mix(.645,.885,t)
      const w=(.022+.086*sin(PI*t)**.73)*scale
      return shellPoint(legshield,s,.254+.145*t+(u-.5)*w,h,true,o)
    }
    m.grid(4,10,(u,t)=>lamp(u,t,1.26,.004),iron,v(s,.1,-1))
    m.grid(4,10,(u,t)=>lamp(u,t,.89,.008),'ef8a23',v(s,.1,-1),TURN)
    m.grid(1,9,(u,t)=>lamp(.005+u*.144,t,.96,.011),silverEdge,v(s,.1,-1),STEEL)
    for(let i=0;i<3;i++){
      m.grid(7,1,(u,t)=>shellPoint(legshield,s,.076+.107*u,.702+i*.028+.033*u+.011*t,true,.006),
        black,dz(-1))
    }
  }
  if(near){
    m.box(0,.787,.811,.236,.025,.029,alloy,STEEL)
    m.box(0,.816,-.712,.044,.065,.014,silverEdge,STEEL)
    m.box(0,.816,-.721,.036,.057,.005,graphite)
    m.rod(v(-.012,.829,-.725),v(0,.809,-.725),.005,silver,STEEL)
    m.rod(v(.012,.829,-.725),v(0,.809,-.725),.005,silver,STEEL)
  }
  // Integrated brake lens, side indicators and splash guard above a
  // two-line BG plate. The two sections reuse the same registration ID.
  const tail=(u,t,d=0)=>v((u-.5)*(.269+.06*t),.601+.118*t,.883-.064*(2*u-1)**2+d)
  m.grid(near?16:far?2:6,near?3:1,(u,t)=>tail(u,t,-.008),rubber,dz(1))
  if(!far)for(const e of [0,1]){
    m.grid(near?12:4,1,(u,t)=>tail(u,e,-.008-.083*t),graphite,dy(e*2-1))
    m.grid(2,1,(u,t)=>tail(e,u,-.008-.106*t),iron,dx(e*2-1))
  }
  m.grid(near?16:far?2:6,near?4:1,(u,t)=>tail(.176+.648*u,.11+.801*t),
    white,dz(1),BRAKE)
  for(const s of signs)m.grid(near?4:1,1,(u,t)=>tail(.5+s*(.352+.117*u),.144+.744*t),
    'ed8b19',v(s*.5,0,1),TURN)
  const guard=(u,t,d=0)=>v((u-.5)*(.173+.033*t),.279+.345*t,.963-.13*t*t+d)
  m.grid(near?4:1,near?7:2,(u,t)=>guard(u,t),rubber,dz(1))
  if(!far){
    m.grid(1,near?7:2,(u,t)=>guard(u,t,-.018),rubber,dz(-1))
    for(const s of signs)m.grid(near?9:2,1,(u,t)=>{
      const p=guard(s<0?0:1,u)
      return v(p.x,p.y,p.z-.058*t)
    },rubber,dx(s))
    for(const top of [false,true]){
      const first=m.verts.length
      m.grid(1,1,(u,t)=>guard(.063+.874*u,.183+.187*(t+(top?1:0)),.011),white,dz(1),PLATE)
      for(let j=first;j<m.verts.length;j++){
        const q=m.verts[j]
        q.u=top?.394*q.u:.395+.605*q.u
      }
    }
    m.box(0,.487,.932,.138,.019,.065,graphite)
    m.box(0,.31,.964,.084,.018,.012,'b51e19')
  }
}

function cockpit(m,level){
  const near=level===0,far=level===2
  shell(m,level,bars,true,white,BODY)
  // Swept dual optic, with a chrome brow and central daylight strip.
  const lamp=(u,t,o,pad=0)=>{
    const k=2*u-1
    const y=1.004+.084*t-.009*k*k+pad*(2*t-1)
    const x=k*(.079+.043*t+pad)
    // Inverse of the pressed section used for the steering cover. The
    // optical surface stays clear at both swept-back outer shoulders.
    const [,lo,hi,w]=section(bars,y)
    const profile=sat(1-(abs(x)/w)**(2/.68))**.34
    return v(x,y,mix(lo,hi,.5-.5*profile)-o)
  }
  const n=near?16:far?2:5
  const offset=near?.006:far?.009:.008
  m.grid(n,near?7:2,(u,t)=>lamp(u,t,offset,.009),iron,dz(-1))
  m.grid(n,near?7:2,(u,t)=>lamp(u,t,offset+.006),white,dz(-1),LOW_BEAM)
  if(near){
    tube(m,v(0,.942,-.495),v(0,1.004,-.491),.058,black)
    m.grid(n,1,(u,t)=>lamp(u,.894+.085*t,.014),white,dz(-1),DRL)
    m.grid(n,1,(u,t)=>lamp(u,.03+.055*t,.014),silverEdge,dz(-1),STEEL)
    // Instrument cowl facing the rider and a small tinted flyscreen.
    m.grid(16,5,(u,t)=>{
      const k=2*u-1
      return v(.128*k,1.081+.119*(1-.28*k*k)*t,-.535+.048*k*k+.074*t)
    },'23343c',v(0,.48,-1),STEEL)
    m.grid(12,3,(u,t)=>{
      const k=2*u-1
      return v(.118*k,1.075+.052*t-.015*k*k,-.323-.073*t-.032*k*k)
    },'1c232a',v(0,.55,1))
    m.rod(v(.001,1.084,-.326),v(-.028,1.108,-.351),.004,'ed6425')
  }
  for(const s of signs){
    // Grip centre = (±.320, 1.059, -.369). Allow a hand to wrap behind
    // the bar without intersecting the brake lever or the switch housing.
    const g=x=>v(s*x,1.059,-.369+.114*(x-.32))
    const base=g(.187),switches=g(.257),tip=g(.383)
    if(near){
      tube(m,v(s*.134,1.057,-.422),switches,.015,alloy,STEEL)
      tube(m,switches,tip,.017,'252429',MATTE,.017,12)
      tube(m,g(.373),g(.385),.018,graphite,STEEL)
      for(const x of [.265,.279,.293,.307,.321,.335,.349,.363]){
        m.grid(9,1,(u,t)=>g(x+t*.003).add(v(0,.018*cos(2*PI*u),.018*sin(2*PI*u))),
          '111218',u=>v(0,cos(2*PI*u),sin(2*PI*u)))
      }
      m.box(base.x+s*.036,base.y,base.z,.055,.058,.063,graphite)
      m.box(base.x+s*.046,base.y+.025,base.z+.027,.021,.013,.018,s===1?'cd3625':'494d50')
      const lever=t=>v(s*(.232+t*.138),1.036-.014*t,-.409-.041*sin(t*PI*.81))
      for(let i=0;i<4;i++)tube(m,lever(i/4),lever((i+1)/4),.006,silverEdge,STEEL,.006,6)
      tube(m,lever(1),lever(.923),.01,alloy,STEEL)
    }else m.rod(v(.105*s,1.055,-.397),tip,.036,rubber)
    const p=v(.173*s,1.075,-.445),q=v(.258*s,1.201,-.451)
    if(near){
      const joint=v(.189*s,1.158,-.441)
      tube(m,p,joint,.008,graphite,STEEL)
      tube(m,joint,q,.007,silver,STEEL)
      const mirror=(u,t,push=0)=>{
        const a=2*PI*u
        return v(s*(.301+.079*t*shape(cos(a))),1.213+.049*t*shape(sin(a))+.01*t*cos(a),
          -.452-.016*t*cos(a)+push)
      }
      const h=v(s*.25,.02,1)
      m.grid(16,4,(u,t)=>mirror(u,t,-.036+.031*t*t),rubber,h.clone().negate())
      m.grid(16,1,(u,t)=>mirror(u,1-.104*t,-.005+.01*t),graphite,h)
      m.grid(16,1,(u,t)=>mirror(u,t*.896,.004),'a7c3d2',h,MIRROR)
    }else{
      m.rod(p,q,.012,alloy,STEEL)
      m.box(.305*s,1.211,-.455,.139,.083,.025,rubber)
    }
  }
}

export function scooter(level,dim){
  const m=new Model()
  chassis(m,level,dim.radius)
  body(m,level)
  cockpit(m,level)
  return m
}
