import {
  interior,portal,lot,bays,rear,ledge,roofRoom,pilaster,shops,sash,ink,ribbon,doorway,cornice,
  iron,stone,trim,glass,bone,amber,both,tint,pi
} from './kolar-kit.mjs'
const centre=[82,-617],marble=0xece4d8,dressed=0xc2b5a4,carving=0xd8cdba,zinc=0x718682

function figure(m,x,y,z,flip,globe=false){
  m.at(x,y,z,flip*.237,()=>{
    if(m.near){
      m.ball(carving,0,1.268,0,.24,.445,.184,6,4,-.171*flip)
      m.ball(carving,0,1.881,.116,.179,.214,.165,6,4)
      m.ball(dressed,0,1.989,.077,.184,.162,.159,6,3)
      m.drum(carving,0,.906,0,.262,.29,6,.185)
      for(const s of both){
        const knee=[s*.146,.533,.162],foot=[s*.169,.097,.048]
        m.rod(carving,[s*.104,.922,0],knee,.141,5,.104)
        m.rod(carving,knee,foot,.115,5,.069)
        m.ball(carving,foot[0],foot[1],.152,.099,.083,.167,5,3)
        const bent=globe&&s===flip
        const elbow=[s*.321,bent?1.622:1.184,.142],wrist=[s*.088,bent?2.091:1.141,.324]
        m.rod(carving,[s*.175,1.559,0],elbow,.099,6,.087)
        m.rod(carving,elbow,wrist,.09,5,.064)
        m.ball(carving,...wrist,.094,.071,.076,5,3)
      }
    }else m.drum(carving,0,1,0,.245,2,5,.29)
  })
}
function atlas(m,x){
  m.box(marble,x,25.517,.141,1.943,.431,1.629)
  for(const s of both)figure(m,x+s*.437,25.714,.415,s,true)
  m.ball(carving,x,28.006,-.017,.986,.986,.986,m.near?13:7,m.near?8:4)
}
function hotelBay(m,w,g,role){
  const lobby=role==='hotel',shop=role==='shop',end=role==='last'
  const low=g(0,.46)
  const width=Math.min(w*.779,3.358)
  if(lobby){
    m.at(0,low,.021,0,()=>portal(m,w-.609,4.673,.754,iron))
    m.wall(0x1e2428,0,4.896,.265,w-.19,1.427)
    m.box(marble,0,5.198,.589,w+.041,1.438,1.343,'b')
    ink(m,'Hotel Centar №1',0,5.325,1.302,w-.326,.418,0xcca45a,{font:'serif',space:.027})
    if(m.near)m.lit(()=>{
      for(const x of [-.412,-.137,.137,.412]){
        const arm=i=>{
          const a=i*pi/5,r=i%2?.046:.114
          return [x+r*Math.sin(a),4.937+r*Math.cos(a),1.296]
        }
        for(let i=0;i<10;i++)m.tri(amber,[x,4.937,1.296],arm(i+1),arm(i))
      }
    })
    for(const s of both){
      pilaster(m,s*(w*.5+.186),low-.447,5.913,.916,marble,.931,4)
      for(const u of [-.217,.217])figure(m,s*(w*.5+.192)+u,5.934,.778,s)
      m.box(dressed,s*(w*.5+.188),8.093,.607,1.16,.238,1.26,'b')
    }
    ledge(m,w+1.877,8.411,1.39,.464,marble)
  }else{
    const h=3.385+low,arc=width*.442
    m.reflect(()=>m.archFill(0x465460,0,h,.084,width*.5,arc,10,3.581))
    if(m.near){
      m.arch(dressed,0,h,.273,width*.5,arc,.122,.263,12,3.745)
      m.arch(iron,0,h,.137,width*.5-.057,arc-.066,.066,.055,12)
      for(const s of both)m.box(iron,s*(width*.5-.055),low+1.641,.151,.078,3.508,.173,'bt')
      m.box(iron,0,low+.095,.116,width,.209,.263,'bd')
      m.wall(0xb3a28b,0,low+.652,.152,width-.113,.059)
      m.wall(iron,0,h-.128,.138,width-.017,.186)
      if(role==='Lindt'||role==='D&P'){
        m.archFill(0x37241e,0,h,.162,width*.478,arc-.08,12,.151)
        ink(m,role,0,h+.373,.195,width*.83,.473,0xf2c987,{font:'serif',slant:.163})
        m.at(0,low,.092,0,()=>interior(m,width-.163,3.119,.367,1,role))
      }else if(role==='NLB'){
        m.archFill(0x25265b,0,h,.162,width*.478,arc-.08,12,.151)
        ink(m,'NLB',0,h+.327,.198,width*.69,.439,bone)
        m.at(0,low,.095,0,()=>interior(m,width-.109,3.118,.404,1,'bank'))
      }else if(end)m.at(0,low,.092,0,()=>portal(m,width-.085,3.132,.46))
      else m.at(0,low,.09,0,()=>interior(m,width-.118,3.136,.447,2,'hotel'))
    }
  }
  // Cut stone plinth, narrow mezzanine, double-height order, lion masks
  // and attic windows follow the curve bay by bay.
  m.dressed(()=>m.wall(dressed,0,7.317,.039,w,2.991),2)
  ledge(m,w+.064,5.911,.215,.194,stone)
  for(const y of [7.189,10.902,14.41,18.472,22.676]){
    const high=y>8&&y<17
    const sashW=lobby&&y===7.189?w-.601:Math.min(w*.648,2.353)
    sash(m,0,y,.077,sashW,high?2.197:1.887,{frame:0xedece8,parts:3,blinds:.094,sill:stone})
    if(m.near){
      for(const s of both){
        const t=s*sashW/3
        m.wall(bone,t,y,.163,.034,high?2.002:1.792)
      }
    }
  }
  pilaster(m,-w*.5+.041,8.569,16.319,.506,marble,.287,4)
  pilaster(m,-w*.5+.041,16.653,19.813,.624,carving,.317)
  ledge(m,w+.188,8.732,.519,.303,marble)
  ledge(m,w+.111,16.405,.316,.216,trim)
  ledge(m,w+.121,19.768,.432,.226,marble)
  cornice(m,w+.219,20.397,marble,.826,true)
  if(m.near){
    for(const h of [9.128,9.614])m.box(carving,0,h,.363,w,.136,.129,'b')
    bays(w,Math.ceil(w/.266),x=>m.box(carving,x,9.362,.375,.108,.399,.097,'btd'),0)
    const t=-w*.5+.063
    m.arch(carving,t,15.986,.391,.268,.268,.067,.084,8,0,0,2*pi)
    m.ball(dressed,t,18.39,.446,.249,.332,.185,7,4)
    m.ball(marble,t,18.264,.561,.156,.135,.096,6,3)
    for(const s of both)m.ball(dressed,t+s*.197,18.663,.462,.124,.113,.118,5,3)
    m.ball(carving,0,12.659,.093,.171,.264,.107,5,3)
  }
  if(shop||end){
    m.dressed(()=>m.wall(zinc,0,22.782,.165,w,4.589),5)
    if(m.near)for(const x of [-.36,0,.36])m.wall(tint(zinc,.756),w*x,22.785,.191,.064,4.586)
    if(!end){
      m.reflect(()=>m.archFill(glass,0,21.383,.214,1.016,1.174,9,.366))
      if(m.near){
        m.arch(0xd7dfd8,0,21.383,.374,1.016,1.174,.157,.18,9,.361)
        m.wall(stone,0,21.726,.255,.117,1.491)
      }
    }
  }
  ledge(m,w+.141,25.067,.449,.226,stone)
}
function hotel(m){
  lot(m,centre,96940978,[10,12],25.119,marble,(front,side)=>{
    const spans=[[6,7,'shop'],[7,8,'D&P'],[8,9,'NLB'],[9,10,'NLB'],[10,12,'hotel'],[12,13,'Lindt'],[13,14,'Lindt'],[14,15,'Lindt']]
    for(const [a,b,role]of spans)side(a,b,(w,g)=>{
      hotelBay(m,w,g,role)
      if(a===9||a===12)atlas(m,a===9?-w*.5+.261:w*.5-.244)
    })
    side(15,0,(w,g)=>bays(w,6,(x,b,j)=>m.at(x,0,0,0,()=>hotelBay(m,b,g,j%2?'last':'shop')),0))
    side(0,1,w=>ledge(m,w,25.08,.529,.317,stone))
    rear(m,side,[[1,2],[5,6]],5,3.701,6.932)
  })
}
function dunav(m){
  lot(m,centre,96940981,[4,0],26.105,0xc9c8c1,(_,side)=>{
    side(3,5,(w,g)=>{
      shops(m,w,g,[
        [7,'',iron],[9,'ДУНАВ',0x293d6c,bone,'bank'],[6,'',0x8c8e8e],[8,'',0x5e6269]
      ],0,3.951)
      bays(w,5,(x,b)=>{
        ribbon(m,0x5c7080,x,5.679,.134,b-.716,2.544,3,steel,0)
        m.box(0xb0b1b1,x-b*.5,5.715,.135,.397,3.429,.521,'btd')
      },.682)
      const width=w-1.118
      for(let r=0;r<5;r++){
        const y=8.954+r*3.118
        ribbon(m,r===4?0x566e83:0x748794,0,y,.122,width,2.011,18,steel,0)
        m.wall(0x95b8bf,0,y-1.538,.17,width,1.068)
        ledge(m,width,y-.99,.283,.071,steel)
      }
      bays(width,18,(x,b,j)=>{
        m.box(steel,x-b*.493,15.274,.231,.091,15.809,.204,'btd')
        if(m.near&&j%4!==0)m.box(0x4e565b,x,24.182,.319,b*.896,1.898,.471,'b')
      },0)
      ledge(m,w,7.294,.763,.297,0xcad2d1)
      ledge(m,w,25.634,1.019,1.349,0xe2e3dd)
      roofRoom(m,w,26.105,.731)
      ink(m,'ДУНАВ ОСИГУРАЊЕ',1.116,27.707,.535,w*.797,1.634,0x273768,{font:'narrow',space:.027,far:true})
      if(m.near){
        for(const c of [-1,1])m.arch(0x2f3e77,-w*.418,27.754,.467,.977+c*.119,1.094+c*.119,.12,.17,16,0,0,pi*2)
        bays(w,13,x=>m.box(steel,x,26.618,.317,.051,1.744,.064))
      }
    })
    rear(m,side,[[0,2]],6)
  })
}
const steel=0x828f94
export default function build(m){
  hotel(m)
  dunav(m)
}
