import {Builder,type P,type UV} from '../mesh'
import {mix} from '../geo'

const red=0xbf1a22, fresh=0xcf202b, burgundy=0x92131b, ivory=0xf1e8cd
const white=0xe9eae5, black=0x161b21, gasket=0x24292b, silver=0xaeaaa2, steel=0x50535b, blue=0x243a61
const sides=[-1,1]
const none=[0,0,1,1] as UV
const uv=(flipped=false):UV=>flipped?[1,0,0,1]:none
// The x axis is to the operator's right. Body origins lie at rail height.
function side(m:Builder,s:number,x:number,y:number,z:number,w:number,h:number,k:number,c=white,seed=0){
  const q=(u:number,v:number):P=>[x*s,y+h*v,z+w*u]
  const tex:UV=k===2?[seed+.001,0,seed+.999,1]:uv(s===1&&!(k>=10&&k<=13))
  m.quad(q(-.5,-.5),q(-.5,.5),q(.5,.5),q(.5,-.5),c,k,tex)
}
function circle(m:Builder,x:number,y:number,z:number,r:number,c:number,k:number,dir:number){
  const n=10
  for(let i=0;i<n;i++){
    const angle=Math.PI*2*i/n,a=Math.PI*2/n
    m.tri([x,y,z],[x+r*Math.cos(angle),y+r*Math.sin(angle),z],
      [x+r*Math.cos(angle+a),y+r*Math.sin(angle+a),z],c,k,[0,0,dir])
  }
}
function truck(m:Builder,z:number,axle:number,tatra:boolean,near:boolean){
  const radius=tatra?.339:.299
  m.box(0,.445,z,1.62,.26,2.64,0x313131)
  if(!near){
    for(const s of sides)m.box(0,radius,z+s*axle*.5,1.27,radius*1.91,radius*1.95,0x252728)
    return
  }
  for(const a of sides){
    const at=z+a*axle/2
    m.tube([-.576,radius,at],[.576,radius,at],.071,steel,6)
    for(const s of sides){
      const c=(t:number):P=>[s*t,radius,at]
      m.tube(c(.472),c(.601),radius,0x666667,14)
      m.tube(c(.466),c(.498),radius*1.04,steel,14)
      for(const [r,col,f] of [[1,0x505055,.599],[.82,0x27292d,.61],[.51,0x73716a,.616]]){
        for(let j=0;j<12;j++){
          const p=(k:number):P=>[f*s,radius*(1+r*Math.cos(k*Math.PI/6)),at+radius*r*Math.sin(k*Math.PI/6)]
          m.tri(c(f),p(j),p(j+1),col,0,[s,0,0])
        }
      }
      m.box(s*.754,.366,at,.31,.174,.322,0x39393a)
      m.box(s*.913,.372,at,.022,.11,.164,0x888684)
    }
  }
  for(const s of sides){
    m.box(s*.754,.245,z,.172,.074,1.105,steel)
    m.box(s*.721,.378,z,.19,.14,1.265,0x464441)
  }
}
function pan(m:Builder,z:number,base:number,near:boolean){
  m.box(0,base+.076,z,1.255,.169,1.496,0x59585b)
  for(const s of sides){
    for(const u of sides)m.box(s*.435,base+.216,z+u*.474,.143,.219,.145,0x705640)
    const p:P=[s*.34,base+.294,z],q:P=[s*.23,4.458,z+1.18],r:P=[s*.26,5.422,z-.234]
    m.tube(p,q,.045,gasket,6)
    m.tube(q,r,.027,gasket,6)
    if(near){
      m.tube([s*.26,base+.296,z+.37],[s*.192,4.473,z+1.486],.022,steel,5)
      m.tube(q,[s*.19,4.473,z+1.486],.035,black,5)
      m.tube([s*.235,4.473,z+1.486],[s*.33,5.422,z-.12],.019,steel,5)
    }
    m.tube([s*.789,5.514,z-.234],[s*.941,5.362,z-.234],.023,gasket,5)
  }
  m.tube([-.327,4.458,z+1.18],[.327,4.458,z+1.18],.08,0x2e3336,7)
  m.box(0,5.438,z-.234,1.08,.091,.226,black)
  m.box(0,5.527,z-.234,1.615,.065,.084,0x2f3130)
}
function panes(m:Builder,s:number,x:number,y:number,z:number,w:number,h:number,n:number,near:boolean,tatra:boolean){
  const trim=tatra?.046:.031
  side(m,s,x+.002,y,z,w,h,0,gasket)
  side(m,s,x+.007,y,z,w-2*trim,h-2*trim,2,white,n%6)
  if(near){
    if(tatra||n%2===1){
      side(m,s,x+.011,y+h*.225,z,w,.037,0,black)
      side(m,s,x+.011,y+h*.35,z,.028,h*.246,0,black)
      side(m,s,x+.013,y+h*.195,z,w,.009,0,silver)
    }
    side(m,s,x+.016,y-h*.5-.02,z,w+.015,.021,0,steel)
  }
}
function door(m:Builder,caf:boolean,x:number,z:number,w:number,near:boolean){
  const bottom=caf?.351:.202,top=caf?2.409:2.723,y=(bottom+top)*.5
  m.box(x-.132,bottom+.204,z,.272,.481,w+.133,0x2b2c2d)
  side(m,1,x+.007,y,z,w+.132,top-bottom+.13,0,gasket)
  side(m,1,x+.011,y,z,w-.006,top-bottom-.041,14)
  for(const d of sides)side(m,1,x+.022,y,z+d*w/4,w/2-.012,top-bottom,d<0?(caf?12:10):(caf?13:11))
  side(m,1,x+.023,bottom-.04,z,w+.111,.079,0,black)
  if(near){
    side(m,1,x+.015,top+.047,z,w+.13,.038,0,0xf6d196)
    if(caf){
      side(m,1,x+.025,1.196,z+w*.5+.112,.089,.091,0,0xebbb31)
      side(m,1,x+.031,1.196,z+w*.5+.112,.039,.038,0,0x348e53)
    }else{
      side(m,1,x+.026,top+.198,z,w+.073,.234,0,black)
      side(m,1,x+.028,top+.198,z,w+.037,.119,0,ivory)
    }
  }
}
function mirror(m:Builder,d:number,w:number,y:number,z:number,near:boolean){
  if(!near)return
  for(const s of sides){
    const x=s*(w+.219)
    m.tube([s*(w-.102),y+.229,z-d*.074],[x,y+.192,z],.032,black,6)
    m.tube([x,y+.192,z],[x,y+.067,z],.025,black,6)
    m.box(x,y,z,.19,.226,.094,red,s*.3)
    m.box(x,y-.089,z+d*.024,.159,.036,.075,burgundy,s*.3)
    m.box(x,y+.088,z+d*.024,.162,.036,.067,0xe24e37,s*.3)
    m.box(x-s*.006,y,z-d*.044,.158,.201,.05,0x57606a,s*.3)
  }
}
type Nose=(u:number,y:number,off?:number)=>P
function face(m:Builder,nose:Nose,x:number,y:number,w:number,h:number,c:number,k:number,d:number,off=.012,segments=1){
  for(let j=0;j<segments;j++){
    const t=j/segments,q=(j+1)/segments,a=x+w*(t-.5),b=x+w*(q-.5)
    m.quad(nose(a,y-h/2,off),nose(a,y+h/2,off),nose(b,y+h/2,off),nose(b,y-h/2,off),c,k,
      d<0?[1-t,0,1-q,1]:[t,0,q,1])
  }
}
function wiper(m:Builder,nose:Nose,s:number,y:number){
  const p=nose(s*.31,y,.041),q=nose(s*.07,y+.68,.038)
  m.tube(p,q,.016,black,5)
  m.tube(nose(s*.21,y+.201,.043),nose(-s*.075,y+.99,.054),.0145,gasket,4)
}
function redNose(m:Builder,d:number,near:boolean){
  const e=(h:number)=>4.506-.146*Math.max(0,h-1.18)-.494*Math.max(0,.959-h)
  const nose:Nose=(u,h,q=0)=>[u,h,d*(e(h)-.158*u*u+q)]
  const levels=[.51,.712,1.159,1.238,1.368,2.716,2.96,3.104]
  const col=[burgundy,red,ivory,red,ivory,red,silver]
  for(let j=0;j<levels.length-1;j++){
    const lo=levels[j],hi=levels[j+1]
    face(m,nose,0,(lo+hi)/2,1.515,hi-lo,col[j],0,d,0,near?6:3)
    for(const s of sides){
      const a=nose(.757*s,lo),b=nose(.757*s,hi)
      m.quad([s*1.1,lo,3.072*d],[s*1.1,hi,3.072*d],b,a,col[j])
      if(j===4){
        const pt=(t:number,h:number):P=>[s*mix(1.103,.761,t),h,d*mix(3.077,e(h)-.089,t)]
        m.quad(pt(.044,1.561),pt(.044,2.703),pt(.4,2.703),pt(.4,1.561),black)
        m.quad(pt(.069,1.606),pt(.069,2.654),pt(.378,2.654),pt(.378,1.606),0x385065)
        m.quad(pt(.459,1.583),pt(.459,2.683),pt(.95,2.683),pt(.95,1.583),0x253846)
        if(near){
          m.tube(pt(.751,2.674),pt(.751,1.607),.017,black,5)
          m.tube(pt(.455,1.597),pt(.95,1.597),.018,gasket,5)
        }
      }
    }
  }
  const left=nose(-.757,3.104),right=nose(.757,3.104)
  m.quad([-1.1,3.104,d*3.063],left,right,[1.1,3.104,d*3.063],silver)
  face(m,nose,0,2.072,1.403,1.279,black,0,d,.009,5)
  face(m,nose,0,2.073,1.327,1.183,0xe5e5e5,d<0?1:2,d,.025,6)
  face(m,nose,0,2.809,1.34,.27,gasket,0,d,.015,4)
  face(m,nose,0,2.81,1.259,.227,white,5,d,.022,4)
  face(m,nose,0,.858,.403,.143,white,6,d,.024,3)
  face(m,nose,0,1.048,.251,.14,white,7,d,.024,2)
  face(m,nose,0,.585,1.51,.116,gasket,0,d,.071,6)
  m.box(0,.414,3.724*d,1.322,.208,1.305,gasket)
  m.box(0,.407,4.315*d,1.461,.059,.157,steel)
  for(const s of sides){
    const a=nose(.746*s,.534,.016),b=nose(.703*s,.328,.039)
    m.quad([s*1.073,.263,3.054*d],[s*1.081,.587,3.054*d],a,b,burgundy)
  }
  for(const s of sides){
    const x=s*.529
    circle(m,x,.964,d*(e(.964)-.029),.151,0x303336,0,d)
    circle(m,x,.964,d*(e(.964)-.019),.127,0x77716a,0,d)
    circle(m,x,.964,d*(e(.964)-.016),.103,0xdbd6c6,d===-1?3:4,d)
    if(near)circle(m,x,.974,d*(e(.964)-.013),.064,0xf6e6bb,d===-1?3:4,d)
    circle(m,s*.675,1.226,e(1.226)*d-d*.044,.054,0xc26425,0,d)
  }
  if(near){
    if(d<0){mirror(m,d,1.056,2.342,-3.881,true);wiper(m,nose,1,1.502)}
    m.tube([0,.431,d*4.079],[0,.431,d*4.77],.084,black,7)
    m.box(0,.431,d*4.776,.248,.25,.126,steel)
    m.box(0,.46,d*4.815,.142,.12,.071,gasket)
    m.tube(nose(-.43,1.432,.05),nose(.431,1.432,.05),.019,black,5)
  }
}
function tatra(m:Builder,d:number,near:boolean){
  const z=-d*.477
  m.box(0,.917,z,2.198,.545,7.14,red,0,0,true,.66)
  m.box(0,1.198,z,2.197,.084,7.14,ivory)
  m.box(0,1.312,z,2.197,.148,7.14,red)
  m.box(0,2.07,z,2.196,1.394,7.14,ivory)
  m.box(0,2.84,z,2.196,.272,7.14,red)
  m.box(0,3.03,z,2.193,.147,7.14,silver)
  m.box(0,3.122,z,1.866,.139,6.941,0x9c9b94)
  m.box(0,.657,z,1.837,.245,7.48,black)
  // Deep step wells and steel side skirts leave the two axle sets exposed.
  m.box(0,.486,-d*2.694,2.17,.427,2.69,red,0,0,true,.52)
  m.box(0,.458,-d*2.745,1.963,.404,2.598,black)
  m.box(0,.389,d*2.992,2.007,.245,.468,burgundy)
  m.box(0,.403,d*3.675,1.705,.294,.893,black)
  m.box(0,.411,d*3.907,1.456,.296,.695,0x343333)
  const axle=-d*.0775
  truck(m,axle,1.9,true,near)
  for(const s of sides){
    for(const i of [-1,1]){
      m.box(s*1.05,.414,i*2.112+axle,.085,.408,1.44,burgundy)
      side(m,s,1.099,.262,i*2.101+axle,1.417,.035,0,black)
      side(m,s,1.098,.412,i*2.116+axle,1.394,.038,0,red)
    }
    side(m,s,1.102,2.952,z,7.109,.052,0,gasket)
    side(m,s,1.108,.951,axle,.491,.169,6)
    side(m,s,1.113,.977,d*1.097,.342,.177,7)
    if(s===-1){
      for(let i=0;i<5;i++)panes(m,s,1.1,2.098,z+(i-2)*1.371,1.281,1.159,i,near,true)
    }else{
      for(const s of sides)panes(m,1,1.1,2.095,axle+s*.773,1.419,1.167,s+3,near,true)
      panes(m,1,1.1,2.095,-d*3.557,.558,1.161,3,near,true)
    }
  }
  for(const t of [d*2.291,-d*2.29])door(m,false,1.103,t,1.482,near)
  if(near){
    for(const s of sides){
      side(m,s,1.106,2.783,z,7.061,.02,0,black)
      side(m,s,1.106,1.431,z,7.061,.029,0,silver)
      side(m,s,1.107,.683,axle,2.85,.041,0,steel)
      for(const dir of sides){
        m.tube([s*1.054,.69,axle+dir*1.279],[s*1.054,.245,axle+dir*1.465],.057,red,5)
        m.tube([s*.8,.333,axle+dir*.926],[s*.94,.333,axle+dir*.979],.118,steel,8)
      }
    }
    side(m,-1,1.109,1.004,-d*2.568,1.143,.226,15,silver)
    if(d<0)side(m,1,1.141,2.055,-.663,.491,.285,9)
    m.box(0,3.226,-d*2.345,1.154,.145,2.452,0x777a73)
    for(let i=0;i<12;i++)m.box(0,3.31,-d*(1.323+i*.171),1.13,.028,.054,steel)
  }
  redNose(m,d,near)
  if(d<0)pan(m,-.097,3.173,near)
}

function modernNose(m:Builder,d:number,near:boolean){
  // Sloped central glazing, white cheek pillars and the blue lower front
  // corners are shaped by separate height profiles at the two end modules.
  const forward=(h:number)=>3.618-.255*Math.max(0,h-1.18)-.176*Math.max(0,.733-h)-.52*Math.max(0,h-3.111)
  const nose:Nose=(u,h,q=0)=>[u,h,d*(forward(h)-.219*u*u-.209*u**6+q)]
  const sections=[.285,.43,.76,1.067,1.174,1.365,2.51,2.933,3.163,3.219]
  const cols=[blue,red,fresh,black,black,black,black,black,silver]
  for(let i=0;i<sections.length-1;i++){
    const lo=sections[i],hi=sections[i+1]
    face(m,nose,0,(hi+lo)/2,1.825,hi-lo,cols[i],0,d,0,near?12:6)
    for(const s of sides){
      const p=(t:number,h:number,o=0):P=>[s*(mix(.913,1.149,t)+.037*Math.sin(Math.PI*t)+o),h,
        mix(nose(.913,h)[2],d*1.294,t)]
      m.quad(p(0,lo),p(0,hi),p(1,hi),p(1,lo),i===0?blue:i<3?red:i===8?white:black)
      if(i>=3&&i<8){
        const strip=(y:number)=>.033+.038*(y-1.06)
        m.quad(p(0,lo,.006),p(0,hi,.006),p(strip(hi),hi,.006),p(strip(lo),lo,.006),white)
        if(i==5){
          m.quad(p(.163,lo+.035,.051),p(.195,hi-.046,.051),p(.966,hi-.046,.051),p(.966,lo+.035,.051),0x34465b)
          m.tube(p(.77,lo,.054),p(.77,hi,.054),.019,gasket,5)
        }
        const low=.573+lo*.083,high=.573+hi*.083
        for(let j=0;j<3;j++){
          const point=(t:number,h:number,w:number)=>nose(s*mix(w,.917,t/3),h,.02)
          m.quad(point(j,lo,low),point(j,hi,high),point(j+1,hi,high),point(j+1,lo,low),white)
        }
      }
    }
  }
  // Forehead and the shallow roof joint above the glass.
  for(let i=0;i<8;i++){
    const x=-.9125+1.825*i/8
    m.quad([x*1.26,3.199,d*1.29],nose(x,3.219),nose(x+1.825/8,3.219),[(x+1.825/8)*1.26,3.199,d*1.29],0xb4b5b3)
  }
  const p=(x:number,y:number,w:number,h:number,col:number,k:number)=>face(m,nose,x,y,w,h,col,k,d,.018,5)
  p(0,1.913,1.342,1.128,0xdce5ed,d<0?1:2)
  p(0,2.726,d<0?1.424:.357,.232,white,d<0?5:9)
  p(0,1.175,.329,.103,white,16)
  p(0,.623,.256,.095,white,17)
  p(0,.479,.273,.098,white,6)
  p(0,.803,1.13,.032,burgundy,0)
  p(0,.833,1.127,.018,0xcf2c2e,0)
  p(0,.708,1.094,.022,0xa91321,0)
  p(0,.356,1.13,.106,burgundy,0)
  for(const s of sides){
    const x=.596*s
    face(m,nose,x,1.051,.281,.404,gasket,0,d,.039,4)
    const dot=(x:number,y:number,r:number,t:number,col:number,k=0)=>circle(m,x,y,nose(x,y,t)[2],r,col,k,d)
    dot(x,1.24,.138,.075,gasket)
    dot(x,.95,.115,.074,black)
    face(m,nose,x,.965,.176,.102,white,d<0?3:4,d,.085,3)
    dot(x,1.121,.04,.086,0xdf963f)
    dot(x,1.236,.032,.087,0xb5b4ab)
    dot(s*.586,2.913,.096,.074,0x333434)
    dot(s*.586,2.913,.057,.085,d<0?0xffe5bd:0xcd2625,d<0?3:4)
    if(near){
      face(m,nose,.394*s,.581,.118,.051,0x66151a,0,d,.026,2)
      m.tube(nose(s*.658,1.373,.024),nose(s*.678,2.458,.041),.011,black,5)
    }
  }
  if(d<0){mirror(m,d,1.08,2.525,-2.109,near);if(near)wiper(m,nose,-1,1.358)}
}

function urbos(m:Builder,d:number,salon:boolean,near:boolean){
  const end=d!==0
  const len=end?4.617:salon?6.12:3.84
  const z=end? -d*1.01:0
  // The flanks have a continuous granite-blue skirt under the burgundy belt.
  m.box(0,.613,z,2.297,.712,len,red,0,0,true,.74)
  m.box(0,.339,z,2.299,.153,len,blue)
  m.box(0,1.591,z,2.297,1.588,len,0x181d25)
  m.box(0,2.581,z,2.297,.497,len,black)
  m.box(0,2.88,z,2.291,.183,len,white)
  m.box(0,3.069,z,2.296,.255,len,0xb4b7b6)
  m.box(0,3.231,z,2.041,.064,len-.071,steel)
  for(const s of sides){
    side(m,s,1.15,.928,z,len-.012,.275,0,fresh)
    side(m,s,1.155,1.066,z,len-.017,.031,0,0xcfd0d2)
    side(m,s,1.153,2.612,z,len-.019,.027,0,silver)
    side(m,s,1.154,2.914,z,len-.018,.114,0,red)
    side(m,s,1.153,3.122,z,len-.038,.131,0,0xcececa)
    if(end){
      // Cab entry and two windows over the motor bogie.
      if(s===1)door(m,true,1.156,d*.541,.967,near)
      else panes(m,s,1.15,1.861,d*.541,1.01,1.207,0,near,false)
      for(const k of [0,1])panes(m,s,1.15,1.861,-d*(.818+1.462*k),1.45,1.251,k+1,near,false)
      side(m,s,1.159,.637,-d*1.419,1.981,.455,0,0x34393d)
      side(m,s,1.161,.669,-d*1.419,1.952,.364,15,0x555d61)
      side(m,s,1.162,.628,-d*2.89,.368,.128,6)
      side(m,s,1.162,.777,-d*2.89,.307,.129,17)
      if(d<0&&s===1){
        side(m,s,1.16,2.535,-.819,1.273,.203,5)
        side(m,s,1.163,.866,-.232,.192,.196,8)
      }
    }else if(salon){
      if(s===1){
        for(const k of sides){
          door(m,true,1.156,k*1.86,1.414,near)
          side(m,s,1.163,.754,k*2.832,.214,.214,8)
        }
        panes(m,s,1.15,1.859,0,1.89,1.265,5,near,false)
      }else{
        for(const j of [-1,0,1])panes(m,s,1.15,1.855,j*1.886,1.81,1.27,j+4,near,false)
        side(m,s,1.163,2.532,.013,1.73,.216,5)
      }
    }else{
      for(const k of sides)panes(m,s,1.15,1.866,k*.757,1.459,1.243,k+2,near,false)
      side(m,s,1.162,.657,0,2.05,.418,15,0x50555a)
    }
  }
  if(!salon)truck(m,-d*1.32,1.80,false,near)
  if(end){
    modernNose(m,d,near)
    if(d<0)pan(m,1.771,3.219,near)
  }
  if(near){
    for(const s of sides){
      m.box(s*1.056,3.24,z,.054,.07,len-.146,0x72777b)
      m.box(s*1.02,.269,z,.068,.043,len-.068,0x1d252c)
    }
    if(d>=0){
      m.box(0,3.314,z,1.629,.099,2.923,0xa2a7a6)
      for(const i of sides){
        for(let j=0;j<11;j++)m.box(.452*i,3.375,z-1.231+j*.22,.651,.025,.118,0x5d6164)
      }
    }
  }
}
function joint(m:Builder,caf:boolean,near:boolean){
  const width=caf?2.131:1.916, height=caf?2.718:2.555
  const bottom=caf?.414:.551
  const y=bottom+height*.5
  m.box(0,y,0,width,height,caf?.87:1.43,0x3e4140)
  if(!near)return
  const n=caf?9:13
  for(let i=0;i<n;i++){
    const z=(i/(n-1)-.5)*(caf?.751:1.215)
    m.box(0,y,z,width+.115,height+.081,.045,0x686968,0,0,false,.81)
  }
}
export type Part='redFront'|'redRear'|'lowFront'|'lowRear'|'mid'|'saloon'|'fold'|'link'
export function body(key:Part,near:boolean){
  const m=new Builder()
  switch(key){
    case 'redFront':tatra(m,-1,near);break
    case 'redRear':tatra(m,1,near);break
    case 'lowFront':urbos(m,-1,false,near);break
    case 'lowRear':urbos(m,1,false,near);break
    case 'mid':urbos(m,0,false,near);break
    case 'saloon':urbos(m,0,true,near);break
    case 'fold':joint(m,true,near);break
    case 'link':joint(m,false,near);break
  }
  return m.finish()
}
