// The blind end of the Beogradska block makes the most conspicuous billboard
// from the ring. Its two separate banners clear a staggered, recessed lightwell.
import {pi,sin,cos,mix,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {sash,rear,cooler,plant,doorway,letters,balcony} from './terazije-east-detail.mjs'
import {plate,unit,valance,roofBox} from './bulevar-detail.mjs'
import {doors} from './novi-kit.mjs'
import {facade,maikhanaAnchor,white,glazing,band,disc,baguette,faces,lettering,topGear,lintel} from './slavija-east-kit.mjs'

const half=pi*.5
const nr4=[[545.41,766.06],[559.24,778.51],[572.95,763.37],[570.23,760.92],[559.13,750.93]]
const nr6=[[559.13,750.93],[570.23,760.92],[578.33,751.98],[567.23,741.98]]
const nr8=[[567.23,741.98],[578.33,751.98],[586.49,742.97],[575.39,732.98]]
const bone=0xc9c1b1,cornice=0x9f9687,ash=0x736e64
const iron=0x464748,cream=0xdbdbc9,brown=0x5a4431,caramel=0xaa7248
const yellow=0xf4bf39

function ribbon(m,c,x,y,z,r,n=14){
  for(let k=0;k<n;k++){
    const a=pi*2*k/n,b=pi*2*(k+1)/n
    baguette(m,c,[x+r*cos(a),y+r*sin(a),z],[x+r*cos(b),y+r*sin(b),z],r*.056)
  }
}
function bottle(m){
  // A new mineral water composition in the paired advertising format.
  const silhouette=[[.6,1.591],[.826,1.923],[1.83,1.899],[2.15,1.711],[2.481,1.812],[3.811,1.812],[4.118,1.722],[8.016,1.722],[8.331,1.867],[10.372,1.817],[11.018,1.512],[11.421,.928],[11.862,.562],[12.545,.532]]
  const bevel=[-1,-.954,-.767,-.593,-.386,.243,.527,.688,.884,.959,1]
  const c=[0x244e86,0x89c2da,0x61a7c2,0xd3eff4,0x7fc9e7,0x5faecd,0x417eaa,0x295175,0x5792be,0xb5e8f4]
  const pt=(i,x)=>[x*silhouette[i][1]+(silhouette[i][0]-6.6)*.118,1.04+silhouette[i][0],.093]
  for(let i=0;i<silhouette.length-1;i++)for(let j=0;j<c.length;j++){
    const x=bevel[j],u=bevel[j+1]
    m.face(tint(c[j],i===2||i===4||i===8?1.161:1),pt(i,x),pt(i,u),pt(i+1,u),pt(i+1,x))
  }
  m.wall(0xaf2736,.741,13.961,.126,1.167,.843)
  m.wall(0xe8a1a4,.469,14.007,.136,.091,.782)
  // The lettering and embossed bands are individually drawn.
  m.face(white,[-1.92,5.082,.151],[1.396,5.192,.151],[1.945,9.128,.151],[-1.362,9.207,.151])
  m.face(0xc32936,[-1.676,6.02,.175],[1.388,6.095,.175],[1.687,8.194,.175],[-1.426,8.226,.175])
  disc(m,0xba2d3b,.137,7.424,.193,1.163,16)
  sign(m,white,'КЊАЗ',.108,7.235,.217,.555,.159,.058)
  sign(m,white,'МИЛОШ',-.024,6.416,.217,.477,.182,.069)
  if(!m.near)return
  m.wall(0xcdad5e,.212,8.886,.23,2.253,.059)
  sign(m,0x244f7b,'1811',-.182,5.451,.227,.246,.147)
  for(let j=0;j<12;j++){
    const y=9.597+.154*j
    m.wall(0x92cee2,.219+.018*j,y,.175,3.243,.047)
  }
  for(let j=0;j<5;j++)m.wall(0x9ecfe2,-.629,.214*j+2.609,.177,3.482,.06)
}
function banner(m,right){
  const w=7.941,h=15.11
  const top=0x267fa5,mid=right?0x155683:0x205482
  m.box(0x494e53,0,h/2,-.077,w+.14,h+.101,.171,'b')
  for(let i=0;i<18;i++){
    const t=i/17,a=Math.abs(t-.452)*1.78
    m.wall(mix(mid,top,a),0,(i+.5)*h/18,.019,w,h/18+.003)
  }
  for(let s of faces){
    m.box(0xb4aea0,s*w*.5,h/2,.026,.08,h,.084,'b')
    m.box(0x9e9f9c,0,h*.5*(1+s),.092,w,.113,.09,'b')
  }
  if(m.near)for(let i=0;i<52;i++){
    const x=(m.random()-.5)*7.071,y=m.random()*14.019+.44
    if(x> -2.2&&x<2.467&&y>1.22&&y<13.553)continue
    const radius=.049+m.random()*.214
    disc(m,i%2===0?0x478fae:0x386b94,x,y,.057,radius,8)
    disc(m,0x8db7cb,x-radius*.193,y+radius*.561,.069,radius*.21,6)
  }
  if(right){
    disc(m,0xce3140,0,11.317,.091,2.186,31)
    ribbon(m,0xefbf86,0,11.317,.114,1.962,31)
    sign(m,white,'КЊАЗ',0,11.437,.137,.742,.144,.067)
    sign(m,white,'МИЛОШ',-.017,10.478,.138,.57,.138,.06)
    m.lit(()=>{
      sign(m,0xe8f4fa,'ИЗВОР',0,6.93,.102,1.036,.12,-.045)
      sign(m,0xe8f4fa,'СНАГЕ',0,5.373,.104,1.036,.134,.05)
    })
    m.wall(0xe2eced,0,4.966,.13,5.644,.045)
    if(m.near){
      sign(m,0xdce7e7,'МИНЕРАЛНА ВОДА',0,3.242,.093,.391,.137)
      sign(m,0xbeccd9,'СРБИЈА',0,2.369,.094,.213,.119)
    }
  }else bottle(m)
  if(!m.near)return
  for(const u of [-2.679,0,2.679]){
    m.rod(iron,[u,h-.396,.054],[u,h+.466,.72],.041,5)
    m.box(iron,u,h+.421,.782,.61,.164,.295,'d')
    m.lit(()=>m.box(0xffdcaf,u,h+.327,.753,.456,.04,.234,'t'))
  }
}
function partyWall(m,w){
  m.wall(0xe8e4db,0,10.211,.018,w,22.079)
  for(const s of faces){
    const l=4.933*s
    m.at(l,6.015,.197,0,()=>banner(m,s===1))
    m.box(0xcacac4,l,21.434,.145,8.574,.251,.361,'b')
    if(m.near){
      m.rod(0x918c83,[s*1.122,-.579,.142],[s*1.122,21.341,.142],.073,6)
      m.rod(0x9f988e,[s*8.99,-.61,.124],[s*8.99,21.452,.124],.081,6)
    }
  }
  m.wall(0x8f8e87,0,12.808,.094,1.833,16.754)
  for(let j=0;j<5;j++){
    const y=5.763+3.263*j
    sash(m,-.293,y,.121,1.044,1.917,{blinds:.142,parts:2,cross:false,frame:cream,color:0x35414b})
    m.wall(0xc1bdb1,.59,y,.189,.461,2.279)
    if(m.near)m.box(0x6f6961,.057,y-1.219,.316,1.869,.154,.462,'b')
  }
  m.wall(0x757475,7.527,4.51,.064,1.423,2.013)
  sash(m,7.528,4.598,.083,1.266,1.859,{blinds:.961,parts:2,cross:false,frame:iron,color:0x374457})
  m.wall(0xaca9a1,0,1.044,.076,w,2.631)
  if(!m.near)return
  for(let i=0;i<4;i++){
    const x=(i-1.5)*4.407,y=.721+(i-1.5)*.182
    const c=m.shade(0x676d73,.132)
    for(let j=0;j<5;j++){
      const u=x-1.724+j*.657,r=.247+.171*m.random()
      if(j%2===0){
        ribbon(m,c,u,y,.132,r,9)
        baguette(m,c,[u-r,y-.764*r,.151],[u+r,y+1.087*r,.151],.031)
      }else{
        const coords=[[-.27,-.367],[.08,.318],[.281,.217],[-.114,.042],[.173,-.222],[-.317,-.297]]
        for(let k=1;k<coords.length;k++){
          const p=n=>[u+coords[n][0],y+coords[n][1],.134]
          baguette(m,c,p(k-1),p(k),.028)
        }
      }
    }
    baguette(m,c,[x-1.881,y-.544,.135],[x+1.391,y-.369,.135],.023)
  }
  m.box(0xbdbdb4,0,3.869,.087,3.256,.134,.337,'bd')
}


function barber(m,x,y,z){
  m.at(x,y,z,0,()=>{
    const h=.677
    m.box(iron,0,0,-.127,.062,.407,.27,'b')
    for(const s of faces)m.drum(0x242324,0,s*(h*.5+.075),0,.145,.151,9,.143)
    m.drum(white,0,0,0,.098,h,9,.098)
    if(!m.near)return
    for(const [k,c] of [[0,0xc63943],[1,0x376cad]]){
      for(let j=0;j<22;j++){
        const y=(i)=>h*(i/22-.5)
        const p=(i,d)=>{
          const a=i*.74+k*pi+d
          return [.113*cos(a),y(i),.113*sin(a)]
        }
        m.lit(()=>m.face(c,p(j,0),p(j+1,0),p(j+1,1.626),p(j,1.626)))
      }
    }
    m.lit(()=>m.ball(0xffddb0,0,.467,0,.161,.171,.16,8,4))
  })
}

function maikhana(m,w,g){
  const black=0x342820,amber=0xb55a26,slate=0x4a433d
  m.wall(0x989084,0,1.421,.086,w,5.256)
  const door=-1.864
  doorway(m,door,g(door),.232,1.814,3.154,0x544d46)
  plate(m,-.757,g(door)+1.697,.327,'4')
  // The barber's entrance remains distinct from the glass restaurant front.
  m.at(-6.561,0,0,0,()=>{
    const bottom=g(-6.561)
    m.box(slate,0,1.711,.136,6.72,4.111,.148,'b')
    glazing(m,6.248,-.319,2.896,4,1,.233)
    m.at(.437,bottom,.286,0,()=>doors(m,2,1.828,2.56,0,.045,iron))
    m.box(0x2e2926,0,3.26,.306,6.828,.869,.384,'b')
    for(const s of faces)barber(m,3.006*s,2.333,.643)
    m.lit(()=>lettering(m,0xecd195,'BARBER SHOP',0,3.101,.526,.376,.118,1.123))
    m.wall(0xb78747,0,2.885,.522,6.754,.053)
    if(!m.near)return
    for(const s of faces)for(let j=0;j<3;j++){
      const x=s*2.158,y=1.119+j*.293
      m.wall(0x3e3129,x,y,.31,1.407,.28)
      m.wall(0xad8b64,x-.032,y,.323,1.083-j*.148,.044)
    }
  })
  // Restaurant plaque and glass door use the spacing and materials visible
  // in the 2025 cafe entrance photograph.
  for(const [x,n] of [[1.672,4.039],[7.118,4.73]]){
    m.at(x,0,0,0,()=>{
      glazing(m,n,-.902,3.146,4,1,.185)
      m.box(black,0,2.753,.256,n+.058,.102,.252,'b')
      m.box(black,0,3.19,.258,n+.041,.172,.242,'b')
      if(!m.near)return
      for(const side of faces){
        m.box(black,side*(n*.5-.036),1.211,.265,.113,3.964,.207,'btd')
        m.wall(caramel,side*(n*.5-.011),1.199,.395,.028,3.91)
      }
      for(let j=0;j<6;j++)m.lit(()=>m.ball(0xffc47c,-n*.435+j*n*.174,2.915,.298,.033,.054,.03,5,2))
    })
  }
  const x=2.549
  m.at(x,g(x),.194,0,()=>doors(m,2,1.861,2.824,0,.081,brown,0x2f3638))
  m.box(0xbfb8a5,4.235,1.28,.287,1.142,3.948,.434,'b')
  m.box(0x3a3228,4.208,1.523,.535,.967,1.462,.087,'b')
  m.wall(0xf0e1c2,4.208,1.522,.593,.903,1.388)
  m.dressed(()=>m.box(0xad735c,4.858,1.249,.357,.213,3.985,.442,'b'),6)
  m.box(0x473126,4.728,3.579,.281,10.491,.636,.426,'b')
  m.lit(()=>lettering(m,0xf0dbac,'MAIKHANA',4.655,3.386,.519,.383,.108,1.263))
  m.wall(amber,4.609,3.299,.525,10.091,.041)
  if(!m.near)return
  // Terracotta Ganesha-inspired geometry. The flag is a tiny folded fabric
  // pennant above the entrance.
  letters(m,'MAIKHANA',4.208,1.103,.614,.087,.764,amber)
  m.wall(amber,4.206,.976,.614,.506,.024)
  for(let i=0;i<3;i++)m.wall(amber,4.211,2.111-i*.069,.616,.072+.087*i,.031)
  for(let s of faces){
    const p=[[.024,1.573],[.169,1.789],[.249,1.87],[.17,1.917],[.042,1.788]]
    for(let i=1;i<p.length;i++){
      const q=j=>[4.211+s*p[j][0],p[j][1],.628]
      baguette(m,amber,q(i-1),q(i),.014)
    }
  }
  baguette(m,amber,[4.178,1.618,.633],[4.307,1.449,.633],.017)
  baguette(m,amber,[4.307,1.449,.633],[4.193,1.306,.633],.017)
  m.rod(iron,[3.86,2.289,.452],[3.86,3.05,1.384],.028,6)
  for(let i=0;i<3;i++){
    const p=(j,k)=>[3.855-.303*k,2.57+j*.153-.09*k,.817+j*.189+.143*k]
    const c=[0x1e6b49,0xe8e2d0,0xeb9537][i]
    m.face(c,p(i,0),p(i+1,0),p(i+1,1),p(i,1))
    m.face(c,p(i,1),p(i+1,1),p(i+1,0),p(i,0))
  }
  for(const x of [5.478,8.033]){
    const h=g(x)
    m.box(brown,x,h+.778,.586,1.042,.074,.627)
    for(const u of [-.431,.431])m.box(black,x+u,h+.329,.589,.059,.86,.06)
    m.drum(0x9d865d,x,h+.916,.593,.064,.207,7,.081)
    m.lit(()=>m.ball(0xfbc462,x,h+1.036,.59,.057,.087,.051,5,3))
    for(let j of faces){
      const u=x+j*.713
      m.box(black,u,h+.38,.643,.44,.066,.398)
      for(let s of faces)m.box(brown,u+j*.16,h+.339,.656+s*.16,.062,1.149,.046)
      m.box(caramel,u+j*.159,h+.793,.656,.046,.19,.38)
    }
  }
  for(const x of [.439,9.539])plant(m,x,g(x),.738,.258)
  band(m,0x4c4943,0,w,.433,g,.152,-.306)
}

function hair(m,w,g){
  const maroon=0x742433,cherry=0x993342
  m.wall(0x534b45,0,2.152,.047,w,3.961)
  m.at(-1.174,0,0,0,()=>{
    m.box(maroon,0,2.124,.095,9.207,4.318,.284,'b')
    glazing(m,8.765,.332,3.402,6,1,.279)
    const y=g(-1.174)
    m.at(.077,y,.292,0,()=>doors(m,2,1.752,2.542,0,.058,cherry,0x24313c))
    m.box(maroon,0,3.657,.428,9.389,1.034,.501,'b')
    m.lit(()=>{
      lettering(m,yellow,'FRIZERSKI SALON CVRLE',0,3.548,.706,.361,.186,1.04)
      lettering(m,0xf6c65d,'HAIR SHOP',0,3.274,.706,.111,.149,1.316)
    })
    for(const s of faces){
      const x=s*4.231
      m.box(cherry,x,1.895,.406,.457,2.84,.249,'b')
      m.box(maroon,x*.557, .847,.338,3.473,.648,.24,'b')
      if(!m.near)continue
      const title='HAIR SHOP'
      for(let j=0;j<title.length;j++)if(title[j]!==' ')sign(m,0xffc542,title[j],x,2.877-.272*j,.56,.162,.164)
    }
    if(!m.near)return
    m.box(yellow,0,3.172,.693,9.207,.047,.082,'b')
    m.at(4.408,2.223,.792,-pi/2,()=>{
      m.box(maroon,0,0,0,.791,3.24,.193)
      for(let s of faces)m.at(0,0,0,s>0?0:pi,()=>{
        const txt='CVRLE'
        for(let j=0;j<txt.length;j++)m.lit(()=>sign(m,yellow,txt[j],0,1.093-j*.549,.12,.391,.167))
      })
    })
  })
  doorway(m,4.771,g(4.771),.194,1.948,3.424,cream)
  plate(m,3.593,g(3.593)+1.624,.261,'6')
  band(m,maroon,0,w,.484,g,.183,-.152)
}
function post(m,w,g){
  const navy=0x17355c
  m.wall(0x82786e,0,2.287,.073,w,4.65)
  glazing(m,11.662,.571,3.971,7,1,.158)
  const entrance=-.924
  m.at(entrance,g(entrance),.216,0,()=>doors(m,2,1.774,2.465,0,.044,cream,0x364957))
  m.box(yellow,-.882,4.052,.289,9.978,.879,.419,'b')
  m.wall(navy,-.874,3.732,.522,9.988,.139)
  m.lit(()=>{
    lettering(m,navy,'ПОШТА',-2.428,3.931,.545,.399,.173,1.103)
    letters(m,'11104 БЕОГРАД 5',1.521,4.065,.546,.17,3.935,navy)
  })
  // The public letterbox is separate from the apartment entry.
  m.box(yellow,-4.029,2.379,.563,.713,.876,.387)
  m.box(navy,-4.023,2.642,.774,.551,.099,.133,'b')
  m.wall(white,-4.027,2.238,.76,.404,.177)
  m.wall(navy,-4.025,2.265,.779,.284,.026)
  doorway(m,4.95,g(4.95),.224,1.846,3.166,0xbfbeb8)
  plate(m,3.797,g(3.797)+1.691,.297,'8')
  if(m.near){
    for(let x of [-5.008,-2.751,1.256,3.067]){
      m.wall(0xf4f0e3,x,2.548,.224,1.133,1.207)
      m.wall(navy,x,2.933,.237,.856,.151)
      m.wall(yellow,x,2.457,.237,.636,.18)
      m.wall(navy,x,2.159,.237,.802,.057)
    }
    m.at(3.961,3.754,.912,half,()=>{
      m.box(navy,0,0,0,1.295,.971,.219)
      for(let s of faces)m.at(0,0,0,s>0?0:pi,()=>{
        m.wall(yellow,0,0,.128,1.23,.886)
        m.wall(white,0,.029,.151,.847,.537)
        for(let t of faces)baguette(m,navy,[0,-.094,.169],[.397*t,.265,.169],.019)
      })
    })
  }
  band(m,0x5f5e5b,0,w,.263,g,.166,-.421)
}


function apartment(m,nr,plan,h,first,rise,cols,colour,shop){
  const {pts,face}=facade(m,maikhanaAnchor,plan)
  m.dressed(()=>m.plan(colour,pts,-1.877,h,0x827f74),nr===4?3:9)
  rear(m,pts,nr===4?[[2,3]]:[[1,2]],5,rise,first)
  face(plan.length-1,(w,g)=>{
    shop(m,w,g)
    const top=first-rise*.5
    const gap=w/cols
    lintel(m,w,top,.227,ash,.172,.624)
    lintel(m,w,h-.246,.253,cornice,.277,.688)
    m.box(0x655e56,0,h,.164,w+.087,.154,.764,'bd')
    for(let i=0;i<cols;i++){
      const x=gap*(i+.5)-w/2
      const openBays=nr===4&&i===2||nr===6&&i===0||nr===8&&i===2
      const deep=nr===8&&i===1||nr===6&&i===2
      const d=deep?.298:.026
      if(deep){
        m.box(tint(colour,.985),x,(h+top)/2,.119,gap-.273,h-top-.334,.331,'b')
        if(m.near)m.box(0x8f8a7e,x,h-.412,.218,gap-.133,.145,.435,'bd')
      }
      if(i&&m.near){
        const side=x-gap*.5
        m.box(tint(colour,.931),side,(h+top)/2,.083,.166,h-top-.196,.211,'btd')
        m.wall(0x8e897f,side-.106,(h+top)/2,.062,.048,h-top-.211)
      }
      for(let j=0;j<5;j++){
        const y=first+rise*j
        const glazingWidth=nr===4?2.218:deep?2.842:2.62
        const c=m.random()<.35?brown:cream
        const base=y-(openBays?.231:0)
        const height=openBays?2.519:1.837
        if(nr===4&&m.near)m.box(cornice,x,base,.094,glazingWidth+.241,height+.245,.203,'b')
        sash(m,x,base,d+(nr===4?.202:.05),glazingWidth,height,{parts:3,cross:nr===4||j===0,frame:c,blinds:.56,blindCol:0xc8beaa,color:0x455362})
        if(openBays){
          const depth=nr===4?.876:1.033
          balcony(m,x,y-1.468,.166,gap-.152,.926,iron,depth)
          if(m.near&&m.random()<.318)plant(m,x-.716,y-1.352,depth*.73,.167)
          if(m.near&&m.random()<.311)valance(m,x,y+1.027,.327,gap-.247,depth-.083,j%2===0?0x53664c:0xa48864)
          if(m.near&&nr===4)for(let side of faces){
            m.rod(cornice,[x+side*1.153,y-1.94,.257],[x+side*1.153,y-1.497,depth*.87],.092,5)
          }
        }else if(m.near&&m.random()<.417){
          if(m.random()<.463)unit(m,x-.869,y-1.226,d+.037)
          else cooler(m,x+.711,y-1.233,d+.097)
        }
        if(m.near&&nr===4){
          m.box(bone,x,y+.994,.191,gap-.073,.076,.404,'bd')
          m.box(0x999287,x,y+.917,.15,gap-.111,.058,.245,'bd')
        }
      }
    }
    if(!m.near)return
    for(let s of faces)m.rod(0x675f53,[s*(w*.5-.113),g(s*w/2),.244],[s*(w*.5-.113),h,.244],.077,6)
    for(let k=1;k<5;k++){
      if(nr===6&&k!==4)continue
      const y=first+rise*(k-.5)
      m.wall(tint(colour,.877),0,y-.111,.181,w,.073)
      m.wall(tint(colour,1.073),0,y+.059,.173,w,.156)
    }
    for(let i=0;i<21;i++){
      const x=(m.random()-.5)*w
      m.tri(0x978d81,[x-.112,h-.427,.029],[x,h-.609-.652*m.random(),.029],[x+.092,h-.427,.029])
    }
  })
  return face
}
function four(m){
  const face=apartment(m,4,nr4,21.358,5.672,3.279,6,0xc6beae,maikhana)
  face(0,w=>partyWall(m,w))
  face(1,w=>{
    // Parking Servis's view from the pay machines shows a yellow cylindrical
    // bay projecting between the white end wall and the rear apartments.
    const x=-2.459
    m.wall(0xe5e0d6,0,10.521,.033,w,21.466)
    m.wall(0x766a5a,1.168,10.897,.078,2.886,20.914)
    m.drum(0xd0ae7d,x,10.11,-.377,2.494,20.61,20)
    m.drum(0x715c45,x,20.224,-.377,2.575,.16,20)
    m.drum(0xe1d0ac,x,20.469,-.377,2.636,.327,20)
    m.drum(0xc2ac8e,x,20.997,-.377,2.357,.968,20)
    m.drum(0x796750,x,21.521,-.377,2.415,.128,20)
    for(let i=0;i<5;i++){
      const y=5.853+i*3.251
      sash(m,x+.19,y,2.125,1.321,2.013,{parts:2,cross:true,frame:cream,color:0x38424b})
      sash(m,-8.269,y,.057,.447,1.22,{parts:1,cross:false,blinds:.105,frame:0x9e8d79,color:0x343c44})
      sash(m,1.226,y,.11,1.726,1.932,{parts:2,blinds:.349,frame:brown})
      sash(m,5.941,y,.073,1.649,1.557,{parts:2,blinds:.211,frame:cream})
      if(!m.near)continue
      m.box(0x665642,1.059,y-.91,.287,2.5,.223,.729,'b')
      if(i%2===1)unit(m,1.808,y-1.322,.434)
      if(i===4){
        sash(m,-6.714,20.206,.093,1.963,1.442,{frame:brown,parts:3,cross:false})
        cooler(m,-5.846,19.063,.093)
      }
      m.box(0xb29a76,x+.179,y-1.093,2.057,1.653,.17,.174,'b')
    }
    if(!m.near)return
    m.rod(iron,[-w*.5+.176,-.561,.275],[-w*.5+.176,22.069,.275],.066,5)
    m.rod(iron,[-5.548,-.231,.259],[-5.548,21.627,.259],.066,5)
    m.wall(0x978d7e,0,1.199,.084,w,2.148)
  })
  m.at(-.062,21.358,-.713,.733,()=>{
    roofBox(m,1.181,0,-1.797,6.844,4.716,2.147,0xaca693)
    topGear(m,-3.712,0,3.39,3.879,1.092,1.521)
    for(let x of [-6.586,-1.433,5.475]){
      m.box(0xc4bfae,x,.569,7.57,.783,1.661,.664,'d')
      m.box(0x77756b,x,1.414,7.57,.946,.151,.851,'d')
    }
    if(!m.near)return
    const mast=[3.014,1.252,-2.666],tip=[mast[0],7.146,mast[2]]
    m.rod(iron,mast,tip,.041,5)
    for(let s of faces)m.rod(iron,[mast[0]+s*1.787,2.233,mast[2]],[mast[0],5.643,mast[2]],.022,4)
    for(let j=0;j<5;j++)m.rod(iron,[2.174,6.95-.337*j,-2.666],[3.819,6.95-.337*j,-2.666],.025,4)
  })
}
export default function beogradska(m){
  four(m)
  apartment(m,6,nr6,20.478,5.882,3.023,3,0xc5ad9c,hair)
  apartment(m,8,nr8,22.847,6.244,3.24,3,0xbbaf96,post)
  m.at(9.118,20.478,-13.212,.733,()=>{
    roofBox(m,.194,0,-.888,4.391,4.892,1.167,0x968b79)
    for(const x of [-4.84,4.505])m.box(0xb19e8e,x,.66,2.174,.544,1.641,.901,'d')
  })
  m.at(16.378,22.847,-24.819,.733,()=>{
    roofBox(m,.453,0,.022,5.633,4.198,1.75,0xc4c2b0)
    topGear(m,-3.187,0,3.47,3.194,1.04,1.364)
  })
}

