// Genčićeva kuća, Krunska 51. Local +Z faces Krunska. Preserve the
// skew on Prote Mateje, particularly at the passenger-side back corner.
import {range,sin,cos,pi} from './kit.mjs'
import {pane,column,balustrade,course,crown,sides} from './royal-details.mjs'
import {sign} from './lettering.mjs'

const plaster=0xc5b294,stone=0xd9ccb5,chalk=0xeee6d3,base=0xb3a695,carved=0xcdc3b1
const bronze=0x40372f,shadow=0x493d33,door=0x603425,iron=0x42433f
const plan=[[-7.397,0],[7.397,0],[5.788,-20.59],[-9.683,-18.628]]
const floor=3.108,top=10.31
function band(m,w){
  course(m,0,.402,.001,w,.38,.121,base)
  course(m,0,2.745,.004,w,.2,.168,stone)
  course(m,0,2.98,.01,w,.169,.249,chalk)
  if(m.near){
    range(6,.742,2.52,y=>m.wall(0x8e8477,0,y,.019,w,.027))
    range(9,-w*.5+.341,w*.5-.341,x=>m.box(carved,x,10.053,.119,.141,.238,.23,'bd'))
    m.wall(0x948779,0,9.862,.163,w,.063)
  }
  course(m,0,9.971,.004,w,.131,.237,carved)
  crown(m,0,top,.04,w,.894,m.near)
  balustrade(m,0,top+.29,.041,w-.24,.973,w>16?4:3,carved)
}
function balcony(m,x,w){
  m.box(stone,x,3.54,.191,w+.327,.143,.631)
  if(!m.near)return
  const iron=0x574f43
  m.box(iron,x,4.282,.471,w+.222,.042,.053)
  m.box(iron,x,3.713,.471,w+.222,.038,.053)
  range(14,x-w*.5,x+w*.5,u=>m.box(iron,u,3.95,.459,.028,.687,.035,'dt'))
  for(const side of sides){
    m.box(iron,x+side*w*.5,4.282,.251,.053,.042,.48)
    m.box(base,x+side*(w*.5-.183),3.342,.191,.143,.306,.325)
  }
}
function bays(m,x,count){
  const w=1.085,pitch=1.362
  for(let i=0;i<count;i++){
    const u=x+(i-.5*(count-1))*pitch
    pane(m,u,.696,.022,1.019,1.69,{frame:carved,sash:bronze,bars:true})
    pane(m,u,3.619,0,w,2.497,{arch:true,frame:stone,sash:0xa58969})
    pane(m,u,6.758,0,w,2.107,{sash:stone,frame:carved})
    if(!m.near)continue
    m.box(chalk,u,6.657,.153,w+.36,.172,.394,'b')
    m.wall(0xb9afa1,u,7.662,.065,w-.078,1.652)
    m.wall(chalk,u,7.693,.088,.071,1.802)
    range(5,6.893,8.458,y=>m.wall(0xd7cbbb,u,y,.085,w-.075,.033))
    for(const s of sides)m.box(0xab9a84,u+s*.36,6.505,.094,.106,.215,.187,'b')
  }
  balcony(m,x,pitch*count-.07)
}
function side(m,w){
  band(m,w)
  for(const s of sides)bays(m,s*(w/2-2.239),2)
  bays(m,0,3)
  for(const s of sides){
    const x=s*3.486
    m.box(carved,x,6.505,.124,.457,6.94,.325,'btd')
    m.box(stone,x,9.662,.19,.771,.277,.431,'b')
    m.box(carved,x,3.429,.149,.646,.672,.374,'b')
  }
}
function portico(m){
  m.box(base,0,.966,.935,5.82,4.095,1.901,'d')
  m.box(stone,0,floor-.093,.984,6.11,.208,2.108,'d')
  m.box(plaster,0,6.584,.338,5.77,6.903,.679,'btdf')
  m.box(plaster,0,9.725,.448,5.767,.93,.93,'b')
  for(const s of sides){
    // Rough stone voussoirs around the recessed double height entrance.
    m.box(plaster,s*2.294,6.251,.133,1.307,6.362,.925,'b')
    m.box(stone,s*2.27,6.661,.944,1.048,7.114,.509,'b')
    for(let i=0;i<(m.near?12:1);i++)m.box(stone,s*1.756,m.near?3.305+.381*i:5.409,.305,.429,m.near?.34:4.648,.676,'btd')
    column(m,s*2.287,floor,1.421,6.819,.361,'corinthian',stone)
    m.box(carved,s*2.298,10.402,1.088,1.199,1.056,1.241,'b')
    m.box(0xbcb29d,s*2.301,10.157,1.287,1.355,.124,1.046,'b')
    if(m.near){
      for(const v of [-1,1])column(m,s*2.287+v*.42,9.607,1.652,.299,.087,'ionic')
    }
    m.lit(()=>m.drum(0xffdeb1,s*1.827,3.199,1.531,.164,.098,9))
  }
  m.archFill(0x584d40,0,7.337,.061,1.706,1.795,m.near?20:8,4.238)
  m.arch(stone,0,7.337,.676,1.619,1.75,.216,.63,m.near?16:7)
  m.reflect(()=>m.archFill(0x344552,0,7.091,.116,1.286,1.326,m.near?17:6,.578))
  m.arch(carved,0,7.091,.278,1.311,1.376,.116,.212,m.near?16:6,.577)
  m.archFill(door,0,5.149,.121,.811,.829,m.near?16:7,2.046)
  m.arch(stone,0,5.149,.391,.811,.829,.235,.293,m.near?18:7,2.046)
  m.box(carved,0,6.412,.18,3.332,.187,.417,'b')
  if(m.near){
    for(const s of sides)for(let i=0;i<3;i++){
      const x=s*.411,y=3.511+i*.61
      m.box(0x472a1a,x,y,.157,.623,.488,.079,'b')
      m.wall(0x71402c,x,y,.202,.532,.39)
    }
    m.box(bronze,0,4.337,.183,.045,2.356,.065)
    m.wall(bronze,0,5.143,.205,1.647,.063)
    m.archFill(shadow,0,5.179,.21,.711,.683,14)
    range(9,pi*.05,pi*.95,a=>m.rod(bronze,[0,5.163,.234],[.725*cos(a),5.161+.742*sin(a),.234],.016,4))
    for(const x of [-.537,0,.537])m.wall(stone,x,7.384,.133,.057,1.705)
    m.wall(bronze,0,7.045,.151,2.522,.069)
    for(const s of sides)m.rod(0xd0b183,[s*.144,4.034,.274],[s*.144,4.414,.274],.033,8)
  }
  m.box(stone,0,10.541,.836,6.144,.354,1.95)
  m.box(carved,0,11.132,1.356,5.942,1.039,.559)
  m.box(chalk,0,11.671,1.348,6.31,.139,.793)
  m.wall(0x948773,0,11.145,1.657,3.5,.612)
  if(m.near)range(12,-1.66,1.66,x=>m.wall(stone,x,11.148,1.682,.117,.611))
  balustrade(m,0,3.086,1.857,5.294,.849,3,chalk)
  m.archFill(0x494038,0,1.132,1.91,.89,.764,14,1.18)
  m.arch(0xe1d9c7,0,1.132,2.067,.874,.765,.129,.212,14,1.18)
  if(m.near)for(const s of sides){
    m.archFill(0x72665a,s*1.755,1.211,1.906,.44,.461,10,.806)
    m.arch(chalk,s*1.755,1.211,2.101,.44,.461,.1,.241,10,.806)
  }
}

function stairs(m){
  for(const s of sides){
    for(let i=0;i<17;i++){
      const x=(2.843+i*.245)*s,y=floor*(17-i)/17
      m.box(chalk,x,(y-.499)*.5,1.008,.25,y+.499,1.899,'d')
    }
    const u=s*2.838,v=s*6.959
    for(const z of [1.899,.364]){
      m.rod(stone,[u,3.953,z],[v,.917,z],.124,5)
      m.rod(stone,[u,3.168,z],[v,.14,z],.108,5)
      if(m.near)range(13,0,1,t=>{
        m.lathe(chalk,u+(v-u)*t,3.111-3.011*t,z,[[.096,0],[.066,.283],[.091,.405],[.061,.604],[.096,.81]],6)
      })
    }
    m.box(0xd5cbb9,v,.434,1.892,.461,1.131,.463)
    m.box(chalk,v,1.039,1.892,.531,.127,.516)
  }
}
function fence(m){
  const z=4.237
  m.box(base,0,-.145,z,15.218,.959,.492,'d')
  for(const side of sides){
    for(const x of [1.32,6.99]){
      m.box(stone,side*x,.711,z,.449,2.152,.469,'d')
      m.box(chalk,side*x,1.838,z,.585,.161,.574)
      m.drum(carved,side*x,1.985,z,.245,.137,8,.136)
    }
    for(const y of [.44,1.257,1.413])m.box(iron,side*4.087,y,z,5.381,.038,.041)
    range(35,1.526,6.719,x=>m.box(iron,side*x,.889,z,.024,1.171,.032,'td'))
    m.box(iron,side*.513,.766,z+.021,1.02,.121,.053)
    m.box(iron,side*.509,.375,z+.021,1.032,.096,.059)
    range(8,.051,1.021,u=>m.box(iron,side*u,1.013,z,.043,1.188+.828*Math.sqrt(1-u*u/1.1),.046,'td'))
    m.box(0x333330,side*1.309,1.249,z+.274,.331,.582,.076)
    for(const h of [1.103,1.181,1.387])m.wall(0xe8ce99,side*1.309,h,z+.327,.272,.035)
    const x=side*3.793
    m.drum(0x7c7765,x,.242,4.556,.139,.751,8,.118)
    m.drum(0x8b877d,x,3.732,4.556,.068,6.584,8,.054)
    m.box(0x9d9d90,x,6.594,4.284,.423,.277,.374)
    m.lit(()=>m.wall(0xffedc2,x,6.558,4.478,.336,.22))
  }
  m.arch(iron,0,1.599,z+.086,1.077,.439,.062,.066,18)
  m.box(0x203367,-3.842,4.831,1.686,.894,1.826,.19)
  m.lit(()=>sign(m,0xdce2d7,'MUZEJ',-3.842,5.113,1.791,.126,.155))
  sign(m,0xe8dfd1,'TESLA',-3.842,4.903,1.791,.142,.15)
  for(let i=0;i<4;i++)m.wall(0xbdc9c5,-3.839,4.594-i*.075,1.791,.526-i*.058,.024)
}

export default function museum(m){
  m.at(0,0,0,.800693,()=>{
    m.dressed(()=>m.plan(base,plan,-1.269,2.965),2)
    m.plan(plaster,plan,2.962,top+.244,0x847f76)
    m.plan(0x867e69,plan,top+.245,top+.31,0x696965)
    for(let i=0;i<4;i++){
      const a=plan[i],b=plan[(i+1)%4],u=b[0]-a[0],v=b[1]-a[1],w=Math.hypot(u,v)
      m.at((a[0]+b[0])*.5,0,(a[1]+b[1])*.5,Math.atan2(v,u),()=>{
        if(i)side(m,w)
        else{
          band(m,w)
          for(const s of sides){
            const x=5.045*s
            pane(m,x,6.78,.022,1.142,2.208,{sash:chalk,frame:carved})
            m.box(chalk,x,6.661,.129,1.546,.169,.294)
            m.box(base,x,6.529,.152,1.353,.138,.243)
            pane(m,x-.692,3.598,.033,1.043,2.469,{sash:0xad947a,arch:true})
            pane(m,x+.692,3.598,.033,1.043,2.469,{sash:0xad947a,arch:true})
            balcony(m,x,2.57)
            pane(m,x,.775,.021,1.338,1.599,{sash:bronze,bars:true})
          }
        }
      })
    }
    portico(m)
    stairs(m)
    if(m.near)fence(m)
  })
}

