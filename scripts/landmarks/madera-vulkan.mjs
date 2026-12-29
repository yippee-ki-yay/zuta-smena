// On the approach to Skupština, the deeply recessed city museum arcade
// marks the transition between the balconied flats and Bulevar 28.
import {pi,range,tint,cos,sin} from './kit.mjs'
import {plate,roofBox} from './bulevar-detail.mjs'
import {vulkan,street,edge,apartment,ac,rail,white,chrome,ivory,iron,sides,
  sign,door,disc,hotelLamp,lampRow,serif,baguette,glassPanel} from './madera-kit.mjs'
import {entry,shop,pharmacyCross} from './madera-retail.mjs'
import {balcony,shell,panel} from './madera-row.mjs'

const n38=[[-116.56,52.06],[-99.5,52.44],[-99.25,37.83],[-116.63,37.56]]
const n36=[[-122.24,51.92],[-116.56,52.06],[-116.63,37.56],[-122.2,37.48]]
const n34=[[-134.89,65.74],[-122.26,65.86],[-122.24,51.92],[-122.2,37.48],[-134.4,37.29],[-134.66,51.64]]
const n30=[[-172.14,50.78],[-134.66,51.64],[-134.4,37.29],[-145.16,37.12],[-162.36,36.85],[-171.72,36.7]]
const n28=[[-190.42,50.32],[-175.18,50.71],[-172.14,50.78],[-171.72,36.7],[-189.93,36.39]]
const cap=0x777069,profile=0x85807a,pale=0xd8cbb5,cream=0xeadcc8,black=0x272829
const travertine=0xb8ad99,graphite=0x41403f,steel=0x818987

function pavement(m,g,a,b,back,front){
  const n=Math.ceil((b-a)/2.097)
  for(let i=0;i<n;i++){
    const x=a+(b-a)*i/n,u=x+(b-a)/n
    const p=(v,z)=>[v,g(v,z)+.033,z]
    m.face(0xa59e92,p(x,front),p(u,front),p(u,back),p(x,back))
  }
}
function salonMark(m,x,y,z,s){
  m.lit(()=>{
    sign(m,white,'САЛОН',x,y-s*.462,z,s,.059,0,1.103)
    const p=x+s*3.937
    for(const d of sides){
      m.wall(white,p+d*s*.46,y,z,.025,s*1.035)
      m.wall(white,p,y+d*s*.49,z,s*.926,.025)
      baguette(m,white,[p,y-.443*s,z],[p+d*s*.335,y+.377*s,z],.014)
    }
    m.wall(white,p,y,z,.027,s)
    sign(m,white,'МУЗЕЈ ГРАДА',p+s*1.862,y+.117*s,z,s*.207,.121)
    sign(m,white,'БЕОГРАДА',p+s*1.526,y-.284*s,z,s*.207,.119)
  })
}
function indexSalon(m,g,x){
  m.at(x,g(x)+.045,-2.438,0,()=>{
    glassPanel(m,-1.769,.109,3.557,.031,3.055,0xb6b9b3,chrome,3.163,2)
    glassPanel(m,2.443,.097,3.543,.026,1.567,0xbbb7a5,chrome,2.881)
    door(m,.638,.021,.127,1.746,3.319,chrome,0x8c8f85,true,black)
    m.box(graphite,.02,3.411,.189,6.722,.529,.344,'b')
    if(!m.near)return
    salonMark(m,-.378,3.422,.393,.247)
    // Gallery titles on frosted panels, polished pulls and a planter.
    for(const d of [-2.677,-.897]){
      m.wall(0xe9e3d2,d,1.742,.062,1.431,2.406)
      m.wall(0xd0cdbe,d,1.964,.089,.941,.433)
      m.wall(0xbdb5a2,d,1.499,.096,1.057,.041)
    }
    lampRow(m,-.429,3.191,.416,4.693,5)
    m.drum(0xb9b5aa,2.247,.458,.757,.232,.874,8,.357)
    for(let i=0;i<6;i++){
      const a=i*.912,r=.227
      m.ball(m.shade(0x45673e,.173),2.247+cos(a)*r,.934+m.random()*.371,.741+sin(a)*r,.17,.282,.24,5,3)
    }
  })
}
function vulkanMark(m,w,y,z){
  const p=-1.427,u=p-.529
  m.lit(()=>{
    sign(m,white,'VULKAN',.426,y-.174,z,.354,.166,-.076,1.15)
    baguette(m,white,[u,y-.267,z],[p,y+.263,z],.055)
    baguette(m,white,[p,y+.263,z],[p+.387,y-.236,z],.057)
    disc(m,0xf6f2e7,p+.142,y+.259,z,.057,8)
  })
}
function drugstore(m,w,y,z){
  // Stacked lowercase strokes of the familiar blue and yellow chemist.
  const c=0x233964
  m.arch(c,-.396,y,z,.191,.194,.089,0,16,0,2*pi)
  m.wall(c,-.156,y+.158,z,.119,.771)
  for(const x of [.052,.381]){
    m.arch(c,x+.157,y+.028,z,.117,.116,.113,0,8,.281)
  }
  const a=x=>y-.484+.066*sin(4*x)
  for(let i=0;i<15;i++){
    const x=(i-7.5)*.137,p=x+.137
    m.face(0xe93b32,[x,a(x),z],[p,a(p),z],[p,a(p)+.073,z],[x,a(x)+.073,z])
    m.face(0xebbb3a,[x,a(x)-.069,z],[p,a(p)-.069,z],[p,a(p),z],[x,a(x),z])
  }
}
function korea(m,w,y,z){
  const letters='KFOOD',colors=[0xcc433a,0x314c87,0xbba123,0xda5246,0x477464]
  for(let k=0;k<5;k++)sign(m,colors[k],letters[k],(k-2)*.487,y-.189,z,.449,.178,.101)
}
// Contrasting latticework and shiny metal bands along the narrow covered
// colonnade, visible between the plane trees approaching the junction.
function arcade(m,g){
  const level=4.644,h=3.315,roof=level+h*7
  const recess=[[...n30[0]],[...n30[1]],[-134.449,39.872],[-171.753,39.283]]
  m.plan(0x5c554d,recess,-2.676,level-.352,0x7a7267)
  m.dressed(()=>m.plan(travertine,n30,level-.491,roof,0x8b7f72),9)
  edge(m,n30[2],n30[5],g,(w,grade)=>{
    const left=-w*.5
    pavement(m,grade,left,w*.5,-2.645,.872)
    m.box(0xb8ada0,0,level-.365,-1.321,w,.231,2.811,'bt')
    m.box(graphite,0,level-.571,.116,w,1.011,.411,'b')
    m.box(0xa59a87,0,level+.044,.014,w,.299,.306,'bd')
    m.box(0x716b5e,0,roof-.071,.147,w,.239,.521,'b')
    for(let i=0;i<10;i++){
      const x=left+.133+i*3.966,b=grade(x)
      m.dressed(()=>m.box(0xb8ad9c,x,(level+b-1.134)*.5,.016,.536,level-b-.934,.552,'td'),9)
      if(!m.near)continue
      for(const d of sides)m.wall(d>0?0xa49582:0xd2c8b2,x+d*.228,(level+b-1.104)*.5,.308,.056,level-b-1.091)
      m.box(0x776d5e,x,b+.057,.005,.618,.216,.622,'d')
    }
    indexSalon(m,grade,-14.94)
    if(m.near){
      salonMark(m,-15.394,level-.568,.372,.537)
      lampRow(m,-12.838,level-.535,-1.372,10.109,6)
      m.at(-17.613,0,0,0,()=>plate(m,0,2.039,.292,'32'))
    }
    // Keep the rear lean-to setback visible through the columns.
    shop(m,grade,-10.899,-.071,'','books',{face:-2.475,frame:0x655a4b,board:0x252625,portal:1,signFace:vulkanMark})
    shop(m,grade,.076,8.516,'','chemist',{face:-2.474,frame:chrome,board:ivory,portal:1,signFace:drugstore})
    shop(m,grade,8.621,13.558,'MAELIA','chemist',{face:-2.477,frame:0x86867a,board:0xecdec4,ink:0x165d5c,letter:false,portal:-1})
    shop(m,grade,13.666,18.506,'','market',{face:-2.47,frame:0x6e5c4a,board:white,portal:1,signFace:korea})
    if(m.near){
      m.box(0xe4d3c7,4.418,level-.559,.369,8.746,1.002,.058,'b')
      m.at(4.418,0,0,0,()=>drugstore(m,8.7,level-.518,.429))
      pharmacyCross(m,10.563,level-.571,.838)
      m.box(ivory,16.094,level-.569,.362,5.028,1.014,.064,'b')
      m.at(16.094,0,0,0,()=>korea(m,5.01,level-.556,.427))
      lampRow(m,4.619,level-.676,-1.318,22.431,12)
    }
    for(let i=0;i<9;i++){
      const x=(i-4)*4.056
      for(let j=0;j<7;j++){
        const y=level+h*j
        if(i===1||i===6){
          m.wall(0x292f33,x,y+1.741,.048,3.681,2.641)
          m.box(tint(travertine,.97),x,y+.431,.239,3.851,.866,.632,'d')
          if(m.near){
            const half=x+1.062
            apartment(m,x-.688,y+1.692,.107,2.179,1.916,3,chrome,0,true)
            m.wall(0x464542,half,y+1.641,.179,1.182,3.35)
            for(let k=-2;k<=2;k++)m.wall(0xafa69a,half+.254*k,y+1.641,.227,.034,3.35)
            range(10,y+.034,y+3.277,u=>m.wall(0x999185,half,u,.238,1.091,.039))
          }
        }else{
          apartment(m,x,y+1.843,.033,3.819,2.114,4,i%2?0xac9d8c:chrome,0,false,j>0&&m.random()<.237)
          if(j>=1&&m.random()<.184)ac(m,x+1.017,y+.577,.142,.709)
        }
        m.box(tint(travertine,.936),x,y+.205,.113,4.02,.835,.362,'bd')
      }
    }
    for(let i=0;i<10;i++)panel(m,(i-4.5)*4.052,(level+roof)*.5,.104,.159,roof-level,0xc1b4a8,7)
  })
  edge(m,n30[0],n30[1],g,w=>{
    for(let j=0;j<7;j++)range(10,-w*.452,w*.452,x=>apartment(m,x,level+h*(j+.536),.002,2.355,1.779,3,chrome,0,true))
  })
  roofBox(m,-150.734,roof,45.147,13.128,6.689,2.418,0xb9aa97)
  roofBox(m,-142.159,roof,44.842,2.621,3.943,1.599,0xab9c81)
}


function showroom(m,w,g){
  const side=w<16
  const span=side?3:6,k=w/span
  m.box(0x4e4b47,0,3.596,.027,w,.527,.627,'b')
  for(let j=0;j<span;j++){
    const a=(j-(span-1)*.5)*k,b=g(a)
    if(j===2&&!side)door(m,a,b+.022,-.296,k*.747,3.434,0x615345,0x414446,true,chrome)
    else glassPanel(m,a,b+.084,3.262,-.317,k-.074,0x4a493f,iron,1.963,2)
    if(m.near){
      const x=a-k*.5
      m.dressed(()=>m.box(pale,x,(3.381+g(x))*.5,.013,.397,3.381-g(x),.509,'td'),9)
      if(j===2&&!side)continue
      for(const d of sides){
        m.dressed(()=>m.box(d<0?0xc5bfae:0x807e74,a+d*.574,b+1.016,-.226,.94,1.708,.057,'b'),3)
        m.box(0x938977,a+d*.574,b+1.084,-.164,.777,.548,.055,'b')
        m.lit(()=>m.wall(0xe0c394,a+d*.574,b+1.385,-.121,.441,.043))
      }
      m.box(graphite,a,b+.094,-.088,k-.223,.166,.466,'bd')
    }
  }
  if(!m.near)return
  const s=side?.245:.31
  m.lit(()=>{
    if(!side)sign(m,ivory,'PORCELANOSA',-4.744,3.435,.371,s,.127,0,1.271)
    sign(m,ivory,'CERAMIC',side?0:1.174,3.435,.371,s,.117)
    if(!side)sign(m,ivory,'PORCELANOSA',5.583,3.435,.371,s,.127,0,1.256)
  })
  lampRow(m,0,3.289,.108,w-.823,span*2)
}
function tower(m,g){
  // Street elevation has six bays under the paired upper-storey strips.
  // Further along Resavska the side wall is blind until its rear half.
  const base=3.887,step=3.201,t=base+step*7+4.197
  const plinth=[[-189.608,50.294],[-172.184,50.776],[-171.749,37.104],[-189.236,36.841]]
  m.plan(0x4c4a46,plinth,-3.734,base-.091)
  m.dressed(()=>m.plan(0xe5ddd2,n28,base-.241,t,0x777471),9)
  edge(m,n28[3],n28[4],g,(w,grade)=>{
    showroom(m,w,grade)
    const bay=w/6
    for(let j=0;j<6;j++){
      const x=(j-2.5)*bay
      for(let n=0;n<7;n++){
        const y=base+n*step
        const bw=1.887
        m.wall(0x817974,x,y+.547,.037,bw,.956)
        m.reflect(()=>m.wall(n===3?0x627380:0x5a6f80,x,y+2.027,.087,bw,2.035))
        if(m.near){
          m.wall(0x484644,x,y+2.027,.047,bw+.114,2.188)
          for(let i=0;i<4;i++)m.wall(0x272b2e,x+bw*(i/3-.5),y+2.016,.111,.052,2.109)
          for(const d of sides)m.box(0xc4b9ab,x+d*1.096,y+1.569,.156,.242,2.975,.527,'btd')
        }
      }
      const y=base+step*7
      for(const d of sides){
        const u=x+d*.653
        glassPanel(m,u,y+.197,t-.293,.071,.916,0x394e5a,0x302f2b)
        if(m.near)rail(m,u,y+.151,.302,.953,iron,.793)
      }
      m.box(cream,x,y+2.011,.366,.432,4.134,.612,'btd')
      if(j<5)m.box(0xd9cfbf,x+bay*.5,(t+base)*.5,.323,.267,t-base,.956,'btd')
      if(j<5&&m.near)m.box(0xbfb7ac,x+bay*.5,base+1.726,.633,.088,3.416,.477,'btd')
    }
    for(let j=0;j<8;j++){
      const y=base+step*j
      m.box(cream,0,y+.039,.226,w+.079,.173,1.017,'b')
      m.box(0xafaaa1,0,y-.054,.233,w+.094,.052,.981,'bt')
    }
    for(const d of sides)m.box(0xe5dece,d*(w*.5-.148),(t+base)*.5,.273,.362,t-base,.941,'b')
    m.box(0xf0e6d6,0,t-.155,.389,w+.192,.296,1.056,'b')
    m.box(0xb4aea6,0,t+.129,.322,w+.142,.221,1.105,'b')
    if(m.near){
      m.box(0xf1e8d3,-2.163,6.154,.664,12.012,.111,.25,'b')
      for(let j=0;j<15;j++)m.box(0xeae0cd,-7.914+j*.812,5.506,.742,.123,3.019,.246,'btd')
    }
  })
  for(const [a,b,n] of [[4,0,4],[0,2,6]]){
    edge(m,n28[a],n28[b],g,(w,grade)=>{
      const side=a===4
      const top=w*(side?.202:0),width=w*(side?.561:1)
      if(side)showroom(m,w,grade)
      for(let j=0;j<8;j++){
        const y=base+step*j
        m.box(0xe8e2d8,top,y+.149,.126,width,.263,.346,'b')
        m.reflect(()=>m.wall(0x506675,top,y+1.773,.054,width-.194,2.933))
        if(m.near)range(n*3+1,top-width*.5+.11,top+width*.5-.11,x=>m.wall(0x41464a,x,y+1.714,.074,.061,2.947))
      }
      if(m.near)range(n+1,top-width*.5,top+width*.5,x=>m.box(0xe2dcd4,x,(t+base)*.5,.111,.18,t-base,.382,'btd'))
    })
  }
  // Scalloped roof screen above the offices.
  edge(m,n28[3],n28[4],g,w=>{
    for(let i=0;i<4;i++){
      const x=(i-1.5)*4.426
      m.archFill(0xb4ada3,x,t+.273,-2.172,2.215,.677,9)
      m.arch(0x6c645c,x,t+.26,-2.112,2.209,.702,.099,.126,9)
    }
  })
  roofBox(m,-182.053,t,44.342,8.974,5.316,1.937,0xb8b1a6)
}
function mode(m,g){
  const c=0xd5c9b8
  shell(m,g,n34,[3,4],[[0,1],[1,2],[5,0]],6,c,{kind:2,attic:true},4.198,3.365,(w,grade,y,t,h)=>{
    for(let j=0;j<6;j++){
      const a=y+j*h
      for(const d of sides){
        const x=d*4.17
        apartment(m,x,a+1.589,.059,1.514,2.114,2,ivory,.189,false,j===3)
        m.box(tint(c,.828),x,a+2.797,.177,1.934,.196,.363,'b')
        if(j===2)ac(m,x+.269,a+.441,.128)
        apartment(m,d*.954,a+1.29,.115,1.56,2.382,2,ivory,.22)
      }
      if(j===5)continue
      const n=m.near?9:4,p=u=>[3.738*u,a+.236,.578+.704*cos(pi*u)]
      for(let k=0;k<n;k++){
        const A=p(k/n-.5),B=p((k+1)/n-.5)
        const up=([x,y,z],dy)=>[x,y+dy,z]
        m.face(c,up(A,-.073),up(B,-.073),up(B,.846),up(A,.846))
        m.face(cap,up(A,.844),up(B,.844),up(B,.933),up(A,.933))
        m.face(0x746a5c,[A[0],A[1]-.075,0],[B[0],B[1]-.075,0],up(B,-.075),up(A,-.075))
      }
    }
    for(const d of sides)panel(m,d*2.371,(t+y)*.5,.247,.381,t-y,0xcdbda9,14)
    shop(m,grade,-5.934,-2.621,'PRONTO','diner',{frame:0x4e392b,ink:white,board:0x413d30,portal:-1,size:.249})
    entry(m,grade,-1.251,1.717,'34')
    shop(m,grade,.339,5.963,'','dress',{frame:0xd4c8b8,board:white,portal:-1,signFace:(m,w,y,z)=>{
      serif(m,0x362f28,'AMC',0,y-.056,z,.391,.161)
      sign(m,0x47382b,'AFRODITE MODE COLLECTION',0,y-.281,z,.114,.13)
    }})
    if(m.near){
      const x=-4.271,b=grade(x)
      sign(m,0xe4c087,'PIATTO',x,b+2.966,.577,.108,.116)
      for(const u of [.628,5.745])hotelLamp(m,u,b+3.261,.561)
    }
  })
}
function narrow(m,g){
  const c=0x988977
  shell(m,g,n36,[2,3],[[0,1]],8,c,{kind:6},3.965,3.154,(w,grade,y,t,h)=>{
    for(let j=0;j<8;j++){
      const a=y+j*h
      m.box(c,0,a+.412,.252,w-.318,.742,.686,'bd')
      apartment(m,0,a+1.899,.119,4.773,2.053,6,chrome,.323,false,j===2)
      if(j===2||j===4)ac(m,1.688,a+.607,.533)
    }
    shop(m,grade,-2.616,.738,'SANSIRO','chemist',{frame:black,board:black,ink:0xf6d699,portal:1,size:.217,bold:.174})
    entry(m,grade,1.862,1.214,'36')
    if(m.near)m.at(-2.124,grade(-2.1)+3.363,.854,-pi/2,()=>{
      m.box(iron,0,0,0,1.126,.572,.173)
      m.lit(()=>sign(m,ivory,'SANSIRO',0,-.056,.113,.118,.183))
    })
  })
}
function glasses(m,g){
  const c=0xd4cabb
  shell(m,g,n38,[2,3],[[0,1]],6,c,{kind:2,attic:true},4.152,3.44,(w,grade,y,t,h)=>{
    for(let j=0;j<6;j++){
      const a=y+j*h
      for(let k=0;k<5;k++){
        const x=(k-2)*3.324
        apartment(m,x,a+1.617,.024,1.714,2.101,2,j<2?0x7a695a:ivory,.231,false,m.random()<.131)
        if((k===1||k===4)&&j===3)ac(m,x,a+.528,.133)
      }
      if(j===0||j===4)balcony(m,0,a,16.972,c,chrome,true)
      else if(j===2||j===3)balcony(m,0,a,7.487,c,iron,false)
      else m.box(tint(c,.875),0,a+.193,.076,w,.193,.331,'bd')
    }
    shop(m,grade,-8.532,-1.837,'','dress',{board:0x413837,frame:0x382f2b,portal:-1})
    entry(m,grade,-.246,1.67,'38')
    shop(m,grade,1.345,8.467,'OCULUS','optical',{frame:0x75684f,board:0x3b322c,ink:white,size:.393,bold:.161,portal:-1})
    if(m.near)m.box(0x514738,4.919,grade(4.9)+3.748,.456,7.193,.085,.266,'bd')
  })
}
export default function west(m){
  street(m,vulkan,g=>{
    tower(m,g)
    arcade(m,g)
    mode(m,g)
    narrow(m,g)
    glasses(m,g)
  })
}
