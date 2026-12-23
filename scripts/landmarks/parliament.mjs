import {cos,pi,sin,rad,range,tau} from './kit.mjs'
import {cupola,finial,pediment,tricolor,windowArc} from './ornament.mjs'
import {horses} from './figures.mjs'

const stone=0xe9dfce, trim=0xf6e9d5, edge=0xd9cdbc, grout=0xaf9d85, rust=0xb0a694
const green=0x8cc5b2, roof=0x575658, metal=0x393738, bronze=0x436359, glass=0x56687a,oak=0x4e3427
const signs=[-1,1]

function rails(m,width,y,z,count){
  m.box(trim,0,y+.98,z,width,.185,.51)
  m.box(edge,0,y+.05,z,width,.19,.45)
  if(!m.near)return
  range(count,-width/2+.15,width/2-.15,(x,i)=>{
    if(i%6===0||i===count-1)m.box(stone,x,y+.5,z,.43,.99,.405,'td')
    else m.lathe(stone,x,y,z,[[.112,.1],[.125,.25],[.066,.63],[.098,.78],[.083,.9]],5,0,false)
  })
}

function band(m,y,z,w,detail) {
  m.box(trim,0,y,z,w,.46,.91,'b')
  if(!m.near)return
  m.box(edge,0,y-.36,z-.17,w,.17,.43,'b')
  m.box(grout,0,y-.23,z+.079,w,.09,.47,'b')
  m.box(trim,0,y+.21,z,w,.106,1.042,'b')
  if(detail){
    range(Math.ceil(w/.554),-.5*w+.19,.5*w-.19,x=>m.box(trim,x,y-.403,z+.183,.197,.31,.302,'bt'))
    m.box(stone,0,y-.583,z,w,.104,.416,'b')
  }
}

function bay(m,x,z,w,big=false){
  const winW=big?2.17:1.88
  const finish=m.shade(glass,.162)
  const detail=m.near
  for(const base of [4.19,9.95]){
    windowArc(m,x,base,z,winW,4.314,finish,trim,oak)
    if(detail){
      m.box(trim,x,base-.25,z+.12,winW+.39,.126,.52,'b')
      range(7,x-.49*winW,x+.49*winW,u=>m.box(edge,u,base-.328,z+.17,.098,.134,.241,'bt'))
    }
  }
  m.reflect(()=>m.wall(0x282f33,x,2.01,z+.197,winW*.85,1.121))
  if(!detail)return
  m.box(edge,x,2.57,z+.197,winW,.16,.25,'b')
  for(const f of [-.25,0,.25])m.box(oak,x+f*winW,2.035,z+.221,.045,1.075,.053,'b')
  m.box(edge,x,9.10,z+.021,w,.115,.21,'b')
}
function pilaster(m,x,z,w) {
  m.box(trim,x,9.5,z+.17,w,11.5,.31,'b')
  if(!m.near)return
  m.box(stone,x,4.85,z+.22,w*1.54,2.4,.39,'b')
  m.box(trim,x,6.06,z+.208,w*1.74,.21,.516,'b')
  m.box(edge,x,6.25,z+.17,w*1.22,.11,.47,'b')
  m.box(edge,x,14.66,z+.217,w*1.34,.22,.41,'b')
  m.box(trim,x,15.031,z+.236,w*1.54,.46,.35,'b')
  for(const s of signs)m.ball(trim,x+s*w*.5,14.952,z+.444,.152,.158,.105,7,5)
}
function wingFace(m,width,count,pavilion=false) {
  const w=width,n=count
  if(m.near)m.wall(stone,0,9.71,.016,width,13.41,2*count,5)
  m.box(rust,0,-.4,.045,width,7.66,.244,'b')
  m.box(trim,0,3.51,.141,w,.34,.497,'b')
  m.box(edge,0,3.26,.08,w,.102,.462,'b')
  if(m.near)for(let j=0;j<5;j++)m.wall(0x8d816c,0,.34+j*.588,.177,w,.042)
  range(n,-width/2+width/(2*n),width/2-width/(2*n),x=>bay(m,x,0,w/n,pavilion))
  range(n+1,-w*.5+.21,w*.5-.21,x=>pilaster(m,x,0,.511))
  m.box(trim,0,15.375,.15,width,.305,.431,'b')
  band(m,16.42,.16,width,true)
  if(!pavilion)m.at(0,0,0,0,()=>rails(m,w,16.742,.17,Math.ceil(w*2.48)))
  else pediment(m,trim,0,16.724,.601,w,1.256,1.442,green)
}

function wings(m){
  // The open courts between the assembly halls and the central spine are
  // modelled as actual voids. Roof and drum positions follow building:part.
  for(const s of signs){
    const z=s===1?20.24:29.05
    const depth=s===1?11.24:12.3
    m.at(0,0,0,s===1?0:pi,()=>{
      m.box(stone,0,6.19,z-depth/2,72.7,20.28,depth)
      m.box(roof,0,16.5,z-depth/2,72.7,.42,depth)
      for (const dir of signs) {
        m.at(dir*24.15,0,z,0,()=>wingFace(m,24.2,5))
        m.at(dir*40.35,0,z+.72,0,()=>{
          m.box(stone,0,6.09,-4.1,8.31,20.586,8.19)
          m.box(stone,0,16.608,-4.074,8.54,.683,8.55)
          m.box(trim,0,17.149,-4.074,8.32,.61,8.25)
          m.box(edge,0,17.456,-4.074,8.013,.118,8.13)
          wingFace(m,8.32,1,true)
          m.at(dir*4.155,0,-4.10,-dir*pi/2,()=>wingFace(m,8.22,1,true))
          for(const k of signs) {
            m.box(stone,k*3.495,9.61,.231,1.029,11.768,.545,'b')
            if(m.near)for(let j=0;j<16;j++)m.wall(grout,k*3.49,4.25+j*.69,.512,1.07,.045)
            finial(m,trim,3.71*k,17.57,-.318,.97)
          }
          m.drum(green,0,17.65,-4.199,3.626,.367,12)
          cupola(m,green,0,17.803,-4.199,3.513,3.867,12)
          finial(m,edge,0,21.644,-4.199,1)
          if(s===1){
            m.rod(metal,[0,21.43,-4.2],[0,25.944,-4.2],.046,6)
          }
        })
      }
      if(s===-1)m.at(0,0,z+4,0,()=>{
        m.box(stone,0,6.71,-2.43,24.09,21.4,4.9)
        wingFace(m,24,5)
        pediment(m,trim,0,17.837,.42,17,2.92,2.21,roof)
      })
    })
  }
  for(const s of signs)m.at(s*43.726,0,-4.55,-s*pi/2,()=>{
    m.box(stone,0,6.14,-6.8,33.3,20.6,13.6)
    m.box(roof,0,16.584,-6.8,33.25,.355,13.57)
    // Curving ends of the two debating chambers.
    const angle=.797,segments=m.near?11:7
    const R=19.27
    const arc=(a)=>[R*sin(a),R*cos(a)-8.268]
    const pts=Array.from({length:segments+1},(_,i)=>arc(angle*(2*i/segments-1)))
    const boundary=[[-13.76,-.25],...pts,[13.76,-.25]]
    m.plan(stone,boundary,-4,16.51,roof)
    m.plan(rust,boundary.map(([x,z])=>[x*1.012,z+.052]),-3.9,3.517,edge)
    m.plan(trim,boundary.map(([x,z])=>[x*1.02,z+.176]),15.976,16.454,edge)
    for(let i=1;i<=segments;i++){
      const [x0,z0]=pts[i-1],[x1,z1]=pts[i]
      const w=Math.hypot(x1-x0,z1-z0)
      m.at((x0+x1)/2,0,(z0+z1)/2,Math.atan2(z1-z0,x1-x0),()=>{
        m.box(trim,0,3.556,.092,w+.12,.26,.32)
        m.box(edge,0,16.771,.05,w+.112,.51,.31)
        if(!m.near) return
        m.box(trim,-w/2,9.643,.126,.275,11.975,.313,'b')
        if(i%2===0){
          windowArc(m,0,4.326,0,1.233,3.95,glass,trim,metal,false)
          windowArc(m,0,10.426,0,1.233,3.58,glass,trim,metal,false)
        }
        m.reflect(()=>m.wall(0x313133,0,2.245,.182,1.288,.88))
      })
    }
    m.box(edge,0,16.857,-7.33,22.4,.9,10.12)
    m.reflect(()=>m.box(glass,0,17.432,-7.33,20.63,.35,8.83))
    if(m.near)range(18,-10.31,10.31,x=>m.box(0x676464,x,17.661,-7.33,.092,.16,8.83))
  })
  m.box(stone,0,6.11,-3.91,24,20.58,30.93)
  m.box(roof,0,16.645,-3.6,24,.797,31.11)
}

function column(m,x,y,z,h,r) {
  m.box(stone,x,y+.17,z,r*2.493,.34,r*2.49)
  const profile=m.near?[[1.19,0],[1.24,.12],[1.16,.25],[1.064,.4],[1,.49],[.922,h-1.63],[1,h-1.547],[1,h-1.46],[.91,h-1.41],[1.255,h-.407]]:[[1,0],[.89,h]]
  m.lathe(trim,x,y+.311,z,profile.map(([R,Y])=>[r*R,Y]),m.near?20:9)
  m.box(stone,x,y+h-.113,z,r*2.858,.26,r*2.875)
  if(!m.near)return
  m.at(x,y+h,z,0,()=>{
    m.radial(10,r*.982,-.85,(_,a)=>{
      m.rod(edge,[0,-.241,-.087],[0,.326,.166],.112,5,.075)
      m.ball(trim,0,.23,.163,.102,.213,.111,6,4,-.42)
    })
    for(const s of signs)for(const k of signs) {
      m.ball(trim,s*r*.903,-.482,k*r*.997,.238,.219,.168,8,4)
      m.ball(edge,s*r*.903,-.476,k*r*1.175,.106,.105,.054,7,3)
    }
  })
}

function portico(m){
  m.box(stone,0,6.391,21.17,24.14,20.861,25.215)
  m.box(edge,0,17.71,21,24.151,2.61,25.988)
  m.box(trim,0,19.109,21,24.198,.448,25.84)
  m.box(roof,0,19.177,21,23.55,.46,25.193)
  for(const side of signs)m.at(12.08*side,0,27.031,-side*pi/2,()=>{
    m.box(rust,0,-.17,.076,13.6,7.19,.242,'b')
    m.box(trim,0,3.387,.117,13.61,.341,.493,'b')
    if(m.near)for(let i=0;i<22;i++){
      m.wall(grout,0,3.491+i*.6,.033,13.47,.051)
      m.wall(trim,0,3.538+i*.6,.035,13.47,.033)
    }
    for(const s of signs){
      m.box(stone,s*3.395,9.972,.071,3.52,12.41,.116,'b')
      for(const b of [4.186,10.348])windowArc(m,s*3.395,b,.13,2.021,4.366,glass,trim,oak)
    }
    band(m,16.669,.079,13.61,true)
    m.box(trim,0,19.137,.128,13.68,.429,.337,'b')
  })
  m.at(0,0,33.8,0,()=>{
    for(const s of signs){
      m.box(stone,10.41*s,8.915,.123,3.429,16.168,.465,'b')
      if(m.near)for(let j=0;j<23;j++){
        m.wall(grout,10.412*s,3.039+j*.615,.372,3.427,.052)
        m.wall(trim,10.412*s,3.087+j*.615,.373,3.427,.03)
      }
      m.box(edge,s*10.41,1.753,.169,3.428,3.51,.516)
      for(const h of [4.24,10.34])windowArc(m,s*5.365,h,0,2.11,4.61,glass,trim,oak,true)
      m.box(trim,s*3.372,10.022,.167,.57,12.383,.41,'b')
      m.box(trim,s*3.372,10.283,.258,.963,.31,.534,'b')
      m.box(stone,s*2.432,6.69,.231,.53,5.54,.49,'b')
      m.box(trim,s*2.438,9.47,.277,.716,.351,.635,'b')
      m.box(trim,s*2.438,5.112,.277,.645,2.412,.636,'b')
    }
    m.archFill(0x423c37,0,10.446,.044,2.869,3.832,18,6.446)
    m.arch(trim,0,10.446,.364,2.879,3.832,.322,.33,18,6.446)
    m.arch(edge,0,10.446,.255,2.725,3.65,.139,.186,18,6.446)
    m.archFill(glass,0,10.49,.064,2.205,2.547,16)
    for(let j=-3;j<=3;j++)m.box(oak,j*.526,11.54,.113,.102,2.36-.103*j*j,.132,'b')
    m.box(0x2e1914,0,6.72,.154,3.202,5.48,.141)
    for(const s of signs){
      m.box(0x815339,s*1.769,6.35,.271,.29,4.81,.365)
      m.box(0x77402c,s*.77,5.91,.224,1.492,3.692,.22)
      m.box(0x4f2f22,s*.77,5.97,.353,1.174,3.176,.117)
      m.box(0x997051,s*.194,6.059,.434,.037,.638,.086)
    }
    m.wall(glass,0,8.472,.24,3.22,1.046)
    m.box(trim,0,9.313,.375,4.824,.444,.776)
    pediment(m,trim,0,9.512,.75,4.599,1.043,.629,grout)
    m.box(trim,0,14.273,.341,.645,.769,.47)
    if(m.near)for(const s of signs){
      for(let j=0;j<4;j++)m.ball(trim,s*(.613+.674*j),14.355-.116*j*j,.204,.38,.435,.134,7,4,0,.39*s)
    }
    band(m,16.673,.297,24.611,true)
  })
  // Covered entrance, stone Corinthian capitals and central bronze lantern.
  m.box(stone,0,16.83,37,17.956,1.535,6.856)
  m.box(stone,0,17.971,37,18.372,.793,7.122)
  m.at(0,0,40.21,0,()=>band(m,18.49,.231,18.772,true))
  m.box(trim,0,16.221,37.241,18.154,.174,6.871)
  m.box(edge,0,17.479,37.241,18.121,.111,6.792)
  pediment(m,trim,0,18.803,40.78,18.93,3.585,7.29,roof)
  if(m.near) {
    m.gable(stone,0,19.156,40.803,14.09,2.458,.198,edge)
    m.rod(bronze,[0,16.1,37.849],[0,12.041,37.849],.042,6)
    m.lathe(bronze,0,10.302,37.85,[[.101,0],[.117,.222],[.369,.362],[.495,1.351],[.472,1.476],[.109,1.723]],8)
  }
  for(const side of signs){
    for(const x of [3.785,7.823])column(m,side*x,4.025,39.392,12.181,.702)
    for(const z of [12.64,31.44])m.at(side*9.748,19.144,z,0,()=>{
      m.box(stone,0,.416,0,4.284,.874,4.292)
      m.box(trim,0,.874,0,4.41,.237,4.41)
      for(const a of signs)for(const b of signs){
        m.box(stone,a*1.459,2.627,b*1.459,1.056,3.562,1.066)
        m.box(trim,a*1.465,3.958,b*1.465,1.14,.21,1.155)
      }
      m.box(trim,0,4.562,0,4.226,.493,4.232)
      m.box(edge,0,4.863,0,4.336,.187,4.34)
      m.box(green,0,5.101,0,4.031,.356,4.034)
      cupola(m,green,0,5.153,0,1.923,1.938,8,'squircle',pi/8)
      finial(m,trim,0,7.051,0,.612)
      m.at(0,0,2.011,0,()=>rails(m,1.925,1,.038,6))
    })
  }
}

function greatDome(m) {
  m.at(0,0,21.27,0,()=>{
    m.lathe(stone,0,0,0,[[8.176,19],[8.176,19.86],[7.641,20.49],[7.571,27.719],[8.136,27.948],[8.232,28.411],[7.471,28.561],[7.471,29.793],[0,29.793]],8,pi/8,false)
    m.lathe(trim,0,0,0,[[7.979,20.098],[8.116,20.314],[8.185,20.574],[7.456,20.713],[7.476,21.211]],8,pi/8,false)
    m.lathe(edge,0,0,0,[[7.541,27.443],[7.833,27.596],[8.211,28.057]],8,pi/8,false)
    m.lathe(trim,0,0,0,[[8.214,28.041],[8.271,28.387],[8.003,28.491]],8,pi/8,false)
    m.drum(stone,0,29.199,0,7.28,1.514,32)
    m.drum(trim,0,29.843,0,7.554,.275,32)
    m.radial(8,7.056,0,()=>{
      m.reflect(()=>m.wall(m.shade(0x354355,.146),0,24.19,.045,3.242,4.554))
      for(const s of signs){
        m.box(trim,s*2.684,24.406,.061,.933,6.76,.516,'b')
        m.box(edge,s*2.681,27.611,.194,1.198,.265,.579,'b')
        if(m.near){
          m.drum(trim,s*1.868,24.283,.332,.238,4.76,10,.205)
          m.box(trim,s*1.868,26.831,.329,.69,.361,.63)
        }
      }
      if(!m.near)return
      range(4,-1.098,1.098,x=>m.box(metal,x,24.21,.115,.038,4.52,.117,'b'))
      range(6,22.548,26.061,y=>m.box(metal,0,y,.114,3.321,.042,.12,'b'))
      m.box(trim,0,21.769,.255,4.496,.216,.648,'b')
      m.box(trim,0,27.05,.265,4.49,.22,.646,'b')
      for(const k of [-2,-1,0,1,2])m.ball(edge,k*.728,21.32,.239,.249,.158,.127,7,4)
    })
    cupola(m,green,0,29.836,0,7.306,8.263,16)
    m.radial(8,7.243,0,(i)=>{
      if(i%2===0){
        m.box(stone,0,30.217,.041,2.196,.785,.397)
        m.archFill(0x393936,0,30.911,.346,.43,.552,12,.45)
        m.arch(trim,0,30.911,.516,.467,.554,.234,.699,14,.532)
        m.arch(trim,0,30.911,.516,.467,.554,.237,.698,14,0,pi,2*pi)
        m.box(edge,0,31.72,.443,.279,.429,.46)
      }
      for(const s of signs){
        m.box(stone,s*2.576,29.38,-.21,.658,1.427,.66)
        finial(m,trim,s*2.571,30.063,-.21,1.198)
      }
    })
    m.drum(green,0,37.905,0,1.876,.378,16)
    m.radial(8,1.313,0,()=>m.drum(trim,0,39.177,0,.131,2.353,8))
    m.drum(trim,0,40.232,0,1.653,.341,16)
    cupola(m,green,0,40.363,0,1.524,1.236,8)
    finial(m,trim,0,41.512,0,.785)
  })
}

function steps(m){
  m.box(0xc9bca8,0,.451,36.631,16.866,7.079,6.577)
  const count=m.near?22:5
  for(let i=0;i<count;i++){
    const h=(i+1)*4/count
    const d=9.076/count
    const z=48.953-(i+.5)*d
    m.box(m.shade(0xd3c6ae,.043),0,h-2.231,z,14.153,4.461,d+.019,'bd')
    if(m.near){
      m.box(0xe2d3b8,0,h-.027,z+d/2,14.154,.053,.049,'bd')
      for(let j=0;j<7;j++){
        const x=(j-3)*2+.34*(i%2)
        m.wall(m.shade(0xd6caba,.08),x,h-.113,z+d/2+.022,1.979,.11)
      }
    }
  }
  for(const s of signs){
    const x=s*7.719
    m.box(0x998a76,x,.029,45.381,1.648,6.291,7.78)
    m.box(0xada08b,x,3.208,45.381,1.717,.231,7.823)
    m.box(0x6d665d,x,3.385,46.214,1.805,.195,4.28)
    m.box(0x9e9788,x,1.167,41.263,1.655,6.988,2.713)
    m.box(0xbbb3a1,x,4.678,41.268,1.791,.265,2.818)
    if(!m.near)continue
    for(let j=0;j<6;j++)m.wall(0x766753,x,.401+j*.46,49.284,1.644,.031)
    m.at(x,3.436,46.313,0,()=>horses(m,s))
    for(const z of [41.433,38.11]){
      const y=z>40?4.805:4.19
      m.lathe(bronze,x,y,z,[[.595,0],[.644,.151],[.572,.294],[.314,.546],[.241,1.156],[.186,1.422],[.081,1.728],[.076,3.698]],10)
      for(let i=0;i<5;i++){
        const a=tau*i/5
        m.rod(bronze,[x,y+2.979,z],[x+.764*sin(a),y+3.288,z+.764*cos(a)],.045,6)
        m.ball(0xe2dfd7,x+.763*sin(a),y+3.487,z+.763*cos(a),.179,.194,.179,7,5)
      }
      m.ball(0xf1ecdf,x,y+3.901,z,.192,.202,.191,8,5)
    }
    const pole=s*27.419
    m.lathe(bronze,pole,0,46.12,[[.79,-2],[.79,.567],[.643,.712],[.491,1.933],[.221,2.789]],10)
    m.rod(0xbbbab9,[pole,2.76,46.12],[pole,23.683,46.12],.151,8,.073)
    m.ball(0xc0a16c,pole,23.798,46.12,.141,.183,.137)
    tricolor(m,pole,23.463,46.12,2.677,.249)
  }
}

export default function parliament(m) {
  m.at(0,0,0,42.76*rad,()=>{
    wings(m)
    portico(m)
    greatDome(m)
    steps(m)
  })
}
