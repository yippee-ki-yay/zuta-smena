import {survey,opening} from './ground.mjs'
import {rad,pi,sin,cos,range} from './kit.mjs'
import {pediment,windowArc,tricolor} from './ornament.mjs'
import {sign} from './lettering.mjs'

// Measured spans in the National Museum technical inspection schedule,
// pp. 51 and 60. The square faces the main 49.75 m principal elevation.
const stone=0xeadbcb, cream=0xf0e1ce, shade=0xb39e89, lead=0x625956, iron=0x3e4344
const roof=0x686563, shutter=0xab6a46, cedar=0x543531, copper=0x88baa3
const sides=[-1,1]
const w=49.75,d=57.48,front=26.58

function cap(m,x,y,z,width,main=false){
  const r=width/2,h=main?4.95:2.95
  const n=m.near?13:5
  const deckY=y+h
  m.box(iron,x,y-.207,z,width+.11,.531,width+.11)
  // Four convex sections start as a square and terminate in a small
  // octagonal lantern. The narrow double ribs bridge the rolled seams.
  for(let face=0;face<4;face++)m.at(x,y,z,face*pi/2,()=>{
    const curve=j=>{
      const t=Math.min(1,j/n)*pi/2
      return [r*(.172+.828*cos(t)),h*sin(t)]
    }
    for(let j=0;j<n;j++){
      const [a,u]=curve(j),[b,v]=curve(j+1)
      m.dressed(()=>m.face(0xb8e0c9,[-a,u,a],[a,u,a],[b,v,b],[-b,v,b]),7)
      if(!m.near)continue
      for(const s of sides){
        m.rod(copper,[s*a,u,a],[s*b,v,b],.09,6)
        m.rod(0x577568,[s*(a-.168),u+.03,a+.052],[s*(b-.168),v+.03,b+.052],.038,5)
      }
    }
    if(m.near)range(main?21:14,-r+.201,r-.201,k=>m.box(copper,k,-.183,r+.071,.066,.411,.136,'btd'))
    if(face===0)for(const s of sides){
      m.box(iron,s*(r-.146),-.21,r-.022,.447,.766,.571)
      m.ball(copper,s*(r-.152),.186,r-.021,.26,.334,.296,7,4)
    }
  })
  if(main){
    m.lathe(copper,x,deckY,z,[[1.334,-.061],[1.355,.119],[1.065,.373],[.869,.547],[0,.547]],8,pi/8)
    m.drum(iron,x,deckY+1.153,z,.756,1.442,8)
    m.at(x,deckY,z,0,()=>m.radial(8,.756,1.159,()=>m.box(copper,0,0,0,.106,1.493,.136)))
    m.lathe(copper,x,deckY,z,[[.997,1.857],[1.008,2.017],[.877,2.212],[.661,2.342],[.244,2.504],[.162,2.918],[0,3.084]],12)
    m.drum(lead,x,(31.05+deckY+2.5)/2,z,.057,31.05-deckY-2.5,6,.018)
  }else{
    m.lathe(copper,x,deckY,z,[[.88,-.146],[.739,.213],[.659,.291],[.795,.358],[0,.381]],10)
    m.drum(iron,x,deckY+.532,z,.496,.376,9)
    m.drum(lead,x,deckY+1.131,z,.047,1.779,6,.012)
    m.ball(copper,x,deckY+1.231,z,.126,.21,.126,7,4)
    if(m.near)m.at(x,deckY,z,0,()=>m.radial(11,.534,.636,()=>{
      m.rod(iron,[0,0,0],[0,.458,.163],.047,5,.066)
      m.ball(iron,0,.451,.161,.087,.094,.087,6,4)
    }))
  }
}

function band(m,y,z,w,h,depth,col){
  m.box(col,0,y,z+depth/2,w,h,depth,'b')
}
function cornice(m,w,depth=.23) {
  band(m,6.521,0,w,.268,depth,stone)
  band(m,6.749,0,w,.169,depth+.133,cream)
  band(m,7.18,0,w,.671,depth-.056,stone)
  band(m,7.542,0,w,.11,depth+.073,cream)
  band(m,15.812,0,w,.205,depth,stone)
  band(m,16.051,0,w,.271,depth+.047,cream)
  band(m,16.56,0,w,.841,depth-.014,stone)
  band(m,17.382,0,w,.646,depth+.176,stone)
  band(m,17.812,0,w+.157,.215,depth+.346,cream)
  band(m,17.975,0,w+.208,.12,depth+.417,lead)
  if(m.near){
    range(Math.floor(w/.36),-w/2+.204,w/2-.204,x=>m.box(shade,x,17.547,depth+.22,.175,.32,.333,'bt'))
    band(m,17.106,0,w,.101,depth+.293,cream)
  }
}
function body(m,width,face){
  m.box(shade,0,-1.486,-.011,width,4.883,.193,'b')
  m.box(stone,0,3.734,-.022,width,5.424,.216,'b')
  m.dressed(()=>m.wall(0xbf846c,0,11.627,.058,width,8.26),6)
  m.box(stone,0,19.036,-.112,width,2.233,.569,'b')
  m.box(lead,0,20.169,-.083,width+.133,.18,.682)
  if(m.near)m.box(cream,0,20.036,-.041,width+.124,.177,.626,'b')
  if(m.near){
    range(14,1.04,6.431,y=>m.box(y<1.07?cream:0xd5c4af,0,y,.122,width,.333,.093,'b'))
    range(3,-.26,.793,y=>m.dressed(()=>m.box(shade,0,y,.122,width,.469,.179,'b')))
    if(face){
      m.box(stone,0,10.642,.101,width,.347,.124,'b')
      m.box(shade,0,10.432,.109,width,.057,.114,'b')
    }
  }
  cornice(m,width)
}
function window(m,x,y,z,width,height,col){
  m.wall(cedar,x,y+height/2,z+.035,width+.154,height+.131)
  if(col===shutter)m.wall(m.shade(shutter,.121),x,y+height/2,z+.059,width,height)
  else m.reflect(()=>m.wall(m.shade(col,.082),x,y+height/2,z+.059,width,height))
  if(m.near){
    if(col!==shutter){
      m.wall(lead,x,y+height/2,z+.084,.061,height)
      m.wall(lead,x,y+height*.73,z+.084,width,.065)
    }
    for(const s of sides){
      const a=x+s*(width/2+.122)
      m.box(stone,a,y+height/2,z+.138,.177,height+.169,.252,'b')
      m.box(cream,a,y+height-.049,z+.179,.301,.261,.313,'b')
    }
    m.box(stone,x,y-.031,z+.137,width+.498,.113,.384,'b')
  }
}
function atlas(m,x,b,z){
  if(!m.near)return
  m.box(cream,x,b+.641,z,.342,1.284,.368)
  m.box(shade,x,b+1.109,z+.032,.438,.183,.424,'b')
  m.ball(stone,x,b+1.717,z+.103,.234,.612,.187,8,5)
  m.ball(cream,x,b+2.014,z+.173,.324,.256,.178,8,5)
  m.ball(stone,x,b+2.355,z+.196,.162,.226,.181,8,6)
  m.box(cream,x,b+2.637,z+.066,.449,.149,.501,'b')
  for(const k of sides)m.rod(stone,[x+k*.237,b+2.006,z+.158],[x+k*.142,b+2.466,z+.227],.086,6,.052)
}
function cellar(m,x,y,z,w,h,col){
  const [centre,height]=opening(m,x,y,z,w,h,.18)
  if(height<.4)return
  m.reflect(()=>m.wall(col,x,centre,z,w,height))
  if(m.near)m.box(stone,x,centre-height/2-.06,z,w+.18,.12,.24,'b')
}
function bay(m,x,width,pair,shape,col=shutter){
  m.at(x,0,0,0,()=>{
    windowArc(m,0,2.487,.203,1.277,2.838,col===shutter?0x924e2f:col,cream,cedar,false)
    cellar(m,0,.114,.224,1.366,1.311,0x4a4a46)
    window(m,0,7.663,.159,1.163,2.671,col)
    if(pair){
      for(const k of sides)window(m,k*.539,12.536,.116,.778,2.833,col)
    }else window(m,0,12.536,.116,1.201,2.833,col)
    if(!m.near)return
    for(const s of sides){
      m.box(stone,s*(width/2-.314),12.274,.295,.184,.246,.227,'b')
      if(shape===2)atlas(m,s*.861,7.625,.343)
    }
    m.box(stone,0,12.427,.249,width,.173,.454,'b')
    m.box(stone,0,15.437,.205,width,.227,.378,'b')
    m.box(cream,0,10.617,.286,2.014,.271,.46,'b')
    m.box(cream,0,10.777,.352,2.391,.146,.639,'b')
    if(shape===1){
      m.archFill(shade,0,10.813,.27,.984,.449,12)
      m.arch(stone,0,10.815,.513,.973,.449,.129,.46,14)
    }else{
      pediment(m,stone,0,10.825,.438,2.322,.501,.48,stone)
      if(shape===2){
        m.ball(cream,0,11.089,.519,.272,.253,.173,8,5)
        for(const s of sides)m.ball(shade,s*.409,10.994,.49,.333,.129,.119,7,4,0,-s*.296)
      }
    }
    m.box(stone,0,5.423,.346,.431,.307,.267,'b')
    if(pair)for(const k of [-1,0,1])m.ball(shade,k*.657,15.441,.379,.248,.11,.111,7,4)
  })
}
function balustrade(m,x,y,z,width,h,n){
  m.box(stone,x,y+.071,z,width,.141,.289)
  m.box(cream,x,y+h-.073,z,width+.076,.152,.342)
  if(!m.near)return
  range(n,x-width/2+.131,x+width/2-.131,k=>m.lathe(stone,k,y,z,[[.103,.113],[.061,.248],[.104,.361],[.059,h-.182],[.104,h-.099]],6))
}

function portal(m){
  m.box(stone,0,8.015,.568,10.551,20.721,1.098,'b')
  m.dressed(()=>m.wall(0xbf846c,0,11.662,1.151,10.115,8.326),6)
  m.box(stone,0,18.779,.592,10.592,2.471,1.138,'b')
  m.at(0,0,1.086,0,()=>cornice(m,10.617,.539))
  m.archFill(cedar,0,3.714,1.164,1.214,1.214,15,3.709)
  m.arch(stone,0,3.719,1.511,1.201,1.242,.276,.407,15,3.784)
  m.reflect(()=>m.archFill(0x3c3938,0,3.726,1.223,1.074,1.066,13,.583))
  m.box(cream,0,5.307,1.62,.427,.641,.396,'b')
  m.box(stone,0,6.437,1.845,5.307,.471,2.047)
  m.box(cream,0,6.739,1.843,5.592,.161,2.308)
  m.box(stone,0,11.593,1.29,5.067,1.976,.456,'b')
  m.box(cream,0,10.743,1.379,5.326,.272,.648,'b')
  m.box(cream,0,12.437,1.399,5.193,.214,.612,'b')
  pediment(m,cream,0,10.913,1.746,2.477,.614,.422,stone)
  for(const s of sides){
    m.box(stone,s*3.971,3.343,1.264,2.598,6.191,.326,'b')
    m.box(stone,s*4.821,11.645,1.266,.784,8.101,.345,'b')
    m.dressed(()=>m.box(shade,s*3.97,-1.067,1.301,2.637,4.371,.489,'b'))
    m.box(cream,s*4.123,6.674,1.358,2.571,.344,.703,'b')
    m.box(cream,s*4.743,7.495,1.341,1.054,.179,.648,'b')
    m.box(stone,s*3.462,7.153,1.363,1.266,.721,1.043,'b')
    m.box(cream,s*3.465,7.558,1.459,1.253,.149,1.216,'b')
    m.drum(cream,s*3.474,11.425,1.492,.411,7.728,m.near?13:8,.352)
    m.box(cream,s*3.472,15.254,1.483,1.033,.804,1.083,'b')
    m.box(stone,s*1.687,1.401,1.293,.628,3.224,.672,'b')
    m.box(cream,s*1.685,3.302,1.326,.764,.579,.737,'b')
    m.box(cream,s*1.689,4.826,1.417,.667,2.68,.541,'b')
    m.box(shade,s*1.651,5.786,1.668,.524,.792,.918)
    m.box(cream,s*1.695,6.058,2.182,.676,.589,.501)
    if(m.near){
      range(12,1.385,6.232,y=>m.box(0xd6c5b4,s*3.981,y,1.481,2.622,.362,.122,'b'))
      for(const k of [-1,1]){
        const a=s*4.096
        m.arch(cream,a,3.085,1.736,k*.321,k*.391,k*.161,.309,13)
        m.archFill(iron,a,3.085,1.553,k*.321,k*.392,13)
      }
      for(const x of [3.463,4.834]){
        range(3,x-.311,x+.311,p=>{
          m.ball(stone,s*p,15.309,1.962,.168,.239,.143,7,4)
          m.ball(cream,s*p,15.541,1.993,.186,.132,.192,7,4)
        })
        m.box(stone,s*x,15.696,1.593,1.132,.194,1.111,'b')
      }
      m.box(cream,s*1.679,2.951,1.488,.942,.223,.881,'b')
      m.box(cream,s*1.679,1.034,1.488,.921,.174,.882,'b')
      m.wall(shade,s*1.685,1.947,1.711,.252,1.312)
      m.wall(0x372a28,s*.555,1.549,1.212,.871,2.648)
      m.reflect(()=>m.wall(0x414745,s*.557,1.943,1.263,.757,1.827))
      m.box(0xae834a,s*.153,1.507,1.327,.047,.489,.134)
      m.box(cream,s*2.013,7.175,2.816,.657,.743,.433)
      for(const a of [.946,2.206])atlas(m,s*a,7.683,1.521)
    }
    m.box(stone,s*4.184,18.819,1.339,2.129,1.939,.612,'b')
    m.box(shade,s*4.181,19.046,1.696,1.479,.815,.112,'b')
    m.box(cream,s*4.181,19.073,1.749,1.367,.722,.068,'b')
    m.box(lead,s*4.182,20.005,1.396,2.203,.188,.919,'b')
    m.at(s*2.096,6.814,1.956,pi*.5,()=>balustrade(m,0,0,0,1.679,.758,4))
    balustrade(m,s*2.181,18.563,1.396,2.157,1.193,6)
    const x=s*1.982
    m.rod(lead,[x,7.302,2.821],[x+s*.419,10.227,4.936],.042,6,.029)
    tricolor(m,x+s*.418,10.183,4.944,1.004,s>0?.294:pi-.294)
  }
  m.rod(cream,[0,19.99,1.142],[0,19.99,1.683],1.133,20,1.072,true)
  m.rod(shade,[0,19.99,1.692],[0,19.99,1.745],.719,20,.721,true)
  m.rod(0xf1ede6,[0,19.99,1.746],[0,19.99,1.824],.604,20,.578,true)
  m.rod(iron,[0,19.99,1.839],[-.413,20.293,1.839],.032,6,.023)
  m.rod(iron,[0,19.99,1.839],[.086,19.646,1.839],.035,6,.023)
  m.ball(stone,0,21.317,1.377,.311,.491,.294,9,6)
  m.ball(iron,0,21.839,1.391,.139,.372,.155,7,4)
  for(const s of sides)m.rod(iron,[0,22.06,1.394],[s*.576,21.756,1.406],.178,8,.03)
  balustrade(m,0,6.795,2.837,3.764,.774,12)
  for(let j=-1;j<=1;j++){
    const width=j?.844:1.236
    window(m,j*1.534,7.674,1.225,width,2.637,shutter)
    window(m,j*1.534,12.598,1.236,width,2.711,shutter)
  }
  if(m.near){
    range(13,-.87,.87,x=>m.wall(cedar,x,2.059,1.283,.018,1.722))
    m.box(cedar,0,3.282,1.268,2.377,.117,.091,'b')
    m.box(cedar,0,3.682,1.278,2.382,.11,.091,'b')
    for(let i=0;i<7;i++){
      const a=(i+1)*pi/8
      m.rod(cedar,[0,3.694,1.305],[1.097*cos(a),3.694+1.134*sin(a),1.305],.037,6)
    }
    sign(m,iron,'НАРОДНИ МУЗЕЈ',0,16.369,1.651,.353,.149,0,1.029)
    for(let i=0;i<8;i++)m.box(0xd4c8b8,0,-1.133+i*.148,2.72-i*.193,7.296-i*.216,1.086,4.117-i*.376,'bd')
  }else m.box(stone,0,-.478,2.581,6.676,.938,3.671)
}

function elevation(m,width,face,entrance=false){
  body(m,width,face)
  const k=width/2
  if(face){
    portal(m)
    for(const s of sides){
      const x=s*21.179
      m.box(stone,x,8.881,.183,7.586,18.063,.564,'b')
      m.dressed(()=>m.wall(0xbf846c,x,11.629,.493,3.791,8.217),6)
      m.at(x,0,.417,0,()=>{
        cornice(m,7.576,.191)
        if(m.near)range(34,.451,15.543,y=>m.wall(0xc6b5a4,0,y,.056,7.562,.034))
        bay(m,0,2.154,false,2)
        balustrade(m,0,18.642,.017,3.881,1.064,12)
        m.box(shade,0,18.979,-.078,3.886,.787,.101)
      })
      for(const a of [7.304,11.327,15.326]){
        bay(m,a*s,2.397,true,a===11.327?1:0)
        for(const t of sides)m.wall(lead,a*s+t*.463,19.146,.205,.473,.564)
      }
      cap(m,x,20.662,-3.484,6.4)
    }
    cap(m,0,20.645,-3.695,10,true)
    return
  }
  const count=width>53?13:11
  range(count,-k+2.547,k-2.547,(x,j)=>{
    const color=j%4===1?shutter:0x65594e
    if(entrance&&Math.abs(x)<2){
      const [,height]=opening(m,x,1.793,.251,3.527,6.116,.065)
      windowArc(m,x,4.851-height,.251,3.527,height,0x3b3431,cream,cedar)
      m.box(iron,0,4.913,.932,5.214,.197,2.376)
      m.box(shade,0,5.151,.924,5.018,.227,2.204)
      if(m.near)sign(m,cream,'НАРОДНИ МУЗЕЈ',0,4.404,.289,.241)
    }else{
      const [,height]=opening(m,x,3.8365,.205,1.464,2.961)
      if(height>1.22)windowArc(m,x,5.317-height,.205,1.464,height,color,stone,cedar,false)
      cellar(m,x,.079,.216,1.432,1.285,0x4b4844)
    }
    window(m,x,7.673,.139,1.417,2.771,color)
    window(m,x,12.479,.132,1.464,2.879,color)
    m.box(cream,x,10.654,.194,2.177,.297,.381,'b')
    m.wall(lead,x,19.063,.192,.664,.553)
    if(j===0||j===count-1||j===count>>1){
      for(const s of sides)m.box(stone,x+s*1.698,11.642,.121,.748,8.416,.417,'b')
    }
  })
}
export default function muzej(m){
  survey(m,-26.65,-752.9)
  m.at(0,-.692,0,-40.79*rad,()=>{
    const centre=front-d/2
    m.box(stone,0,7.64,centre,w-.137,24.66,d-.136,'d')
    m.box(roof,0,20.067,centre,w,.301,d)
    m.at(0,0,front,0,()=>elevation(m,w,true))
    m.at(0,0,front-d,pi,()=>elevation(m,w,false))
    for(const s of sides)m.at(s*w/2,0,centre,-s*pi/2,()=>elevation(m,d,false,s>0))
    // Roof lanterns and the transverse raised gallery above the central hall.
    m.box(0xcebfb0,0,21.062,-12.931,36.439,2.134,16.896)
    m.box(roof,0,22.205,-12.931,36.987,.247,17.412)
    m.gable(0x8e8681,0,22.336,-4.184,36.959,1.212,17.526,roof)
    for(const s of sides){
      m.at(0,0,-12.931+s*8.463,s<0?pi:0,()=>{
        range(9,-15.99,15.99,x=>m.wall(iron,x,21.239,.036,1.264,.941))
      })
      m.box(0x948a81,s*16.831,20.653,8.342,6.287,.954,18.623)
      m.box(roof,s*16.851,21.188,8.338,6.541,.123,18.839)
    }
    m.gable(0x706e68,0,20.227,17.312,22.154,1.074,20.715,0x878b8b)
    if(m.near)range(9,-9.97,9.97,x=>m.box(iron,x,21.378-Math.abs(x)*.102,6.933,.124,.123,20.793))
  })
}
