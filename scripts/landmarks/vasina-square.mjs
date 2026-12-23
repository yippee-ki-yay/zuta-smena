// Isay Weinfeld's Square Nine. Five rows of seven deep window reveals
// with weathered bronze planters. Recesses sit inside the surveyed line.
import {section,range,both,ink,mould,crown,retail,glassPanel,door,sash,plant,address,light,iron,zinc,pi,cream,hotelLamp} from './vasina-kit.mjs'
const stone=0xe2d7c3,timber=0x644038,travertine=0xbe855b,bronze=0x5e7b74
function pot(m,x,y,z,w,k){
  m.box(bronze,x,y+.049,z-.213,w,.369,.453,'bd')
  if(!m.near)return
  m.box(0x405956,x,y+.24,z-.038,w+.043,.035,.076)
  for(let j=0;j<7;j++){
    const u=x+w*(j-3)*.128
    const h=.337+m.random()*.162
    m.ball(m.shade(0x5c7340,.143),u,y+h-.125,z-.158,.156,.145,.146,5,3)
    if((k+2*j)%5===1){
      const l=.09+m.random()*.392
      m.rod(0x596734,[u,y+.323,z-.067],[u+.126,y-l,z+.027],.034,4)
      for(let i=0;i<7;i++)m.ball(m.shade(0x65783b,.177),u+.121*i/7+.054*Math.sin(3*i),y+.291-i*(l+.28)/7,z+.033,.076,.096,.047,4,2)
    }
  }
}
function grids({m,w,l,r,y,h,b}){
  const end=r-3.447,main=end-l,x=(end+l)/2
  const z=-1.373
  // Recessed carriage entrance and the laterally separated guest doors.
  m.dressed(()=>{
    m.box(travertine,x-4.922,(b+4.247)/2,-.69,main-9.844,4.247-b,1.386,'b')
    m.box(travertine,x+4.922,(b+4.247)/2,-.69,main-9.844,4.247-b,1.386,'b')
    m.box(travertine,x,3.809,-.683,main,.922,1.381,'b')
    m.box(stone,x,4.753,-.675,main,1.028,1.38,'b')
  },2)
  mould(m,x,1.828,z,4.83,3.539,.186,0x5f3c2e)
  door(m,x,y(x)+.081,z+.241,2.785,3.062-y(x),timber,0x362b26)
  m.wall(0xd2b889,x-1.848,1.775,z+.272,.617,.519)
  for(const d of both){
    const u=x+d*3.119
    m.box(0x402f2a,u,2.509,.119,.422,.496,.267)
    m.lit(()=>m.wall(0xffdba5,u,2.511,.267,.343,.404))
    m.lit(()=>m.box(0xffdea8,x+d*.884,3.316,-.628,1.577,.035,.075))
    if(m.near)range(3,u-1.26,u+1.26,k=>m.wall(0xa2755a,k,1.795,.024,.02,3.136))
  }
  ink(m,'SQUARE',x+4.627,2.214,.088,1.241,.171,0x413329,{lit:false,space:.145})
  ink(m,'NINE',x+4.627,1.961,.089,1.241,.172,0x413329,{lit:false,space:.212})
  const pitch=(main-2.122)/7,height=3.335
  m.dressed(()=>{
    for(let f=0;f<5;f++){
      const bot=5.241+f*height
      mould(m,x,bot+2.608,z,main,1.542,1.41,stone)
    }
    for(const d of both)mould(m,x+d*(main*.5-.558),13.012,z,1.122,16.054,1.412,stone)
    mould(m,x,h-.482,z,main,.975,1.41,stone)
  },2)
  for(let j=0;j<7;j++){
    const u=l+1.061+pitch*(j+.5)
    for(const d of both)mould(m,u+d*(pitch*.5-.125),12.723,z,.251,15.092,1.415,stone)
    for(let f=0;f<5;f++){
      const bot=5.241+f*height
      const ew=pitch-.506
      mould(m,u,bot+.94,z,ew,1.924,.377,timber)
      m.reflect(()=>m.wall(m.shade(0x50565a,.178),u,bot+.967,-.948,ew-.145,1.748))
      for(const d of both)mould(m,u+d*(ew/2-.016),bot+.942,-1.107,.038,1.983,1.112,timber)
      if((j+f*7)%6===1)m.wall(0x9a9385,u,bot+1.618,-.925,ew-.154,.539)
      pot(m,u,bot,.08,ew-.016,j+f*7)
    }
  }
  const u=end+1.749
  m.wall(0x27201e,u,1.142,-1.284,3.484,4.328)
  m.box(0x2b2522,u,3.739,-.68,3.487,.478,1.395)
  m.rod(0x1f1b18,[end+.215,y(end)+.032,-.431],[end+.215,1.294,-.431],.112,7)
  m.box(0xdfd7b9,u,1.221,-.433,3.379,.14,.102)
  if(m.near)range(5,end+.261,r-.293,k=>m.wall(0x83362a,k,1.221,-.367,.286,.146))
  m.dressed(()=>mould(m,u,(h+4.02)/2,z,3.422,h-4.018,1.36,timber),6)
  for(let i=0;i<5;i++)glassPanel(m,u-.271,5.329+i*height,6.916+i*height,.036,1.496,0x574b49,0x3c302e,0,1)
  if(m.near)range(34,end+.143,r-.122,k=>m.wall(0x422e28,k,(h+4.058)*.5,.019,.017,h-4.02))
  m.box(timber,u,h-.001,-5.615,3.412,h*.133,11.206)
  m.box(0x475346,x,h+.048,-3.728,main,.305,1.22)
  if(m.near)range(25,l+.381,end-.381,u=>m.ball(m.shade(0x4d5735,.107),u,h+.242,-3.712,.438,.43,.39,5,3))
}
export default function build(m){
  section(m,'square',plot=>{
    const a=plot(393274194,{ref:4,h:22.589,c:stone,manual:true})
    const q=a.loop.map(([x,z],i)=>i===4||i===5?[x-1.034,z+1.169]:[x,z])
    m.dressed(()=>m.plan(stone,q,a.floor+a.b,a.top,0x696460),2)
    a.side(4,5,grids)
    a.side(5,6,F=>{
      const {w,l,r}=F
      m.dressed(()=>mould(m,0,15.22,.02,w,16.879,.235,timber),6)
      if(m.near)range(86,l+.036,r-.036,u=>m.wall(0x482b26,u,15.224,.278,.019,16.86))
    })
    a.rear([0,1,7,8],6,2.976,2.123)
    const b=plot(393274190,{h:8.211,ref:4,c:0xd2bfac,finish:2,roof:0x825541})
    b.side(4,5,F=>{
      const {l,r,w,h,y}=F
      retail(F,[['',2.227,'portal',0xb6afa4,cream,{number:'11'}],['',11.712,'cafe',0x33302b,0xebe1ce,{awning:0x292c2a,frame:0x394139}]],3.817)
      mould(m,0,3.937,0,w,.184,.294,light)
      range(5,l+1.622,r-1.622,(x,j)=>{
        sash(m,x,5.842,.028,1.524,2.183,{n:2,brow:true,frame:0x664e43,trim:light,fan:true,reveal:true})
        if(j===0||j===4)plant(m,x,y(x,1.45),1.457,.38)
      })
      crown(F,h,0xd9c7ae,.491)
      m.face(0x8a4935,[l,h+.016,.021],[r,h+.016,.021],[r-1.62,h+2.116,-6.186],[l+1.659,h+2.116,-6.186])
    })
    b.rear([0,1,5],2,3.243,2.439)
  })
}
