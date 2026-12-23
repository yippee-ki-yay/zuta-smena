// Three very different street sections on the approach from Nemanjina.
// The chamfered Pizzopevac corner, the projecting glass box of TC Futura
// and the narrow white bands and metal casements of no. 42.
import {pi,tau,cos,sin,tint,range} from './kit.mjs'
import {sides,frame,sash,shop,cornice,glow,pipe,number,unit,strip,placard,tiledHip,white,chalk,trim,satin,iron,slate,bronze} from './slavija-sw-kit.mjs'

const way38=[[370.05,824.55],[381.5,834.51],[385.72,838.29],[398.51,823.61],[392.12,818.18],[384.33,811.56],[380.13,812.25],[375.67,817.69]]
const way40=[[385.72,838.29],[398.02,848.92],[410.8,834.25],[398.51,823.61]]
const way42=[[398.02,848.92],[409.65,859],[422.43,844.32],[410.8,834.25]]
const oldPlaster=0xbeb59e, stucco=0xd8cfbc, lintel=0xc4bbab, stone=0x8f897e
const warm=0xba9d74, dark=0x29292a, burgundy=0x8d2b2d, silver=0x898988, cloudy=0x495c6b
const graphite=0x3c4146, led=0x91f282, mint=0x6f9f63, roof=0x64595a
function oldCasement(m,x,j){
  const sill=4.384,spring=6.605
  m.reflect(()=>m.archFill(m.shade(0x47494a,.173),x,spring,.078,.774,.92,15,2.228))
  strip(m,stone,x,sill-.09,.262,1.919,.296,.171)
  if(!m.near)return
  const c=j%3?chalk:0x9f9887
  m.arch(c,x,spring,.182,.703,.821,.076,.079,16,2.237)
  m.arch(lintel,x,spring,.246,.823,.996,.122,.227,18,2.291)
  m.arch(stucco,x,spring,.309,.964,1.141,.047,.108,18)
  for(const s of sides){
    m.box(c,x+.334*s,5.558,.133,.05,2.239,.061,'b')
    m.box(lintel,x+s*.942,6.472,.134,.284,.171,.309,'b')
    m.box(0xc6c0ae,x+s*.923,4.368,.149,.278,.171,.241,'b')
    m.box(lintel,x+s*.684,4.042,.168,.233,.397,.298,'b')
    m.box(0xa49885,x+s*.796,7.522,.118,.333,.233,.277,'b')
    m.rod(stucco,[x+.649*s,7.665,.227],[x+.821*s,7.545,.224],.093,5)
  }
  m.box(c,x,5.867,.163,.083,3.038,.076,'b')
  m.box(c,x,6.547,.169,1.491,.128,.087,'b')
  range(6,4.648,6.218,y=>m.wall(c,x,y,.137,1.461,.023))
  m.box(0xaea18d,x,7.753,.152,.236,.378,.288,'b')
  m.box(stucco,x,7.886,.211,.307,.109,.273,'b')
  m.box(0x8b8377,x,4.171,.182,2.064,.074,.426,'b')
}
function crest(m,w,n,g){
  cornice(m,stucco,w,8.344,0,.464,.386,true)
  strip(m,oldPlaster,0,8.611,.506,w+.651,.526,.179)
  strip(m,stucco,0,9.249,.309,w+.431,.436,.197)
  strip(m,0x7e7568,0,9.363,.341,w+.416,.543,.06)
  m.box(stone,0,8.887,-.343,w,.627,.272,'b')
  strip(m,stone,0,3.688,.347,w+.193,.389,.185)
  strip(m,lintel,0,3.796,.394,w+.295,.447,.079)
  range(n,-w*.5+w*.5/n,w*.5-w*.5/n,(x,j)=>{
    oldCasement(m,x,j)
    if(!m.near)return
    for(const s of sides){
      const u=x+s*w*.436/n
      m.box(stucco,u,5.909,.081,.236,4.087,.195,'b')
      m.box(lintel,u,7.981,.144,.427,.181,.334,'b')
      m.box(lintel,u,3.95,.144,.446,.196,.334,'b')
    }
  })
  if(!m.near)return
  for(const s of sides)m.box(stucco,s*(w*.5-.161),8.913,.027,.42,.529,.458)
  range(Math.round(w/.266),-w*.5+.336,w*.5-.336,(x,i)=>{
    if(i%8===2)m.box(0xc0b399,x,8.913,.017,.28,.552,.361,'bt')
    else m.lathe(stucco,x,8.688,.032,[[.081,0],[.059,.186],[.045,.319],[.078,.487]],5)
  })
  for(const s of sides){
    const x=s*(w/2-.221)
    m.box(stone,x,1.072,.083,.414,4.952,.201,'b')
    for(let i=0;i<8;i++)m.box(lintel,x,3.226-i*.552,.126,.434,.494,.174,'b')
  }
  pipe(m,w/2-.43,g(w/2-.43)+.236,8.434,.236)
}
function oldCorner(m){
  const face=frame(m,'futura',way38,8.464,oldPlaster,0x776559)
  face(3,(w,g)=>{
    crest(m,w,5,g)
    shop(m,-5.597,4.213,g(-5.597)+.126,2.673,19,{z:.201,n:3,c:bronze,door:2})
    placard(m,-5.597,2.681,.347,4.367,.63,0x262d29,'GREENET',0xd0e6b4,.281,.989)
    shop(m,-1.601,2.638,g(-1.601)+.068,2.995,38,{z:.243,n:2,c:iron,door:0})
    shop(m,3.979,6.909,g(3.979)+.109,2.483,51,{z:.213,c:iron,n:5,door:3})
    placard(m,3.979,2.537,.509,6.989,.713,burgundy,'PIZZOPEVAC',white,.386,1.109)
    if(!m.near)return
    number(m,-3.168,2.422,.226,'38')
    strip(m,bronze,2.823,.503,.725,3.391,.579,.153)
    m.box(0x58433e,2.832,-.121,.289,3.312,1.174,.246,'b')
    for(const j of [-3,0,3])unit(m,j*1.926,3.684,.49)
    m.at(6.827,0,1.191,-pi/2,()=>{
      m.box(iron,0,3.269,0,1.733,.111,.065)
      m.rod(burgundy,[.312,2.952,-.084],[.312,2.952,.084],.601,20,.602,true)
      for(const a of [0,pi])m.at(.312,2.952,0,a,()=>glow(m,white,'PIZZA',0,-.083,.111,.172,.154,1.067))
    })
  },5)
  face(5,(w,g)=>{
    crest(m,w,1,g)
    shop(m,0,w-1.126,g()+.103,2.617,51,{z:.21,n:2,c:dark,door:1})
    m.box(0x923129,0,2.967,.321,w-.594,.603,.572,'b')
    if(m.near)glow(m,white,'PIZZA',0,2.823,.638,.272,.151,1.119)
  })
  face(6,(w,g)=>{
    crest(m,w,4,g)
    shop(m,-4.767,5.762,g(-4.767)+.129,2.711,51,{n:4,z:.199,c:bronze,door:0})
    placard(m,-4.767,2.716,.493,5.791,.543,0xa33736,'PIZZOPEVAC',white,.268,1.017)
    shop(m,1.477,5.475,g(1.477)+.097,2.978,45,{n:4,z:.206,c:bronze,door:1})
    shop(m,6.387,2.216,g(6.387)+.129,3.136,38,{n:2,z:.241,c:dark,door:0})
    if(m.near){
      for(const x of [-.631,3.491,6.796])unit(m,x,3.383,.363)
      strip(m,slate,1.477,3.142,.708,5.856,.748,.161)
    }
  },0)
  face(0,(w,g)=>{
    range(5,-w/2+1.997,w/2-1.992,(x,i)=>sash(m,x,5.784,.011,1.443,2.184,{c:i===3?bronze:chalk}))
    pipe(m,w/2-.731,g(w/2)+.212,8.527)
  },2)
  m.at(-17.791,0,-12.082,.706,()=>{
    tiledHip(m,0,8.416,0,17.291,16.671,1.933,6.911,5.422,0x8d5944)
    for(const x of [-3.726,6.412]){
      m.box(0x866f5e,x,9.609,1.331,.877,1.742,.827)
      m.box(0x574e48,x,10.481,1.331,.971,.121,.987)
    }
  })
}
function curtain(m,x,y,z,w,h,n,k,c=cloudy){
  m.box(graphite,x,y,z-.094,w,h,.189,'b')
  for(let i=0;i<n;i++){
    for(let j=0;j<k;j++){
      const u=x+w*((i+.5)/n-.5),v=y+h*((j+.5)/k-.5)
      m.reflect(()=>m.wall(m.shade(c,.097),u,v,z+.029,w/n-.056,h/k-.081))
    }
  }
  if(!m.near)return
  range(n+1,x-w/2,x+w/2,u=>m.box(0x575e62,u,y,z+.085,.059,h,.115,'b'))
  range(k+1,y-h/2,y+h/2,v=>m.box(0x535d63,x,v,z+.092,w,.092,.133,'b'))
}
function mall(m){
  const face=frame(m,'futura',way40,20.986,0x7c8181,0x666669)
  face(2,(w,g)=>{
    curtain(m,-.02,11.934,.212,w-.392,17.657,9,5)
    for(const x of [-w/2+.419,-3.189,w/2-.41]){
      m.box(0xa1a3a2,x,12.233,.291,.726,17.081,.826,'b')
      if(m.near)for(let k=0;k<9;k++)m.wall(0x616b71,x,3.156+k*2.047,.717,.715,.025)
    }
    for(let i=0;i<3;i++)m.box(0x929b9d,-5.442,8.012+i*4.194,.327,4.291,.641,.437,'b')
    // Second through fifth floors cantilever above the entrance and lettering.
    m.box(0x858c91,2.332,14.413,.719,10.214,12.269,1.437,'b')
    curtain(m,2.335,14.633,1.469,9.557,11.201,5,8,0x3f515e)
    for(let i=0;i<3;i++){
      const y=11.824+2.818*i
      m.box(0x777f83,2.335,y,1.557,9.636,.203,.321,'b')
      if(m.near)strip(m,graphite,2.335,y-.086,1.816,9.716,.347,.103)
    }
    m.box(0x848c8e,2.335,8.247,.847,10.122,.622,1.542,'b')
    m.box(0xa7acad,0,20.939,.652,w+.114,.713,1.421,'b')
    m.box(0x6c7477,0,21.348,.567,w+.231,.096,1.478,'b')
    m.box(0x25333d,0,1.133,.071,w,5.002,.176,'b')
    shop(m,-6.11,3.327,g(-6.11)+.084,2.932,33,{n:3,door:0,c:0x6d7275,z:.268})
    placard(m,-6.11,2.914,.572,3.434,.632,0xd5d8d3,'VIP',0xb63232,.343,1.133)
    shop(m,-2.74,2.683,g(-2.74)+.084,2.786,34,{n:2,c:silver,z:.292,door:0})
    placard(m,-2.74,2.803,.562,2.731,.718,0x183050,'YETTEL',0xb4ec69,.215,1.036)
    shop(m,1.644,5.453,g(1.644)+.083,3.209,38,{n:4,door:1,c:silver,z:.281})
    shop(m,6.23,2.984,g(6.23)+.082,2.927,48,{n:2,door:1,c:bronze,z:.289})
    placard(m,6.23,2.901,.572,3.149,.608,0x4a3933,'DUCA I KACA',0xf3d38d,.208,.994)
    strip(m,silver,0,3.563,1.299,w-.217,1.361,.236)
    strip(m,graphite,0,3.692,1.296,w-.217,1.362,.106)
    glow(m,chalk,'FUTURA',1.441,3.854,1.114,1.073,.139,.938,.038)
    if(!m.near)return
    m.box(0xb1afaa,1.441,3.543,1.293,6.762,.277,.121,'b')
    glow(m,iron,'TRZNI CENTAR',1.441,3.451,1.391,.172,.173,1.732)
    number(m,-1.196,2.417,.363,'40')
    for(let j=0;j<6;j++){
      const x=-.967+j*.965
      m.box(0x465159,x,4.11,.763,.083,1.319,.085)
      m.rod(silver,[x,4.199,.421],[x,4.191,1.071],.046,5)
    }
    for(const x of [-7.906,-4.328,-1.281,4.544,7.876]){
      m.box(0xb1afad,x,1.373,.416,.182,4.116,.367,'b')
      m.box(0x696a67,x,.183,.357,.319,1.676,.436,'b')
    }
    for(let i=0;i<6;i++)m.lit(()=>m.box(0xfff5b1,-6.437+i*2.57,3.389,.835,.472,.088,.184))
    // Small tenant boards in the glazing, like the 2020 images.
    placard(m,3.71,9.223,1.769,4.361,.777,0xc4c4be,'SERVIS',0x304874,.396,1.214)
    placard(m,-.535,9.222,1.773,3.942,.763,0x233848,'OPTIKA DENIC',white,.222,1.071)
    placard(m,.118,10.238,1.773,3.294,.591,0x752a35,'CAFFE',chalk,.269,1.143)
    placard(m,4.519,10.243,1.773,5.048,.591,0x9a9b97,'BEODIS',0x32485b,.311,1.179)
    m.box(0x233442,6.082,5.973,.411,3.362,3.892,.293,'b')
    glow(m,0xfde4c7,'SPORT',6.082,7.132,.596,.314,.144,1.14)
    range(4,4.922,7.212,x=>m.wall(0x889495,x,5.833,.566,.386,1.493))
    for(let j=0;j<7;j++){
      const x=-7.26+j*2.408
      m.box(0x5b6360,x,22.751,-.168,.103,3.018,.167)
      m.rod(0x535d61,[x,23.693,-.114],[x,21.148,-2.636],.075,5)
    }
    for(const y of [21.593,23.947])m.box(0x5b6360,0,y,-.173,w-.983,.117,.148)
  })
  face(3,(w,g)=>{
    m.box(0x929ba0,0,15.089,.103,w,11.332,.251,'b')
    m.box(0x303b44,0,15.017,.221,w-.911,10.378,.128,'b')
    if(m.near){
      for(let j=0;j<34;j++)m.box(silver,0,10.018+.303*j,.311,w-.961,.123,.119,'b')
      pipe(m,w/2-.367,g(w/2)+.442,20.926,.317)
    }
  })
  face(1,w=>{
    m.box(0x858889,0,16.474,.095,w,8.207,.211,'b')
    range(4,-6.369,6.363,x=>curtain(m,x,16.496,.237,3.288,6.639,2,4,0x455563))
  })
  face(0,w=>{
    curtain(m,0,12.964,.171,w-.798,14.967,8,5)
    strip(m,iron,0,20.796,.219,w+.079,.263,.249)
  })
  m.box(zinc,0,21.666,.813,7.864,1.471,5.471)
  m.box(0x797878,0,22.468,.813,8.183,.217,5.737)
  if(m.near)for(const u of [-2.671,1.321,2.718]){
    m.box(0x9ca29e,u,22.953,.788,1.118,.863,1.695)
    m.drum(0x343c3b,u,23.477,.799,.463,.221,10)
  }
}
const zinc=0x595d62
function cross(m,x,y,z,a){
  m.at(x,y,z,a,()=>{
    m.box(0x1d483f,0,0,0,1.22,.421,.154)
    m.box(0x1d483f,0,0,0,.448,1.216,.157)
    if(!m.near)return
    for(const r of [0,pi])m.at(0,0,0,r,()=>{
      m.lit(()=>m.wall(led,0,0,.097,1.081,.297))
      m.lit(()=>m.wall(led,0,0,.111,.346,1.088))
    })
  })
}
function benu(m){
  const face=frame(m,'futura',way42,13.149,0xbdbab0,0x7f7970)
  face(2,(w,g)=>{
    for(let i=0;i<2;i++){
      const y=5.781+4.427*i
      m.box(0x847e74,0,y,.039,w-.963,2.884,.094,'b')
      range(5,-5.517,5.517,(x,j)=>{
        const c=(j===1&&i===0||j===4&&i===1)?0xd0cfbf:0x696963
        sash(m,x,y,.086,2.187,2.473,{n:3,c,glass:0x404751,full:j%2===1,sill:stone})
        if(m.near){
          for(const s of sides)m.box(0xb8b6aa,x+s*1.234,y,.106,.252,2.908,.217,'b')
          if(i===0||j===0||j===3)unit(m,x-.66,y-1.091,.398)
        }
      })
      for(const s of sides){
        strip(m,stone,0,y+s*1.409,.216,w,.327,.084)
        strip(m,0xc0bfb3,0,y+s*1.521,.326,w+.164,.371,.161)
      }
    }
    cornice(m,0xc7c2b8,w,12.835,0,.592,.336)
    strip(m,0x9b968b,0,3.612,.414,w+.217,.471,.184)
    m.box(0x9c9281,0,.743,.051,w,5.25,.157,'b')
    shop(m,-4.359,5.836,g(-4.359)+.091,2.471,37,{door:2,c:satin,z:.237,n:4})
    m.box(0xdfebde,-4.359,2.893,.328,5.924,.816,.466,'b')
    if(m.near){
      glow(m,0x167484,'BENU',-4.426,2.731,.591,.356,.162,1.247)
      glow(m,0x22866c,'APOTEKA',-2.446,2.809,.593,.157,.144,1.041)
      m.lit(()=>m.arch(0x289686,-5.993,2.901,.603,.278,.269,.059,.048,16,0,.421,tau-.533))
      m.lit(()=>m.wall(0x289687,-5.991,2.911,.644,.291,.081))
    }
    cross(m,-6.717,3.371,1.183,-pi/2)
    m.box(0x454b4a,-6.721,3.375,.553,.09,.079,1.09)
    shop(m,.186,2.114,g(.186)+.076,3.077,38,{door:1,c:bronze,n:2,z:.223})
    number(m,1.477,2.427,.169,'42')
    shop(m,4.432,5.422,g(4.432)+.089,2.571,39,{door:0,n:4,c:iron,z:.252})
    placard(m,4.432,2.615,.497,5.582,.614,0x242527,'BLACK SHEEP',white,.272,1.161)
    if(!m.near)return
    for(const x of [-7.526,-1.254,1.479,7.409]){
      m.box(0x999384,x,1.026,.106,.287,4.752,.217,'b')
      m.box(stone,x,2.984,.172,.331,.292,.221,'b')
    }
    for(const x of [-5.361,4.611,6.262])unit(m,x,3.889,.449)
    pipe(m,7.297,g(7.297)+.231,13.129,.28)
    m.at(6.512,0,.814,-pi*.5,()=>{
      m.box(dark,0,3.09,0,1.327,.713,.112)
      for(const a of [0,pi])m.at(0,0,0,a,()=>glow(m,white,'SHEEP',0,2.984,.089,.181,.132,1.129))
    })
  })
  for(const edge of [0,1])face(edge,(w,g)=>{
    strip(m,0x99958a,0,13.069,.174,w+.176,.251,.234)
    for(const y of [3.631,8.463,12.112])strip(m,0xb2a99d,0,y,.22,w+.033,.244,.143)
    for(const x of [-w*.391,w*.391])pipe(m,x,g(x)+.357,13.119)
    if(edge===0)range(5,-5.613,5.613,(x,j)=>{
      for(let i=0;i<3;i++)sash(m,x,2.346+i*3.918,.022,1.619,1.821,{c:j%2?0xafa995:0xdfd9c8})
    })
  })
}
export default function futura(m){
  oldCorner(m)
  mall(m)
  benu(m)
}

