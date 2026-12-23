// Hotel Excelsior, Kneza Miloša 5. The hotel entrance is set diagonally
// across the short chamfer. The restaurant and projecting twin bays face
// the Assembly park. The long return runs down Lazarevićeva.
import {pi,sin,cos,range} from './kit.mjs'
import {directions,pane,plate,planter,label,rear} from './bulevar-detail.mjs'
const front=12.294,splay=Math.hypot(2.629,3.36),lane=Math.hypot(.549,28.485)
const wall=0xf0e5d9,cream=0xf1e8db,shadow=0xb9aa98,trim=0xd5c8b4,dark=0x5b5145
const stone=0xb8a895,dressed=0xe0d0be,mahogany=0x4b342a,glass=0x495962,brass=0xbda069
const plan=[[6.147,0],[8.776,-3.36],[8.227,-31.845],[-6.476,-31.957],[-6.396,-20.608],[.372,-20.68],[.433,-12.306],[-6.326,-12.134],[-6.147,0]]
const eaves=22.938
const floors=[6.81,9.964,13.071,16.172,18.986]
function band(m,w,x=0){
  for(const [c,y,h,d] of [
    [shadow,3.783,.137,.24],[dressed,3.931,.182,.318],[trim,4.116,.121,.343],
    [dressed,4.856,1.33,.126],[shadow,5.557,.096,.286],[wall,5.677,.093,.333],
    [dressed,8.462,.103,.196],[trim,17.727,.122,.232],[shadow,17.864,.116,.294],
    [dressed,19.958,.173,.243],[cream,20.137,.146,.401],[shadow,20.296,.099,.502],
    [trim,22.554,.216,.307],[cream,22.739,.139,.466],[dark,22.849,.083,.484],
  ]){
    if(!m.near&&h<.116)continue
    m.box(c,x,y,d*.5-.036,w+.042,h,d,'b')
  }
}

function lights(m,x,y,z,w,h,div=2){
  pane(m,x,y,z,w,h,div,mahogany,m.shade(glass,.062))
  if(!m.near)return
  range(3,y-h*.254,y+h*.254,v=>m.wall(mahogany,x,v,z+.063,w,.035))
  m.box(trim,x,y-h/2-.116,z+.082,w+.334,.134,.244,'b')
  m.box(shadow,x,y+h/2+.116,z+.095,w+.127,.134,.195,'b')
  if(div===3)for(const s of directions)m.box(dressed,x+s*(w*.5+.139),y,z+.107,.139,h+.317,.253,'btd')
}

function bay(m,w,n,face){
  m.box(dressed,0,4.816,.032,w,1.435,.195,'b')
  m.box(trim,0,4.834,.125,w-.15,1.152,.067,'b')
  m.box(cream,0,4.816,.169,w-.277,1.013,.067,'b')
  m.box(cream,0,12.694,-.034,w,14.105,.106,'b')
  for(const [j,y] of floors.entries())lights(m,0,y,.044,n===1?.337:.88,j===4?1.382:1.796,n)
  if(!m.near)return
  for(const s of directions){
    m.box(cream,s*(w*.5-.106),11.747,.078,.145,12.143,.148,'btd')
    if(face)m.box(dressed,s*(w*.5-.151),12.461,.175,.063,12.997,.079,'btd')
  }
  for(const y of [3.977,4.177,5.611,8.488,17.824,17.94,19.979]){
    m.box(0xede1cf,0,y,.126,w+.069,.088,.25,'b')
    m.box(shadow,0,y-.096,.093,w+.082,.058,.237,'b')
  }
}

// Faceted bays project in three planes at every level.
function oriel(m,x){
  const pts=[[-1.388,.062],[-.827,.778],[.828,.778],[1.394,.062]]
  m.plan(shadow,pts.map(([u,z])=>[u+x,z-.044]),3.832,20.003,trim)
  for(let i=0;i<3;i++){
    const [a,b]=pts[i],[c,d]=pts[i+1]
    m.at(x+(a+c)/2,0,(b+d)/2,Math.atan2(d-b,c-a),()=>{
      bay(m,Math.hypot(c-a,d-b),i===1?2:1,i===1)
    })
  }
  m.box(dressed,x,3.931,.344,1.944,.187,1.081,'b')
  m.box(shadow,x,3.746,.342,1.794,.123,.878,'b')
  if(!m.near)return
  for(const y of [5.59,8.443,17.901]){
    for(const s of directions){
      m.box(0x978676,x+s*.466,y+.107,.974,.084,.069,.09,'b')
      m.lit(()=>m.wall(0xffda93,x+s*.466,y+.135,1.026,.068,.038))
    }
  }
}

function torch(m,x,side=1){
  // Stone trophy, volutes and the curved, double-stepped pediment over it.
  m.box(dressed,x,6.486,.064,1.232,4.074,.341,'b')
  m.box(trim,x,4.83,.189,1.133,1.473,.557,'b')
  m.box(cream,x,4.021,.216,1.636,.253,.824,'b')
  m.box(cream,x,5.621,.211,1.604,.177,.832,'b')
  m.archFill(dressed,x,8.418,.257,.616,.469,11,.372)
  m.arch(cream,x,8.421,.378,.533,.501,.193,.222,12)
  if(!m.near)return
  m.arch(trim,x,8.417,.414,.571,.518,.05,.17,14)
  m.arch(shadow,x,8.42,.446,.634,.595,.042,.193,14)
  m.gable(dressed,x,8.883,.411,.673,.169,.235,shadow)
  m.lathe(0xc9b89f,x,4.053,.479,[[.287,0],[.306,.12],[.201,.312],[.196,.501],[.327,.879],[.378,1.039],[.371,1.156],[.23,1.21],[.314,1.382]],9)
  for(let j=0;j<5;j++){
    const y=5.352+j*.436
    m.ball(j%2===0?0xc4b298:0xdecfb9,x,y,.371,.119,.307,.146,7,4)
    for(const s of directions){
      const u=x+s*(.394-j*.059)
      const a=[x+.054*s,y-.136,.464],b=[u,y+.1,.473]
      m.rod(dressed,a,b,.077,6,.045)
      m.rod(trim,b,[u-s*.081,y+.212,.456],.044,5,.069)
      m.ball(0xcbbba2,u-s*.081,y+.214,.454,.074,.061,.055,6,3)
    }
  }
  m.box(shadow,x,7.65,.419,.374,.071,.107,'b')
  m.drum(dressed,x,7.81,.422,.149,.255,8,.211)
  for(const s of directions){
    m.ball(shadow,x+s*.401,3.785,.408,.236,.214,.204,8,4)
    m.ball(cream,x+s*.376,3.782,.568,.116,.124,.126,7,4)
  }
  range(17,5.75,8.218,y=>m.box(0xcbbba7,x+.854*side,y,.178,.056,.06,.093,'b'))
}

function attic(m,x,w){
  m.box(wall,x,24.186,-.666,w,2.594,1.411,'b')
  m.box(cream,x,25.558,-.567,w+.173,.202,1.712,'b')
  m.box(0x8f8172,x,25.706,-.498,w+.187,.103,1.826,'b')
  lights(m,x,24.216,.053,1.326,1.335,3)
}

function park(m){
  band(m,front)
  for(const x of [-3.134,.973]){
    oriel(m,x)
    lights(m,x,21.432,.061,1.311,1.287,3)
    attic(m,x,2.437)
  }
  m.box(cream,4.282,24.153,-.622,3.866,2.539,1.304,'b')
  m.box(trim,4.278,25.471,-.581,4.046,.141,1.64,'b')
  m.box(0x857c72,4.261,25.62,-.571,4.051,.141,1.667,'b')
  torch(m,4.936,-1)
  for(const x of [-5.499,-1.177,3.208]){
    m.box(dressed,x,12.866,.126,.337,13.927,.286,'b')
    m.box(wall,x,18.918,.405,.398,1.773,.865,'b')
    if(m.near){
      for(const h of [19.419,19.551,19.643])m.box(trim,x,h,.824,.533,.105,.322,'b')
      m.box(shadow,x,18.226,.459,.265,.418,.572,'b')
      m.rod(cream,[x,18.112,.312],[x,18.865,.994],.108,6,.181)
    }
  }
  for(const [y,h,d] of [[19.81,.119,1.175],[19.946,.17,1.218],[20.156,.159,1.294],[20.318,.099,1.316]])
    m.box(y===20.318?shadow:cream,-1.125,y,d*.5-.059,10.163,h,d,'b')
  m.box(stone,0,.125,-.147,12.325,1.415,.721,'b')
  m.box(dressed,0,3.36,-.081,12.327,.776,.721,'b')
  for(let k=0;k<7;k++){
    const u=-5.154+1.645*k
    m.reflect(()=>m.wall(k%3===2?0x726051:0x445157,u,1.878,-.103,1.388,2.332))
    m.box(wall,u-.837,1.889,-.266,.335,2.286,1.168,'b')
    if(!m.near)continue
    for(const s of directions){
      m.drum(dressed,u-.846+s*.087,1.93,.342,.083,2.208,6)
      m.wall(mahogany,u+s*.684,1.944,-.033,.074,2.25)
    }
    m.box(mahogany,u,1.957,-.041,.043,2.217,.067,'b')
    m.box(0x846e56,u,1.444,-.045,1.32,.039,.087,'b')
    if(k===4||k===5){
      m.lit(()=>m.wall(0xd8a470,u,1.937,-.079,1.257,1.956))
      for(let j=0;j<4;j++)m.wall(0x7d5830,u,1.416+j*.342,-.015,1.168,.044)
    }
  }
  m.box(0x564b42,4.252,3.363,.358,3.153,.423,.133,'b')
  if(m.near){
    m.lit(()=>label(m,0xffebbe,'MERCURE HOTEL',4.259,3.254,.44,.211,.128,0,1.024))
    for(let j=0;j<4;j++){
      const x=-4.729+j*2.586,y=.034*x
      m.box(0x474c49,x,y+.443,1.477,2.567,.833,.717,'d')
      for(let i=0;i<3;i++){
        const u=x+(i-1)*.798,h=1.453+.478*m.random()
        for(let k=0;k<4;k++){
          const r=.351-.056*k
          m.drum(m.shade(0x486031,.131),u,y+1.075+k*h*.205,1.477,r,h*.421,7,r-.14)
        }
      }
    }
    // Narrow frame of the glazed wind screen by the restaurant terrace.
    for(const x of [-5.906,-1.326,4.004])m.rod(dark,[x,.027,1.905],[x,1.759,1.905],.026,5)
    m.rod(dark,[-5.906,1.759,1.905],[4.004,1.759,1.905],.024,5)
  }
}


function flag(m,s,outer,country){
  const x=1.825*s
  // Folded flags are two-sided. u follows the fly, v follows the mast
  // down to the sleeve. An alternating fan keeps the two poles apart.
  const cloth=(u,v)=>{
    const t=1-.467*v,d=outer?2.438:1.172
    return [x+s*(d*t+1.665*u),4.794+1.927*t-.724*u+.106*sin(u*pi*3+v),
      .529+(outer?1.149:2.496)*t+.353*u+.131*sin(7*u+v*4)]
  }
  const red=0xbf2334,white=0xfefbf3,blue=0x26478b,plum=0x5e224d
  const cols={RS:[red,0x213a70,white],FR:[blue,white,red],GR:[blue,white],MH:[plum]}
  m.rod(0x827565,[x,4.679,.478],cloth(0,0),.042,6,.029)
  if(m.near)m.ball(brass,...cloth(0,0),.062,.062,.064,6,4)
  const rows=country==='GR'?9:3,n=m.near?9:3
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    const u=i/n,v=j/rows,a=cloth(u,v),b=cloth(u+1/n,v),c=cloth(u+1/n,v+1/rows),d=cloth(u,v+1/rows)
    let col=cols[country][j%cols[country].length]
    if(country==='FR')col=cols.FR[Math.floor(i*3/n)]
    if(country==='GR'&&j<5&&u<.407)col=j===2||i===1?white:blue
    m.face(col,a,b,c,d)
    m.face(col,d,c,b,a)
  }
  if(m.near&&country==='RS'){
    const a=cloth(.314,.418)
    m.ball(0xe0b550,...a,.108,.182,.089,7,4)
    m.ball(red,a[0],a[1]-.045,a[2]+.059,.087,.131,.067,7,4)
    m.ball(white,a[0],a[1]-.048,a[2]+.113,.046,.103,.047,6,4)
  }
  if(m.near&&country==='MH'){
    const letters='MERCURE'
    for(let i=0;i<letters.length;i++){
      const u=.891-i*.122
      const a=cloth(u,.516),b=cloth(u-.028,.516)
      m.at(a[0],a[1],a[2]+.052,Math.atan2(b[2]-a[2],b[0]-a[0]),()=>{
        label(m,white,letters[i],0,0,.022,.115,.159)
      })
    }
  }
}

function balcony(m,y,j){
  const w=j===0?3.954:3.032,d=j===0?1.096:.934
  m.box(cream,0,y,d/2-.042,w,.269,d+.137,'b')
  m.box(0xcabdaa,0,y-.138,d/2-.032,w+.115,.083,d+.211,'b')
  m.box(dressed,0,y+.526,d-.031,w,.866,.197)
  m.box(shadow,0,y+.991,d-.086,w+.137,.077,.321)
  m.box(cream,0,y+.907,d-.061,w+.083,.117,.268)
  if(m.near){
    for(const s of directions){
      m.box(shadow,s*(w/2-.172),y-.396,d*.427,.161,.359,.574,'b')
      m.rod(dressed,[s*(w/2-.192),y-.641,.126],[s*(w/2-.195),y-.24,d*.772],.108,5,.144)
      m.box(cream,s*(w/2-.076),y+.429,d/2-.087,.152,.801,d-.162)
    }
    for(let k=-1;k<=1;k++){
      const x=k*w*.302
      m.box(0xc4b49f,x,y+.514,d+.078,w*.275,.636,.058,'b')
      m.box(cream,x,y+.52,d+.106,w*.249,.572,.074,'b')
      if(j>0){
        m.ball(0xcebeaa,x,y+.473,d+.151,.104,.129,.031,6,3)
        for(const s of directions)m.rod(0xd1c5b2,[x,y+.521,d+.155],[x+s*.138,y+.643,d+.163],.041,5,.067)
      }
    }
  }
}

function entrance(m){
  band(m,splay)
  for(const [j,y] of floors.entries()){
    balcony(m,y-1.085,j)
    lights(m,0,y,.033,2.028,2.109,3)
  }
  attic(m,0,splay+.03)
  lights(m,0,21.426,.027,1.917,1.318,3)
  m.box(wall,0,3.458,-.137,splay+.026,.749,.57,'b')
  m.box(0x3e3030,0,1.627,-.56,2.407,3.014,.195,'b')
  m.reflect(()=>m.wall(0x363d40,0,1.691,-.398,2.349,2.994))
  m.box(stone,0,.253,.146,2.277,.229,.685,'b')
  m.box(0x3e3835,0,.341,.21,2.122,.093,.966,'b')
  for(const s of directions){
    m.box(cream,s*1.779,1.943,-.033,.913,2.184,.501,'b')
    m.box(stone,s*1.776,.368,-.052,.957,.914,.592,'b')
    flag(m,s,true,s<0?'RS':'GR')
    flag(m,s,false,s<0?'MH':'FR')
    if(!m.near)continue
    for(let i=0;i<4;i++)m.drum(dressed,s*(1.454+i*.204),1.927,.246,.1,2.273,7)
    m.box(trim,s*1.779,3.076,.136,.963,.112,.548,'b')
    m.box(mahogany,s*1.162,1.743,-.31,.117,2.824,.157,'b')
    m.box(mahogany,s*.059,1.738,-.278,.108,2.891,.162,'b')
    m.box(brass,s*.181,1.527,-.147,.039,.458,.114,'b')
    m.box(0x714728,s*.573,.744,-.297,.978,.079,.089,'b')
    m.rod(0x767b76,[s*1.483,5.668,.821],[s*1.161,3.668,1.371],.017,4)
    m.rod(0x767b76,[s*1.483,5.668,.821],[s*.071,3.668,1.372],.018,4)
    planter(m,s*1.731,.211,.764,0x939694,1.146,.266)
    for(let i=0;i<5;i++)m.ball(0xa85a77,s*1.713+.149*sin(i),1.654+.046*sin(i*2),.871+.129*cos(i),.065,.059,.068,6,3)
    for(const x of [1.63,1.968]){
      m.drum(trim,s*x,6.902,.605,.137,.353,7,.171)
      m.drum(cream,s*x,7.11,.605,.193,.096,7,.144)
      m.ball(0xe3d7c0,s*x,7.193,.605,.113,.106,.113,7,4)
    }
  }
  if(m.near){
    m.box(0x655a4e,0,3.53,.663,2.832,.076,1.656,'b')
    m.box(trim,0,3.601,.603,2.832,.083,1.531,'b')
    m.box(0x584634,0,2.862,-.294,2.267,.093,.096,'b')
    m.box(0x54412d,0,1.736,-.374,2.133,.528,.097,'b')
    m.wall(0xf4e6c4,.581,1.729,-.313,.902,.469)
    label(m,0x4f4540,'MERCURE',.584,1.754,-.292,.084,.134)
    label(m,0x4f4540,'BELGRADE EXCELSIOR',.583,1.607,-.291,.042,.146)
  }
}

function laneWall(m){
  band(m,lane)
  m.box(dressed,0,1.509,-.53,lane,4.67,1.05,'b')
  const half=lane/2
  torch(m,-half+1.191,1)
  m.box(cream,-half+2.832,5.426,.089,1.402,2.124,.311,'b')
  m.box(plaster,-half+3.593,4.019,.172,2.513,.171,.566,'b')
  for(let j=0;j<8;j++){
    const x=-half+4.31+j*3.102
    if(j===0)oriel(m,x)
    else {
      for(const y of floors){
        lights(m,x,y,.058,1.271,1.784,2)
        if(m.near){
          m.box(0xc4b39b,x,y-1.031,.171,1.881,.113,.326,'b')
          m.box(cream,x,y-.948,.26,2.074,.109,.438,'b')
        }
      }
    }
    lights(m,x,21.388,.063,1.259,1.443,3)
    if(j===0||j===2||j===5||j===7)attic(m,x,2.369)
    const grade=.343+(x+half)*.034
    if(j===0){
      m.box(0x433b32,x,1.853,.093,1.804,2.852,.14,'b')
      m.box(stone,x,.402,.172,2.062,.17,.59,'b')
      planter(m,x-1.062,.369,.369,0x7c807a,.773,.314)
      planter(m,x+1.062,.435,.378,0x7d837d,.689,.256)
      continue
    }
    m.box(stone,x,grade-.311,-.147,3.108,1.402,.631,'b')
    if(j>5){
      m.box(0xada291,x,2.331,.057,1.879,2.239,.15,'b')
      m.box(dressed,x,2.462,.147,1.825,2.075,.064,'b')
    }else pane(m,x,2.293,.014,1.356,1.674,2,mahogany,glass,.237,true)
  }
  m.box(dressed,-half+1.411,1.667,-.146,2.833,4.087,.527,'b')
  if(m.near){
    for(const x of [-6.73,1.911,11.446])m.rod(0xb3a48f,[x,1.049,.139],[x,21.986,.143],.062,6)
    m.box(0x413831,-half+1.691,2.045,.161,.76,.337,.093,'b')
    label(m,0xf5dfa6,'EXCELSIOR',-half+1.681,2.008,.233,.061,.104)
  }
}
const plaster=0xe6d3be

export default function hotel(m){
  m.at(0,0,0,2.3009512,()=>{
    const inset=plan.map(([x,z])=>[x,z===0?-.687:z])
    inset[1]=[8.094,-3.632]
    m.plan(trim,inset,-1.728,3.743)
    m.plan(wall,plan,3.742,eaves,0x796e65)
    const crown=[[-.51,-.422],[6.096,-.426],[8.142,-3.743],[7.778,-7.557],[-.555,-7.451]]
    m.plan(cream,crown,eaves-.054,25.589,0x817569)
    m.box(0x706457,1.613,23.388,-9.415,5.355,1.128,9.679)
    park(m)
    m.at(7.4615,0,-1.68,Math.atan2(-3.36,2.629),()=>entrance(m))
    m.at((8.776+8.227)/2,0,(-3.36-31.845)/2,Math.atan2(-28.485,-.549),()=>laneWall(m))
    if(m.near){
      m.box(dressed,-6.122,1.631,-.126,.316,4.13,.739,'b')
      plate(m,-5.933,2.244,.235,'5')
      rear(m,plan,[2,3,4,5,6,7],6,6.969,2.974,glass,mahogany)
      for(const x of [-3.907,3.031]){
        for(const z of [-6.675,-24.597]){
          m.box(0xb5a58f,x,23.677,z,.875,1.792,.812,'d')
          m.box(dark,x,24.637,z,.952,.199,.933)
        }
      }
    }
  })
}

