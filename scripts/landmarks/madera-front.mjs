// No.43. Suspended polished lettering, stone portal, curtained black steel
// joinery and the two neighbouring food counters on the Bulevar frontage.
import {pi,range,tint} from './kit.mjs'
import {plate,valance,unit} from './bulevar-detail.mjs'
import {baguette,disc,sides,ivory,white,black,iron,chrome,brass,bronze,sign,
  serif,glassPanel,hotelLamp,lampRow,door,menu} from './madera-kit.mjs'

const gold=0xecc881,blackened=0x171f22,panel=0xded6c9
function flutes(m,x,b,t,z,w,warm){
  const n=Math.ceil(w/.197),span=w/n
  for(let i=0;i<n;i++){
    const u=x-w*.5+i*span
    const c=warm?m.shade(0xbda885,.066):m.shade(0xb5b7ad,.043)
    const A=[u,b,z],B=[u+span*.596,b,z+.041],C=[u+span,b,z]
    const atop=p=>[p[0],t,p[2]]
    m.face(c,A,B,atop(B),atop(A))
    m.face(tint(c,.828),B,C,atop(C),atop(B))
  }
}
export function curtained(m,x,b,t,z,w,lit=false){
  const frame=0x252b2a, cap=t-.902
  glassPanel(m,x,b,t,z,w,lit?0x524b40:0x393d3b,frame,cap,1)
  if(!m.near)return
  flutes(m,x,b+.075,t-.188,z+.014,w-.133,lit)
  for(const d of sides)m.box(iron,x+d*w*.285,(b+t)*.5,z+.096,.056,t-b,.096,'tbdr')
  m.box(blackened,x,cap,z+.121,w,.077,.079,'btlr')
  m.wall(0x695b49,x,t-.115,z+.064,w-.047,.14)
  m.box(0xa29b92,x,b-.043,z+.099,w+.198,.091,.262,'bd')
  if(lit)m.lit(()=>m.wall(0xe3c993,x,t-.217,z+.065,w-.115,.053))
}
// Rectilinear raised strokes catch the evening light on the face and
// underside. Blackened bronze backs are also visible from under the canopy.
function hangingName(m){
  const strokes={
    M:[[0,0,0,1],[.01,.98,.33,.4],[.33,.4,.643,.98],[.644,1,.644,0]],
    A:[[0,0,.322,.991],[.322,.991,.636,0],[.1,.341,.54,.341]],
    D:[[0,0,0,1],[0,.99,.431,.99],[.431,.99,.609,.806],[.609,.806,.609,.184],[.609,.184,.431,.01],[.431,.01,0,.01]],
    E:[[0,0,0,1],[0,.991,.573,.991],[0,.503,.414,.503],[0,.01,.573,.01]],
    R:[[0,0,0,1],[0,.991,.422,.991],[.422,.991,.56,.86],[.56,.86,.56,.591],[.56,.591,.422,.471],[.422,.471,0,.471],[.287,.477,.63,0]],
  }
  const word='MADERA',s=.417
  for(let j=0;j<6;j++){
    const p=(j-2.5)*.414-.127
    for(const [x,y,u,v] of strokes[word[j]]){
      const a=[p+x*s,y*s,.032],b=[p+u*s,v*s,.032],W=.044
      const l=Math.hypot(u-x,v-y),d=(v-y)/l,e=(u-x)/l
      const V=([X,Y,Z],r,k,q=0)=>[X+W*(r*d+k*e),Y+W*(-r*e+k*d),Z+q]
      const A=V(a,1,-.44),B=V(b,1,.44),C=V(b,-1,.44),D=V(a,-1,-.44)
      const rear=([X,Y,Z])=>[X,Y,Z-.071]
      for(const [P,Q] of [[A,B],[B,C],[C,D],[D,A]])m.face(0x957444,rear(P),rear(Q),Q,P)
      m.face(0xa38155,rear(D),rear(C),rear(B),rear(A))
      m.face(gold,A,B,C,D)
      m.lit(()=>m.face(0xffdda1,V(a,.887,-.32,.011),V(b,.887,.318,.011),V(b,.517,.318,.011),V(a,.517,-.32,.011)))
    }
  }
}
function restaurantDoor(m,b){
  const span=2.43,paint=0x262a28
  m.at(3.874,b,0,0,()=>{
    m.dressed(()=>m.box(0xb1a897,0,.037,-.153,span+.28,.134,1.741,'bd'),3)
    door(m,0,.123,-.634,1.716,3.587,paint,0x2e3431,true,brass)
    if(!m.near)return
    for(const s of sides){
      m.box(0x847865,s*.989,1.888,-.375,.236,3.749,.648,'btd')
      m.box(paint,s*.883,1.895,-.539,.121,3.569,.439,'btd')
      flutes(m,s*.689,.33,2.399,-.608,.259,true)
      m.wall(0x7a756e,s*.371,.17,-.589,.633,.078)
      m.lit(()=>m.wall(0xefbd72,s*.386,3.493,-.592,.582,.045))
    }
    m.box(0x645f56,0,3.798,-.201,2.46,.27,.959,'bt')
    m.box(0x3d433e,0,.121,.137,1.792,.033,.905,'btd')
    m.lit(()=>m.wall(0xf4dc93,0,2.898,-.564,.046,.293))
    m.box(0x393128,0,3.277,-.581,.035,.531,.047,'bt')
    m.lit(()=>disc(m,0xe7cf95,0,2.986,-.542,.099,11))
    for(const s of sides){
      const a=s*.401
      m.wall(0x6a5941,a,1.244,-.589,.365,.094)
      m.wall(0xcab68e,a,1.278,-.567,.27,.02)
      m.wall(0x6e5d44,a,.521,-.577,.536,.196)
      m.wall(0xb8a584,a,.613,-.556,.427,.056)
      m.wall(0xb19871,a+.078,.701,-.562,.036,.131)
    }
    for(let j=0;j<14;j++)m.box(0x625b50,0,.135,.553-j*.061,1.732,.011,.019,'bdrfl')
    m.box(iron,0,3.991,.573,2.626,.127,1.88,'b')
    m.reflect(()=>m.box(0x717875,0,3.931,.597,2.509,.025,1.754,'bt'))
    range(9,-1.28,1.28,x=>m.box(iron,x,3.87,.748,.042,.105,1.589,'bt'))
    range(5,.154,1.527,z=>m.box(blackened,0,3.872,z,2.636,.123,.048,'t'))
    for(let j=0;j<9;j++)m.box(0x635744,-1.272+j*.318,3.918,1.56,.066,.062,.055)
    lampRow(m,0,3.813,1.226,1.874,4)
    for(const x of [-1.15,-.527,.527,1.15])m.box(iron,x,3.511,1.462,.016,.685,.022,'bt')
    m.box(0x4c4132,0,3.182,1.443,2.371,.026,.022,'b')
    m.at(0,2.821,1.494,0,()=>hangingName(m))
    // Two rows on the brushed plaque next to the maître d’ station.
    m.box(0x3a3a32,-1.454,1.703,.133,.451,.336,.041,'b')
    m.box(0xa28555,-1.454,1.715,.157,.404,.264,.031,'b')
    serif(m,0xffe2b1,'MADERA',-1.454,1.722,.186,.052,.14,1.039)
    for(const y of [1.682,1.631])m.wall(0x58412a,-1.454,y,.182,.24,.014)
    menu(m,1.497,1.526,.183,.597,.801,16,0xb1976e,0x372a1e,'MADERA')
    m.box(0x2d302f,1.495,1.973,.221,.688,.066,.144,'b')
    m.lit(()=>m.wall(0xffdd96,1.496,1.931,.288,.516,.035))
  })
}
function burger(m,x,y,z,s){
  const layers=[[0xe2a252,-.326,.814,.123],[0x638c38,-.245,.866,.081],[0xb14324,-.12,.779,.085],[0x5d3522,-.038,.845,.124],[0xffb846,.026,.788,.048],[0x553222,.097,.803,.111],[0x769044,.16,.864,.067]]
  for(const [c,d,w,h] of layers)m.wall(c,x,y+s*d,z,s*w,s*h)
  m.archFill(0xe6a355,x,y+s*.197,z,s*.409,s*.186,9)
  for(let i=0;i<5;i++)m.wall(0xffdc96,x+s*(i-2)*.109,y+s*(.272+i%2*.052),z+.016,.035*s,.022*s)
  for(const d of sides)m.tri(0xffba37,[x+d*.112*s,y+.039*s,z+.013],[x+d*(d>0?.281:.343)*s,y+(d>0?-.125:.041)*s,z+.013],[x+d*(d>0?.343:.281)*s,y+(d>0?.041:-.125)*s,z+.013])
}
function meatshop(m,b){
  // Black and wine-red menu boards either side of the white aluminium
  // doors. The circular grill sign sits directly below the valance.
  const paint=0x222323
  m.at(10.319,b,0,0,()=>{
    m.box(paint,0,1.989,-.037,4.38,4.178,.236,'btd')
    door(m,0,.042,.106,1.674,2.39,0xd5d6cb,0x28262a,true,chrome)
    valance(m,0,3.935,.136,4.223,.811,0x282727,.172)
    if(!m.near)return
    m.box(0x4e2f27,0,.074,.247,2.194,.061,.397,'db')
    for(const s of sides){
      menu(m,s*1.439,1.223,.112,.957,1.682,21,0x422729,0xf3f0df,'ЦЕНОВНИК')
      m.wall(0xd5b569,s*1.439,2.253,.159,.957,.362)
      const p=s*1.433
      m.tri(0x4f2c1f,[p-.132,2.322,.17],[p,2.094,.17],[p+.13,2.322,.17])
      for(const j of sides)baguette(m,0x472921,[p+j*.103,2.281,.176],[p+j*.174,2.368,.176],.017)
      m.box(0x63312b,s*1.447,.333,.197,.961,.126,.135,'b')
      m.wall(chrome,s*.176,1.871,.213,.224,.076)
      const a=s*.441
      m.wall(0x59402d,a,.703,.167,.617,.714)
      m.wall(0x877454,a,1.058,.186,.607,.07)
      for(let k=-3;k<=3;k++){
        const u=a+k*.074
        m.wall([0xc97c33,0xa6362a,0xd38966][(k+3)%3],u,.842+.019*(k%2),.193,.058,.268)
        m.wall(0xf5d6aa,u,.864,.212,.053,.049)
      }
    }
    m.lit(()=>serif(m,white,'ЗЛАТНИ БИК',.121,3.636,.999,.209,.173,1.17))
    disc(m,0x7d2d22,0,3.059,.109,.581,19)
    disc(m,0x232224,0,3.059,.123,.543,19)
    m.lit(()=>{
      for(const [str,y,r] of [['РОШТИЉ',3.183,.128],['НА',2.991,.105],['КИЛО',2.763,.149]])sign(m,0xf3e6d6,str,0,y,.155,r,.184,0,1.046)
    })
    unit(m,-1.472,3.024,.203)
    m.at(1.912,0,.583,-pi*.5,()=>{
      m.box(iron,0,3.031,0,.739,1.34,.108)
      m.wall(0x773123,0,2.521,.063,.678,.227)
      for(let i=0;i<4;i++)sign(m,ivory,'МЕСО'[i],0,3.38-i*.228,.076,.157,.168)
    })
  })
}
function gorilla(m,b){
  const c=0x202522
  m.at(17.924,b,0,0,()=>{
    m.box(c,0,1.967,-.076,10.792,4.241,.154,'btd')
    door(m,-3.194,.034,.039,2.014,2.537,iron,0x303a3b,true,chrome)
    glassPanel(m,.99,.084,3.119,.039,4.243,0x373938,blackened,2.551,3)
    glassPanel(m,4.293,.118,3.137,.046,2.109,0x3a4340,iron,2.551,2)
    valance(m,1.717,3.783,.099,7.206,1.045,c,.248)
    if(!m.near)return
    menu(m,-.712,1.601,.134,1.589,1.793,23,0x30302d,ivory,'GORILLA',true)
    for(let i=0;i<2;i++)menu(m,4.24+i*.604,1.552,.112,.575,1.814,16,0x342e27,ivory)
    m.box(0x262927,.226,2.982,.166,4.22,.786,.141,'b')
    m.lit(()=>sign(m,white,'GORILLA',.161,2.782,.256,.391,.204,0,1.251))
    m.box(c,.249,2.528,.28,4.161,.063,.274,'b')
    m.box(c,.127,.359,.124,4.32,.572,.201,'b')
    m.lit(()=>sign(m,0xf4cf86,'BURGER BAR',.075,.314,.244,.121,.163))
    m.wall(0x695336,-1.838,1.358,.161,.557,2.249)
    burger(m,-1.841,1.813,.194,.564)
    for(let i=0;i<3;i++)m.wall(0xf4cc8a,-1.841,1.469-i*.114,.202,.379-i*.023,.026)
    m.arch(brass,1.126,1.301,.178,.616,.713,.033,.019,12,0,0,2*pi)
    disc(m,0x847043,1.127,1.321,.19,.468,12)
    burger(m,1.126,1.335,.211,1.092)
    lampRow(m,1.726,3.423,.893,5.618,5)
    m.box(iron,-3.304,3.041,.151,2.219,.557,.175,'b')
    sign(m,0xf5d58b,'PREMIUM',-3.318,2.979,.256,.152,.159)
    m.at(4.97,0,.584,-pi/2,()=>{
      m.box(iron,0,2.981,0,1.089,.834,.097)
      burger(m,0,3.044,.071,.678)
      sign(m,ivory,'GORILLA',0,2.661,.078,.079,.179)
    })
    for(const u of [-5.054,3.218,5.281])hotelLamp(m,u,3.16,.136,.181)
    // Warm pendant lights and a counter through the darker vestibule.
    for(const x of [-3.666,-2.707]){
      m.wall(0x60533e,x,2.282,.084,.026,.409)
      m.archFill(0x967048,x,2.049,.084,.141,.103,9)
      m.lit(()=>m.wall(0xffcf7d,x,2.026,.09,.174,.028))
      m.wall(0x584735,x,.719,.085,.809,.638)
      m.wall(0xe1bf7e,x,1.044,.1,.78,.037)
      for(let i=0;i<8;i++)m.wall(0x3a3228,x-.315+i*.093,.707,.099,.017,.611)
      m.wall(0x375033,x-.233,1.175,.091,.119,.094)
      m.wall(0x70523a,x-.233,1.104,.107,.123,.104)
    }
  })
}
export function frontage(m,g){
  // Recess the shops, leaving the broad polished apron and portal piers.
  m.box(0x43413e,10.162,1.539,-.967,27.583,5.537,.51,'btd')
  const rusticate=(x,w,c,face=.106)=>{
    m.box(c,x,1.735,face-.453,w,5.213,.906,'btd')
    if(!m.near)return
    for(let y=.668;y<4.217;y+=.477)m.wall(tint(c,.571),x,y,face+.013,w,.022)
    m.box(tint(c,.813),x,.185,face-.163,w,.511,.378,'btd')
  }
  rusticate(-3.778,.432,panel)
  rusticate(-1.045,.356,panel)
  rusticate(2.192,1.123,panel)
  m.dressed(()=>rusticate(5.43,.903,0x948d80,.158),3)
  m.dressed(()=>rusticate(7.934,.472,0x918c83,.133),3)
  rusticate(12.492,.146,0x636057)
  rusticate(23.668,.709,panel)
  m.box(panel,10.021,.212,-.22,28.039,.473,.403,'btd')
  m.box(panel,10.04,4.163,-.387,28.123,.556,.967,'bt')
  for(const x of [-2.388,.359]){
    const w=x>0?2.524:2.317
    m.box(panel,x,.126,-.099,w,1.163,.323,'btd')
    curtained(m,x,.731,3.974,-.059,w,true)
    if(m.near)hotelLamp(m,x-w*.5-.199,3.272,.112,.196)
  }
  restaurantDoor(m,g(3.87)+.018)
  door(m,6.787,g(6.79)+.041,-.269,1.827,3.684,iron,0x363a3d,true,chrome)
  if(m.near){
    plate(m,5.942,2.493,.191,'43')
    m.box(0x232827,6.775,3.853,-.041,1.811,.159,.479,'b')
    m.box(0x575149,7.922,1.707,.169,.219,.455,.054,'b')
    for(let j=0;j<7;j++)m.wall(chrome,7.915,1.53+j*.049,.216,.114,.014)
    lampRow(m,6.775,3.756,-.065,1.156,2)
    m.box(0x888175,6.734,g(6.775)+.057,-.048,1.908,.113,.656,'bd')
  }
  meatshop(m,g(10.32)+.031)
  gorilla(m,g(17.924)+.045)
}
