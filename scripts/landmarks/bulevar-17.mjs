// Bulevar kralja Aleksandra 17, between Arhiepiskopa Danila and the
// approach to St Mark's. Shops climb 1.70 m along the long street wall.
import {sin,pi,range,tint} from './kit.mjs'
import {directions,pane,unit,glazingBar,label,valance,plate,planter,rear} from './bulevar-detail.mjs'
const plan=[[-27.636,0],[27.636,0],[27.73,-25.91],[26.716,-25.918],[26.722,-27.789],[16.138,-27.796],[16.101,-12.671],[-15.87,-12.67],[-15.828,-27.759],[-27.538,-27.767]]
const bronze=0x59534e,stucco=0xb7a58c,ochre=0xc0aa8b,stone=0x9a8873,brown=0x675b4e
const iron=0x2b2a29,linen=0xece8d7,window=0x5c6871
const eaves=19.384,first=4.68
const grade=x=>x*.0306
function flats(m,w,bays,side=false){
  const span=w-9.266,pitch=span/bays
  m.box(stucco,0,(eaves+first)/2,-.051,w,eaves-first,.143,'btd')
  m.box(0x887b6b,0,first+.224,.081,w,.395,.286,'b')
  for(let j=0;j<4;j++){
    const y=6.024+j*3.482
    const upper=j===3
    const deep=j===1||j===2?.419:.03
    const sill=y-.93
    m.box(upper?stone:ochre,0,y-.239,.041,span+.125,2.621,.131,'b')
    m.box(brown,0,sill-.258,.215,span+.416,.237,.58,'b')
    m.box(stone,0,sill-.11,.217,span+.379,.131,.584,'b')
    if(!upper)m.box(stucco,0,sill+2.197,.137,span,1.016,.418,'btd')
    range(bays,-span/2+pitch/2,span/2-pitch/2,(x,k)=>{
      const divided=(k+j)%3!==1
      const w=divided?1.731:2.037
      const shutter=(k*5+j+2)%6<2
      if(upper&&k%3===0){
        m.box(ochre,x,y+.614,.285,pitch+.086,3.015,.516,'btd')
        return
      }
      const mullion=divided?0xdcd8c9:0x988979
      pane(m,x-.144,y,.129,w,1.787,divided?2:3,mullion,window,0,shutter)
      if(!m.near)return
      m.box(0x9a8a75,x-.184,y+.94,.163,w+.288,.111,.206,'b')
      if((k*7+j)%4===0||upper&&side)unit(m,x+.965,y-.508,.191)
      if(j===0&&k%2===1){
        m.box(stone,x-pitch/2,y,.167,.424,2.068,.253,'btd')
        for(let i=0;i<5;i++)m.wall(brown,x-pitch/2,y-.778+i*.382,.304,.424,.04)
      }
    })
    for(const s of directions){
      const u=s*(w/2-2.191)
      pane(m,u,y,.046,1.388,1.78,2,0xbeb5a9,0x53626b,0,j%2===0)
      if(j>0&&s>0||j===1&&s<0)unit(m,u+.641,y-.984,.093)
      if(!m.near)continue
      m.box(stone,u,y+.982,.141,1.767,.113,.202,'b')
      m.box(0x957e61,s*(span/2+.113),y+(j===0?.314:0),.18,.394,j===0?2.873:3.501,.369,'btd')
      m.box(stucco,s*(span/2+.172),y+(j===0?.314:0),.264,.289,j===0?2.884:3.512,.408,'btd')
      if(!upper)for(let i=0;i<5;i++){
        m.box(tint(stucco,.926),u+s*1.346,y-.766+i*.4,.169,1.128,.348,.316,'btd')
      }
    }
    if(upper)m.box(stucco,0,18.319,.199,span+.11,1.949,.471,'b')
    if(m.near){
      m.box(0xd1ba98,0,sill-.012,.254,span+.412,.078,.659,'b')
      m.box(0x887864,0,sill-.083,.278,span+.465,.043,.636,'b')
      if(deep>.1)m.box(0xab9980,0,y+1.428,.279,span,.233,.411,'b')
    }
  }
  m.box(brown,0,eaves-.339,.094,w+.183,.211,.517,'b')
  m.box(ochre,0,eaves-.151,.169,w+.243,.194,.663,'b')
  m.box(shale,0,eaves+.038,.164,w+.221,.119,.762,'b')
  if(m.near)for(const s of directions){
    m.box(stone,s*(w/2-.214),11.964,.116,.244,14.56,.213,'btd')
    m.rod(0x826f58,[s*(w/2-.375),4.598,.262],[s*(w/2-.376),19.288,.263],.042,5)
    m.box(stone,s*(w/2-2.292),17.899,.075,.391,.479,.16,'b')
    m.wall(brown,s*(w/2-2.292),17.876,.161,.134,.274)
  }
}

const shale=0x766b60
function reveal(m,x,w,y){
  const h=4.699-y
  if(!m.near){m.box(stone,x,y+h/2,.015,w,h,.186,'b');return}
  const n=Math.ceil(h/.433)
  for(let i=0;i<n;i++)m.box(m.shade(stone,.045),x,y+h/n*(i+.5),-.129,w,h/n-.037,.611,'b')
}

// СИМПО, pale lettering on the grey fascia. The furniture silhouettes
// and shaded lamps are visible through the two plate-glass bays.
function simpo(m){
  const dark=0x544f49
  m.box(dark,0,3.68,-.214,14.955,2.807,.69,'b')
  m.reflect(()=>m.wall(0x535956,0,1.23,-.896,14.86,4.122))
  if(!m.near)return
  m.lit(()=>label(m,0xdedcd5,'СИМПО',0,2.846,.182,.496,.145))
  for(const s of directions){
    const u=s*4.375
    m.at(u,-.628+grade(u),-.042,0,()=>{
      const c=s<0?0x9c6a4a:0x895353
      m.box(0x8c7560,0,.183,-.344,5.238,.172,.785,'b')
      for(const x of [-.844,0,.844]){
        m.box(c,x,.535,-.377,.833,.326,.737)
        m.box(tint(c,1.092),x,.899,-.624,.829,.532,.267)
      }
      for(const x of [-1.303,1.303])m.box(c,x,.675,-.414,.206,.531,.806)
      const x=-s*1.844
      m.drum(0x493d32,x,.948,-.398,.041,1.685,5)
      m.lit(()=>m.drum(0xe9c38c,x,1.879,-.38,.311,.418,9,.177))
      m.box(0x594a39,s*1.861,.492,-.462,.611,.51,.357)
      m.box(0xac8b65,s*1.861,.785,-.462,.696,.095,.462)
      m.ball(0xc49773,s*1.861,.973,-.47,.114,.189,.103,8,4)
      m.box(iron,0,.178,.089,5.233,.232,.149,'b')
      for(const a of [-1,0,1])m.box(iron,a*2.612,1.614,.081,.055,3.016,.095,'b')
    })
    glazingBar(m,s*.663,.934,.021,1.233,3.137,iron)
  }
}

function bakery(m){
  const fascia=0x282323
  m.box(fascia,0,3.465,-.173,4.681,1.479,.602,'b')
  m.wall(0x74472b,0,1.369,-.847,4.678,2.91)
  if(!m.near)return
  m.lit(()=>label(m,0xfee1ae,'PEKARA',0,3.469,.163,.404,.136,0,1.207))
  m.lit(()=>label(m,0xffcf90,'KOD NAS',0,3.041,.162,.231,.121,0,1.142))
  glazingBar(m,1.362,1.351,.023,1.288,2.726,bronze)
  for(const x of [-2.136,.512])m.box(0x463428,x,1.306,-.114,.093,2.841,.319,'b')
  m.box(0x573821,-.791,.358,-.239,2.641,.727,.622,'b')
  m.lit(()=>m.wall(0xe9c588,-.789,.385,.088,2.256,.486))
  label(m,0x865331,'КОД НАС',-.812,.289,.126,.194,.135)
  for(let k=0;k<3;k++){
    const y=.803+k*.389
    m.box(bronze,-.797,y,-.236,2.546,.092,.51,'b')
    m.lit(()=>m.wall(0xf9d8a9,-.788,y+.061,.046,2.443,.022))
    range(6,-1.811,.212,(x,j)=>{
      if(k===1){
        const col=m.shade(0xe4a964,.097)
        m.drum(col,x,y+.143,-.168,.161,.176,8,.186)
        m.wall(0x6c4d2b,x,y+.149,.029,.214,.026)
      }else{
        const col=k===0?0xcd8745:0xd3a76a
        m.ball(m.shade(col,.082),x,y+.129,-.183,.176,.099,.133,7,4)
        m.wall(0xf6c885,x,y+.156,-.044,.12,.019)
      }
      if(j%2===0)m.wall(linen,x,y,.041,.119,.09)
    })
  }
  m.lit(()=>m.wall(0xe1b275,-.779,2.219,-.412,2.498,.074))
  for(const x of [-1.589,.092]){
    m.rod(iron,[x,2.698,-.256],[x,2.329,-.254],.014,4)
    m.drum(bronze,x,2.313,-.248,.153,.158,8,.059)
    m.lit(()=>m.drum(0xffdb9e,x,2.228,-.25,.127,.028,7))
  }
}

function optician(m){
  const white=0xf0eee7,navy=0x263948
  m.box(white,0,3.572,-.158,4.372,1.101,.676,'b')
  m.box(white,0,.101,-.093,4.285,.438,.632,'b')
  m.lit(()=>m.wall(0xcfc8b9,0,1.703,-.826,4.261,2.849))
  if(!m.near)return
  function board(scale,y,z){
    label(m,navy,'BEOVID',0,y,z,scale,.168,0,1.053)
    m.arch(navy,-.514*scale,y+.496*scale,z+.015,.723*scale,.706*scale,.048,.026,14)
    m.rod(navy,[-.506*scale,y+.489*scale,z+.015],[-.506*scale,y+.489*scale,z+.043],.129*scale,8,.14*scale,true)
  }
  board(.402,3.371,.211)
  glazingBar(m,1.126,1.521,.041,1.247,3.097,white)
  for(const s of directions){
    m.box(white,s*2.015,1.422,-.064,.266,3.344,.483,'b')
    planter(m,s*1.926,2.05,.311,0x677048,.174,.114)
    for(let k=0;k<3;k++)m.ball(0xb14b44,s*1.94+(k-1)*.086,2.452,.34,.053,.061,.06,5,3)
  }
  for(let i=0;i<4;i++){
    const x=-1.663+i*.593
    m.box(0xf4eddd,x,1.694,-.507,.038,2.181,.061,'b')
    for(let j=0;j<8;j++){
      const y=.726+j*.253,c=(i+j)%3===1?0x53291d:0x2d3337
      m.wall(c,x,y,-.334,.347,.026)
      for(const s of directions){
        const u=x+s*.088
        m.wall(c,u,y-.031,-.331,.129,.104)
        m.wall((i+j)%4?0xbfc2be:0x434c53,u,y-.036,-.308,.102,.071)
      }
    }
  }
  m.box(white,-.759,1.447,.047,.044,2.432,.127,'b')
  m.box(white,-.817,.512,.018,2.365,.191,.214,'b')
  m.rod(iron,[-1.663,3.744,.194],[-1.663,3.746,1.827],.043,5)
  m.at(-1.661,3.226,1.069,pi/2,()=>{
    m.box(white,0,0,0,1.354,.795,.136)
    for(const s of directions)m.at(0,0,s*.08,s>0?0:pi,()=>{
      board(.184,-.011,.014)
      label(m,navy,'OPTIKA',0,-.227,.019,.108,.125)
      m.wall(navy,0,-.292,.02,1.172,.043)
    })
  })
}


function airSerbia(m){
  const navy=0x243a64,red=0xbc303a,white=0xedeae4,gray=0x78787b
  const w=17.675
  m.box(navy,0,3.701,.146,w,.988,.381,'b')
  m.box(red,0,4.164,.32,w,.121,.146,'b')
  m.reflect(()=>m.wall(0x467184,0,1.414,-.178,w-.324,3.844))
  if(!m.near)return
  m.at(0,0,.174,0,()=>{
    m.lit(()=>label(m,white,'AIRSERBIA',-4.79,3.552,.205,.321,.146,.099,1.112))
    m.lit(()=>label(m,white,'REGION I SVET',2.871,3.578,.207,.276,.095))
    m.box(red,.087,3.695,.219,.727,.157,.071,'b')
    label(m,white,'AIR',.102,3.649,.257,.084,.149)
    for(const s of directions){
      const u=-6.889
      m.rod(white,[u,3.559,.207],[u+.15*s,3.777,.209],.036,4)
      m.rod(white,[u+.15*s,3.777,.209],[u+.396*s,3.844,.209],.036,4)
      m.rod(white,[u+.355*s,3.836,.209],[u+.328*s,3.656,.209],.027,4)
      m.rod(white,[u+.328*s,3.656,.209],[u,3.559,.209],.035,4)
    }
  })
  for(const x of [-5.975,-.969,3.749]){
    const paneW=x===3.749?3.843:4.685
    m.at(x,x*.031,0,0,()=>{
      const cyan=0x2a8f97,teal=0x246779
      m.box(0xb5b1a9,0,.203,-.123,paneW,.245,.441,'b')
      m.reflect(()=>m.wall(x===3.749?0x274476:teal,0,1.739,-.091,paneW,2.849))
      for(const s of directions){
        m.box(gray,s*paneW*.498,1.739,-.044,.067,2.876,.118,'b')
        m.box(gray,0,1.739+s*1.437,-.044,paneW,.061,.128,'b')
      }
      if(x===3.749){
        m.lit(()=>label(m,0xe5f0f3,'BEOGRAD',0,2.628,-.044,.203,.148,0,1.149))
        m.lit(()=>label(m,0xe5f0f3,'PARIZ',0,.933,-.046,.305,.139))
        for(let k=0;k<8;k++)m.wall(0xe1e0d5,(k-3.5)*.312,1.617+sin(pi*k/7)*.219,-.034,.158,.029)
      }else{
        const l=-paneW*.495,r=paneW*.495
        m.face(cyan,[l,.341,-.051],[r,.341,-.051],[r,.898,-.051],[l,1.671,-.051])
        m.face(0x518d98,[l,2.031,-.054],[r,1.204,-.054],[r,2.05,-.054],[l,2.868,-.054])
        // Stylised plane in the ticket office window film.
        const poly=[[-1.425,1.779],[-.963,1.656],[-.199,1.76],[-.639,1.043],[-.356,1.13],[.361,1.834],[1.16,1.945],[1.403,2.103],[.835,2.091],[.339,2.022],[-.581,2.423],[-.873,2.426],[-.258,1.934],[-1.182,1.883],[-1.54,2.114]]
        const v=i=>[...poly[i],-.025]
        const c=0xd1e2da
        for(const [a,b,d] of [[0,1,13],[1,2,13],[2,12,13],[2,3,5],[3,4,5],[2,5,12],[5,9,12],[5,6,9],[6,7,9],[7,8,9],[9,10,12],[10,11,12],[13,14,0]])m.tri(c,v(a),v(b),v(d))
      }
    })
  }
  for(const s of directions)glazingBar(m,7.413+s*.579,1.746,-.031,1.138,2.986,white)
  m.box(stone,7.387,.257,-.038,2.78,.155,.416,'b')
  for(const x of [-8.543,-3.407,1.514,6.012,8.706])reveal(m,x,.442,-.184)
}

function laboratory(m){
  const blue=0x244e52,ivory=0xe8dec6
  m.box(blue,0,3.314,-.051,4.764,1.128,.307,'b')
  m.wall(ivory,0,1.196,-.693,4.768,3.349)
  if(!m.near)return
  m.lit(()=>label(m,ivory,'LABORATORIJA',0,3.361,.128,.252,.129,0,1.123))
  m.lit(()=>label(m,ivory,'SLADOLEDA',0,2.997,.131,.204,.146))
  glazingBar(m,-1.562,1.388,-.017,1.185,2.83,blue)
  m.box(0x86a397,.637,.434,-.087,2.914,.868,.358,'b')
  m.box(ivory,.64,.874,-.116,2.923,.117,.547,'b')
  range(8,-.577,1.813,(u,j)=>{
    const c=[0xf9d196,0x864444,0xddaea4,0x6d9865,0xffcf74,0xe38067,0x8d5c43,0xf4e7c2][j]
    m.box(grayMetal,u,.978,-.151,.275,.148,.311)
    m.ball(c,u,1.051,-.151,.141,.096,.124,7,3)
  })
  for(const s of directions){
    m.box(blue,.617+s*1.446,1.908,-.009,.063,1.924,.181,'b')
    m.rod(0x72695b,[.609+s*.716,2.727,-.34],[.609+s*.716,2.367,-.34],.014,4)
    m.lit(()=>m.ball(0xffd199,.609+s*.716,2.329,-.337,.127,.115,.14,7,4))
  }
  m.box(0x49655e,.624,1.345,.039,2.945,.045,.074,'b')
  for(let k=0;k<5;k++)m.drum(0xd8ae7d,1.839,1.394+.043*k,-.067,.067,.075,6,.105)
}
const grayMetal=0xabb2b1
function seating(m,x,y,z){
  m.box(0x8c5934,x,y+.719,z,.775,.054,.692)
  m.box(0x3c3d3c,x,y+.366,z,.073,.711,.073,'d')
  m.box(0x4c4541,x,y+.051,z,.384,.092,.39,'d')
  m.box(0xf0e5c8,x,y+.752,z,.334,.01,.231,'d')
  for(const s of directions){
    m.at(x+s*.601,y,z,-s*pi*.5,()=>{
      m.box(0x743933,0,.443,0,.431,.085,.421,'d')
      m.box(0x8d453e,0,.759,-.176,.413,.314,.058)
      range(4,-.138,.138,t=>{
        m.wall(linen,t,.775,-.139,.028,.272)
        m.wall(linen,t,.775,-.211,.028,.272)
      })
      m.arch(0xb18f64,0,.844,-.121,.194,.164,.036,.038,7,.636)
      for(const a of directions)for(const b of directions){
        m.rod(0x927047,[a*.199,.025,b*.216],[a*.185,.427,b*.18],.023,4)
      }
    })
  }
}
function stMarks(m,w,count,front=false){
  const charcoal=0x363433,midnight=0x282524,darkGold=0xb69b67
  m.box(charcoal,0,3.616,-.024,w,1.012,.646,'b')
  valance(m,0,3.149,.068,w-.278,front?1.009:1.863,0x323735,.218)
  m.box(0x544337,0,1.358,-.88,w,3.361,.123,'b')
  const pitch=w/count
  for(let i=0;i<count;i++){
    const x=(i-(count-1)*.5)*pitch
    const y=front?0:-x*.021
    m.at(x,y,0,0,()=>{
      m.reflect(()=>m.wall(0x3d3832,0,1.47,-.764,pitch-.182,3.268))
      if(!m.near)return
      m.box(charcoal,-pitch/2,1.519,-.282,.418,3.363,.764,'b')
      m.box(midnight,0,.042,-.237,pitch-.265,.322,.577,'b')
      m.box(midnight,0,.931,-.51,pitch-.324,.272,.237,'b')
      for(let k=0;k<8;k++){
        const u=(k-3.5)*.226
        m.box([0x4f612c,0xa96d2b,0x788040,0x6a3632][k%4],u,1.161,-.44,.092,.264,.11,'b')
        m.wall(linen,u,1.158,-.372,.084,.066)
      }
      for(const s of directions){
        const u=s*.722
        m.rod(iron,[u,2.878,-.423],[u,2.403,-.423],.016,4)
        m.drum(darkGold,u,2.373,-.425,.175,.151,8,.053)
        m.lit(()=>m.ball(0xffc686,u,2.288,-.429,.095,.069,.088,7,3))
        m.box(iron,s*pitch*.285,1.527,-.083,.063,2.953,.122,'b')
      }
      if(!front)seating(m,0,.018,1.284)
    })
  }
  if(!m.near)return
  const icon=front?-1.775:0
  m.box(linen,icon,3.635,.339,.731,.436,.036,'b')
  m.rod(linen,[icon,3.891,.339],[icon,3.891,.371],.174,12,.174,true)
  m.rod(iron,[icon,3.9,.386],[icon,3.9,.407],.083,9,.083,true)
  m.wall(iron,icon,3.609,.357,.548,.314)
  m.wall(linen,icon,3.636,.377,.781,.115)
  if(front)label(m,0xd0ba8f,"ST MARK'S PLACE",.548,3.491,.369,.196,.132,0,1.095)
  else for(const s of directions){
    label(m,0xcfbba1,"ST MARK'S PLACE",s*w*.26,3.466,.37,.366,.144,0,1.215)
    planter(m,s*(w*.5-.428),-.021*s*(w*.5-.428),1.277,0x404131,.908,.352)
  }
}


function boulevard(m){
  m.box(bronze,0,-1.121,-.334,55.273,1.927,1.297,'b')
  m.box(stone,0,4.213,-.671,55.312,.994,.862,'b')
  m.at(-20.152,0,0,0,()=>simpo(m))
  m.at(-10.28,-.311,0,0,()=>bakery(m))
  m.at(-5.835,-.181,0,0,()=>optician(m))
  m.at(-1.928,-.054,0,0,()=>{
    glazingBar(m,0,1.758,-.315,2.798,3.588,iron)
    m.box(0x88847e,0,.043,.014,2.931,.151,.649)
    m.box(stone,0,3.782,-.208,3.717,.452,.711,'b')
    m.box(brown,0,3.627,.583,4.051,.216,1.512)
    if(m.near){
      plate(m,1.686,2.439,.276,'17')
      m.box(0x938562,-1.536,1.647,.117,.349,.734,.224)
      range(5,1.39,1.88,y=>m.wall(iron,-1.524,y,.24,.262,.022))
      for(const s of directions)m.rod(0x775e39,[s*1.962,4.517,.137],[s*1.962,3.744,1.319],.028,5)
    }
  })
  m.at(8.765,.272,0,0,()=>airSerbia(m))
  m.at(20.056,.601,0,0,()=>laboratory(m))
  m.at(25.072,.735,0,0,()=>stMarks(m,5.156,1,true))
  for(const x of [-27.413,-21.708,-18.687,-12.685,-7.964,-3.714,-.156,17.703,22.462])reveal(m,x,.426,-1.127)
  m.box(stone,22.677,-.428,-.285,9.803,1.943,.684,'b')
}

function sideStreet(m){
  const w=25.911
  m.box(stone,0,-.121,-.315,w,1.29,.759,'b')
  m.box(stone,0,4.408,-.369,w,.857,.789,'b')
  m.at(-2.216,.539,0,0,()=>stMarks(m,21.489,6))
  reveal(m,8.323,.576,.159)
  m.box(0x675748,10.649,2.511,-.19,4.258,4.561,.641,'b')
  glazingBar(m,10.662,2.029,.176,2.537,3.534,bronze)
  m.box(0x988568,10.645,.242,.178,3.074,.153,.427,'b')
  if(m.near){
    for(const s of directions){
      m.box(stone,s*12.733,1.904,.127,.414,4.234,.412,'b')
      m.box(stone,10.642+s*1.635,2.251,.128,.331,4.821,.321,'b')
    }
    unit(m,10.691,4.093,.232)
  }
}

export default function seventeen(m){
  m.at(0,0,0,.714592,()=>{
    const recessed=plan.map(([x,z])=>[x>27?26.494:x,z===0?-1.079:z])
    m.plan(stone,recessed,-2.046,first,stone)
    m.plan(stucco,plan,first,eaves,0x857e71)
    flats(m,55.272,14)
    m.at(27.683,0,-12.956,-1.56717,()=>{
      flats(m,25.916,5,true)
      sideStreet(m)
    })
    m.at(-27.587,0,-13.893,pi*.50112,()=>{
      flats(m,27.75,6,true)
      m.box(stone,0,1.914,.016,27.741,5.674,.149,'b')
      if(m.near)range(7,-11.565,11.571,x=>pane(m,x,1.78,.11,1.936,2.824,2,bronze,window,.218))
    })
    boulevard(m)
    rear(m,plan,[4,5,6,7,8],5,2.308,3.612,window,0xb5b09e)
    const crown=[[-25.599,-1.979],[25.698,-1.979],[25.698,-26.019],[17.589,-26.04],[17.586,-10.694],[-17.463,-10.694],[-17.466,-26.041],[-25.534,-26.046]]
    m.plan(0xab9c85,crown,eaves-.004,22.188,0x82796a)
    rear(m,crown,[0,1,2,6,7],1,20.731,0,window)
    m.box(shale,0,22.21,-2.191,51.62,.181,.713)
    if(m.near){
      for(const x of [-19.069,-5.844,6.275,19.113]){
        m.box(stone,x,22.782,-6.799,.811,1.331,.927)
        m.box(shale,x,23.459,-6.785,1.022,.164,1.184)
      }
    }
  })
}

