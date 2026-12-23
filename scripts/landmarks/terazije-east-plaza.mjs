import {pi,range} from './kit.mjs'
import {sash,letters,rounded,cooler,doorway,sides,rail,amber,ivory,terrace} from './terazije-east-detail.mjs'

export const sandstone=0xbdb4a5,band=0xcfc6b5,cream=0xddd5c2,frame=0x544d47
function otp(m,x,y,z,k){
  const green=0x6da830
  m.box(0x194a34,x,y,z,8.63*k,1.051*k,.11,'b')
  m.lit(()=>{
    rounded(m,'otpbanka',x+.645*k,y-.264*k,z+.119,.694*k,0xeff3e2,.116,.172,.155)
    m.arch(green,x-2.08*k,y,z+.112,.252*k,.252*k,.117*k,0,19,0,0,2*pi)
    m.arch(green,x-1.946*k,y+.14*k,z+.134,.064*k,.064*k,.081*k,0,11,0,0,2*pi)
  })
}
export function bankRoof(m){
  otp(m,0,1.822,.343,2.838)
}
function doorwaySign(m,index,d){
  if(index===0){
    m.lit(()=>letters(m,'ПАШИЋ',0,4.924,.309,.365,d*.548,0xf0e4d0,.094))
  }else if(index===2){
    for(const h of [3.596,4.359,5.13])m.box(0x625e58,0,h,.601,d-.431,.079,.096)
    m.lit(()=>{
      rounded(m,'mts',0,4.761,.725,.917,0xc3041a,.173,0,.193)
      rounded(m,'dvorana',0,3.736,.725,.808,0xf6f4ed,.122,0,.118)
    })
  }else if(index===4){
    m.lit(()=>{
      m.arch(0xb5e3ce,0,5.316,.253,.301,.301,.045,0,16,0,0,2*pi)
      letters(m,'K',0,5.297,.257,.346,.327,ivory,.126)
      letters(m,'КАОЕТЕРИЈА',0,4.666,.254,.181,d*.74,ivory,.098)
      m.wall(ivory,-2.5*.181*1.045,4.666,.258,.019,.253)
    })
  }else if(index===8)otp(m,0,4.379,.324,.551)
}
function levelOne(m,d,index,facing,grade){
  const central=facing==='middle'
  const right=facing==='right'
  const lower=grade-.25
  const opening=d-.889
  const pane=6.194
  m.reflect(()=>m.wall(m.shade(0x394859,.13),0,pane*.5+lower*.5,.121,d-.437,pane-lower))
  m.dressed(()=>m.box(band,-d*.5,(pane+lower)*.5,.321,.784,pane-lower,.759,'bt'),9)
  m.box(0x74695a,0,.003+grade,.303,d,.213,.836,'b')
  if(!m.near)return
  for(const s of sides){
    m.box(frame,s*(opening*.5),3.217,.202,.079,6.373,.088,'b')
    m.box(frame,s*opening*.166,4.617,.192,.087,3.146,.084,'b')
    if(index%3===0)m.lit(()=>m.wall(amber,s*.79,5.616,.15,1.045,.044))
  }
  m.box(frame,0,3.342+grade*.521,.199,opening,.128,.087,'b')
  if((right&&[1,2,3,8,9].includes(index))||(central&&[0,3,5,7].includes(index))||(!right&&!central&&index%3===1)){
    doorway(m,0,grade+.081,.244,opening,3.173-grade*.454,0x49494c)
    m.box(0x8a8276,0,grade+.09,.508,d-.543,.173,.762,'b')
  }else{
    for(const s of sides)m.box(rail,s*opening*.166,1.564+grade,.178,.073,3.105,.087,'b')
    m.wall(0x686965,0,1.112+grade,.209,opening,.085)
    if(right&&(index===4||index===5)||central&&index===3){
      for(const s of sides)terrace(m,s*1.059,grade+.009,1.933,0)
    }else if(index%2===0||central){
      // Backlit cinema / exhibition displays, drawn directly as small coloured signs.
      const red=index%3===2
      const col=red?0x8a3327:0x355464
      m.box(0x41382e,0,1.717+grade,.217,1.484,2.175,.079,'b')
      m.lit(()=>{
        m.wall(col,0,1.715+grade,.282,1.37,2.083)
        m.arch(0xe2b971,.095,1.792+grade,.306,.38,.38,.114,0,14,0,-2.45,2.434)
        letters(m,red?'FEST':'KONCERT',0,2.504+grade,.327,.157,1.161,0xffeecf,.197)
        for(const k of [0,1,2])m.wall(0xd6c7b0,0,.915+grade+.072*k,.326,.467+k*.168,.025)
      })
    }
  }
  if(right)doorwaySign(m,index,d)
  if(central&&index===3)letters(m,'ШОЉИЦА',0,4.697,.352,.346,d*.741,ivory,.191)
  const x=-d*.5
  m.drum(0x514b44,x,5.687,.821,.098,.177,7)
  m.box(0x655749,x,5.772,.716,.116,.13,.327)
  m.lit(()=>m.wall(0xffdd9f,x,5.65,.922,.088,.047))
  // Diamond mesh along the balcony and the deep cantilevered sunshade.
  const steps=Math.max(5,Math.floor(d/.47))
  for(let i=0;i<steps;i++){
    const u=(i/steps-.5)*d
    for(const s of sides)m.rod(rail,[u,6.752+s*.361,.996],[u+d/steps,6.752-s*.361,.996],.021,4)
  }
  m.box(rail,0,7.119,.993,d,.046,.063)
  m.box(rail,0,6.364,.993,d,.053,.058)
  m.box(rail,x,6.733,.993,.049,.859,.063)
  if(!central){
    m.box(0x514e46,0,6.182,1.023,d,.11,1.711,'b')
    m.box(0x8e8274,0,6.069,1.893,d,.083,.104,'b')
    for(const s of sides)m.box(0x6d6e69,s*d*.472,6.074,1.142,.061,.133,1.673)
  }
}
function upper(m,d,index,facing){
  const central=facing==='middle'
  const w=d*.548
  m.dressed(()=>m.box(band,-d/2,8.254,.237,.257,4.318,.556,'b'),9)
  sash(m,0,8.249,.151,d*.652,2.831,{parts:4,frame:0x52483c,blinds:.139,cross:false,color:0x637684})
  m.box(band,0,10.182,.331,d,.232,.689,'b')
  m.box(0x877762,0,10.313,.34,d,.047,.692,'b')
  if(m.near){
    m.box(rail,d*.353,10.398,.498,.33,.163,.237)
    if(m.random()<.214)cooler(m,-d*.299,7.421,.367)
  }
  for(let i=0;i<(central?6:4);i++){
    const y=11.998+i*3.553
    if(m.near){
      m.box(0xc5baa5,-d*.5,y,.112,.143,3.549,.149,'btd')
      const stone=m.shade(sandstone,.039)
      m.dressed(()=>m.wall(stone,0,y,.066,d-.113,3.552),9)
      m.wall(cream,0,y,.102,w+.381,2.339)
      sash(m,0,y,.126,w,2.139,{parts:3,frame,blinds:.572,blindCol:0xd1ae72,cross:false,color:0x6b7f95,sill:0x978677})
      m.box(0x978879,0,y+1.109,.232,w+.142,.083,.239,'b')
      if(m.random()<.517)cooler(m,(index+i)%2?w*.406:-w*.404,y-1.406,.311,.832)
    }else m.reflect(()=>m.wall(m.shade(0x637284,.142),0,y,.127,w,2.107))
  }
  if(central){
    m.wall(0x584e44,0,32.641,.148,d*.968,1.836)
    if(m.near){
      range(6,-d*.495,d*.495,u=>m.box(band,u,32.694,.231,.311,2.308,.628,'bt'))
      m.box(cream,0,31.666,.243,d,.147,.563,'b')
    }
  }else{
    sash(m,0,26.768,.109,d*.674,1.994,{parts:3,frame,blinds:.506,cross:false,blindCol:0xc7ad7e})
    if(m.near){
      m.box(rail,0,26.06,.515,d-.044,.04,.054)
      m.box(rail,d/2,26.268,.515,.057,1.201,.069)
      if(index%3===0)cooler(m,d*.319,25.647,.211)
    }
  }
}
export function plazaWing(m,w,n,facing,gradeStart=0,gradeEnd=0,first=0){
  const middle=facing==='middle',d=w/n
  m.box(band,0,6.163,.357,w,.276,1.265,'b')
  m.box(0x84796e,0,6.302,.446,w,.08,1.157,'b')
  if(!middle){
    m.box(0x8d8171,0,24.274,.421,w,.176,1.235,'b')
    m.box(0x685d52,0,24.434,.475,w,.148,1.414,'b')
    m.box(cream,0,24.749,.429,w,.477,1.109,'b')
    m.box(0x968678,0,25.024,.604,w,.097,1.044,'b')
  }
  const roof=middle?34.456:28.7
  m.box(band,0,roof-.468,.13,w,.754,.418,'b')
  m.box(0x746959,0,roof-.24,.261,w,.146,.717,'b')
  m.box(0xab9d87,0,roof-.092,.529,w,.154,1.433,'b')
  m.box(0x827870,0,roof+.066,.572,w,.166,1.662,'b')
  for(let i=0;i<n;i++)m.at((i+.5)*d-w*.5,0,0,0,()=>{
    const grade=gradeStart+(gradeEnd-gradeStart)*(i+.5)/n
    levelOne(m,d,first+i,facing,grade)
    upper(m,d,first+i,facing)
  })
  if(!middle||first===6)m.box(band,w*.5,3.029,.344,.8,6.609,.772,'b')
}
