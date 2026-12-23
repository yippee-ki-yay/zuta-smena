// Kuća Milana Piroćanca, Francuska 7 / Simina 20.
// A narrow gate beside the house leads to the dining garden, along
// the side with the high double door and the white oculi.
import {parcel,plots,sash,bays,ledge,cornice,pilaster,crown,barred,tint,plaque,
  joints,arched,sconce,both,iron,bone,pi,ink,doorway,lintel,
  blockwork,rear,amber} from './francuska-kit.mjs'
const origin=[172,-855], cream=0xe6ddcb, apricot=0xc6a48b, salmon=0xc79b82
const detail=0xe8dbbd, band=0xb4947b, plinth=0x9e907d, gold=0xa37845
const span=6.51, moss=0x31483f

function plant(m,x,y,z){
  if(!m.near)return
  m.drum(0x443932,x,y+.281,z,.212,.562,8,.331)
  m.drum(0x3b362d,x,y+.556,z,.342,.067,8)
  m.ball(m.shade(0x5f743d,.127),x,y+.786,z,.335,.32,.361,7,4)
  for(const s of both)m.ball(m.shade(0x667a48,.16),x+s*.216,y+.749,z+.078,.212,.196,.221,5,3)
}
function gate(m,g){
  const y=g(0)
  m.at(0,y,0,0,()=>{
    for(const s of both){
      const x=s*1.986
      m.box(cream,x,1.322,.031,.681,3.823,.648,'d')
      m.box(detail,x,3.237,.031,.799,.227,.811)
      m.box(cream,x,3.437,.027,.873,.095,.87)
      m.box(0xa49785,x,1.201,.364,.339,2.61,.057,'b')
      m.box(plinth,s*2.791,1.061,0,.914,2.91,.431,'d')
      if(m.near){
        m.drum(iron,x,3.657,.024,.114,.349,6)
        m.lit(()=>m.drum(amber,x,3.984,.024,.217,.526,6,.349))
        m.drum(iron,x,4.363,.022,.434,.258,6,.093)
        m.ball(iron,x,4.537,.022,.068,.109,.074,6,4)
        for(let j=0;j<6;j++){
          const a=j*pi/3
          m.rod(iron,[x+.213*Math.sin(a),3.709,.024+.215*Math.cos(a)],
            [x+.354*Math.sin(a),4.256,.024+.356*Math.cos(a)],.022,4)
        }
      }
    }
    for(const v of [.185,.901,2.104])m.box(iron,0,v,.052,3.332,.061,.072)
    bays(3.317,m.near?18:8,x=>{
      const t=2.717-.118*x*x
      m.box(iron,x,t*.5,.062,.032,t,.05,'d')
      if(m.near)m.drum(iron,x,t+.056,.063,.064,.177,4,.012)
    },.062)
    if(m.near){
      m.arch(iron,0,2.313,.113,1.624,.222,.051,.083,16)
      for(const s of both){
        m.arch(iron,s*.791,1.281,.117,.756,.687,.041,.064,12,.372)
        m.wall(iron,s*.041,1.174,.126,.046,2.334)
      }
    }
    m.box(gold,0,3.022,.364,3.476,.833,.133)
    m.wall(0xe1c69c,0,3.026,.447,3.379,.738)
    m.wall(0x92663f,0,3.026,.472,3.326,.683)
    ink(m,'РЕСТОРАН',0,3.196,.496,1.772,.14,bone,{font:'book',space:.15})
    ink(m,'КЛУБ КЊИЖЕВНИКА',0,2.948,.496,3.122,.304,bone,{font:'narrow'})
    plaque(m,-2.802,1.663,.224,.722,.567,0x68533d,'УКС',detail)
    plaque(m,1.986,1.882,.417,.426,.334,0x354560,'7',bone)
  })
  // The shadowed glazed garden canopy and its globe lights remain visible
  // through the gate, rather than a solid sign floating across the alley.
  if(!m.near)return
  for(let i=0;i<6;i++){
    const z=-4.184-i*2.633,u=g(0,z)
    m.box(moss,0,u+3.612,z,6.188,.167,2.663,'d')
    for(const s of both){
      m.box(moss,s*2.896,u+1.786,z,.119,3.843,.11,'td')
      m.lit(()=>m.ball(0xeed1a4,s*2.262,u+2.555,z,.157,.163,.153,7,4))
      m.rod(moss,[s*2.269,u+2.565,z],[s*2.262,u+3.58,z],.026,4)
      m.drum(0x4d3d32,s*1.321,u+.391,z,.057,.789,6)
      m.drum(0xa99274,s*1.324,u+.812,z,.528,.107,8)
    }
  }
}
function framed(m,x,y,w,h,z,c,upper){
  sash(m,x,y,z,w,h,{frame:upper?cream:0xb8a483,parts:2,sill:detail,blinds:.18})
  if(!m.near)return
  for(const s of both){
    m.box(c,x+s*(w*.5+.091),y,z+.121,.177,h+.263,.253,'b')
    m.box(upper?band:plinth,x+s*(w*.5+.197),y,z+.061,.045,h+.25,.136,'b')
  }
  if(!upper)barred(m,x,y-h*.165,z+.214,w-.062,h*.607,.153,0x605342)
  lintel(m,x,y+h*.5+.127,z+.194,w+.544,c)
  if(upper)crown(m,x,y+h*.5+.339,z+.045,w+.715,.494,c)
}
function baluster(m,x,y,z,w){
  m.box(detail,x,y,z,w,.238,.37)
  m.box(cream,x,y+.766,z,w,.165,.282)
  bays(w,Math.floor(w/.351),u=>{
    m.lathe(tint(detail,.923),x+u,y,z,[[.121,.089],[.069,.271],[.117,.475],[.075,.622],[.118,.746]],5)
  },.117)
}
function recess(m,w){
  m.box(apricot,0,7.186,.129,w,10.123,.296,'b')
  m.box(cream,0,5.896,.763,w+.331,.236,1.667,'b')
  for(const s of both){
    const x=s*1.386
    m.rod(detail,[x,5.13,.163],[x,5.788,1.211],.203,6,.269)
    m.drum(detail,x,8.261,.691,.174,4.358,11,.132)
    m.drum(cream,x,10.428,.69,.259,.229,9)
    m.box(detail,x,6.404,1.473,.342,.827,.352)
  }
  baluster(m,0,6.076,1.451,2.766)
  arched(m,0,6.195,.316,1.817,3.611,detail,{frame:cream})
  m.arch(cream,0,8.902,.612,.994,1.027,.163,.21,14,2.721)
  m.archFill(0xab8269,0,9.969,.376,1.588,.606,12)
  m.arch(detail,0,9.971,.713,1.553,.61,.132,.255,14)
}
function elevation(m,w,g,front){
  blockwork(m,w,-.878,1.474,plinth,5,.095)
  m.dressed(()=>m.box(cream,0,3.489,.049,w,4.115,.133,'b'),9)
  joints(m,w,1.492,5.398,9,.148,0xb5a48c)
  ledge(m,w,1.467,.233,.147,detail)
  ledge(m,w,5.622,.308,.199,cream)
  ledge(m,w,5.764,.419,.097,detail)
  m.box(salmon,0,8.688,.041,w,.929,.101,'b')
  for(const y of [6.29,8.217,9.174,10.724])ledge(m,w,y,.149,.107,detail)
  cornice(m,w,11.98,cream,.738,true)
  const span=front?4.516:3.884
  for(const s of both){
    const x=s*(w+span)*.25
    const width=(w-span)*.5
    m.at(x,0,0,0,()=>bays(width,2,(u,p,j)=>{
      framed(m,u,3.563,1.354,2.791,.168,detail,false)
      framed(m,u,8.243,1.387,2.612,.146,cream,true)
      m.box(detail,u,6.349,.182,2.073,.393,.151,'b')
      if(m.near){
        m.box(tint(cream,.817),u,6.392,.27,1.39,.171,.051,'b')
        m.ball(detail,u,6.367,.303,.243,.176,.078,6,3)
        barred(m,u,.79,.192,1.253,.674,.147)
        m.wall(0x706351,u,.79,.151,1.281,.728)
      }
    },.396))
    pilaster(m,s*span*.5,5.751,11.461,.475,detail,.374)
  }
  if(front){
    for(const u of [-.935,.935])framed(m,u,3.606,1.269,2.713,.367,detail,false)
    recess(m,span-.231)
    m.box(cream,0,12.378,-.376,span+.496,.813,1.158,'d')
    ledge(m,span+.617,12.739,.377,.182,detail)
  }else{
    framed(m,0,3.558,1.441,2.747,.202,detail,false)
    framed(m,0,8.283,1.499,2.615,.213,cream,true)
    plaque(m,w*.5-.929,1.951,.171,1.367,.446,0x36475f,'СИМИНА',bone)
  }
}
function courtyard(m,w,g){
  blockwork(m,w,-.621,1.253,plinth,4,.09)
  m.box(cream,0,3.45,.063,w,4.467,.157,'b')
  ledge(m,w,5.761,.284,.22,detail)
  cornice(m,w,11.984,detail,.561,true)
  bays(w,6,(x,b,j)=>{
    if(j===4){
      const y=g(x,.131)
      arched(m,x,y,.163,2.137,4.378,detail,{frame:cream})
      doorway(m,x,y,.26,2.081,3.288,cream)
      m.box(cream,x,y+.492,.37,2.13,.878,.107,'b')
      sconce(m,x,4.856,.364)
      plaque(m,x+1.487,y+1.843,.293,.531,.422,0x854231,'КЛУБ',bone)
    }else{
      framed(m,x,3.187,1.496,3.129,.216,detail,false)
      plant(m,x,g(x,.737),.731)
    }
    framed(m,x,8.189,1.373,2.776,.156,detail,true)
  },.65)
}
export default function build(m){
  parcel(m,origin,plots[96687323],[1,3],11.871,apricot,(front,side)=>{
    front((w,g)=>{
      elevation(m,w,g,true)
      m.at(-w*.5-span*.5,0,0,0,()=>gate(m,g))
      const l=w*.505,d=20.75,r=14.347
      const a=[-l,11.897,.117],b=[l,11.897,.117],c=[l,11.897,-d],e=[-l,11.897,-d]
      const p=[-l+4.316,r,-4.331],q=[l-4.316,r,-4.331]
      const u=[l-4.316,r,-d+4.331],v=[-l+4.316,r,-d+4.331]
      for(const f of [[a,b,q,p],[b,c,u,q],[c,e,v,u],[e,a,p,v],[p,q,u,v]])m.face(0x896353,...f)
      for(const s of both){
        m.box(detail,s*3.852,14.767,-9.811,.827,1.163,.798,'d')
        m.box(0x766356,s*3.852,15.381,-9.811,.91,.099,.885,'d')
      }
    })
    side(3,5,(w,g)=>elevation(m,w,g,false))
    side(0,1,(w,g)=>courtyard(m,w,g))
    rear(m,side,[[5,0]],2,4.713,3.417)
  })
}
