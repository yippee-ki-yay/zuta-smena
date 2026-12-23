import {range,pi,rad} from './kit.mjs'
import {sign} from './lettering.mjs'
import {edge,sash,letters,rounded,cooler,sides,rail,ivory,steel,rear,billboard} from './terazije-east-detail.mjs'
import {plazaWing,sandstone,band,frame,bankRoof} from './terazije-east-plaza.mjs'

const plan=[[157.03,-323],[171.18,-318.64],[175.38,-328.4],[180.79,-336.06],[183.19,-338.69],[186.04,-341.84],[187.44,-343.37],[189.2,-344.73],[197.22,-350.86],[218.42,-356.56],[240.8,-362.57],[237.02,-377.03],[191.11,-364.8],[187.6,-362.39],[184.68,-360.41],[181.67,-358.35],[179.02,-355.72],[176.92,-353.05],[175.6,-351.38],[174.39,-349.85],[170.49,-352.9],[165.23,-346.09],[162.62,-342.68],[165.24,-340.59],[162.1,-333.79],[159.13,-328.04]]
const center=[...plan.slice(0,9),...plan.slice(12)]
const right=plan.slice(8,13)

function roof(m){
  // The two lattices have different projections and silhouettes above the square.
  m.at(182.421,34.391,-339.692,-50.31*rad,()=>{
    billboard(m,30.33,8.237,()=>{
      m.lit(()=>letters(m,'HONOR',0,6.127,.48,4.044,28.109,0xf3f5f5,.115))
      bankRoof(m)
      for(const s of sides){
        m.rod(steel,[s*14.775,7.821,0],[s*14.667,.121,-5.96],.091,5)
        m.rod(steel,[s*12.448,.063,-4.473],[s*14.726,4.232,0],.074,5)
      }
    })
    if(!m.near){
      m.wall(0x194a34,0,1.826,.355,24.521,2.879)
      for(const x of [-12,0,12])m.box(steel,x,3.927,.038,.114,7.951,.097,'btd')
      m.lit(()=>{
        sign(m,0xf3f5f5,'HONOR',0,4.105,.48,4.044,.115,0,1.045)
        sign(m,0xf3f5f5,'OTP BANKA',0,1.113,.488,1.439,.123,.127,1.04)
      })
    }
  })
  edge(m,plan[8],plan[10],()=>{
    m.at(-3.774,29.221,-2.363,0,()=>{
      billboard(m,28.718,6.427,()=>{
        for(const i of [-1,0,1]){
          m.rod(rail,[12.776*i,6.107,-.111],[12.776*i,.062,-5.921],.068,5)
          m.rod(rail,[12.776*i,3.532,-.176],[12.776*i,.067,-5.818],.059,5)
        }
      })
      m.box(0x817979,0,3.435,.132,28.713,6.121,.322)
      m.lit(()=>{
        m.wall(0xbc202f,0,3.426,.345,28.482,5.909)
        if(!m.near){
          sign(m,ivory,'MTS',-7.527,2.339,.447,2.209,.117)
          m.arch(ivory,4.475,3.374,.449,.291,.291,1.961,0,10,0,0,2*pi)
          m.wall(ivory,4.475,3.374,.441,.611,.611)
          sign(m,0xa51e2d,'G',5.199,2.623,.559,1.502,.211)
          for(const s of [-1,0,1])m.wall(0xa51e2d,3.742,3.387+s*.711,.531,1.035,.239)
          for(const s of sides)m.wall(0xa51e2d,3.742-s*.41,3.387+s*.369,.531,.224,.746)
          return
        }
        rounded(m,'mts',-7.649,2.24,.398,3.095,ivory,.097,0,.142)
        m.arch(0xf7f6ed,4.495,3.366,.478,.103,.103,2.153,0,22,0,0,2*pi)
        m.wall(ivory,4.495,3.366,.467,.229,.229)
        letters(m,'5G',4.491,3.358,.534,1.592,3.348,0xa91d2c,.148)
        for(const j of [0,1,2,3])m.arch(0xd99791,4.495,3.363,.418,2.557+.338*j,2.557+.338*j,.049,0,20,0,-.868,.868)
      })
    })
    if(m.near){
      m.box(0x877668,0,29.512,-11.477,33.468,1.027,6.629)
      m.box(0xa29787,0,30.071,-11.472,33.832,.128,6.97)
      range(8,-14.71,14.71,x=>m.box(0x4b4c4d,x,29.557,-8.049,3.189,.68,.168))
    }
  })
}
function corner(m,w){
  const n=3,d=w/n
  m.box(band,0,6.216,.268,w,.384,.686,'b')
  m.box(band,0,24.379,.334,w,.681,.883,'b')
  m.box(band,0,28.491,.157,w,.282,.586,'b')
  for(let i=0;i<n;i++){
    const x=(i+.5)*d-w*.5
    m.reflect(()=>m.wall(0x364854,x,3.47,.112,d*.8,5.372))
    if(m.near){
      m.box(frame,x,3.389,.165,d*.823,.084,.194,'b')
      m.box(frame,x,3.353,.14,.126,5.262,.183,'b')
    }
    for(let j=0;j<6;j++){
      const y=j===0?8.19:j===5?26.701:12.015+(j-1)*3.539
      sash(m,x,y,.11,d*.687,j===0?2.96:2.179,{frame,blinds:.456,parts:3,cross:false,sill:0x827768})
      if(m.near&&m.random()<.18)cooler(m,x-.388,y-1.414,.269,.832)
    }
  }
}
export default function sindikat(m){
  m.at(-183.19,0,338.69,0,()=>{
    m.dressed(()=>{
      m.plan(sandstone,center,-2.181,34.449,0x867e73)
      m.plan(sandstone,right,-1.424,29.289,0x8b8176)
    },9)
    const sections=[[1,2,2,0,-.419,-.256],[2,3,2,2,-.256,-.073],[3,6,2,4,-.073,.143],[6,8,3,6,.143,.384]]
    for(const [a,b,n,index,low,high] of sections)edge(m,plan[a],plan[b],w=>plazaWing(m,w,n,'middle',low,high,index))
    for(const s of sides){
      const p=plan[s<0?1:8]
      m.at(p[0],0,p[1],(s<0?-66.717:-37.343)*rad,()=>{
        m.dressed(()=>m.box(band,0,16.923,.294,1.41,34.784,1.553),9)
        if(m.near)for(const y of [6.111,10.213,24.267,31.427,34.33])m.box(0xa59580,0,y,.41,1.531,.169,1.611)
      })
    }
    edge(m,plan[8],plan[10],w=>plazaWing(m,w,10,'right',-.231,.244),.623)
    edge(m,plan[10],plan[11],w=>corner(m,w),.623)
    roof(m)
    rear(m,plan,[[11,12],[12,14],[14,16],[16,19],[20,22],[23,24],[24,25],[25,0]],6,3.518,7.498)
  })
}
