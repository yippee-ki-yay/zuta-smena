import {sin,cos,pi,rad,tint} from './kit.mjs'
import {C,world,sides,span,centred,scarp,rail,lantern,bench,casement,archway,hip,plane,edge} from './fort-common.mjs'
import {ring,lines} from './fort-data.mjs'
import pobednik from './pobednik.mjs'

// The DEM averages away the vertical cliff at the rim of Upper Town.
// The old rampart connects the Barutana cliff to Kralj gate at full height.
const H=115.8,lower=108.47,iron=C.iron,wood=0x493830
const crown=[...lines[89650936].slice(17,39),...lines[709316271].slice(1),...lines[709316272].slice(1,15).reverse(),[-846,-1392]]
const prom=[[-987.3,-1443],[-999.9,-1435.8],[-986.5,-1420.1],[-970.2,-1431.9],[-959.6,-1426.1],[-944.7,-1421.6],[-931.1,-1422.7],[-924,-1410.8],[-890.2,-1361.2]]
function ramparts(m) {
  const plate=[...crown,[-817,-1397],[-791,-1444],[-780,-1510],[-818,-1599.9],[-852,-1580.3]]
  m.dressed(()=>m.plan(C.rough,plate,84,H-.051,0xbab18e))
  span(crown,(a,b,i)=>{
    const below=i>22?lower-2:undefined
    scarp(m,a,b,H+.09,{foot:below,brick:i<13?.63:1.12})
    if(i>=15&&i<=24)rail(m,a,b,H+.09,.927)
    if(i>25||i<15)edge(m,a,b,d=>m.box(i>25?C.brick:C.ashlar,0,H+.33,-.26,d+.06,.58,.74,'d'))
  })
  m.dressed(()=>m.plan(C.rough,[...prom,[-883,-1376],[-916,-1438],[-977,-1457]],82,lower,C.grass))
  span(prom,(a,b,i)=>{
    scarp(m,a,b,lower+.1,{brick:i>4?.45:.83})
    if(i>3)return
    edge(m,a,b,d=>m.box(C.brick,0,lower+.46,-.26,d+.08,.82,.9,'d'))
  })
  const lowFort=lines[51196509]
  m.dressed(()=>m.plan(C.rough,[...lowFort,[-954,-1430]],86,103.7,C.grass))
  span(lowFort,(a,b)=>scarp(m,b,a,103.74,{brick:1.36}))
  // Kralj gate and its short footbridge, below the raised belvedere.
  m.at(-954.6,103.71,-1425.5,.308,()=>{
    m.dressed(()=>m.box(C.rough,0,2.81,-1.45,9.78,5.73,5.14,'d'))
    archway(m,0,0,1.151,3.31,4.31)
    m.box(C.dark,0,5.41,1.029,10.1,.24,.61,'d')
    m.box(C.ashlar,0,5.71,1.03,10.3,.32,.86,'d')
    m.box(wood,0,-.04,8.17,3.81,.41,14.32,'d')
    for(const s of sides){
      rail(m,[1.77*s,1.1],[1.77*s,15.2],.14,.91)
      for(let j=0;j<3;j++)m.box(C.dark,s*1.37,-3.31,3.92+j*4.7,.65,6.5,.83,'dt')
    }
  })
  // Mala kapija, on the rampart beyond the well.
  m.at(-925.65,lower,-1422.86,1.046,()=>{
    m.dressed(()=>m.box(C.rough,0,3.21,0,5.55,6.51,9.47,'d'))
    archway(m,0,.01,4.76,2.97,3.87)
    m.box(C.ashlar,0,6.49,0,6,.31,9.84)
  })
}
function plateau(m){
  plane(m,0xd3bea6,ring[49261710],H+.006,3)
  for(const id of [966720251,966720250,1158537700,910618860,966459841,1300534673,967935724,966984944])plane(m,m.shade(C.grass,.07),ring[id],H-.015)
  plane(m,C.ashlar,ring[1294683904],H+.012,2)
  plane(m,C.stone,ring[966459838],H+.012,3)
  m.plan(0x68763a,ring[966459840],H,H+.46,0x637137)
  m.at(-893.37,H+.471,-1451.19,0,()=>{
    m.drum(0x9a704f,0,0,0,3.04,.05,20)
    if(m.near)for(let i=0;i<27;i++){
      const t=i*2.399,r=.54*Math.sqrt(i)
      m.ball(i%2===0?0xedd1a1:0xc33a29,sin(t)*r,.07,cos(t)*r,.34,.27,.34,6,3)
    }
  })
  // Shoulder at the Roman well, with the narrow door and little stone light shaft.
  m.at(-940.22,H-.04,-1451.85,-1.057,()=>{
    m.dressed(()=>m.box(C.brick,0,.516,-1.11,8.13,1.21,5.13,'d'),9)
    m.box(C.grass,0,1.13,-1.11,8.18,.126,5.18,'d')
    m.box(C.dark,1.1,1.51,-1.026,2.86,1.37,2.26,'d')
    m.wall(C.shade,1.1,1.61,.116,1.27,.79)
    m.box(C.ashlar,1.1,2.22,-1.026,2.97,.24,2.37,'d')
    archway(m,0,-.83,1.483,1.61,1.78,C.rough)
  })
  // Cast bronze model of Despot Stefan’s castle.
  m.at(-945.8,H,-1484.31,.517,()=>{
    m.box(0xa19379,0,.39,0,2.75,.78,1.95,'d')
    m.box(0x52654d,0,.819,0,2.841,.103,2.09,'d')
    if(m.near)for(const s of sides){
      m.box(0x494d3d,s*.921,.963,0,.133,.24,1.42,'d')
      m.box(0x59644a,0,.963,s*.66,1.95,.24,.089,'d')
      for(const t of sides)m.drum(0x526449,s*.921,1.013,t*.66,.144,.36,8)
    }
  })
  for(const [x,z,yaw] of [[-970,-1461,34],[-966,-1463,34],[-961,-1465,2],[-910,-1489,67],[-909,-1458,-35],[-923,-1439,-60]])bench(m,x,H,z,yaw*rad)
  for(const [x,z] of [[-956,-1464],[-916,-1464],[-929,-1459],[-894,-1431],[-862,-1454],[-921,-1492]])lantern(m,x,H,z,3.48)
  // Historic powder store and its small apron.
  m.at(-926.4,H-.01,-1479.7,.955,()=>{
    m.dressed(()=>m.plan(C.rough,[[-5.46,-3.09],[5.46,-3.09],[5.46,3.09],[-5.46,3.09]],-.87,3.56,0x90924d))
    m.box(C.brick,0,3.34,0,11.02,.235,6.35,'d')
    for(const s of sides)m.at(0,0,0,s>0?pi:0,()=>{
      archway(m,0,.01,3.107,1.75,2.71)
      for(const u of sides)casement(m,3.51*u,1.86,3.104,.61,.73,C.dark,C.shade)
    })
    if(!m.near)return
    for(const s of sides){
      m.drum(C.iron,3.05*s,1.245,-5.4,.042,2.51,7)
      m.drum(0xe9dbbf,3.05*s,2.68,-5.4,1.941,.51,8,.069)
      m.drum(wood,3.05*s,.74,-5.4,.521,.078,12)
      m.drum(C.dark,3.05*s,.38,-5.4,.073,.76,7)
    }
  })
}
function institute(m){
  // Neo-Balkan timber galleries, four returned end bays, plastered plinth.
  m.at(-893.73,H,-1413.54,59.52*rad,()=>{
    const wall=0xf0e7d5
    m.dressed(()=>m.box(C.dark,0,.21,0,24.71,2.15,16.12,'d'))
    m.box(wall,0,3.21,0,24.65,4.16,16.19,'dt')
    m.box(wood,0,5.22,0,25.54,.42,17.05,'t')
    m.box(wall,0,7.021,0,25.26,3.44,16.84,'dt')
    m.box(wood,0,8.794,0,25.71,.312,17.18,'d')
    hip(m,0,8.97,0,26.91,18.67,4.78,.37)
    for(const s of sides){
      m.at(0,0,0,s===1?0:pi,()=>facade(25.26,8.42,9,s===-1))
      m.at(0,0,0,s*pi*.5,()=>facade(16.84,12.63,6,false))
      m.box(wall,5.3*s,12.41,-.8,1.09,4.23,1.13,'d')
      m.box(wood,5.3*s,14.55,-.8,1.24,.156,1.31,'d')
      if(m.near){
        m.box(wood,s*9.32,10.45,0,1.5,1.46,2.31,'d')
        hip(m,s*9.32,11.17,0,1.84,2.69,.83,.06)
      }
    }
    function facade(w,d,n,entry){
      m.box(wood,0,6.071,d+.02,w+.15,.194,.18,'b')
      m.box(wood,0,8.272,d+.02,w+.15,.124,.18,'b')
      centred(n,w,(x,i)=>{
        const door=entry&&i===4
        if(door){
          m.box(wood,x,2.65,d-.259,1.83,3.53,.24,'b')
          for(let j=0;j<6;j++)m.box(C.ashlar,x,.102*(6-j),d+.37+.283*j,3.06,.204*(6-j),.55,'bd')
          hip(m,x,4.24,d+.53,3.77,2.32,1.12,.38)
        }else if(i!==1&&i!==n-2)casement(m,x,3.14,d-.312,1.161,2.177,wood,C.glass,m.near&&i%6===3)
        casement(m,x,7.17,d+.012,1.24,1.971,wood,C.glass,i%5===2)
        if(!m.near)return
        for(const side of sides){
          m.box(wood,x+side*1.162,7.038,d+.059,.097,3.426,.112,'b')
          m.box(wood,x+side*.723,7.12,d+.059,.083,3.32,.12,'b')
        }
        m.box(wood,x,7.601,d+.13,1.42,.058,.054,'b')
      })
    }
  })
}
export default function build(m){
  world(m,-914,-1456,()=>{
    ramparts(m)
    plateau(m)
    m.at(-972.43,H+.021,-1447.77,0,()=>pobednik(m))
    institute(m)
  })
}

