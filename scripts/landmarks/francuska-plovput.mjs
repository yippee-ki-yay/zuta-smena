import {survey,opening} from './ground.mjs'
// Opposite corners of Simina. The historic waterways office at number 9
// faces the black-glass return and raised bank hall at number 6.
import {parcel,plots,sash,bays,ledge,cornice,pilaster,crown,barred,tint,plaque,
  both,iron,trim,stone,bone,ink,lintel,steel,cooler,roofRoom,
  blockwork,rear,dormer,shops,interior,portal} from './francuska-kit.mjs'

const origin=[215,-866], ash=0xc7c2b5, lime=0xe1dbc8, cap=0xe4decf
const rust=0x918574, blue=0xabc0ce, gold=0xb0a58e, frame=0x6d6051, top=15.988

function pediment(m,x,y,w,h,first,center){
  const c=first?lime:cap
  const height=center?h+.543:h
  const z=.212,b=y-height*.5-(center?.278:0),t=b+height
  sash(m,x,b+height*.5,z,w,height,{frame:first?0x735d46:0xb3a289,sill:false,blinds:.34,blindCol:0x70553e})
  if(!m.near)return
  m.box(c,x,t+.136,z+.127,w+.446,.291,.228,'b')
  for(const s of both){
    m.box(c,x+s*(w*.5+.096),b+height*.5,z+.087,.191,height+.173,.177,'b')
    m.box(tint(c,.784),x+s*(w*.5+.171),b+height*.5,z+.212,.034,height+.16,.067,'b')
    m.box(c,x+s*(w*.5+.176),t-.185,z+.151,.197,.237,.174,'b')
    m.rod(c,[x+s*w*.436,b-.421,.171],[x+s*w*.436,b-.102,.446],.093,5,.126)
  }
  ledge(m,w+.499,b-.061,.502,.141,c,x)
  if(first){
    lintel(m,x,t+.25,.349,w+.519,c)
    crown(m,x,t+.493,.249,w+.79,.411,trim)
    if(!center){
      m.wall(0x867761,x,b-.271,.14,w,.405)
      bays(w,7,u=>m.box(gold,x+u,b-.26,.289,.076,.384,.114,'btd'),.065)
    }
  }
}

function balcony(m,x){
  const w=4.245,d=1.081,y=7.775
  m.box(0x918678,x,y,d*.49,w,.291,d+.134,'b')
  m.box(trim,x,y+.181,d*.498,w+.183,.094,d+.213,'b')
  if(!m.near)return
  for(const s of both){
    const u=x+s*1.439
    m.rod(gold,[u,y-.756,.17],[u,y-.136,.83],.127,6,.192)
    m.box(iron,x+s*w*.488,y+.712,.62,.047,1.071,.056)
    m.box(iron,x+s*w*.488,y+1.212,.629,.071,.059,1.067)
  }
  for(const v of [.307,1.083,1.208])m.box(iron,x,y+v,d+.077,w,.069,.064)
  bays(w,13,(u,b,j)=>{
    for(const s of both){
      m.rod(iron,[x+u-s*b*.5,y+.322,d+.084],[x+u+s*b*.5,y+1.079,d+.084],.023,4)
      if(j%2===0)m.box(iron,x+u+s*b*.429,y+.76,d+.087,.043,.94,.066)
    }
  },.05)
}
function basement(m,x,b,entry,low){
  if(entry){
    m.box(0x44332b,x,(low+2.688)*.5,.247,2.044,2.715-low,.21,'b')
    if(m.near){
      for(const s of both)for(const h of [.384,1.034,1.714])m.box(0x564335,x+s*.472,low+h,.373,.793,.51,.088,'b')
      m.wall(0xa7967d,x,1.257,.48,.064,.392)
      m.wall(iron,x,2.399,.378,1.98,.445)
      barred(m,x,2.386,.409,1.919,.403,.144,0x6a6053)
      plaque(m,x+1.316,2.193,.197,.424,.317,0x35475f,'9',bone)
      // Flag pole mounted above the corner entrance.
      m.rod(steel,[x-1.108,3.428,.2],[x-1.108,6.174,1.297],.029,5)
      for(let j=0;j<3;j++){
        const pt=(u,v)=>[x-1.103-u,6.122-.333*v-.184*u,1.273-.132*v+.043*u]
        const c=[0xaf4139,0x375373,0xdbd3c4][j]
        m.face(c,pt(0,j),pt(1.031,j),pt(1.031,j+1),pt(0,j+1))
        m.face(c,pt(0,j+1),pt(1.031,j+1),pt(1.031,j),pt(0,j))
      }
    }
    m.rod(0x9a8976,[x,5.334,.13],[x,5.334,.291],.791,16,.791,true)
    m.rod(0x49525b,[x,5.334,.301],[x,5.334,.322],.638,16,.638,true)
    return
  }
  const w=Math.min(1.511,b*.531)
  const [y,h]=opening(m,x,1.31,.132,w,1.381)
  if(h>=.45){
    sash(m,x,y,.132,w,h,{frame:iron,sill:rust,blinds:.16})
    barred(m,x,y,.272,w,h-.102)
  }
  sash(m,x,5.332,.179,1.426,2.541,{frame,sill:rust,blinds:.261})
  if(m.near){
    m.wall(0x51453b,x,6.474,.267,1.531,.386)
    for(let j=-2;j<=2;j++)m.rod(0x675d52,[x+.244*j,6.677,.174],[x+.372*j,7.253,.171],.021,4)
  }
}
function classical(m,w,g,main){
  const offset=main?2.766:0,n=main?7:6
  blockwork(m,w,-1.218,2.971,0x938779,7,.092,1.279,.036)
  blockwork(m,w,3.621,7.417,ash,7,.071,2.014,.055)
  m.box(main?blue:trim,0,3.333,.106,w,.811,.236,'b')
  for(const y of [2.964,3.702,7.498])ledge(m,w,y,.336,.154,main&&y<4?blue:trim)
  ledge(m,w,7.656,.417,.161,stone)
  ledge(m,w,12.578,.147,.10,0xd5caaf)
  cornice(m,w,top,trim,.739,true)
  m.box(lime,-w*.5+.123,9.287,.074,.263,11.492,.192,'b')
  bays(w,n,(x,b,j)=>{
    const center=main&&j===4
    const entry=main&&j===6
    basement(m,x,b,entry,g(x,.26))
    pediment(m,x,9.529,1.379,2.376,true,center)
    pediment(m,x,13.622,1.298,1.882,false,false)
    if(center)balcony(m,x)
    if(j>0)pilaster(m,x-b*.5,7.797,15.125,j===2?.458:.296,lime,.19,j===2?3:2)
    if(main&&j===2){
      pilaster(m,x-b*.5-.474,7.79,15.129,.211,trim,.156)
      m.box(0xc7bfae,x-b*.5-.451,11.484,.158,.111,7.414,.119,'b')
    }
    if(m.near){
      if([1,3,4,5].includes(j))cooler(m,x+.809,4.184,.257,.764)
      if(j===2||j===5)cooler(m,x+.931,12.967,.293,.687)
      if(j===3||j===6)cooler(m,x-.024,12.361,.366,.77)
    }
  },.489)
  if(main){
    plaque(m,-w*.5+1.143,5.392,.214,1.631,.418,0x2f4253,'ФРАНЦУСКА',bone)
    m.box(0x746454,-w*.5+1.198,5.974,.213,1.762,.522,.074,'b')
    ink(m,'ДИРЕКЦИЈА ЗА',-w*.5+1.196,6.083,.273,1.617,.15,stone,{lit:false,font:'narrow'})
    ink(m,'ВОДНЕ ПУТЕВЕ',-w*.5+1.196,5.881,.273,1.657,.17,stone,{lit:false,font:'narrow'})
    const d=4.611,t=18.137,a=[-w*.499,top,-.069],b=[w*.499,top,-.069]
    const q=[w*.5-2.627,t,-d],p=[-w*.5+2.627,t,-d]
    m.face(0x805642,a,b,q,p)
    m.face(0x755447,p,q,[q[0],t,-14.764],[p[0],t,-14.764])
    m.tri(0x765242,a,p,[a[0],top,-d])
    m.tri(0x765242,b,[b[0],top,-d],q)
    m.box(0x978577,0,16.958,-9.774,w-4.535,2.247,11.565,'d')
    for(let i=0;i<5;i++)dormer(m,offset+(i-2)*2.974,15.973,-1.082,1.64,1.534,2.914)
  }
}

function bank(m,w,g,glassAbove){
  const n=Math.ceil(w/3.807)
  const x=-w*.5+1.251
  m.box(0x4e4c49,0,-.523,.186,w,3.137,.449,'b')
  bays(w,n,(x,b,j)=>{
    const low=g(x,.241),base=glassAbove?low:Math.max(.21,low),h=4.076-base
    m.at(x,base,0,0,()=>{
      if(glassAbove&&j===n-1)portal(m,b-.053,h,.733,steel)
      else if(m.near)interior(m,b-.035,h,.655,j,'bank')
      else m.reflect(()=>m.wall(0x748793,0,h*.5,.537,b-.061,h))
      m.box(steel,b*.5-.063,h*.5,.443,.071,h,.542,'btd')
      if(!glassAbove&&m.near){
        for(let k=0;k<6;k++)m.wall(trim,-1.247+.415*k,.653,.673,.268,.324+(k%2)*.162)
      }
    })
  },.045)
  m.box(0x37373b,0,4.383,.346,w,.664,.801,'b')
  m.lit(()=>m.wall(0xa32630,0,4.181,.757,w,.139))
  if(glassAbove){
    ink(m,'UniCredit Bank',0,4.442,.811,w*.681,.443,bone,{font:'book',slant:.054})
    m.rod(0x9c2a32,[x,4.437,.739],[x,4.437,.953],.414,13,.414,true)
    ink(m,'1',x,4.476,.983,.32,.544,bone,{slant:.2})
    m.box(0x7d8283,w*.327,1.581,.582,1.414,2.186,.558,'b')
    m.box(0x303d44,w*.327,1.673,.916,.963,.633,.146,'b')
    m.lit(()=>m.wall(0x536e94,w*.327,1.701,1.011,.792,.41))
    m.wall(iron,w*.327,1.086,.889,.657,.098)
  }
}
function glazed(m,w,n){
  const h=17.746,b=4.637
  m.box(0x3c434a,0,b+h*.5,.263,w,h,.583,'btd')
  for(let i=0;i<5;i++){
    const y=b+h*(i+.5)/5
    bays(w,n,(x,d,j)=>{
      m.reflect(()=>m.wall(m.shade(i%2?0x4d5a6e:0x435369,.077),x,y,.591,d-.041,h/5-.081))
      if(m.near){
        m.box(0x2c333f,x+d*.5-.025,y,.663,.056,h/5,.139,'btd')
        m.wall(0x282d33,x,y-1.106,.626,d,.069)
        if((j+i)%11===0)m.wall(0x6e8898,x,y+.222,.647,d*.809,1.575)
      }
    },0)
    ledge(m,w,y-1.755,.692,.084,0x27292b)
  }
  ledge(m,w,22.432,.802,.176,steel)
  for(let i=0;i<=n;i++)
    m.box(0x55575a,w*(i/n-.5),22.443,1.029,.067,.154,2.376)
  for(let k=0;k<4;k++)m.box(steel,0,22.621,.786+k*.442,w+.106,.066,.095)
}
function pale(m,w,n){
  for(let i=0;i<5;i++){
    const y=6.59+3.412*i
    bays(w,n,(x,b,j)=>{
      sash(m,x,y,.117,b*.597,1.843,{parts:3,frame:stone,blinds:.28})
      if(m.near&&j===1&&i===1)cooler(m,x+.992,y-1.224,.231,.793)
    })
  }
  ledge(m,w,22.37,.754,.279,trim)
}
export default function build(m){
  survey(m,...origin)
  parcel(m,origin,plots[392954538],[1,2],top,0xd4cebb,(front,side)=>{
    front((w,g)=>classical(m,w,g,true))
    side(0,1,(w,g)=>classical(m,w,g,false))
    rear(m,side,[[2,3],[3,4],[5,0]],3,4.094,5.381)
  })
  parcel(m,origin,plots[149870026],[7,0],22.396,0xcec8bb,(front,side)=>{
    front((w,g)=>{bank(m,w,g,true);glazed(m,w,9)})
    side(5,6,(w,g)=>{
      bank(m,w,g,false)
      pale(m,w,5)
      roofRoom(m,w,22.438,.631,5.642,0xafaaa0)
    })
    side(6,7,(w,g)=>{bank(m,w,g,false);glazed(m,w,3)})
    side(0,1,(w,g)=>{
      const length=6.991
      m.at((-w+length)*.5,0,0,0,()=>{
        glazed(m,length,6)
        bank(m,length,g,false)
      })
      m.at(length*.5,0,0,0,()=>{
        shops(m,w-length,g,[[3.398,'6',0x474644,bone],[7.436,'Funk & Soul',0x302e2a,0xd3ad6c,'glass',{awning:0x334737,sign:{font:'serif'}}]],0,4.451)
        pale(m,w-length,3)
      })
    })
    rear(m,side,[[1,2],[3,4],[4,5]],5,3.395,6.694)
  })
}
