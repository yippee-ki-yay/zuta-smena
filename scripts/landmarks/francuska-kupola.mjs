// Đoka Cvetković's corner house, Bulevar despota Stefana 1.
// Five successive segments of the surveyed lot turn towards the square.
import {parcel,plots,ledge,bays,sash,cornice,pilaster,blockwork,shops,rear,
  trim,stone,iron,steel,bone,both,pi,range,doorway,plaque,tint,joints,cooler,
  lintel,arched,sconce,pitched} from './francuska-kit.mjs'
const face=0xc4b79f, detail=0xd4c7b3, dark=0x807161, granite=0x918575
const grille=0x57514a, terra=0x985443, oxide=0x618e7f, verdigris=0x729b8b
const origin=[229,-750], top=21.312

function dome(m){
  // A circle fitted to the six turning vertices. The outer wall is
  // polygonal below the drum, while the metal crown is continuous.
  const x=217.84,z=-749.59,t=24.114,n=m.near?36:18
  m.lathe(face,x,top,z,[[6.047,-.188],[6.072,.373],[5.882,.522],[5.89,2.946],[5.708,3.166]],n)
  const cap=[[5.87,0],[5.796,1.052],[5.598,2.444],[5.276,3.644],
    [4.864,4.488],[4.692,4.822],[4.843,4.966],[4.878,5.146],[4.639,5.31],
    [4.233,5.421],[3.594,6.086],[2.71,6.672],[1.884,6.984],[1.144,7.11],[0,7.195]]
  m.lathe(oxide,x,t,z,cap,n)
  m.lathe(verdigris,x,t+7.033,z,[[1.193,0],[1.193,.477],[1.318,.616],[.753,.738],[.677,1.198],
    [.958,1.304],[1.031,1.518],[.748,1.682],[.757,1.956],[.532,2.263],[0,2.52]],m.near?18:10)
  m.rod(grille,[x,t+9.276,z],[x,t+12.157,z],.062,5,.038)
  if(!m.near)return
  for(let j=0;j<n;j++){
    const a=j*2*pi/n
    const loc=([r,h])=>[x+(r+.02)*Math.sin(a),t+h,z+(r+.02)*Math.cos(a)]
    for(const k of [1,2,3,4,5,10,11,12,13])
      m.rod(j%4?0x557f74:0x598777,loc(cap[k-1]),loc(cap[k]),.043,4)
  }
}
function balusters(m,x,y,z,w,h=.697){
  for(const t of [0,h])m.box(detail,x,y+t,z,w,.12,.236,'b')
  if(!m.near)return
  bays(w,Math.floor(w/.286),a=>{
    m.lathe(detail,x+a,y,z,[[.095,0],[.049,h*.416],[.103,h*.601],[.066,h*.78],[.094,h]],4,pi*.25,false)
  },.11)
}
function capital(m,x,y,c,d=.314){
  if(!m.near)return
  m.box(c,x,y,d,.75,.184,.362,'bt')
  for(const s of both){
    m.ball(c,x+s*.252,y-.213,d+.095,.139,.13,.111,7,4)
    m.ball(tint(c,.792),x+s*.248,y-.213,d+.173,.069,.083,.051,5,3)
  }
  m.box(c,x,y-.374,d,.527,.105,.293,'b')
}
function bands(m,w,bend){
  for(const [y,d,t]of [[4.963,.283,.193],[8.448,.426,.179],[8.682,.282,.153],[17.56,.377,.194],[17.812,.606,.223],[20.847,.352,.331],[21.12,.409,.135]])
    ledge(m,w+(bend?.16:.081),y,d,t,detail)
  if(m.near){
    joints(m,w,5.16,8.319,7,.054,0x82796e)
    bays(w,Math.ceil(w/.584),x=>m.box(trim,x,17.536,.399,.17,.274,.305,'bt'),.064)
  }
}
function order(m,x,w,center){
  const pane=Math.min(1.521,w*.644)
  sash(m,x,6.664,.101,pane,1.822,{frame:trim,blinds:.54})
  arched(m,x,9.087,.063,pane,3.059,detail,{round:.716,frame:bone,n:13})
  if(m.near){
    m.archFill(0x935937,x,11.43,.148,pane*.468,.62,11)
    m.box(detail,x,12.128,.314,.23,.479,.376,'b')
    m.box(trim,x,11.408,.201,pane+.133,.101,.23,'b')
  }
  sash(m,x,14.731,.083,pane,2.52,{frame:bone,blinds:.42,blindCol:0x694633})
  sash(m,x,19.327,.123,pane-.216,1.794,{frame:bone,blinds:.54,blindCol:0xb67749})
  const depth=center?.874:.364
  balusters(m,x,8.855,.32,pane+.267,.623)
  balusters(m,x,13.125,depth,pane+.277)
  m.box(detail,x,12.994,depth*.525,pane+.395,.182,depth+.167,'b')
  if(center)for(const s of both){
    m.rod(detail,[x+s*.546,12.443,.065],[x+s*.546,12.914,.848],.149,6,.176)
    m.box(face,x+s*.782,13.783,.469,.146,.13,.874,'b')
  }
}
function turning(m,w,g,j){
  bands(m,w,true)
  const a=-w*.488
  const lo=g(0,.215)
  m.box(granite,0,1.895,.047,w,5.876,.102,'b')
  if(j===2){
    doorway(m,0,lo,.134,1.972,3.78,iron)
    lintel(m,0,lo+3.861,.19,2.083,detail)
  }else{
    sash(m,0,2.352,.141,1.516,2.683,{frame:steel,blinds:0,sill:dark,parts:2})
    lintel(m,0,3.879,.201,1.694,granite)
  }
  order(m,0,w,j===2)
  pilaster(m,a,8.727,17.182,.316,detail,.312,3)
  capital(m,a,17.111,detail)
  pilaster(m,a,17.972,20.698,.205,detail,.151)
  const c=tint(detail,.937)
  m.box(c,0,22.092,.062,w+.068,1.955,.201,'b')
  m.archFill(c,0,22.994,.164,w*.515,1.496,11)
  m.arch(detail,0,22.992,.345,w*.501,1.462,.097,.208,12)
  m.archFill(iron,0,22.948,.194,.424,.677,12)
  if(m.near){
    for(const s of both){
      m.at(0,22.946,.193,0,()=>{
        for(let i=0;i<7;i++){
          const pt=k=>[.45*Math.cos(k*pi/7),s*.707*Math.sin(k*pi/7),.078]
          m.rod(detail,pt(i),pt(i+1),.072,4)
        }
      })
      m.rod(detail,[s*.772,21.374,.289],[s*.311,22.007,.293],.151,6,.078)
      m.ball(detail,s*.645,21.778,.326,.169,.176,.129,7,4)
    }
    m.box(detail,0,24.104,.371,.268,.629,.153,'b')
    m.lathe(detail,a,23.898,.071,[[.214,0],[.136,.376],[.283,.601],[.182,.716],[.31,.825]],7)
  }
}
function wing(m,w,g,n,main){
  bands(m,w,false)
  blockwork(m,w,-1.66,4.826,granite,10,.093,2.988,.022)
  bays(w,n,(x,b,j)=>{
    const center=main&&j===5
    if(j===1||j===n-2){
      pilaster(m,x-b*.47,8.727,17.286,.477,detail,.245,4)
      capital(m,x-b*.47,17.133,detail,.237)
    }
    if(j===0&&main||!main&&j===n-1){
      m.wall(tint(face,.994),x,12.814,.074,b-.331,7.85)
      sash(m,x,6.691,.128,1.388,1.838,{frame:trim})
      sash(m,x,19.257,.134,1.404,1.873,{frame:bone,blindCol:0xb97949})
    }else if(center||main&&(j===2||j===8))order(m,x,b,false)
    else{
      for(const [i,y]of [6.529,10.358,14.773,19.206].entries())
        sash(m,x,y,.119,1.496,i===1||i===2?2.302:1.947,{frame:trim,blinds:.412,blindCol:i===3?0xbd824f:0xd2b79b})
      if(m.near){
        lintel(m,x,11.685,.228,1.809,detail)
        if(!main&&j%3===1)cooler(m,x+1.119,13.697,.122)
      }
    }
    if(!main||j<2){
      const low=g(x,.247)
      sash(m,x,low+2.164,.154,b*.746,2.767,{parts:2,frame:grille,sill:dark,blinds:0})
      ledge(m,b*.757,low+3.691,.308,.18,face,x)
    }
  },.365)
  if(main){
    const pad=.372+(w-.744)*2/n
    m.at(pad*.5,0,0,0,()=>{
      shops(m,w-pad,g,[[7.711,'',0x37302b,bone,'fashion'],[3.216,'1',0x554c43,bone],[8.11,'',0x625647,bone,'books'],[7.231,'',0x493635,bone]],.139,4.77)
      sconce(m,-2.786,2.858,.91)
    })
  }
  const width=main?w-5.663:w-3.667
  m.at((main?1:-1)*(w-width)*.5,0,0,0,()=>{
    if(main)pitched(m,width,21.407,4.702,terra,2.583)
    else pitched(m,width,21.4,4.781,terra,2.34)
    m.box(face,0,21.653,.038,width,.8,.192,'b')
    if(m.near)bays(width,Math.floor(width/2.673),x=>balusters(m,x,21.323,.198,2.141,.684))
  })
}
export default function build(m){
  parcel(m,origin,plots[39344610],[3,5],top,face,(front,side)=>{
    front((w,g)=>wing(m,w,g,11,true))
    side(13,15,(w,g)=>wing(m,w,g,7,false))
    const corners=[15,16,0,1,2,3]
    for(let i=0;i<5;i++)side(corners[i],corners[i+1],(w,g)=>turning(m,w,g,i))
    rear(m,side,[[6,7],[11,12],[12,13]],4,4.106,6.798)
    dome(m)
  })
}
