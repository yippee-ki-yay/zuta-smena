// Mala crkva Svetog Save. Its west door, bell and octagonal light tower
// share an axis distinct from that of the neighbouring large temple.
import {pi,tau,sin,cos,range,tint} from './kit.mjs'
import {cross,mosaic,rose,litWindow} from './church.mjs'
import {pediment} from './ornament.mjs'
import {unit} from './bulevar-detail.mjs'
import {disc,chapel,site,ivory,white,sides,black,copper,slate,drain,rail} from './hram-kit.mjs'

const roof=0x688e7d,edge=0x4c645b,faience=0xf1efe7,base=0x867f78,gray=0xaaa59b
const pale=0xd6d1c4,gold=0xedbc50,shadow=0x64594c,wood=0x393630
const outline=0xd9d6ce,plinth=.921,centre=.819,cornice=10.413

function corniceStrip(m,w,d,y,h=.176){
  m.box(gray,0,y-.082,0,w+.223,h,d+.223,'d')
  m.box(white,0,y+.022,0,w+.267,.09,d+.267,'d')
  m.box(edge,0,y+.106,0,w+.321,.114,d+.321,'d')
}
function arrow(m,width,bottom,h,blind=false){
  const r=width/2
  if(!blind)litWindow(m,0,bottom,.002,width,h,pale,0x30363a,false)
  if(!m.near)return
  if(!blind){
    for(let j=0;j<4;j++){
      m.wall(wood,0,bottom+.198+j*h*.228,.089,width,.037)
      disc(m,0x614f3c,0,bottom+.243+j*h*.228,.093,r*.357,5)
    }
    m.wall(0x4b4033,0,bottom+h*.478,.101,.033,h*.953)
  }
  const center=bottom+h+.163
  m.arch(outline,0,center,.127,r+.302,r+.362,.127,.127,9,center-plinth)
  m.arch(white,0,center,.194,r+.395,r+.462,.081,.076,9)
}
function archSet(m,x,z,y,w,h){
  m.at(x,0,z,0,()=>{
    arrow(m,w,y,h)
    if(!m.near)return
    const r=w/2+.808
    m.arch(white,0,y+h-.079,.237,r,r,.114,.237,10,y+h-plinth-.079)
    for(const s of sides)m.box(pale,(r+.057)*s,y+h-.137,.132,.302,.127,.289,'b')
  })
}
function smallCross(m,y,z,h=.984){
  m.wall(0xb69050,0,y,z,.111,h)
  m.wall(0xb69050,0,y+h*.135,z,h*.536,.119)
}
function roofCross(m,y,z,h){
  m.drum(0xa4884d,0,y+.041,z,.186,.301,7,.096)
  cross(m,0,y+.137,z,h,gold)
}

function narthex(m){
  m.at(-13.446,0,centre,pi/2,()=>{
    m.box(faience,0,2.622,-1.932,6.437,5.942,3.864,'bd')
    m.box(base,0,.216,-1.925,6.502,1.411,3.913,'bd')
    m.box(white,0,.981,-1.924,6.58,.16,3.921,'bd')
    m.gable(white,0,5.564,0,6.44,1.438,3.876,roof)
    if(m.near)pediment(m,white,0,5.557,.152,6.725,1.474,.196,edge)
    for(const s of sides){
      m.at(3.224*s,0,-1.816,-s*pi/2,()=>{
        for(const j of [-1,0,1])m.at(j*1.109,0,0,0,()=>arrow(m,.282,1.95,2.111,j!==0))
      })
      m.at(2.323*s,0,0,0,()=>arrow(m,.333,1.875,1.989))
      m.box(edge,3.274*s,5.573,-1.846,.196,.105,3.938,'b')
      if(!m.near)continue
      drain(m,3.066*s,.741,5.506,.126,.087,0x655647)
      m.rod(wood,[1.551*s,4.361,0],[1.551*s,4.613,.613],.039,5)
      m.drum(wood,1.551*s,3.921,.487,.212,.212,5,.307)
      m.drum(0x9d8461,1.551*s,4.123,.487,.336,.221,6,.084)
      m.rod(wood,[1.551*s,4.27,.487],[1.551*s,4.624,.487],.038,4)
      m.lit(()=>m.drum(0xffe5a6,1.551*s,3.793,.487,.145,.24,6,.21))
    }
    m.archFill(0x6f675d,0,3.994,.065,1.322,1.339,13,3.154)
    if(m.near){
      m.arch(white,0,3.994,.329,1.344,1.355,.252,.337,16,3.153)
      m.arch(pale,0,4.01,.393,1.444,1.457,.115,.1,15)
      m.arch(shadow,0,4.01,.168,1.19,1.194,.063,.112,15)
    }
    m.box(ivory,0,3.67,.156,2.497,.367,.223,'b')
    m.wall(0x161b1b,0,2.176,.233,2.519,2.71)
    m.at(0,3.79,.121,0,()=>mosaic(m,0,0,.001,.771,0xb99354,0x854034))
    if(m.near){
      for(const s of sides){
        m.at(1.211*s,0,.29,-s*.882,()=>{
          m.box(wood,-s*.558,2.136,0,1.129,2.647,.099,'b')
          for(const y of [1.559,2.815]){
            m.wall(0x494139,-s*.558,y,.069,.841,1.055)
            m.wall(0x352d27,-s*.558,y,.089,.663,.899)
          }
          m.box(gold,-s*.947,2.17,.209,.038,.342,.04)
        })
      }
      for(const s of sides)m.box(white,2.974*s,3.189,.098,.305,4.561,.233,'b')
      m.box(white,0,7.153,.103,.369,.579,.337)
      m.box(white,0,7.233,.103,.893,.191,.337)
    }
    m.box(0x999086,0,.208,.912,7.813,1.294,1.998,'bd')
    for(let j=0;j<7;j++){
      const v=1.993+j*.352,y=.796-j*.135
      m.box(0x9c948a,0,y,v,8.012,.311,.437,'bd')
      if(m.near)m.box(0xd2ccbe,0,y+.139,v+.161,8.029,.068,.153,'bd')
    }
    if(!m.near)return
    m.rod(shadow,[.018,1.617,1.615],[.018,.739,4.334],.034,5)
    for(let j=0;j<3;j++)m.rod(shadow,[.018,.84-.419*j,1.774+1.169*j],[.018,1.607-.401*j,1.774+1.169*j],.031,5)
    for(const s of sides)m.at(3.836*s,0,.946,pi*.5,()=>rail(m,0,.857,0,1.872,.822,0x656764))
  })
}


// Chamfered three-plane apses on the long axis and two short transepts.
function apse(m,width,depth,h,large=false){
  const w=width*.5,v=.547*w
  const shell=[[-w,-.173],[-w,.227],[-v,depth],[v,depth],[w,.227],[w,-.173]]
  m.dressed(()=>m.plan(faience,shell,-.105,h),3)
  m.plan(base,shell.map(([x,z])=>[x*1.024,z*1.026]),-.961,plinth)
  m.plan(pale,shell.map(([x,z])=>[x*1.042,z*1.063]),h-.219,h-.086)
  for(let i=0;i<5;i++){
    const [x,z]=shell[i],[u,r]=shell[i+1]
    const A=[x*1.056,h,z*1.101],B=[u*1.056,h,r*1.101]
    m.tri(roof,A,B,[0,h+1.264,-.17])
    if(m.near){
      m.rod(edge,A,B,.085,5)
      m.rod(edge,A,[0,h+1.299,-.17],.049,4)
    }
    if(i===0||i===4)continue
    m.at((x+u)/2,0,(r+z)/2,Math.atan2(r-z,u-x),()=>{
      if(i===2)archSet(m,0,0,3.146,.681,3.728)
      else {
        arrow(m,.476,3.511,2.923,!large)
        if(m.near)m.box(pale,0,6.881,.152,.256,.053,.327,'bd')
      }
    })
  }
}
function nave(m){
  m.at(-.555,0,centre,pi/2,()=>{
    const w=9.588,h=cornice
    m.dressed(()=>m.box(white,0,4.975,0,w,h+.474,18.49,'d'),3)
    m.box(pale,0,h-.431,0,w+.221,.248,18.661,'d')
    m.gable(white,0,h-.366,9.254,w,2.303,18.491,roof)
    if(m.near)pediment(m,faience,0,h-.34,9.324,w+.202,2.329,.167,edge)
    rose(m,0,7.821,9.307,1.064,white,0x373b3b,10)
    if(m.near){
      m.arch(outline,0,7.821,9.521,1.225,1.232,.145,.185,25,0,0,tau)
      for(const s of sides)m.arch(outline,s*2.337,6.065,9.463,.638,.633,.148,.137,13)
    }
    smallCross(m,10.515,9.389,1.461)
    m.box(base,0,.237,.026,w+.191,1.365,18.506,'d')
    m.box(pale,0,1.011,.053,w+.258,.116,18.495,'d')
  })
  for(const s of sides){
    // Recessed double shoulders between west portal and arms.
    m.at(-5.843,0,centre+s*4.581,s===1?0:pi,()=>{
      m.box(faience,0,3.887,0,6.747,8.298,4.151,'d')
      m.box(base,0,.193,0,6.869,1.457,4.299,'d')
      m.at(0,0,2.078,0,()=>{
        arrow(m,.539,2.521,3.583)
        m.at(-s*3.39,0,-1.105,s*pi/2,()=>arrow(m,.39,2.512,3.389))
        for(const dir of sides){
          m.box(white,3.173*dir,4.475,.102,.304,6.988,.206,'b')
          if(m.near)drain(m,3.269*dir,.819,8.153,.342,.103,0x4f483f)
        }
        m.box(pale,0,7.901,.011,6.881,.249,.32,'b')
        m.box(edge,0,8.076,.064,6.913,.078,.328,'b')
        m.face(roof,[-3.456,8.119,.187],[3.456,8.119,.187],[3.456,9.489,-2.486],[-3.456,9.489,-2.486])
        for(const d of sides){
          m.at(3.401*d,0,-1.121,-d*pi/2,()=>{
            m.tri(white,[-1.225,7.992,0],[1.225,7.992,0],[1.225*d,9.494,0])
          })
        }
        if(s>0)unit(m,-1.614,4.558,.084)
      })
    })
    m.at(-1.646,0,centre+5.692*s,s===1?0:pi,()=>{
      m.box(faience,0,4.007,0,2.172,8.987,2.584,'d')
      m.box(base,0,.212,0,2.219,1.406,2.728,'d')
      corniceStrip(m,2.178,2.584,8.36)
      m.gable(white,0,8.498,1.322,2.334,.573,2.688,roof)
      m.at(0,0,1.298,0,()=>arrow(m,.409,3.042,3.073))
      if(m.near)drain(m,1.029*s,.746,8.539,1.383,.077,wood)
    })
  }
}
function transept(m){
  m.at(3.246,0,centre,0,()=>{
    m.dressed(()=>m.box(white,0,4.827,0,9.821,11.036,13.931,'d'),3)
    m.box(base,0,.177,0,9.939,1.488,14.011,'d')
    m.box(ivory,0,.983,0,9.984,.106,14.055,'d')
    m.box(pale,0,10.236,0,9.984,.198,14.055,'d')
    m.box(edge,0,10.419,0,10.141,.139,14.138,'d')
    m.gable(white,0,10.352,7.003,9.894,2.747,14.006,roof)
    for(const s of sides)m.at(0,0,6.978*s,s===1?0:pi,()=>{
      if(m.near){
        pediment(m,white,0,10.442,.097,10.119,2.785,.248,edge)
        drain(m,-4.843,.877,10.321,.132,.093,wood)
        unit(m,4.286,3.077,.098)
        m.box(white,0,13.346,-.319,.267,.967,.255)
        m.box(white,0,13.419,-.319,.729,.169,.262)
      }
      apse(m,6.54,1.793,8.883)
    })
    m.at(4.827,0,0,-pi/2,()=>{
      m.box(white,0,4.024,-.032,10.522,9.129,3.481,'d')
      m.box(base,0,.238,-.032,10.565,1.358,3.493,'d')
      m.box(pale,0,8.583,0,10.854,.176,3.77,'d')
      m.gable(white,0,8.691,1.797,10.765,2.244,3.859,roof)
      m.at(0,0,1.529,0,()=>apse(m,9.794,3.988,8.022,true))
    })
  })
  // A horizontal belt around the eight alternating tiled window bays.
  m.at(3.128,0,centre,0,()=>{
    m.box(faience,0,11.427,0,8.211,3.198,8.216,'d')
    corniceStrip(m,8.297,8.304,12.811)
    const r=4.116,phase=pi/8
    m.drum(white,0,16.082,0,r,6.309,8,r,phase)
    m.radial(8,r*cos(phase)+.018,0,()=>{
      const y=17.274
      m.reflect(()=>m.archFill(0x38392f,0,y-1.076,.054,.47,.542,9,3.236))
      if(m.near){
        m.arch(ivory,0,y-1.088,.182,.492,.552,.127,.147,9,3.233)
        for(let i=0;i<3;i++){
          const rx=1.383-i*.186
          m.arch(i===1?ivory:0xd3d0c4,0,y-.35,.111+i*.059,rx,rx+.185,.105,.118,9,3.902)
        }
        m.arch(pale,0,y+.409,.181,.348,.344,.132,.144,12,0,0,tau)
        disc(m,ivory,0,y+.408,.161,.298,9)
        for(let j=0;j<6;j++)disc(m,0x665143,0,13.428+.502*j,.086,.201,6)
        for(const s of sides)m.wall(wood,.263*s,14.732,.106,.037,3.076)
      }
    })
    m.drum(gray,0,19.134,0,r+.145,.169,8,r+.162,phase)
    m.drum(edge,0,19.295,0,r+.214,.176,8,r+.167,phase)
    m.drum(roof,0,19.872,0,r+.16,1.029,8,.183,phase)
    if(m.near)m.radial(8,r,0,()=>m.rod(edge,[0,19.341,0],[0,20.387,-r],.054,4),phase)
    m.at(0,0,0,pi/2,()=>roofCross(m,20.342,0,1.672))
  })
}


function bell(m){
  m.at(-6.177,0,centre,pi/2,()=>{
    m.box(faience,0,11.273,0,5.115,3.695,5.144,'d')
    corniceStrip(m,5.085,5.162,13.061)
    if(m.near){
      m.rod(wood,[0,14.198,0],[0,16.334,0],.073)
      m.lathe(0x634f37,0,14.061,0,[[.586,0],[.458,.119],[.327,.57],[.252,.796],[0,.865]],12)
    }
    for(let j=0;j<4;j++)m.at(0,0,0,j*pi/2,()=>{
      m.box(white,0,16.787,2.322,5.16,.658,.478,'d')
      for(const s of sides){
        const x=.897*s,z=2.561
        m.box(white,2.084*s,14.88,2.202,1.001,3.673,.711,'bd')
        const pt=(a,b)=>[x+.716*cos(a),15.116+(b?1.416:.864*sin(a)),z]
        const n=m.near?10:5
        for(let i=0;i<n;i++)m.face(faience,pt(pi*i/n,0),pt(pi*i/n,1),pt(pi*(i+1)/n,1),pt(pi*(i+1)/n,0))
        m.arch(outline,x,15.116,z+.075,.711,.867,.149,.575,n,1.882)
        if(m.near){
          m.box(ivory,s*1.614,15.124,z-.176,.328,.259,.618,'b')
          m.arch(pale,x,15.116,z+.114,.781,.945,.067,.143,n)
        }
      }
      m.box(white,0,16.009,2.236,.386,1.831,.478,'d')
      m.drum(white,0,14.149,2.262,.173,2.108,6)
      m.box(ivory,0,15.074,2.292,.557,.24,.759)
      m.box(ivory,0,13.276,2.292,.419,.229,.779)
    })
    corniceStrip(m,5.139,5.169,17.102)
    const r=3.771
    m.drum(roof,0,17.641,0,r,.778,4,.067,pi/4)
    roofCross(m,18.039,0,1.238)
  })
}
export default function church(m){
  site(m,chapel).local(...chapel,-.224,()=>{
    nave(m)
    transept(m)
    bell(m)
    narthex(m)
  })
}

