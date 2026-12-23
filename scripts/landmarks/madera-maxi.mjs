// The post-war corner at No.50, its retail arcade under the projecting
// slab, and the varied eastward frontage at 52, 54, 54a and 56.
import {pi,range,tint} from './kit.mjs'
import {maxi,street,edge,apartment,ac,conduit,chrome,ivory,white,iron,brass,
  sides,sign,disc,serif,baguette} from './madera-kit.mjs'
import {entry,shop} from './madera-retail.mjs'
import {balcony,shell,panel,shutter,renderCrack} from './madera-row.mjs'

const n50=[[-4.59,51.56],[8.44,51.85],[34.79,52.45],[35,38.99],[-4.25,38.25]]
const n52=[[34.65,61.38],[53.07,61.61],[53.2,38.98],[35,38.99],[34.79,52.45]]
const n54=[[53.05,66.11],[73.35,66.12],[73.07,52.56],[72.92,39.03],[67.46,39.02],[59.33,38.99],[53.2,38.98],[53.07,61.61]]
const n56=[[73.07,52.56],[78.85,52.53],[95.56,52.46],[95.53,38.92],[72.92,39.03]]
const tan=0xb6aa95,edge50=0x807968,sill=0x605850,frame=0xd3d0c4,iv=0xe8ddca
const black=0x242628,red=0xdc2825

function maxigo(m,w,y,z){
  const K=Math.min(w-.551,3.91)
  const h=.797
  m.box(red,0,y,z,K,h,.097,'b')
  m.wall(white,K*.334,y,z+.065,K*.307,h*.914)
  m.wall(white,-K*.405,y,z+.065,.577,.557)
  // Black heraldic lion on the denser high-street MAXI GO lockup.
  const x=-K*.405
  disc(m,0x252622,x-.084,y+.102,z+.085,.113,8)
  m.wall(0x252622,x+.022,y+.011,z+.087,.314,.125)
  for(const d of sides)baguette(m,0x252622,[x+d*.092,y+.012,z+.091],[x+d*.144,y-.172,z+.091],.034)
  baguette(m,0x252622,[x+.125,y,z+.084],[x+.196,y+.174,z+.084],.025)
  m.lit(()=>sign(m,white,'MAXI',-.334,y-.217,z+.083,.433,.238,.038,1.112))
  sign(m,red,'GO',K*.328,y-.219,z+.083,.44,.235,.094,1.078)
  m.lit(()=>m.wall(0xff4331,0,y-.482,z+.065,w-.046,.049))
}
function corner(m,g){
  const body=shell(m,g,n50,[3,4],[[0,2,10]],6,tan,{kind:9,attic:true,eaves:edge50,pipe:false},4.251,3.018,(w,grade,y,t,h)=>{
    // Projecting 1950s canopy and recessed vertical loggias. The two
    // groups of four windows wrap the near corner into Svetozara.
    m.box(edge50,0,y-.213,.616,w+.289,.227,1.352,'bt')
    m.box(0xdfcec0,0,y-.252,.651,w+.268,.085,1.408,'bt')
    for(let i=0;i<3;i++){
      const x=14.844-i*13.037
      for(let j=0;j<6;j++){
        const a=y+j*h
        const sw=j===5?.974:1
        for(let k=0;k<2;k++){
          const p=x+(k? -5.492:2.322)
          apartment(m,p,a+1.499,.008,2.798*sw,1.529,3,m.random()>.256?frame:0x7e6a55,.161,false,m.random()<.223)
          if(!j||j===3&&i===1)ac(m,p-.142,a+.616,.133,.706)
          if(m.near)m.box(sill,p,a+.701,.077,2.94,.085,.2,'bd')
        }
        const u=x-1.639
        m.wall(0x483e33,u,a+1.404,.077,3.399,2.738)
        m.box(tint(tan,.816),u,a+.382,.217,3.401,.792,.461,'bd')
        m.box(sill,u,a+.788,.376,3.421,.061,.215,'bd')
        if((i*5+j)%4===1||j===3&&i===0)shutter(m,u,a+1.774,.197,3.024,1.815,tan,.78)
        else if(j%3===1){
          apartment(m,u,a+1.714,.389,3.166,1.876,4,chrome)
          if(m.near)m.box(0x7f7c6f,u,a+.482,.368,3.287,.618,.263,'btd')
        }else{
          m.box(tan,u,a+1.743,.193,.217,1.952,.44,'btd')
          apartment(m,u+.671,a+1.731,.091,.827,1.571,1,chrome,0,true)
          if(m.near)m.wall(0x715f49,u-.611,a+.955,.172,.652,.274)
        }
        if(m.near&&i!==2)m.box(sill,x-3.76,a+.698,.096,4.68,.094,.231,'bd')
      }
      for(const d of sides)m.box(tint(tan,.949),x-1.639+d*1.775,(t+y)*.5,.12,.192,t-y,.387,'btd')
      if(m.near&&i===0)conduit(m,9.872,y+.196,t-.733,.122)
    }
    // Expansion joint, granular pale ceramic panels and the weathered
    // lower edge of the rendered wall above the shop cornice.
    if(m.near){
      for(let i=0;i<44;i++){
        const x=(m.random()-.5)*w*.993,k=.118+m.random()*.586
        m.tri(tint(tan,.789),[x-k,y,.071],[x+k,y,.071],[x,y+.076+m.random()*.263,.071])
      }
      for(let j=0;j<17;j++)m.wall(tint(tan,.849),17.108,y+.261+j*1.034,.041,4.485,.018)
    }
    shop(m,grade,7.124,19.453,'','market',{signFace:maxigo,height:1.011,portal:1,frame:black,board:0x211f20})
    entry(m,grade,5.731,1.799,'50',0x514b44)
    shop(m,grade,-1.377,4.206,'','dress',{board:0x594336,frame:0x534031,portal:-1})
    shop(m,grade,-13.413,-1.535,'OPTIPLAZA','optical',{
      board:0x423e37,frame:0x453c32,portal:-1,
      signFace:(m,w,v,z)=>{
        m.lit(()=>sign(m,white,'OPTIPLAZA',w*.279,v-.201,z,.391,.167,0,1.162))
        for(let j=0;j<37;j++)m.wall(0xbea681,-w*.467+j*.151,v,z,.064,.52)
      }
    })
    shop(m,grade,-19.476,-13.511,'','dress',{board:0xe1d9c8,frame:chrome,portal:1})
    if(m.near){
      m.at(18.373,grade(18.373)+3.393,1.058,-pi*.5,()=>{
        m.box(black,0,0,0,1.219,1.409,.143)
        m.lit(()=>sign(m,white,'MAXI',0,.235,.099,.204,.189,.034))
        m.wall(red,0,-.251,.096,1.158,.671)
        m.lit(()=>sign(m,white,'GO',0,-.456,.119,.414,.23,.069))
      })
    }
  })
  edge(m,n50[4],n50[0],g,(w,grade)=>{
    const {base:y,top:t}=body
    m.box(edge50,0,y-.206,.252,w+1.898,.244,.786,'bt')
    m.box(0xefe1cb,0,y-.262,.279,w+1.929,.076,.817,'bt')
    for(let j=0;j<6;j++){
      const a=y+j*3.018
      apartment(m,-4.055,a+1.491,.006,1.874,1.561,3,ivory,.222,false,j===3)
      apartment(m,.175,a+1.594,.014,2.154,1.504,2,frame,.213,false,j===2)
      apartment(m,4.077,a+1.576,.031,2.213,1.557,3,frame,.246)
      if(j===1||j===2)ac(m,-3.554,a+.317,.101,.813)
      if(j%2===1)ac(m,2.605,a+.658,.11)
      if(j<2)m.box(tint(tan,.842),.219,a+.566,.279,3.157,.989,.669,'d')
    }
    renderCrack(m,[[-6.339,y+12.678],[-6.033,y+11.982],[-6.096,y+11.169],[-5.673,y+9.988],[-5.815,y+9.431],[-5.31,y+8.516],[-5.434,y+7.496],[-5.417,y+4.528],[-5.692,y+3.371],[-5.071,y+1.217],[-4.277,y+.608],[-3.713,y+.222]],.127)
    m.box(sill,0,t+.067,.081,w+.176,.171,.194,'b')
    conduit(m,-2.213,.011,t,.133)
    shop(m,grade,-6.574,1.428,'','market',{signFace:maxigo,portal:0,height:1.021,frame:black,board:0x262325})
    for(const x of [3.174,5.359])apartment(m,x,grade(x)+1.792,.027,1.383,1.436,3,0x8a7f71)
  })
}


function handbags(m,w,j){
  m.wall(0x644832,0,1.524,.099,w,2.917)
  if(!m.near)return
  const n=Math.max(2,Math.floor(w/.579))
  for(const y of [.419,1.051,1.669]){
    m.box(0x76523b,0,y,.242,w,.066,.445,'b')
    m.lit(()=>m.wall(0xf8ce82,0,y+.053,.418,w-.073,.033))
    range(n,-w*.5+w*.5/n,w*.5-w*.5/n,(x,k)=>{
      const c=[0x442921,0xac5e2f,0x442929,0xc1874a,0x663827][(j+k+Math.round(y*12))%5]
      m.arch(c,x,y+.342,.232,.119,.103,.025,.041,7)
      m.box(c,x,y+.213,.241,.402,.267,.183,'bd')
      m.wall(tint(c,.774),x,y+.267,.352,.363,.111)
      m.wall(brass,x,y+.224,.371,.075,.042)
      m.wall(ivory,x+.164,y+.117,.353,.049,.06)
    })
  }
  for(const d of sides)m.box(0x553425,d*(w*.5-.044),1.452,.296,.084,2.861,.384,'btd')
}
function leather(m,g){
  const col=0xbdb7a9
  shell(m,g,n52,[2,3],[[0,1],[1,2],[4,0]],5,col,{attic:true,kind:9},4.399,3.181,(w,grade,y,t,h)=>{
    for(let i=0;i<4;i++){
      const x=(i-1.5)*4.495
      for(let j=0;j<5;j++){
        const b=y+j*h,k=m.random()>.5?0x8b7867:ivory
        apartment(m,x,b+1.621,.014,2.439,1.827,4,k,.291,false,j===1&&i%2===0)
        if((i+j)%4===1)ac(m,x+.588,b+.412,.039,.838)
      }
      panel(m,x+1.978,(y+t)*.5,.059,.117,t-y,tint(col,1.036),0)
    }
    m.box(0x77604d,0,y-.071,.289,w,.158,.677,'bt')
    shop(m,grade,-8.912,-.867,'THE MANUAL CO.','dress',{
      board:0x734529,frame:0x5e3721,portal:-1,size:.277,bold:.116,display:handbags,
      signFace:(m,w,v,z)=>{
        serif(m,0xe7ce92,'THE MANUAL CO',0,v-.127,z,.293,.096,1.18)
        for(const s of sides)m.wall(0xaa7854,0,v+s*.316,z,w-.324,.041)
      }
    })
    entry(m,grade,.525,1.644,'52')
    shop(m,grade,1.992,8.892,'KING TUT','diner',{board:0x26282c,frame:iron,ink:0xf4c26c,bold:.166,pitch:1.215})
    if(m.near){
      m.box(0x4f2c1b,-4.873,grade(-4.873)+3.795,.524,8.11,.113,.284,'b')
      for(const d of sides){
        const u=5.352+d*2.401,v=grade(5.352)+3.288
        m.tri(0xf4c26c,[u-.324,v-.225,.617],[u+.324,v-.225,.617],[u,v+.265,.617])
        m.tri(0x483522,[u-.083,v-.225,.629],[u+.252,v-.225,.629],[u,v+.197,.629])
      }
    }
  })
}
function artDeco(m,g){
  const c=0xcfbfa7,cap=0xb5a387,shade=0x8d806e
  shell(m,g,n54,[3,6],[[0,1],[1,2],[7,0]],5,c,{kind:2,attic:true,eaves:cap},4.216,3.757,(w,grade,y,t,h)=>{
    for(const d of sides){
      const x=d*7.374
      panel(m,x,(y+t)*.5,.377,4.809,t-y,c,5)
      for(let j=0;j<5;j++){
        const a=y+j*h
        apartment(m,x,a+1.878,.561,2.738,1.899,3,ivory,.256,false,j%3===2)
        m.box(cap,x,a+.359,.654,4.559,.644,.199,'bd')
        m.box(shade,x,a+.793,.713,4.687,.104,.267,'bd')
        if(j===1||j===3)ac(m,x+d*1.336,a+1.467,.553,.717)
      }
    }
    for(let i=0;i<3;i++){
      const x=(i-1)*3.069
      for(let j=0;j<5;j++){
        const a=y+j*h
        if(j===0||j===3){
          m.reflect(()=>m.archFill(0x424344,x,a+2.629,.071,.753,.744,12,2.259))
          m.arch(cap,x,a+2.629,.297,.753,.744,.167,.287,12,2.265)
          if(m.near){
            m.box(frame,x,a+2.606,.137,1.529,.105,.129,'b')
            m.box(frame,x,a+1.519,.146,.074,2.335,.143,'btd')
            m.box(iv,x,a+3.445,.272,.274,.208,.369,'b')
          }
        }else apartment(m,x,a+1.693,.021,1.656,2.485,2,ivory,.244)
      }
      panel(m,x+1.428,(t+y)*.5,.162,.213,t-y,c,0)
    }
    for(let j=0;j<4;j++){
      const a=y+h*j
      m.box(cap,0,a+.02,.546,9.695,.235,1.133,'b')
      for(const x of [-3.117,0,3.117]){
        m.box(tint(c,.926),x,a+.096,.642,2.621,.271,1.344,'b')
        m.box(iv,x,a+1.034,1.217,2.646,.149,.19,'d')
        if(m.near){
          for(const d of sides)m.box(cap,x+d*1.238,a+.551,1.232,.193,.989,.269,'td')
          range(9,x-1.031,x+1.031,p=>{
            m.wall(iv,p,a+.579,1.236,.081,.821)
            m.wall(tint(iv,.915),p,a+.682,1.256,.141,.225)
            m.wall(iv,p,a+.367,1.259,.134,.041)
          })
        }else m.wall(c,x,a+.59,1.266,2.615,.728)
      }
    }
    m.box(shade,0,t-.337,.378,w+.223,.191,.966,'b')
    m.box(c,0,t-.091,.491,w+.497,.264,1.188,'bt')
    shop(m,grade,-9.717,-4.983,'','dress',{frame:0x574a3f,portal:1})
    shop(m,grade,-4.774,1.868,'ZLATARA FIERA','jewel',{portal:1,board:0x33281e,ink:0xf4ddb1,frame:0x775940,size:.298,pitch:1.094})
    entry(m,grade,3.153,1.627,'54')
    shop(m,grade,4.462,9.759,'MISTER LI','diner',{portal:-1,board:0xbf472b,frame:0x5c362b,ink:white,
      signFace:(m,w,v,z)=>m.lit(()=>{
        sign(m,ivory,'MISTER LI',0,v-.032,z,.311,.196,0,1.144)
        sign(m,white,'KINESKA HRANA',0,v-.296,z,.117,.165)
      })
    })
    if(m.near){
      m.at(1.372,grade(1.39)+3.273,.974,-pi/2,()=>{
        m.box(black,0,0,0,1.147,.396,.116)
        m.lit(()=>sign(m,white,'ZLATARA',0,-.062,.084,.118,.156))
      })
    }
  })
}
function salon(m,w){
  m.wall(0x624538,0,1.451,.099,w,2.839)
  if(!m.near)return
  const n=Math.max(1,Math.floor(w/1.12))
  range(n,-w*.5+w*.5/n,w*.5-w*.5/n,x=>{
    m.box(0x9f7f62,x,1.524,.181,.696,1.412,.188,'b')
    m.reflect(()=>m.wall(0x746d68,x,1.522,.284,.635,1.327))
    for(const d of sides)m.lit(()=>m.wall(0xffdc97,x+d*.289,1.51,.303,.041,1.259))
    m.box(chrome,x,.386,.273,.098,.529,.088,'bd')
    m.box(black,x,.649,.312,.51,.392,.283,'bd')
    for(const d of sides)m.box(chrome,x+d*.213,.625,.357,.058,.124,.174,'b')
  })
}
function boutiques(m,g){
  const c=0xaa9986
  shell(m,g,n56,[3,4],[[0,2],[2,3]],7,c,{attic:true,kind:9},4.136,3.079,(w,grade,y,t,h)=>{
    for(let j=0;j<7;j++){
      const a=y+j*h
      for(let i=0;i<5;i++){
        const x=(i-2)*4.378
        if(j===0||j%4===1)ac(m,x+1.624,a+1.337,.061,.749)
        apartment(m,x,a+1.594,.031,2.041,1.587,2,m.random()>.41?chrome:ivory,.192,false,(i+j)%4===1)
      }
      if(j===0)m.box(0xd0c7bb,0,a+.041,.229,w,.358,.618,'b')
      if(j===4||j===6)for(const d of sides)balcony(m,d*4.383,a,3.117,0x7c7164,0x46413b,true)
    }
    for(let k=0;k<6;k++)ac(m,-9.511+k*3.607,y+.157,.271,.794)
    shop(m,grade,-11.147,-5.195,'BONATTI','dress',{frame:0x514a42,board:0xefe9de,ink:0x343132,letter:false,portal:1,size:.329,bold:.121})
    shop(m,grade,-5.042,-1.479,'','dress',{board:0x8f7864,portal:-1})
    entry(m,grade,-.016,1.851,'56')
    shop(m,grade,1.493,6.246,'SELECTIVE','',{board:0x524337,frame:iron,display:salon,ink:white,portal:1,size:.324,bold:.162})
    shop(m,grade,6.372,11.125,'EXTREME INTIMO','dress',{frame:black,board:0x231e1e,portal:-1,size:.246,bold:.134,pitch:1.033})
  })
}
export default function east(m){
  street(m,maxi,g=>{
    corner(m,g)
    leather(m,g)
    artDeco(m,g)
    boutiques(m,g)
  })
}
