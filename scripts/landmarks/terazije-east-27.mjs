import {range,rad} from './kit.mjs'
import {edge,inset,sash,cooler,letters,sides,ivory,amber,brown,black,steel,rail,doorway,rear,plant,terrace,storefrontStrip,rounded} from './terazije-east-detail.mjs'

const limestone=0xdacbb7,cream=0xd9c7ae,pale=0xe6d8c3,sepia=0x86725e,dark=0x4e463d
const plan=[[100.47,-360.14],[103.97,-350.06],[115.48,-316.42],[129.04,-321.03],[124.66,-333.51],[117.18,-354.9],[113.38,-364.35]]
const floor=[inset(plan[0],2.88,71.06*rad),inset(plan[2],2.88,71.06*rad),...plan.slice(3)]
const attic=[inset(plan[0],1.28,71.06*rad),inset(plan[2],1.28,71.06*rad),...plan.slice(3)]

function arcade(m,w){
  const cream=0xd5c4a9,green=0x29503a
  const n=12,d=w/n
  m.box(0x706559,0,5.166,-1.373,w,.194,3.19)
  m.dressed(()=>m.box(0xe0d1bc,0,5.614,-1.218,w,1.101,3.255,'b'),9)
  for(let i=0;i<n;i++){
    const x=(i+.5)*d-w*.5
    m.at(x,.014*x,0,0,()=>{
      m.box(0xb6a58b,0,-.278,-1.248,d,.628,3.541,'b')
      m.at(0,0,-2.796,0,()=>storefrontStrip(m,d,2.532,5.062,3))
      if([0,2,4,7,10].includes(i))doorway(m,0,.067,-2.541,d*.807,3.126,black)
      m.drum(0xbeae99,-d*.5,2.462,-.274,.339,5.721,m.near?12:6)
      if(!m.near)return
      m.drum(cream,-d*.5,4.974,-.274,.363,.216,10)
      m.drum(sepia,-d*.5,.179,-.274,.351,.311,10)
      m.lit(()=>m.wall(amber,0,4.623,-1.866,1.261,.061))
      for(const s of sides)m.box(black,s*d*.471,2.522,-2.644,.065,5.031,.106,'b')
    })
  }
  if(!m.near)return
  // Separate restaurant and offices behind a shared stone colonnade.
  m.box(0x534739,-18.328,3.846,-2.417,8.489,.947,.286)
  letters(m,'INTERKOMERC',-18.328,3.887,-2.243,.433,8.163,0xede2cb,.113)
  m.box(green,-11.529,3.481,-2.251,7.528,.727,.236)
  m.lit(()=>letters(m,'BURRITO MADRE',-11.493,3.527,-2.106,.419,7.129,ivory,.164))
  for(const x of [-11.38,-2.294]){
    const w=6.118,y=3.754+.014*x
    m.face(0xeee1c6,[x-w/2,y+.666,-.497],[x-w/2,y,2.662],[x+w/2,y,2.662],[x+w/2,y+.666,-.497])
    m.face(0xa9987b,[x-w/2,y+.636,-.497],[x+w/2,y+.636,-.497],[x+w/2,y-.032,2.662],[x-w/2,y-.032,2.662])
    for(const s of sides){
      m.rod(rail,[x+s*w*.492,y-1.903,2.741],[x+s*w*.492,y,2.689],.047,5)
      m.rod(rail,[x+s*w*.492,y,2.676],[x+s*w*.492,y+.689,-.457],.049,5)
      m.rod(rail,[x+s*w*.492,y-1.986,2.741],[x+s*w*.492,y-3.834,2.741],.046,5)
    }
    m.box(0xf5ecda,x,y-.179,2.682,w,.439,.129,'b')
    letters(m,'FRESH MEXICAN FOOD',x,y-.155,2.794,.161,w*.824,green,.151)
    for(const s of sides){
      plant(m,x+s*2.733,y-3.777,3.226,.392)
      terrace(m,x+s*1.081,y-3.753,1.444,0)
      m.box(0x442f27,x+s*1.234,y-2.912,2.857,2.281,.292,.339)
      for(let j=0;j<4;j++)m.ball(m.shade(0x5a743f,.171),x+s*(.377+j*.555),y-2.626,2.868,.411,.241,.253,6,3)
      m.box(rail,x+s*1.234,y-3.666,2.857,2.219,.051,.082)
      for(const end of sides)m.box(rail,x+s*1.234+end*1.043,y-3.363,2.863,.047,.823,.059)
    }
  }
  for(let i=0;i<3;i++){
    const x=-13.811+i*1.776
    m.lit(()=>m.wall(0xe9ddb2,x,1.633,-2.517,1.322,1.064))
    for(let j=0;j<4;j++)m.wall(0x2d5437,x,1.312+j*.191,-2.469,1.018,.034)
  }
  m.box(0x5f4839,-5.831,3.186,-2.382,3.12,1.377,.159)
  m.box(0x273e46,-5.831,2.618,-2.259,1.827,.463,.083)
  letters(m,'TERAZIJE 27',-5.831,2.626,-2.181,.128,1.736)
  letters(m,'GIMNAZIJA PLUS',-5.831,3.437,-2.246,.183,3.055)
  letters(m,'REAL ESTATE',-5.831,3.031,-2.246,.124,2.854)
  for(let i=0;i<4;i++){
    const x=4.569+i*1.233,col=[0x224769,0x16467e,0x275a55,0x295b9e][i]
    m.box(col,x,1.522,-2.294,1.17,2.549,.834)
    m.box(0xadb1ad,x,1.367,-1.848,.985,1.965,.355,'b')
    m.wall(0x2f3734,x,1.616,-1.649,.63,.429)
    m.lit(()=>m.wall(0x83bdc9,x,1.63,-1.615,.518,.334))
    m.box(0x414443,x,1.127,-1.638,.384,.064,.193,'b')
    m.box(0x4b5050,x,.838,-1.629,.598,.077,.164,'b')
    letters(m,['HALK','AIK','ПОШТА','ERSTE'][i],x,2.577,-1.836,.132,1.035)
  }
  m.box(0x443f33,16.617,3.783,-2.373,10.744,.89,.352,'b')
  m.lit(()=>rounded(m,"McDonald's",16.617,3.519,-2.148,.67,ivory,.144,0,.206))
  m.lit(()=>rounded(m,"McDonald's",16.12,5.272,.478,.896,0xf8f8f5,.176,0,.227))
  for(const s of sides){
    const x=16.12+s*4.723
    m.lit(()=>{for(const j of sides)m.arch(0xffc21e,x+j*.239,5.318,.587,.187,.668,.108,.21,11)})
    const u=16.12+s*5.798
    m.box(black,u,1.929,-2.231,1.377,2.369,.173,'b')
    for(const k of sides){
      m.lit(()=>m.wall(k>0?0xa63523:0xb65226,u,1.929+k*.561,-2.104,1.274,1.036))
      for(let j=0;j<3;j++)m.wall(j===1?0x5f3820:0xf5b052,u,1.908+k*.561+j*.122,-2.067,.749-.031*j,.106)
      letters(m,'MENU',u,1.623+k*.561,-2.054,.116,.711,ivory,.129)
    }
  }
}
function upper(m,w){
  const cols=12,width=w-9.41,d=width/cols
  for(const s of sides){
    m.dressed(()=>m.box(limestone,s*(w*.5-2.342),15.828,.37,4.699,19.417,.842,'b'),9)
    for(let i=0;i<6;i++){
      const x=s*(w*.5-2.348),y=7.412+i*3.157
      sash(m,x,y,.827,1.819,1.594,{frame:sepia,cross:false,blinds:.788,blindCol:0x977456,sill:pale})
      if(m.near&&i%3)cooler(m,x+s*.922,y-1.076,.94,.787)
    }
    if(m.near){
      m.box(steel,s*(w*.5-4.599),15.873,.832,.083,19.413,.089,'b')
      range(6,6.526,22.692,y=>m.wall(0xbeab95,s*(w*.5-2.34),y,.793,4.648,.019))
    }
  }
  for(let i=0;i<cols;i++){
    const x=(i+.5)*d-width*.5
    for(let k=0;k<6;k++){
      const y=7.41+k*3.157
      const f=k<2?.224:.064
      m.dressed(()=>m.box(m.shade(cream,.051),x,y+.205,f,d,3.162,.195,'bt'),9)
      sash(m,x,y,f+.146,1.991,1.694,{frame:0xbfb6a6,blindCol:0x907461,blinds:.773,cross:false,sill:0xbeae99})
      if(m.near&&m.random()<.428)cooler(m,x+.706,y+1.162,f+.196,.738)
    }
    const u=x-d*.5
    m.box(pale,u,9.077,.48,.516,5.938,.898,'b')
    m.box(pale,u,18.552,.334,.347,12.392,.651,'b')
    if(m.near)m.box(cream,u,12.476,.557,.529,.486,.788,'b')
  }
  m.box(pale,width*.5,9.079,.48,.514,5.956,.892,'b')
  m.box(cream,0,12.359,.57,width,.844,1.038,'b')
  m.box(pale,0,24.693,.66,w,1.235,1.524,'b')
  m.box(sepia,0,25.374,.322,w,.196,1.876,'b')
  m.box(0xaf9580,0,25.868,-.517,w,1.036,1.369,'b')
  m.box(0xb6a18e,0,27.413,-.162,w,.239,2.377,'b')
  if(!m.near)return
  m.lit(()=>letters(m,'INTERKOMERC',-7.963,12.388,1.198,.567,13.746,0xf0ede6,.151))
  for(let i=0;i<14;i++){
    const x=(i-6.5)*w/14
    sash(m,x,26.727,-1.171,w/14-.267,1.247,{frame:brown,blinds:.288,cross:false})
    m.box(0x917257,x-w/28,26.694,-.652,.253,1.394,1.511)
    m.box(steel,x,27.697,-.992,w/14-.123,.128,1.261)
  }
}
export default function terazije27(m){
  m.at(-107.975,0,338.28,0,()=>{
    m.dressed(()=>{
      m.plan(0x87735e,floor,-1.722,5.213)
      m.plan(limestone,[plan[0],plan[2],...plan.slice(3)],5.145,25.234,0xb2a591)
      m.plan(0xac9b8a,attic,25.22,27.52,0xb1aca2)
      m.plan(0x826e59,[plan[0],plan[2],floor[1],floor[0]],5.109,5.254)
    },9)
    edge(m,plan[0],plan[2],w=>{
      arcade(m,w)
      upper(m,w)
      m.box(0x8f8a82,0,28.095,-6.4,17.044,1.269,5.738)
      m.box(0xc4bcb3,0,28.776,-6.4,17.275,.141,5.986)
      if(m.near)range(9,-7.732,7.732,x=>m.box(rail,x,28.133,-3.458,1.261,.799,.15))
    })
    rear(m,plan,[[3,4],[4,5],[5,6]],6,3.195,7.282)
  })
}
