import {
  lot,bays,rear,ledge,roofRoom,pilaster,shops,sash,ink,ribbon,doorway,cooler,
  iron,stone,trim,bronze,glass,bone,amber,both,tint,pi
} from './kolar-kit.mjs'

const centre=[6,-611],concrete=0xc8b9a8,blinds=0xa28272
function newsroom(m,w,n){
  // Bronze head boxes, inset dark glass, pale vertical dividers and
  // alternating depths on the two gallery floors of the Press House.
  m.wall(0x424044,0,18.795,.018,w-.15,28.73)
  bays(w,n,(x,b,j)=>{
    m.at(x,0,0,0,()=>{
      ribbon(m,m.shade(0x59616a,.14),0,6.639,.091,b-.091,4.334,2,iron,.694)
      if(m.near&&j%4!==1){
        for(const s of both)m.wall(m.shade(0xaea28a,.085),s*b*.372,6.601,.148,b*.198,4.13)
      }
      ribbon(m,0x5c6976,0,10.705,.095,b-.404,2.932,2,iron,0)
      m.box(concrete,-b*.45,10.726,.201,b*.093,3.163,.416,'btd')
      for(let k=0;k<6;k++){
        const y=12.45+3.445*k
        m.dressed(()=>m.box(concrete,0,y+.357,.235,b-.017,.711,.507,'bld'),9)
        const c=m.shade(0x576573,.155)
        m.reflect(()=>m.wall(c,0,y+2.073,.143,b-.438,2.705))
        m.box(steel,-b*.48,y+2.09,.211,.12,2.759,.391,'btd')
        if(!m.near)continue
        m.wall(iron,0,y+1.744,.196,b-.438,.114)
        const drop=(j===2&&k===2)?1.842:.327+m.random()*.287
        m.box(m.shade(blinds,.071),0,y+3.364-drop*.5,.232,b-.414,drop,.252,'bt')
        m.box(iron,0,y+3.38-drop,.254,b-.416,.078,.288,'b')
        m.wall(0x889498,-b*.426,y+2.045,.129,.193,2.555)
        if(m.random()<.298)cooler(m,b*.341,y+.393,.502,.778)
      }
    })
  },.306)
  for(const y of [4.321,8.973,12.23])ledge(m,w,y,.464,.245,iron)
  for(const y of [4.571,8.789,9.176,12.062])ledge(m,w,y,.324,.069,0x786d63)
  for(const s of both){
    m.dressed(()=>m.box(concrete,s*(w*.5-.111),16.563,.156,.39,33.397,.442,'b'),9)
  }
  ledge(m,w,33.212,.353,.211,0xbfb2a4)
  if(m.near)bays(w,Math.round(w/1.254),x=>m.wall(steel,x,33.748,.066,.026,.929))
  ledge(m,w,34.196,.115,.049,steel)
}
const steel=0x767577
function parasol(m,x,y,z,r){
  if(!m.near)return
  m.drum(iron,x,y+.086,z,.378,.151,7)
  m.drum(0x77634b,x,y+1.345,z,.054,2.618,6)
  m.lathe(0xd4bfa0,x,y,z,[[r,2.19],[r,2.333],[.32,2.853],[0,2.947]],8,pi*.125,false)
  m.drum(bronze,x,y+2.949,z,.063,.134,6)
  m.drum(bronze,x,y+.394,z,.096,.728,6)
  m.drum(0x584639,x,y+.791,z,.69,.076,8)
  for(const s of both)for(const dir of both){
    const u=x+s*.71,v=z+dir*.531
    m.box(0x776047,u,y+.456,v,.446,.084,.514)
    m.box(0x604d35,u+s*.186,y+.717,v,.058,.471,.516)
    for(const j of both)m.box(iron,u+s*.117,y+.216,v+j*.19,.055,.419,.052)
  }
}
function press(m){
  lot(m,centre,169469875,[21,0],33.19,concrete,(front,side)=>{
    front((w,g)=>{
      newsroom(m,w,14)
      shops(m,w,g,[
        [13,'Ružica',0x51362e,0xf5dfbd,'glass',{awning:0x5a3834,sign:{font:'serif'}}],
        [11,'VULKAN',0x7a161f,bone,'books'],
        [5,'TICKETS',iron,bone],
        [10,'КЦБ',iron,amber],
        [10,'Београдски излог',iron,bone,'books',{sign:{font:'book'}}],
        [6,'ARTGET',iron,bone]
      ],0,4.3)
      ink(m,'КУЛТУРНИ ЦЕНТАР БЕОГРАДА   /   CULTURAL CENTRE OF BELGRADE',w*.163,6.901,.26,w*.622,.93,0xe6c492,{font:'narrow',space:.036})
      for(let i=0;i<4;i++){
        const x=-w*.424+i*4.046
        parasol(m,x,g(x,3.103),3.103,2.05)
      }
      if(m.near){
        m.box(iron,w*.438,11.134,.307,5.567,3.309,.493,'b')
        m.lit(()=>m.wall(0x415f9e,w*.438,11.134,.596,5.344,3.104))
        ink(m,'КЦБ',w*.438,11.214,.619,4.716,1.876,bone,{font:'narrow'})
        ink(m,'ДОМ ШТАМПЕ',-w*.366,12.922,.53,w*.191,.484,0x983632,{lit:false})
      }
      for(const f of [-.414,-.14,.419])m.box(0x8a8881,f*w,33.697,-5.834,3.07,1.017,2.52,'d')
    })
    side(19,21,(w,g)=>{
      newsroom(m,w,8)
      shops(m,w,g,[[7,'',iron],[21,'',0x332a29,bone,'glass',{trim:0x413e3c}]])
      // Trg republike 5. The rock shop and entrance share the first four
      // bays, with the illuminated record perpendicular to the corner.
      for(const [x,top]of [[3.879,'ROCK SHOP'],[10.635,'Hard Rock']]){
        const y=g(x,.749)
        m.lit(()=>m.wall(0x3c7ca9,x,3.561+y,.849,4.095,1.478))
        ink(m,top,x,3.426+y,.871,3.382,.446,top==='Hard Rock'?0xff7756:bone)
      }
      if(m.near)m.at(w*.5-.541,5.074,1.485,-pi*.44,()=>{
        m.box(iron,.64,0,0,1.493,.133,.133)
        m.rod(0x3b2424,[0,0,-.126],[0,0,.154],.915,22,.915,true)
        for(const s of [0,pi])m.at(0,0,0,s,()=>{
          m.lit(()=>m.arch(0xd53026,0,0,.215,.804,.804,.07,.038,22,0,0,pi*2))
          ink(m,'Hard Rock',0,.087,.261,2.259,.39,0xf34b29,{font:'serif',slant:.135})
          ink(m,'CAFE',0,-.407,.26,.923,.173,amber)
        })
      })
      ink(m,'BEOGRAD',-w*.427,3.523,.957,3.194,.408,bone,{font:'narrow'})
    })
    side(0,2,(w,g)=>{
      newsroom(m,w,6)
      shops(m,w,g,[[10,'КУЛТУРНИ ЦЕНТАР',iron,amber],[12,'Ликовна галерија',iron,bone]])
    })
    side(18,19,(w,g)=>{
      ribbon(m,0x44525c,0,6.756,.066,w,4.036,3)
      shops(m,w,g,[[1,'Velvet',iron,bone]])
      for(let n=0;n<7;n++){
        const y=10.418+3.461*n
        ribbon(m,0x566776,0,y,.108,w-.416,2.814,3)
        m.box(concrete,0,y-1.476,.277,w,.361,1.049,'b')
      }
    })
    side(17,18,w=>{
      for(let n=0;n<8;n++){
        const y=6.261+3.541*n
        sash(m,0,y,.052,3.116,2.128)
        m.box(trim,0,y-1.264,.37,w,.313,1.063,'b')
      }
    })
    rear(m,side,[[2,3],[4,5],[6,7],[7,9],[9,11],[11,13],[13,15]],7,3.486,6.968)
  })
}

function cinema(m,x,g){
  m.at(x,g(x,.584),0,0,()=>{
    m.box(iron,0,2.338,.568,4.878,4.814,1.151,'b')
    doorway(m,0,0,1.191,2.304,2.656)
    for(const s of both)ribbon(m,0x4a655d,s*1.732,1.661,1.182,1.016,3.234,1,iron,.45)
    m.wall(0x24211f,0,3.96,1.202,4.362,1.316)
    const legend=['ДВОРАНА','КУЛТУРНОГ','ЦЕНТРА','БЕОГРАДА']
    legend.forEach((line,i)=>ink(m,line,-.211,4.426-i*.277,1.247,2.49,.179,0xffcc43))
    if(!m.near)return
    for(let i=0;i<3;i++){
      const u=-2.11+.17*i
      for(const s of both)m.rod(0xefbc3a,[u,3.97+s*.47,1.265],[u+.437,3.97,1.265],.052,4)
    }
    m.lit(()=>m.wall(0x894146,0,3.004,1.241,2.099,.522))
    ink(m,'ФИЛМ',0,3.003,1.268,1.414,.321,bone)
    m.box(0x373839,0,4.861,.918,4.977,.223,2.343,'b')
    for(let n=-2;n<=2;n++)m.lit(()=>m.drum(amber,n*.734,4.722,1.781,.116,.065,8))
  })
}
function west(m,id,a,b,n){
  lot(m,centre,id,[a,b],31.526,0xc9bfb1,front=>{
    front((w,g)=>{
      if(id===169469879){
        shops(m,w,g,[[4,'TREF',0x534731,amber,'bakery'],[8,'maelia',0x294839,bone,'perfume',{cross:true}]],0,4.664)
      }else{
        const d=w-4.9
        m.at(-2.45,0,0,0,()=>shops(m,d,g,[
          [6.2,'СКРОЗ ДОБРА ПЕКАРА',0xb22f23,bone,'bakery',{sign:{font:'narrow'}}],
          [9.9,"women’secret",iron,bone,'fashion',{variant:1,sign:{font:'book'}}],
          [4.1,'',0x756a5d,bone]
        ],0,4.659))
        cinema(m,w*.5-2.448,g)
      }
      // Linked office fronts but different structural grids and pavement steps.
      for(let r=0;r<8;r++){
        const y=6.405+3.298*r
        m.wall(0x534f4d,0,y,.066,w,2.318)
        bays(w,n,(x,b,k)=>{
          sash(m,x,y,.11,b-.225,2.183,{parts:2,frame:r%3?0x5c5a55:0x82817e,blinds:.52,sill:false})
          if((r*19+k*7)%17<4)cooler(m,x+.283*b,y-1.47,.284,.824)
        },.127)
        ledge(m,w,y+1.583,.345,.737,m.shade(0xb9ac9b,.054))
        if(m.near)ledge(m,w,y+1.916,.392,.083,steel)
      }
      ledge(m,w,4.73,.578,.244,trim)
      ledge(m,w,31.492,.478,.233,trim)
      for(const s of both)pilaster(m,s*(w*.5-.114),4.814,31.386,.229,trim,.437)
      roofRoom(m,w,31.526,.669)
    })
  })
}
export default function build(m){
  press(m)
  west(m,169469879,2,3,4)
  west(m,23168079,3,6,9)
}
