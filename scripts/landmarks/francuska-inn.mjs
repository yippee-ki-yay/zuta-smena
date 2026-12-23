// Belgrade Inn and the adjoining terracotta townhouse. The hotel windows
// are set behind a projecting grid, with alternating coloured light strips.
import {plots,parcel,interior,sash,bays,ledge,ink,doorway,plaque,both,pi,
  rail,rear,iron,steel,stone,amber,trim,bone,
  pilaster,barred,blockwork,pitched} from './francuska-kit.mjs'
const origin=[226,-894], sand=0xd5cbb9, inlay=0xe6decd, black=0x302f32
const brick=0xa66048, relief=0xd9ab7d, plinth=0x86705c, walnut=0x50392e

function street(m,w,g){
  const x=-w*.5+1.84
  m.box(black,0,4.222,.426,w,.767,.917,'b')
  ink(m,'HOTEL',x,4.249,.911,2.819,.54,bone,{space:.091})
  ink(m,'Lumière',.596,4.212,.913,4.458,.437,0xdbc599,{font:'serif',slant:.105})
  m.dressed(()=>m.box(0xab9f8c,0,1.493,.135,w,4.667,.294,'b'),2)
  const low=g(x,.329)
  m.at(x,low,.249,0,()=>{
    doorway(m,0,0,.111,2.857,3.698-low,0x79614b)
    for(const s of both){
      m.box(0xc2b49b,s*1.522,1.438,.157,.223,4.12,.61,'b')
      if(m.near)m.lit(()=>m.wall(amber,s*1.434,1.833,.492,.036,3.647))
    }
    plaque(m,-1.586,2.206,.507,.335,.369,0x33465a,'11',bone)
    if(m.near){
      m.lit(()=>m.wall(0xb89060,0,3.372,.195,2.755,.183))
      m.box(0x817973,0,.113,.224,3.113,.187,.787)
    }
  })
  // Wide display panes with a bar and lights seen from the kerb.
  const span=w-7.106
  m.at(.11,0,.295,0,()=>bays(span,2,(u,d,j)=>{
    m.at(u,.577,0,0,()=>{
      interior(m,d-.216,3.218,.75,j,'hotel')
      m.box(0x42362f,0,-.403,.338,d-.043,1.374,.69,'bd')
      if(m.near){
        m.box(0x907054,0,.439,.358,d-.267,.089,.594,'b')
        for(let k=-2;k<=2;k++){
          const x=.812*k
          m.box(0x4c403b,x,.227,.602,.435,.431,.144,'bd')
          m.wall(0x9b7555,x,.223,.697,.357,.256)
          m.drum(0xa67c4c,x,2.599,.568,.231,.125,9,.298)
          m.lit(()=>m.ball(0xdeb56e,x,2.48,.598,.103,.113,.122,7,4))
        }
        m.lit(()=>m.wall(0xe1b875,0,-.271,.748,d-.264,.058))
      }
      for(const s of both)m.box(black,s*(d*.5-.054),1.635,.484,.11,3.24,.67,'btd')
    })
  },0))
  sash(m,w*.5-1.787,2.677,.321,2.901,1.41,{parts:3,frame:iron,blinds:.174})
  m.at(-w*.5+.713,7.802,1.053,-pi*.5,()=>{
    m.box(black,0,0,0,1.24,5.737,.167)
    for(const a of [0,pi])m.at(0,0,0,a,()=>{
      ink(m,'B',0,2.09,.112,.661,.776,0xbd9e58,{font:'serif'})
      for(const [j,c]of [...'BELGRADE INN'].entries()){
        if(c!==' ')ink(m,c,0,1.319-.342*j,.107,.451,.261,bone,{font:'book'})
      }
      m.lit(()=>m.wall(0xc8b287,0,-2.686,.126,.787,.041))
    })
  })
}

function chromatic(m,w){
  m.box(0xc4bead,0,7.61,.139,w-.407,6.541,.427,'btd')
  const colors=[0x4575b1,0x49a478,0x4058af,0xc19554,0x8064a5,0x468599,0x397caa,0x3e995f]
  bays(w,4,(x,b,j)=>{
    const d=b*.229
    for(let k=0;k<2;k++){
      const y=6.042+3.057*k, c=colors[j+(1-k)*4]
      for(let i=0;i<4;i++){
        const u=x+d*(i-1.5), accent=i===1+k%2
        sash(m,u,y,.384,d-.136,2.21,{parts:1,frame:stone,cross:false,blinds:.267,sill:false})
        if(accent){
          m.lit(()=>{
            m.wall(c,u,y,.473,d-.253,2.078)
            if(m.near)m.wall(0xb19f8c,u-.311,y,.506,.054,2.084)
          })
        }
        if(m.near){
          m.box(inlay,u-d*.5,y+.045,.554,.119,2.965,.427,'btd')
          m.box(trim,u,y-1.153,.521,d-.11,.15,.331,'b')
          m.box(sand,u,y+1.197,.525,d-.07,.229,.367,'b')
        }
      }
    }
    m.box(inlay,x+b*.481,7.608,.358,.207,6.489,.792,'btd')
    if(m.near&&j!==0)m.lit(()=>m.wall(0xc5af7b,x-b*.512,7.694,.801,.053,6.004))
  },.316)
  ledge(m,w-.512,10.811,.854,.224,inlay)
}
function upper(m,w){
  for(let k=0;k<2;k++){
    const y=12.293+3.237*k
    bays(w,4,(x,b,j)=>{
      const wide=j===1||j===2
      m.box(wide?0xb5ad9f:sand,x,y,.118,b,3.271,.307,'btd')
      sash(m,x,y,.278,b*(wide?.798:.664),1.689,{frame:bone,parts:3,blinds:.413,cross:false})
      if(!wide)return
      m.box(0xd5c9b7,x,y-1.036,.426,b-.045,.571,1.031,'b')
      m.box(black,x,y-.679,.879,b-.036,.057,.093)
      if(m.near&&k===0)bays(b,8,u=>{
        m.ball(m.shade(0x526334,.183),x+u,y-.677,.756,.264,.203,.264,5,3)
      },.083)
    },.057)
  }
  ledge(m,w,17.217,.561,.217,trim)
  m.box(0xe5dcc7,0,18.481,-3.177,w-.477,2.723,5.294,'bd')
  bays(w,5,(x,b)=>sash(m,x,18.461,-.516,b*.716,1.381,{frame:trim,parts:3,blinds:.14}),.522)
  m.box(0x62676a,0,19.811,-3.031,w-.062,.203,6.19,'d')
  // Sloped metal-framed collectors, seen against the terracotta roof.
  for(let i=-2;i<=2;i++){
    const x=i*1.441
    m.face(0x445264,[x-.687,19.953,-1.823],[x+.687,19.953,-1.823],
      [x+.687,21.316,-3.211],[x-.687,21.316,-3.211])
    if(m.near)m.rod(steel,[x,19.878,-3.38],[x,21.312,-3.23],.054,4)
  }
}
function red(m,w,g){
  blockwork(m,w,-1.195,.916,plinth,4,.138)
  for(const s of both)pilaster(m,s*(w*.5-.216),.952,12.119,.278,brick,.206)
  bays(w,4,(x,b,j)=>{
    const right=j===3
    if(right){
      doorway(m,x,g(x),.141,1.719,3.006,walnut)
      ledge(m,2.185,3.039,.521,.185,brick,x)
      plaque(m,x,2.901,.561,.411,.246,0x85563b,'13',bone)
    }else{
      sash(m,x,2.566,.128,1.446,2.811,{frame:walnut,sill:plinth,blinds:.4})
      barred(m,x,1.627,.291,1.371,.651,.194)
    }
    for(let k=0;k<2;k++){
      const y=6.438+3.483*k
      const balcony=j>=2
      const h=balcony?2.663:2.197
      sash(m,x,y,.147,1.426,h,{frame:walnut,blinds:.579,blindCol:0x847064})
      if(m.near){
        for(const s of both)m.box(0x8d503d,x+s*.812,y,.171,.131,h+.227,.26,'b')
        m.box(0x844d3d,x,y+h*.5+.037,.159,1.694,.179,.257,'b')
      }
    }
    if(j<2)for(let k=0;k<2;k++)for(const s of both){
      const u=x+s*.377,y=4.642+3.513*k
      m.wall(relief,u,y,.105,.653,.859)
      if(m.near){
        m.wall(0x9b5f47,u,y,.127,.47,.696)
        m.wall(relief,u,y,.147,.238,.522)
      }
    }
    m.arch(relief,x,.946,.163,.481,.221,.086,.128,9)
  },.535)
  for(let i=0;i<2;i++){
    rail(m,w*.221,5.062+3.484*i,.171,w*.437,0x362d28,.831,.941)
    ledge(m,w*.436,5.019+3.485*i,1.243,.209,brick,w*.221)
  }
  ledge(m,w,12.213,.421,.254,0x6f4940)
  pitched(m,w,12.343,5.514,0x674d45,2.431)
  for(const s of both){
    m.box(0x62534c,s*w*.252,13.093,-1.678,2.739,1.837,2.591,'d')
    sash(m,s*w*.252,13.136,-.37,1.694,1.032,{frame:bone,blinds:.174,sill:false})
    m.box(0x53443a,s*w*.252,14.067,-1.682,2.931,.128,2.927)
  }
}
export default function build(m){
  parcel(m,origin,plots[392954546],[1,2],17.229,sand,(front,side)=>{
    front((w,g)=>{street(m,w,g);chromatic(m,w);upper(m,w)})
    rear(m,side,[[3,0]],4,3.22,5.956)
  })
  parcel(m,origin,plots[392954547],[2,3],12.254,brick,(front,side)=>{
    front((w,g)=>red(m,w,g))
    rear(m,side,[[6,7],[7,0]],3,3.462,2.622)
  })
}
