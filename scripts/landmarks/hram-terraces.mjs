// Vračar plateau. New low white stone seats, low dark polished fountain
// kerbs, the shallow arc of the temple stairs and long bands of paving.
import {pi,tau,sin,cos,range,lerp,between,tint} from './kit.mjs'
import {site,terraces,ivory,ash,white,sides,black} from './hram-kit.mjs'

const seats=[[666,1248,-0.292],[681,1247,-0.292],[699,1241,-0.292],[716,1235,-0.292],[633,1277,0.468],[642,1284,0.468],[647,1294,-1.019],[660,1301,-1.019],[624,1306,-1.019],[617,1317,-1.019],[637,1356,-0.167],[653,1353,-0.167],[583,1356,-0.167],[565,1359,-0.167],[548,1362,-0.167],[534,1365,-0.167],[630.56,1285.87,0.447],[635,1288,0.447],[639.44,1290.13,0.447],[682.21,1253.14,-0.234],[687,1252,-0.234],[691.79,1250.86,-0.234],[712.24,1249.24,-0.254],[717,1248,-0.254],[721.76,1246.76,-0.254],[648.09,1306.64,0.073],[653,1307,0.073],[657.91,1307.36,0.073]]
const lamps=[[506,1361],[532,1357],[553,1354],[575,1350],[605,1334],[624,1330],[646,1326],[673,1293],[691,1275],[715,1264],[744,1266],[763,1277],[778,1298],[778,1358],[757,1379],[733,1391],[705,1388],[681,1373],[667,1359],[650,1349],[635,1349],[616,1354],[669,1244],[696,1233],[619,1298],[638,1267],[628,1239],[617,1267],[578,1244],[544,1242],[510,1241],[489,1273],[521,1325],[543,1294],[559,1305],[583,1322],[596,1305],[615,1278]]
const dark=0x444640,granite=0xb4afa5,sand=0xe0dbd0

function lamp(m){
  m.rod(0x3d4142,[0,-.198,0],[0,4.52,0],.103,m.near?7:4,.071)
  if(!m.near)return
  m.drum(dark,0,.132,0,.163,.319,7,.108)
  m.drum(0x636563,0,4.519,0,.124,.262,7,.371)
  m.lit(()=>m.drum(0xffe3af,0,4.603,0,.362,.132,8,.391))
  m.drum(0x4b4c47,0,4.707,0,.436,.124,8,.232)
  m.drum(0x3d4142,0,4.811,0,.264,.108,8,.041)
}
function bench(m){
  m.box(0x989687,0,.198,0,3.315,.532,.593,'d')
  m.box(0xe3dfd5,0,.27,0,3.533,.364,.721,'d')
  if(!m.near)return
  m.box(0xaaa59a,0,.041,0,3.298,.086,.654,'d')
  m.box(white,0,.444,0,3.527,.058,.718,'d')
  m.wall(0xc5c0b4,0,.269,.392,.023,.374)
}
function fountain(m,up){
  // Two shallow triangular basins with a 6.5 m promenade in between.
  const pts=up?[[579.21,1341.1],[601.31,1337.49],[599.76,1333.35],[590.76,1328.21]]:
    [[580.41,1347.52],[591.8,1353.72],[604.58,1352.54],[602.21,1344.02]]
  const {height}=site(m,terraces)
  const ground=Math.max(...pts.map(p=>height(...p)))
  const poly=pts.map(([x,z])=>[x-terraces[0],z-terraces[1]])
  m.plan(0x686e68,poly,ground-1.157,ground+.203,0x497471)
  m.reflect(()=>m.plan(0x5d827f,poly,ground+.21,ground+.244))
  for(let i=0;i<poly.length;i++){
    const [a,b]=poly[i],[x,z]=poly[(i+1)%poly.length]
    const l=Math.hypot(x-a,z-b)
    m.at((x+a)/2,ground,(z+b)/2,Math.atan2(z-b,x-a),()=>{
      m.box(0x6e6b62,0,-.137,0,l+.261,.941,.44,'d')
      m.box(0x595853,0,.318,0,l+.224,.139,.581,'d')
      if(!m.near)return
      m.box(0x999a95,0,.382,0,l+.209,.049,.594,'d')
      range(Math.ceil(l/1.903),-l/2+.819,l/2-.819,u=>m.box(0x545550,u,.391,0,.024,.066,.603,'d'))
    })
  }
}


function steps(m,vertex){
  const sample=(a,r,h)=>vertex(725.93+r*sin(a),1328.6+r*cos(a),h)
  const n=m.near?152:56
  for(let j=0;j<n;j++){
    const a=tau*j/n,b=tau*(j+1)/n
    const gap=Math.abs(sin(a-.163))>.983||Math.abs(cos(a-.163))>.977
    const count=gap?1:m.near?3:1
    for(let k=0;k<count;k++){
      const r=58.1-k*.443,h=gap?.052:.134+k*.114
      const t=gap?.961:count===1?.725:.443
      m.face(gap?sand:m.shade(0xd4cfc4,.028),sample(a,r,h),sample(b,r,h),sample(b,r-t,h),sample(a,r-t,h))
      m.face(0xaaa69c,sample(a,r,k?.014+k*.114:-.183),sample(b,r,k?.014+k*.114:-.183),sample(b,r,h),sample(a,r,h))
      if(k===count-1)m.face(0xc7c1b5,sample(a,r-t,h),sample(b,r-t,h),sample(b,r-t-1.74,.042),sample(a,r-t-1.74,.042))
    }
    if(m.near&&j%2===0){
      m.face(0xadaea9,sample(a,60,.052),sample(a+.001,60,.052),sample(a+.001,53,.061),sample(a,53,.061))
    }
  }
}
function graniteWalk(m,vertex){
  const P=(x,z,w,l)=>[x+l*.9866+w*.163,z-l*.163+w*.9866]
  const ribbon=(x,z,d,w,base,n,c,sz=.092)=>{
    const p=(j,k,h)=>vertex(...P(x,z,w+k,j*d/n),base+h)
    for(let j=0;j<n;j++){
      m.face(c,p(j,0,.042),p(j,sz,.042),p(j+1,sz,.042),p(j+1,0,.042))
    }
  }
  for(const s of sides){
    ribbon(484.91,1360.95,186.6,s*3.072,.051,66,0xb0aba1,.175)
    if(m.near)ribbon(484.91,1360.95,186.6,s*2.831,.064,67,0xdfdbce,.043)
  }
  if(!m.near)return
  const p=(j,k)=>vertex(...P(484.91,1360.95,k,j),.083)
  range(65,1,184,j=>m.face(0xbeb9ae,p(j,-3.063),p(j,3.134),p(j+.051,3.134),p(j+.051,-3.063)))
  // The light-gray stone slabs sit just clear of the sloping terrain.
  for(let i=0;i<16;i++){
    const q=(a,b)=>vertex(644+a+.163*b,1298+b-.163*a,.062)
    m.face(0xc7beb0,q(i*1.371,-10),q(i*1.371,29),q(i*1.371+.056,29),q(i*1.371+.056,-10))
  }
}
function entrance(m){
  const steel=0x3b3f41
  m.drum(steel,0,.291,0,.063,.775,6,.048)
  m.ball(black,0,.718,0,.103,.103,.103,6,3)
  m.drum(steel,0,.037,0,.114,.128,6,.092)
}
export default function vracar(m){
  const {pose,vertex}=site(m,terraces)
  steps(m,vertex)
  graniteWalk(m,vertex)
  fountain(m,true)
  fountain(m,false)
  for(const [x,z,a] of seats)pose(x,z,a,()=>bench(m))
  for(const [x,z] of lamps)pose(x,z,0,()=>lamp(m))
  if(m.near){
    for(let i=0;i<31;i++){
      if((i>4&&i<8)||(i>18&&i<22))continue
      pose(650.49+i*1.831,1234.747-i*.586,0,()=>entrance(m))
    }
    // Bronze litter bins, contrasting metal aperture and ashtray.
    for(let k=2;k<seats.length;k+=4){
      const [x,z,a]=seats[k]
      pose(x+2.447*cos(a),z+2.447*sin(a),a,()=>{
        m.box(0x524e47,0,.47,0,.516,.978,.476,'d')
        m.box(0x47423a,0,.91,0,.545,.089,.512,'d')
        m.wall(0x222521,0,.813,.259,.377,.151)
        m.box(0x5b5951,0,.062,0,.533,.083,.486,'d')
        m.wall(0x928677,0,.562,.257,.129,.096)
      })
    }
  }
}

