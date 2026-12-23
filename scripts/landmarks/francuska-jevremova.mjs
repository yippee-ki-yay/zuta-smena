// Numbers 15, 17 and 19, ending beside the separately modelled
// house of Nikola Pašić. Each is a distinct height on the sloping street.
import {parcel,plots,blockwork,joints,barred,sash,iron,both,steel,
  bone,ink,plaque,doorway,ledge,bays,pitched,cornice,rear,lintel,
  roofRoom,portal} from './francuska-kit.mjs'
const origin=[245,-915], white=0xece8dd, mould=0xddd6c9, plaster=0xcdbeaa
const ash=0xb9b1a5, charcoal=0x32363e, smoked=0x53616d, faded=0x9a8b76

function classical(m,w,g){
  blockwork(m,w,-.688,.932,ash,4,.08,2.117)
  joints(m,w,1.106,4.896,10,.023,0xa79989)
  for(const y of [1.014,4.72,5.001])ledge(m,w,y,.254,.116,mould)
  cornice(m,w,9.294,white,.541,true)
  bays(w,3,(x,b,j)=>{
    const width=1.702
    if(j===2){
      doorway(m,x,g(x),.093,1.718,3.431,0x634536)
      plaque(m,x+1.169,2.479,.185,.471,.337,0x34536b,'15',bone)
    }else{
      sash(m,x,2.772,.078,width,2.817,{frame:0x907458,blinds:.704,blindCol:0xb28960})
      barred(m,x,1.898,.237,width,.983,.178,0x665642)
    }
    sash(m,x,6.882,.115,width,j===1?3.091:2.381,{frame:0x906e53,blinds:.461,blindCol:0xb38c69})
    if(!m.near)return
    for(const s of both){
      m.box(mould,x+s*.971,6.832,.127,.201,2.799,.251,'b')
      m.box(white,x+s*.957,8.174,.223,.296,.179,.248,'b')
      m.ball(mould,x+s*.791,8.296,.296,.107,.114,.072,7,4)
    }
    lintel(m,x,8.316,.225,2.287,white)
  },.478)
  m.box(mould,0,5.019,.662,4.517,.294,1.489,'b')
  m.box(white,0,5.129,.751,4.686,.145,1.479,'b')
  m.box(mould,0,6.013,1.386,4.704,.136,.301,'b')
  if(m.near){
    bays(4.5,10,x=>{
      for(const s of both)m.box(white,x+s*.193,5.58,1.354,.089,.782,.219,'btd')
      m.arch(white,x,5.806,1.488,.153,.137,.052,.162,7)
    },.113)
    for(const s of both){
      m.box(white,s*2.187,5.572,.797,.167,.823,1.261,'b')
      for(const x of [.678,1.997]){
        m.rod(mould,[s*x,3.961,.098],[s*x,4.899,1.137],.122,7,.323)
        m.ball(white,s*x,4.651,.989,.181,.21,.212,7,5)
      }
    }
  }
  pitched(m,w,9.371,4.032,0x785448,1.869)
}

function rudo(m,w){
  // The narrow central recess has dark glazing and a projecting blade
  // sign. Large pale panels on either side return across the balconies.
  const v=3.062,side=(w-v)*.5
  for(const s of both){
    const x=s*(v+side)*.5
    m.box(0xd1cbc0,x,8.431,.324,side,9.867,.764,'b')
    for(const y of [5.478,8.694,11.911]){
      sash(m,x,y,.748,1.844,2.676,{frame:steel,parts:1,cross:false,blinds:.127,color:0x384358})
      if(m.near){
        for(let k=-1;k<=1;k++)m.wall(0x958c83,x,y+k*1.096,.729,side,.026)
        for(const a of both)m.wall(0xb8b2a7,x+a*1.383,y,.734,.034,3.25)
      }
    }
    const u=s*(v*.5+.293)
    m.box(0xbcb5a6,u,1.273,.371,.756,4.511,.752,'b')
    m.box(0x5e5c55,u,3.175,.773,.711,.057,.087,'b')
    if(s<0)ink(m,'17',u,3.033,.787,.493,.305,0x383839,{lit:false})
    sash(m,x+s*.251,1.778,.183,2.176,3.065,{frame:iron,parts:2,blinds:.31})
  }
  for(const y of [5.464,8.698,11.887]){
    sash(m,0,y,.093,v-.113,2.867,{frame:charcoal,blinds:.291,color:smoked})
    m.box(0x77736c,0,y-1.53,.626,v,.179,1.359,'b')
    m.box(iron,0,y-.507,1.237,v,.076,.09,'b')
    barred(m,0,y-.977,1.245,v,.948,.249,iron)
  }
  portal(m,v-.145,2.869,.478,steel)
  m.box(0x22283d,0,3.231,.649,v,.757,.191,'b')
  ink(m,'rudo',0,3.218,.797,2.277,.552,0xe1e3ff,{slant:.117})
  m.box(0x454454,-1.039,3.688,1.127,.672,.758,.167)
  for(const [x,y]of [[.508,.167],[.167,.51]])m.lit(()=>m.wall(0x99d1bb,-1.041,3.696,1.234,x,y))
  ledge(m,w,13.694,.764,.237,0xb3aea5)
  roofRoom(m,w,13.823,.821,5.57,0xb1aca5)
}
function old(m,w){
  blockwork(m,w,-1.046,1.635,0x847666,6,.094)
  joints(m,w,1.831,5.164,8,.035,0x827463)
  bays(w,3,(x,b,j)=>{
    const width=j===0?1.404:1.44,y=3.306
    m.box(0x554b3e,x,y,.111,width+.24,2.711,.249,'b')
    // The two end lights are dark rather than randomly occupied at night.
    m.wall(0x2f3033,x,y,.252,width,2.428)
    if(m.near){
      for(const s of both){
        m.box(0x786558,x+s*.087,y,.303,.051,2.361,.057,'b')
        m.box(plaster,x+s*.846,y,.207,.127,2.967,.151,'b')
      }
      m.wall(0x716155,x,y+.541,.314,width,.072)
      lintel(m,x,y+1.511,.209,2.097,0xb0a28d)
      ledge(m,1.876,2.033,.386,.184,0x9b8d7c,x)
      m.wall(0x514a42,x,5.428,.055,.387,.224)
      for(let k=0;k<13;k++){
        const z=x+(m.random()-.5)*2.087
        m.wall(m.shade(0x97816a,.196),z,.944+m.random()*.389,.137,.087+m.random()*.267,.059+m.random()*.195)
      }
      // Fine cracks and discoloured plaster below the cornice.
      if(j===1){
        const p=[[x+.699,5.914,.097],[x+1.167,5.274,.097],[x+.983,4.81,.097],[x+1.302,4.237,.097]]
        for(let i=1;i<p.length;i++)m.rod(0x695b4b,p[i-1],p[i],.022,3)
      }
    }
  },.516)
  ledge(m,w,1.564,.256,.093,0x73604e)
  cornice(m,w,6.017,0xb3a08b,.357,false)
  pitched(m,w,6.041,3.998,0x5b5148,1.424)
}
export default function build(m){
  parcel(m,origin,plots[392954548],[3,4],9.201,white,(front,side)=>{
    front((w,g)=>classical(m,w,g))
    rear(m,side,[[5,0],[0,1]],2,4.247,2.72)
  })
  parcel(m,origin,plots[392954549],[1,2],13.758,0xccc5b5,(front,side)=>{
    front(w=>rudo(m,w))
    rear(m,side,[[3,4],[4,0]],3,3.202,5.448)
  })
  parcel(m,origin,plots[392954550],[1,2],6.012,faded,(front,side)=>{
    front(w=>old(m,w))
    side(2,3,w=>{blockwork(m,w,-1,1.466,0x8c7d6c,5);joints(m,w,1.72,5.558,8)})
    rear(m,side,[[3,0]],1,3.254,3.353)
  })
}
