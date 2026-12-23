import {pi,rad,range,sin,cos,ring} from './kit.mjs'
import {sign} from './lettering.mjs'
const ivory=0xe8ded1, travertine=0xd3c6b8, granite=0xa49686, green=0x48877a, patina=0x699f8f
const bronze=0x33554e, ink=0x273932, gilt=0xc5a260, white=0xfff6e8
const signs=[-1,1]
function sconce(m,x,y,z) {
  m.at(x,y,z,0,()=>{
    m.box(ivory,0,-.316,0,.788,2.118,.788)
    m.box(granite,0,.737,0,.85,.153,.85)
    m.lathe(ink,0,0,0,[[.365,.811],[.309,.973],[.243,1.087],[.196,1.139],[.182,1.376],[.122,1.621],[.088,3.548],[.171,3.649],[.172,3.711],[.109,3.802],[.056,4.487]],9)
    m.ball(white,0,4.639,0,.157,.162,.157,8,5)
    if(!m.near)return
    for(const h of [1.104,1.337,3.584,3.751])m.drum(gilt,0,h,0,h<2?.239:.158,.05,9)
    m.radial(4,0,0,()=>{
      m.rod(ink,[0,4.111,0],[0,4.243,.365],.048,6)
      m.rod(ink,[0,4.243,.365],[0,4.118,.543],.042,6)
      m.rod(ink,[0,4.118,.543],[0,3.899,.555],.042,6)
      m.rod(ink,[0,4.112,.363],[0,3.823,.029],.032,6)
      m.drum(ink,0,3.871,.551,.082,.083,7)
      m.ball(white,0,3.713,.552,.174,.182,.174,8,5)
    },pi/4)
  })
}

function horse(m){
  const n=m.near?10:6,r=m.near?6:4
  const form=(c,x,y,z,a,b,d,tilt=0,roll=0)=>m.ball(c,x,y,z,a,b,d,n,r,tilt,roll)
  const tube=(c,a,b,r1,r2)=>m.rod(c,a,b,r1,m.near?8:5,r2)
  const limb=(c,a,b,d,r1,r2,r3)=>{
    tube(c,a,b,r1,r2)
    form(c,...b,r2*1.08,r2*1.15,r2*1.101)
    tube(c,b,d,r2,r3)
  }
  form(green,0,1.664,0,.522,.577,1.547)
  form(green,0,1.683,-1.027,.553,.597,.638,.103)
  form(bronze,0,1.717,.811,.517,.616,.699,-.252)
  form(green,0,2.191,1.142,.396,.795,.599,.481)
  tube(patina,[0,2.191,.984],[0,2.818,1.427],.384,.268)
  form(bronze,0,2.819,1.504,.263,.284,.353,.38)
  tube(green,[0,2.811,1.613],[0,2.224,1.819],.23,.159)
  form(green,0,2.209,1.803,.169,.158,.212)
  limb(bronze,[0,1.914,-1.453],[0,1.581,-1.851],[.103,.711,-1.501],.139,.189,.092)
  for(const s of signs){
    const dx=.292*s
    form(green,dx,1.437,-1.042,.242,.431,.355,-.461)
    const rear=s<0
    const ankle=[dx,.143,rear?-.279:-1.428]
    limb(green,[dx,1.359,-.998],[dx,.736,rear?-.897:-1.398],ankle,.224,.112,.074)
    form(bronze,dx,.085,ankle[2]+.024,.097,.085,.139)
    form(green,dx,1.582,.946,.192,.501,.339,.282)
    const front=[dx,rear?.115:.326,rear?.854:1.689]
    limb(green,[dx,1.511,.99],[dx,rear?.82:.947,rear?.961:1.921],front,.184,.119,.069)
    form(bronze,dx,front[1]-.047,front[2]+.065,.113,.09,.145,-.514)
    tube(bronze,[s*.139,2.934,1.442],[s*.184,3.202,1.512],.084,.011)
    form(ink,s*.208,2.752,1.748,.066,.047,.065)
    if(!m.near)continue
    form(ink,s*.104,2.217,1.965,.039,.066,.049)
    tube(ink,[s*.188,2.267,1.811],[s*.278,2.843,1.532],.04,.036)
    tube(ink,[s*.188,2.258,1.823],[s*.341,2.154,1.182],.028,.023)
    tube(ink,[s*.341,2.154,1.182],[s*.273,2.711,.546],.023,.029)
    range(9,.59,1.371,(z,i)=>form(patina,s*.142,2.545+.049*i,z,.137,.184,.168,-.498))
    range(5,-1.158,-.478,z=>form(patina,s*.406,2.053,z,.09,.201,.083,-.26))
  }
  // The draped saddle blanket, riding boots and long cloak are separate
  // masses, so the equestrian silhouette remains clear from either street.
  form(bronze,0,2.112,-.245,.611,.236,.849)
  form(green,0,2.294,.047,.334,.286,.328)
  form(green,0,2.781,-.012,.359,.502,.277,-.11)
  form(patina,0,3.062,-.073,.457,.243,.272)
  form(green,.073,2.507,-.214,.493,.832,.241,-.167)
  tube(bronze,[0,3.137,-.053],[0,3.496,.019],.151,.137)
  form(patina,0,3.587,.058,.204,.261,.214,-.126)
  form(bronze,0,3.708,.019,.225,.176,.228)
  form(green,0,3.515,.157,.163,.147,.135)
  for(const s of signs){
    form(bronze,s*.498,1.911,-.301,.104,.357,.553,.651)
    limb(bronze,[s*.254,2.283,.044],[s*.519,2.016,.576],[s*.567,1.432,.626],.196,.134,.088)
    form(bronze,s*.567,1.397,.716,.104,.095,.178)
    form(green,s*.378,3.051,-.013,.157,.16,.162)
  }
  limb(green,[-.37,3.043,.004],[-.525,2.947,.473],[-.575,2.995,1.05],.145,.111,.073)
  form(patina,-.573,2.988,1.093,.092,.098,.144)
  tube(green,[-.58,3.033,1.089],[-.623,3.027,1.332],.046,.022)
  limb(green,[.365,3.037,.003],[.481,2.633,.016],[.271,2.736,.541],.166,.114,.077)
  form(patina,.274,2.718,.539,.103,.102,.118)
  if(!m.near)return
  for(const s of signs){
    form(ink,s*.167,3.563,.113,.048,.079,.046)
    form(ink,s*.069,3.498,.271,.096,.022,.037)
  }
  form(green,0,3.595,.266,.049,.079,.057)
  for(let i=0;i<5;i++)m.rod(patina,[-.197,2.701+i*.092,.202],[.189,2.711+i*.092,.207],.021,6)
  m.rod(bronze,[.548,2.614,-.15],[.577,1.48,-.716],.036,6,.048)
  m.box(green,.551,2.432,-.239,.081,.056,.294)
}
function wreath(m,word){
  m.box(bronze,0,2.979,.051,1.035,.435,.119)
  m.wall(ink,0,2.971,.119,.938,.348)
  if(!m.near)return
  sign(m,gilt,word,0,2.922,.132,.096,.13,0,1.014)
  for(let i=0;i<11;i++){
    const x=i*.126-.63
    m.ball(bronze,x,2.456+.604*x*x,.119,.131,.094,.077,6,4,0,x)
    m.ball(green,x,2.406+.642*x*x,.137,.079,.087,.083,6,4,0,x)
  }
  m.ball(bronze,.733,3.028,.105,.119,.174,.115,7,4)
}
function relief(m){
  const oval=(w,r)=>ring(20,a=>[w*sin(a),r*cos(a)+(cos(a)>0?1.23:-1.23)])
  m.plan(bronze,oval(.931,.871),3.571,5.036)
  m.plan(green,oval(1.047,.989),3.465,3.636)
  m.plan(green,oval(1.019,.969),4.963,5.101)
  if(!m.near)return
  const figure=()=>{
    const h=m.random()*.226
    const c=m.shade(green,.158)
    m.ball(c,0,.988+h,0,.105,.133,.096,6,4)
    m.rod(c,[0,.192,0],[0,.843+h,0],.146,6,.111)
    for(const s of signs){
      m.rod(bronze,[s*.081,.364,.047],[s*(.056+m.random()*.097),.027,.072],.064,5,.051)
      m.rod(c,[s*.061,.722+h,.043],[s*.208,.401+m.random()*.617,.062],.051,5,.036)
    }
  }
  for(const s of signs){
    m.at(0,3.658,s*1.23,s<0?pi:0,()=>{
      range(9,-1.421,1.421,a=>m.at(.919*sin(a),0,.842*cos(a),-a,figure))
    })
    m.at(s*.929,3.658,0,-s*pi/2,()=>range(7,-1.046,1.046,x=>m.at(x,0,0,0,figure)))
  }
}
export default function mihailo(m){
  const bevel=(x,z)=>[[-x,-z+1.392],[-x,z-1.392],[-x+1.396,z],[x-1.396,z],[x,z-1.392],[x,-z+1.392],[x-1.396,-z],[-x+1.396,-z]]
  m.at(0,0,0,-42.09*rad,()=>{
    m.plan(travertine,bevel(3.359,4.479),-1.411,.119)
    for(let j=0;j<6;j++)m.plan(m.shade(ivory),bevel(3.326-j*.321,4.431-j*.277),.102+j*.183,.298+j*.183)
    m.box(travertine,0,1.697,0,2.905,1.161,5.879)
    m.box(ivory,0,2.094,0,3.131,.235,6.052)
    m.box(ivory,0,2.775,0,2.921,1.211,5.727)
    m.box(travertine,0,3.384,0,3.127,.144,5.944)
    m.box(ivory,0,3.491,0,3.298,.099,6.117)
    for(const s of signs)for(const k of signs){
      m.ball(ivory,s*1.409,1.544,k*3.031,.236,.235,.236,8,5)
      if(m.near)sconce(m,s*4.996,-.184*s-.136*k,k*5.692)
    }
    for(const s of signs){
      const words=s>0?['БЕОГРАД','СМЕДЕРЕВО','КЛАДОВО']:['СОКО','УЖИЦЕ','ШАБАЦ']
      m.at(s*1.465,0,0,-s*pi/2,()=>range(3,-1.649,1.649,(x,i)=>m.at(x,0,0,0,()=>wreath(m,words[i]))))
      m.at(0,0,s*2.881,s<0?pi:0,()=>{
        m.ball(bronze,0,2.799,.128,.394,.501,.136,8,5)
        for(const k of signs)m.ball(bronze,k*.648,2.724,.124,.186,.484,.107,8,5,0,-k*.47)
      })
    }
    relief(m)
    m.at(0,5.096,0,0,()=>horse(m))
  })
}
