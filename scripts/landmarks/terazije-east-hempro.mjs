import {rad,range} from './kit.mjs'
import {edge,inset,sash,cooler,letters,rounded,sides,ivory,steel,rail,silver,amber,doorway,rear,plant} from './terazije-east-detail.mjs'
import {display} from './storefront.mjs'

const plan=[[-15.47,-477.45],[-9.43,-463.1],[.83,-465.16],[.99,-463.49],[20.49,-465.78],[12.52,-486.56],[-6.09,-481.09]]
const cut=n=>plan.map((p,i)=>i===4||i===5?inset(p,n,-110.98*rad):p)
const stone=0xe1d8ca,lintel=0xd9cfbe,dark=0x282728,frame=0x27282a,ink=0x2c3853
function shopfront(m,w){
  const d=(w-1.308)/5
  for(let i=0;i<5;i++){
    const x=(i-2)*d
    m.at(x,-x*.022,-1.723,0,()=>{
      m.box(0x84786d,0,-.304,.985,d,.676,2.206,'b')
      m.box(dark,0,3.522,.713,d,1.019,1.923,'b')
      if(i===2||i===0)doorway(m,0,.061,1.494,d-.369,3.092,0x65625b)
      else if(i===1)m.at(0,.013,.448,0,()=>display(m,d*.991,2,1.166))
      else if(m.near){
        m.wall(0x533d2e,0,1.577,.281,d,2.967)
        for(let j=0;j<5;j++){
          const y=.196+j*.528
          m.box(0x6d5b4b,0,y,.718,d-.073,.077,.713)
          m.lit(()=>m.wall(amber,0,y+.061,1.067,d-.176,.038))
          range(7,-d*.366,d*.366,(u,k)=>{
            const c=m.shade([0xb6947b,0x595f67,0x45332f,0xe9d3bb][(k+3*j)%4],.122)
            m.box(c,u,y+.227,.888,.372,.362,.255,'b')
            m.wall(0xece2cd,u,y+.287,1.037,.263,.04)
          })
        }
        m.box(0x9a2929,0,.692,1.584,d,.203,.086,'b')
      }else m.wall(0x41484a,0,1.677,1.548,d,2.997)
      if(m.near){
        for(const s of sides)m.box(rail,s*(d*.5-.024),1.612,1.673,.081,3.193,.102,'b')
        m.lit(()=>m.wall(0xffe7bd,0,3.007,1.637,d*.913,.07))
      }
    })
  }
  m.dressed(()=>m.box(stone,-3.561,4.714,.116,w*.679,1.856,1.814,'b'),9)
  m.box(0x222222,6.988,3.724,.111,w*.354,.633,.499,'b')
  if(m.near){
    for(const x of [-10.449,-2.117,2.122,10.51]){
      m.drum(lintel,x,1.922,-.458,.277,4.689,10)
      m.drum(0x524a45,x,.18,-.458,.292,.694,10)
    }
    // Lettering from the street elevations. The ground tenants have changed over time.
    m.lit(()=>{
      rounded(m,'Deloitte',-6.414,4.12,1.56,1.196,0x17355b,.18,0,.237)
      m.wall(0x68a631,-3.069,4.245,1.56,.212,.213)
      letters(m,'EXTREME INTIMO',-6.146,3.432,.143,.361,7.418,0xf3ece0,.137)
      letters(m,'STYLE',5.907,3.761,.431,.396,6.091,ivory,.188)
      letters(m,'8',-.052,3.441,.032,.373,.666,0xc9b898,.15)
    })
    for(const s of sides)plant(m,s*1.717,.041,.361,.244)
  }
}
function bay(m,x,y,d,h,projected,i,k){
  const z=projected?.304:.064
  const cladding=projected?0x36373c:0x343537
  const col=m.shade((i+k)%3===0?0x506171:0x5d7484,.174)
  m.wall(cladding,x,y,z,d,h)
  m.reflect(()=>m.wall(col,x,y+h*.141,z+.033,d-.095,h*.694))
  if(!m.near)return
  if(m.random()<.311){
    const amt=.195+m.random()*.78
    m.wall(m.shade(0x5d686e,.214),x,y+h*.477-h*.335*amt,z+.061,d-.132,h*.669*amt)
  }
  m.box(frame,x-d*.5,y,z+.122,.137,h,.299,'btd')
  m.box(frame,x,y+h*.187,z+.118,d,.131,.251,'b')
  m.box(frame,x,y-h*.211,z+.122,d,.129,.279,'b')
  m.box(frame,x,y+h*.478,z+.123,d,.119,.212,'b')
  if(i%3===1||i%4===0)m.wall(0x35383d,x,y+h*.331,z+.091,.065,h*.288)
  if((k===3&&[0,5,8].includes(i))||(k===4&&[0,6].includes(i))||k===1&&i===5)cooler(m,x,y-h*.223,z+.246,.698)
}
function front(m,w){
  const width=w-1.378,n=12,d=width/n
  const branch=-width*.5+8.49*d
  for(const s of sides)m.dressed(()=>m.box(stone,s*(w*.5-.333),14.083,.103,.672,28.867,1.073,'b'),9)
  for(let i=0;i<n;i++){
    const x=(i+.5)*d-width*.5
    for(let k=0;k<6;k++){
      const center=i<9&&k<3
      const pitch=3.948
      const y=6.061+pitch*k
      bay(m,x,y,d,pitch-.032,center,i,k)
    }
    if(m.near)m.box(frame,x-d*.5,16.016,.176,.144,23.908,.259,'btd')
  }
  m.box(lintel,0,28.111,.261,w,.641,1.023,'b')
  for(let k=1;k<=5;k++){
    const y=4.06+3.948*k
    const start=k<4?branch:-width/2
    const span=width*.5-start
    m.box(stone,start+span*.5,y,.33,span,.389,.766,'b')
  }
  // Characteristic asymmetrical stone frame around the three-storey glazing.
  const inner=branch+w*.5,offset=-w*.5+inner*.5
  m.dressed(()=>{
    m.box(stone,offset,16.634,.811,inner,1.713,1.287,'b')
    m.box(stone,branch,10.322,.785,.586,12.801,1.322,'b')
    m.box(stone,-w*.5+.239,10.355,.794,.531,12.767,1.299,'b')
    m.box(0xe1d5c3,offset,4.678,.874,inner,1.857,1.194,'b')
  },9)
  if(m.near){
    for(const y of [4.077,16.45,17.317])m.box(0x95897b,offset,y,1.475,inner,.037,.061,'b')
    for(let i=0;i<9;i++)m.box(frame,-width*.5+i*d,10.557,.652,.139,10.242,.512,'btd')
    for(const y of [8.069,11.982])m.box(frame,offset,y,.638,inner-.699,.157,.534,'b')
    // The projecting white panel and its small light fixtures are left blank.
    m.box(rail,-3.516,9.268,1.269,5.177,1.81,1.734,'b')
    m.box(0xe3dfd1,-3.516,9.312,2.148,5.081,1.691,.134,'b')
    m.box(silver,-3.516,10.268,2.018,5.336,.152,.693)
    for(const x of [-5.268,-1.759]){
      m.box(steel,x,10.562,1.827,.068,.49,.089)
      m.box(ink,x,10.707,1.977,.432,.117,.351)
    }
  }
  m.box(0x744648,0,28.771,.274,w-1.389,.972,.129,'b')
  m.box(silver,0,29.394,.294,w-1.392,.057,.079)
  if(m.near){
    range(13,-width*.5,width*.5,x=>m.box(rail,x,28.927,.229,.042,.984,.071))
    range(5,-width*.381,width*.381,x=>sash(m,x,29.699,-2.027,3.228,1.566,{parts:3,frame:0x988874,sill:false}))
    m.drum(steel,-8.672,32.117,-5.896,.043,4.182,7)
    m.box(steel,-8.672,33.872,-5.896,1.248,.059,.116)
  }
}
export default function hempro(m){
  m.at(-16.505,0,476.17,0,()=>{
    m.dressed(()=>{
      m.plan(0x88786a,cut(1.825),-1.235,4.066)
      m.plan(0x8b8176,plan,4.041,28.254,0x766e67)
      m.plan(0xcabfb0,cut(2.11),28.221,30.842,0x999386)
    },9)
    edge(m,plan[4],plan[5],w=>{
      front(m,w)
      shopfront(m,w)
    })
    rear(m,plan,[[0,1],[1,2],[2,3],[3,4],[5,6],[6,0]],6,3.86,6.474)
  })
}
