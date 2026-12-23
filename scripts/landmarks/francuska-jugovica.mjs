// The grey IDEA block steps up from the cream corner at Francuska 5.
// Continuous curved parapets link its west and south elevations.
import {parcel,plots,edge,shops,portal,bays,both,pi,ink,sash,ledge,roofRoom,
  rear,bone,iron,stone,trim,steel,glass,solid,cooler,rail,
  canopy,plaque,doorway,blockwork} from './francuska-kit.mjs'
const origin=[143,-839], sand=0xe4cdad, chalk=0xf1e7d8, powder=0xe4dcd0
const walnut=0x695344, crimson=0xbc2b2d

function grocery(m,w,g,brand,maxi,head){
  const low=g(0,.619),d=.802,h=head-low-.927
  m.at(0,low,0,0,()=>{
    m.box(0x746e64,0,-.313,.411,w,.663,.921,'b')
    m.box(maxi?0x9d292a:crimson,0,h+.463,.407,w,.926,.855,'b')
    ink(m,brand,0,h+.466,.881,w*.832,.591,bone,{space:.075,slant:maxi?.09:0})
    if(maxi)m.lit(()=>m.wall(0x5e9e48,0,h+.043,.867,w-.116,.085))
    const n=Math.ceil(w/2.436)
    bays(w,n,(x,b,j)=>m.at(x,0,0,0,()=>{
      if(j===Math.floor(n*.5)){
        portal(m,b-.086,h-.032,d,steel)
        m.wall(crimson,0,1.089,.825,b-.086,.091)
        return
      }
      if(!m.near){
        m.reflect(()=>m.wall(glass,0,h*.5,d-.09,b-.044,h))
        return
      }
      m.lit(()=>m.wall(0x8e8b7c,0,h*.5,.083,b-.023,h))
      m.box(0x685b46,0,.248,.356,b-.052,.446,.543,'bd')
      for(let r=0;r<4;r++){
        const y=.48+r*.507
        m.box(0x736b5a,0,y,.357,b-.058,.069,.538,'b')
        m.lit(()=>m.wall(0xc6b691,0,y-.019,.636,b-.06,.041))
        bays(b,Math.max(3,Math.floor(b/.241)),(u,q,k)=>{
          const c=[0xa04136,0xdebc65,0xa8b786,0x788dab,0xe6d6bc,0xd98f43][(Math.floor(k/2)+3*r+2*j)%6]
          const ht=.195+m.random()*.169
          if(r===0)m.ball(c,u,y+.154,.44,q*.501,.113,.14,5,3)
          else{
            m.box(c,u,y+.036+ht*.5,.427,q*.873,ht,.208,'bd')
            m.wall(0xe4dcc2,u,y+.137,.543,q*.625,.066)
          }
        },.116)
      }
      m.lit(()=>m.wall(0xb2a99a,0,h-.172,.662,b-.101,.098))
      m.box(trim,-b*.5+.041,h*.5,.438,.093,h,.643,'btd')
      m.box(steel,0,.163,.717,b-.026,.211,.109,'b')
      if(j%2===0){
        m.wall(crimson,b*.168,2.11,.678,.714,.731)
        ink(m,'%',b*.168,2.123,.71,.421,.472,bone)
      }
    }),0)
  })
}
function roundDeck(m,y){
  const turn=[[-3.776,.801],[-3.776,1.264],[-.571,1.264]]
  for(let i=1;i<=8;i++){
    const a=pi*i/16
    turn.push([-.571+1.835*Math.sin(a),-.571+1.835*Math.cos(a)])
  }
  turn.push([1.264,-3.776],[.801,-3.776])
  m.plan(powder,[[-3.776,-.015],...turn,[-.021,-3.776],[-.021,-.015]],y-.161,y+.069)
  if(!m.near){
    m.plan(chalk,[...turn,[-.032,-3.776],[-.032,-.04],[-3.776,-.04]],y+.046,y+.75)
    return
  }
  for(let i=1;i<turn.length;i++)edge(m,turn[i-1],turn[i],w=>{
    m.box(chalk,0,y+.383,-.062,w+.048,.773,.185,'lr')
    m.box(0xb5aa99,0,y+.609,.057,w+.066,.048,.065,'blr')
    m.box(0x8b8072,0,y+.792,.009,w+.059,.085,.193,'lr')
  })
}
function floorRun(m,w,y,corner,n,k){
  // Far end of the band runs flush into the neighbouring party wall.
  const run=w-3.777,offset=-corner*1.888
  m.at(offset,0,0,0,()=>{
    m.box(powder,0,y+.288,.392,run,.961,.875,'b')
    ledge(m,run,y+.64,.891,.071,trim)
    ledge(m,run,y+.785,.895,.114,chalk)
    ledge(m,run,y+.858,.879,.057,0x968976)
    bays(run,n,(x,b,j)=>{
      const inset=corner>0?j===n-3:j===2
      const col=inset?0xb59e87:sand
      const z=inset?.086:.537
      m.box(col,x,y+2.127,z*.426,b-.017,2.681,z+.067,'btd')
      if(inset){
        sash(m,x,y+1.948,.18,b*.72,2.144,{frame:chalk,blinds:.631,blindCol:walnut})
        if(m.near&&k===1)canopy(m,x,y+3.441,.088,b*.927,1.255,powder)
        return
      }
      if(m.near)for(let i=0;i<9;i++)m.wall(0xc8b59d,x,y+1.021+i*.272,z+.058,b,.018)
      for(const s of both)sash(m,x+s*b*.146,y+2.088,z+.072,b*.267,2.014,{parts:1,frame:chalk,blinds:.736,blindCol:walnut,sill:false})
      if(m.near){
        m.box(chalk,x,y+2.083,z+.124,.124,2.05,.156,'b')
        if((3*j+k)%11===0)cooler(m,x+.592,y+3.038,z+.156,.762)
        if(k===2&&j===1)canopy(m,x,y+3.154,z+.123,b*.641,.508,0xb0896d)
      }
    },.046)
  })
  const x=corner*(w*.5-1.947)
  sash(m,x,y+1.904,.085,2.436,2.07,{parts:3,blinds:.614,blindCol:0x8b7561,frame:chalk})
  if(k===0||k===3)canopy(m,x,y+3.118,.056,2.712,1.122,powder)
  if(m.near&&k===2)rail(m,x,y+.546,.11,2.623,iron,.516,.479)
}
function strings(m,w){
  if(!m.near)return
  for(const d of [1.068,1.863]){
    for(let j=0;j<10;j++){
      const pt=t=>[(.1*t-.5)*w,3.163-.557*Math.sin(t*pi/10),d]
      const a=pt(j)
      m.rod(iron,a,pt(j+1),.018,3)
      m.lit(()=>m.ball(0xe7b875,a[0],a[1]-.088,a[2],.071,.098,.071,6,3))
    }
  }
}
function wok(m,w,g){
  const low=g(0)
  m.at(0,low,0,0,()=>{
    m.box(0x413131,0,1.456,.187,w,3.985,.404,'b')
    m.box(0x28282a,0,3.395,.438,w,.784,.93,'b')
    ink(m,'WOK REPUBLIC',-.56,3.412,.926,w*.606,.456,bone,{space:.12})
    m.box(0x302a29,w*.333,1.409,.583,w*.325,2.912,.61,'b')
    doorway(m,w*.337,0,.914,w*.272,2.83,iron)
    const width=w*.586
    const x=-w*.155
    if(m.near){
      m.lit(()=>m.wall(0xba824c,x,1.855,.451,width,2.196))
      m.box(0x715036,x,.31,.672,width,1.046,.534,'b')
      m.box(0x999188,x,.889,.804,width,.166,.817)
      m.box(0x664330,x,2.711,.544,width,.443,.572,'b')
      for(let j=0;j<3;j++){
        const u=x+(j-1)*1.209
        m.ball(0x48403d,u,1.142,.921,.359,.161,.321,9,4)
        m.rod(0x4f4541,[u+.201,1.114,.877],[u+.526,1.368,1.047],.027,5)
        m.drum(0xc17b42,u,2.343,.711,.28,.211,8,.1)
        m.lit(()=>m.ball(0xffd393,u,2.192,.743,.11,.136,.101,6,4))
      }
      m.at(-w*.405,2.026,1.312,-pi*.5,()=>{
        m.box(0x242125,0,0,0,1.129,1.128,.156)
        for(const a of [0,pi])m.at(0,0,0,a,()=>{
          ink(m,'WOK',0,.154,.111,.951,.427,bone)
          ink(m,'Republic',0,-.192,.111,.956,.203,bone,{font:'serif',slant:.072})
        })
      })
    }
    strings(m,w)
  })
}
function corner(m){
  parcel(m,origin,plots[168089373],[0,1],21.86,sand,(front,side)=>{
    front((w,g)=>{
      blockwork(m,w,-1,3.48,0xbcb1a2,10,.088)
      const s=6.253,others=w-s
      m.at(-s*.5,0,0,0,()=>shops(m,others,g,[
        [3.471,'Kiflizza',0x9d6039,bone,'bakery',{sign:{font:'book',slant:.118}}],
        [3.293,'ST',0x343130,bone,'perfume'],
        [4.074,'MIA BGD',0x443c37,bone,'fashion'],
        [5.141,'Moja SALATA',0x282e29,bone,'glass']
      ],.082,3.929))
      m.at(w*.5-s*.5,0,0,0,()=>grocery(m,s,g,'Maxi Go',true,3.929))
      if(m.near){
        const x=w*.5-s-2.435
        m.rod(0x272725,[x,3.071,.883],[x,3.071,1.09],.517,16,.517,true)
        ink(m,'SALATA',x,3.178,1.117,.802,.166,bone)
        for(const t of [-1,0,1])m.ball([0xb63c26,0xf0a846,0x70a54c][t+1],x+t*.152,2.941,1.126,.079,.125,.049,6,3)
      }
      for(let k=0;k<5;k++){
        const y=4.115+k*3.497
        floorRun(m,w,y,1,5,k)
        m.at(w*.5,0,0,0,()=>roundDeck(m,y))
      }
      ledge(m,w,21.788,.854,.228,powder)
      roofRoom(m,w,21.874,.817,8.112,0xd9cebb)
    })
    side(1,2,(w,g)=>{
      blockwork(m,w,-1.472,3.541,0xb9b0a1,11,.093)
      const a=4.761,b=7.426
      m.at(-w*.5+a*.5,0,0,0,()=>grocery(m,a,g,'Maxi Go',true,3.929))
      m.at((a-b)*.5,0,0,0,()=>shops(m,w-a-b,g,[
        [3.041,'5',0x625541,bone],[4.846,'Sandrin Salon',0x503935,bone,'perfume',{sign:{slant:.081,font:'serif'}}],
        [6.877,'Tricikl',0x3e4844,bone,'books',{sign:{slant:.049}}]
      ],.058,3.93))
      m.at(w*.5-b*.5,0,0,0,()=>wok(m,b,g))
      for(let k=0;k<5;k++)floorRun(m,w,4.115+k*3.497,-1,6,k)
      ledge(m,w,21.792,.824,.229,powder)
      plaque(m,-w*.5+.847,3.998,.786,1.168,.323,0x354863,'ФРАНЦУСКА',bone)
    })
    rear(m,side,[[2,3],[4,5]],5,3.497,6.201)
  })
}
function idea(m){
  parcel(m,origin,plots[168089375],[0,2],29.181,0x9d988b,(front,side)=>{
    front((w,g)=>{
      m.at(-1.311,0,0,0,()=>grocery(m,w-2.622,g,'IDEA',false,4.285))
      const e=w*.5-1.311
      doorway(m,e,g(e),.148,2.141,3.201,iron)
      plaque(m,e,3.63,.225,.658,.413,0x304665,'17',bone)
      ledge(m,w,4.323,.867,.359,0x89877f)
      for(let k=0;k<8;k++){
        const y=5.813+3.083*k
        const z=k>1?1.072:.223
        m.box(k<2?0x888581:0xa8a296,0,y,z*.419,w,3.084,z*1.144,'btd')
        bays(w,4,(x,b,j)=>{
          sash(m,x,y,z+.054,b*.784,k<2?2.191:1.669,{frame:stone,parts:3,blinds:.596})
          if(k>1&&j===1)solid(m,x,y-1.129,b*.893,trim,z+.327)
          if(m.near&&(k*2+j)%7===0)cooler(m,x-.472,y-1.219,z+.21,.77)
        })
        ledge(m,w,y+1.469,z+.076,.092,0x716b62)
      }
      ledge(m,w,29.102,1.21,.168,trim)
      roofRoom(m,w,29.19,.568,7.211,0x8c8579)
    })
    side(9,0,(w,g)=>{
      m.at(w*.5-2.94,0,0,0,()=>grocery(m,5.88,g,'IDEA',false,4.254))
      for(let i=0;i<8;i++){
        const y=5.86+3.078*i
        bays(w,6,(x,b,j)=>{
          sash(m,x,y,.064,b*.711,1.899,{frame:trim,parts:3,blinds:.41})
          if(j===1||j===4)rail(m,x,y-1.217,.128,b*.863,0x514c43,.811,.715)
        })
        ledge(m,w,y+1.343,.188,.141,0x8b8376)
      }
    })
    rear(m,side,[[7,8],[8,9],[4,5]],8,3.082,5.882)
  })
}
export default function build(m){corner(m);idea(m)}
