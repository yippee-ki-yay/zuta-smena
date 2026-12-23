// Hotel Slavija I as photographed in November and December 2026. Compare the
// differently sized vertical fins on the opposite long elevations. The larger
// ad wraps and freestanding ad cube from 2024 have been removed at this stage.
import {pi,range,mix,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {towerAnchor,facade,glass,mullions,glazing,baguette,disc,graphite,steel,white,faces} from './slavija-east-kit.mjs'
const base=[[554.94,876.29],[556.96,881.39],[565.48,902.94],[568.71,911.1],[587.11,903.79],[597.89,889.56],[591.32,884.55],[564.69,864.24]]
const yaw=Math.atan2(16.88,23.15)
const lightGrey=0xbdc2c3,darkSteel=0x253442,bandCol=0x40484f
const tall=28.695,short=14.998
const down=8.94,floors=15,rise=2.991,high=down+rise*floors

function curtain(m,w,n,side){
  const long=w===tall
  const dw=w/n,dh=rise/2
  const s=side===0?0:side===1?.156:side===2?.055:.21
  // Deep desaturated blue at street level. Reflections grow lighter above the
  // local skyline. Individual panels have slightly different tints.
  const color=(h,x)=>mix(0x3e5365,mix(0x6485a7,0x9bb7cc,s),Math.min(1,Math.max(.03,(h-9+Math.sin(.47*x)*1.5)*.043)))
  if(m.near){
    for(let j=0;j<floors*2;j++){
      const y=down+dh*(j+.5)
      for(let i=0;i<n;i++){
        const x=-w*.5+dw*(i+.5)
        if(j>=floors*2-2&&i>0&&i<4&&(side===1||side===2)){
          m.wall(tint(0x39404b,j===floors*2-1?.49:.93),x,y,0,dw,dh)
          continue
        }
        const open=j%2!==0&&i%3!==2&&m.random()<(side===1||side===2?.129:.033)
        const c=m.shade(color(y,x),.029)
        glass(m,x,y,.012,dw,dh,tint(c,j%2?1.018:.991),open)
        // Small changes in glazing pressure can be seen in the reflection.
        if(m.random()<.054)m.wall(tint(c,1.08),x,y+dh*.374,.021,dw-.1,.047)
      }
    }
  }else{
    for(let i=0;i<3;i++){
      const y=down+rise*5*(i+.5)
      m.reflect(()=>m.wall(color(y,0),0,y,.012,w,rise*5,4,2))
    }
  }
  mullions(m,w,high-down,down,n,floors*2,.012,0x80919e,.046)
  m.box(darkSteel,0,down-.075,.017,w,.122,.235,'b')
  m.box(darkSteel,0,high-.067,.04,w,.116,.199,'b')
  if(!long)return
  // The south bank of fins is part-installed, with several gaps between
  // short upper blades and their long lower counterparts.
  for(let i=1;i<n;i++){
    if(side===2&&i<26)continue
    if(side===0&&i<12)continue
    const x=-w*.5+i*dw
    const rib=(from,to,depth)=>{
      const bottom=down+from*rise,top=down+to*rise
      m.box(darkSteel,x,.5*(bottom+top),.097+depth/2,.112,top-bottom,depth,'b')
      if(!m.near)return
      m.wall(0x758797,x,.5*(bottom+top),.107+depth,.065,top-bottom)
      for(let j=Math.ceil(from)+1;j<to;j+=2)m.wall(0x151f2a,x,down+rise*j,.118+depth,.11,.028)
    }
    const d=.43+.32*(Math.sin(.38*i)+1)/2
    if(i<18)rib(.05,10.97,d)
    else if(i>=21&&i<=23){
      rib(.07,5.6+(23-i)*.43,d)
      rib(7.26,10.71,d)
      rib(12.46-(i-21)*.55,15,d)
    }else rib(.06,15,d)
  }
}

function crown(m){
  // This raw concrete parapet and projecting rods remain unfinished.
  m.box(0x454644,0,high+.29,0,tall-.8,.45,short-.59,'d')
  m.dressed(()=>m.box(0xa39e91,0,high+.56,0,tall-.85,1.1,short-.59,'d'),3)
  m.box(0x817b75,0,high+1.112,0,tall-.96,.085,short-.73,'d')
  m.box(0x44484b,1.2,high+1.13,0,14,.112,6,'d')
  m.box(0x878584,.26,high+1.64,.04,8.04,1.06,4.35,'d')
  if(!m.near)return
  for(const i of [-3.33,2.18,10.48]){
    m.rod(0x303233,[i,high+1,5.1],[i,high+3.22,5.1],.059,5)
    m.rod(0x56524a,[i+.41,high+1,5.1],[i,high+3.12,5.1],.042,4)
  }
  for(const s of faces)for(let i=0;i<13;i++){
    m.box(0xe3ddcf,-11.94+i*2,high+.91,6.99*s,1.77,.139,.386,'d')
  }
}

function truss(m,w,y,z,d=.73){
  for(const a of [-d/2,d/2])m.box(steel,0,y+a,z,w,.1,.122,'b')
  if(!m.near)return
  const pieces=Math.ceil(w/.64)
  for(let i=0;i<pieces;i++){
    const x=-w/2+w*i/pieces
    const a=i%2?-d*.5:d*.5
    baguette(m,lightGrey,[x,y+a,z+.045],[x+w/pieces,y-a,z+.045],.067)
    if(!(i%2))m.wall(steel,x,y,z+.023,.057,d)
  }
}

function playbill(m,x,y,w,style){
  const surface=[0x243458,0x351f28,0xcad1cd,0x202730,0x795344][style]
  const paint=[0x99c0e8,0xdf8145,0x142949,0xc6b594,0xf2d587][style]
  m.wall(surface,x,y,.423,w-.019,.816)
  for(let k=0;k<3;k++)m.wall(paint,x,y+.281-k*.06,.434,(w-.129)*(1-.13*k),k===0?.059:.033)
  if(style===3){
    for(let j=0;j<3;j++){
      const u=x+(j-1)*w*.23
      disc(m,paint,u,y+.029,.447,.052,6)
      m.wall(0x9a3836,u,y-.113,.442,w*.21,.173)
    }
  }else{
    disc(m,style===0?0xcaa482:paint,x-.046,y-.042,.445,.119,8)
    m.tri(0x955743,[x-.15,y-.245,.456],[x+.134,y-.226,.456],[x-.051,y-.066,.456])
    m.wall(paint,x+.141,y-.066,.445,.051,.276)
  }
  m.wall(style===2?0x383e43:0xdfe1d6,x,y-.303,.44,w*.701,.037)
}
function frame(m,w,g){
  // The heavy floor slab has a rough cast edge and exposed rust streaks.
  m.box(0xc8bdaa,0,3.941,.043,w,.693,.099,'b')
  const n=Math.round(w/1.358)
  for(let j=0;j<n;j++){
    const x=w*((j+.5)/n-.5)
    m.wall(0x877762,x,3.969,.104,.03,.636)
    for(let k=0;k<3;k++){
      const u=x+(m.random()-.5)*1.015,d=m.random()*.54+.14
      const c=m.shade(0x93775b,.137)
      m.tri(c,[u-.049,4.291,.125],[u+.03,4.296-d,.125],[u+.078,4.291,.125])
    }
  }
  const trusses=4
  for(let j=0;j<trusses;j++){
    const u=w*(j/trusses-.5),v=u+w/trusses
    m.box(0xb2b6b3,(u+v)*.5,8.133,-1.704,v-u-.052,.096,3.321,'tb')
    for(let k of [-.046,-2.223]){
      m.rod(0x35404b,[u,8.023,k],[v,8.023,k-1.933],.052,4)
      m.rod(0x35404b,[v,8.023,k],[u,8.023,k-1.933],.052,4)
    }
    m.box(0x495354,u,8.019,-1.774,.158,.177,3.522,'tb')
  }
  // Scaffold tower with timber boards, temporary rail and yellow platform.
  const x=-1.368,y=g(x)-.079
  m.at(x,0,-1.563,0,()=>{
    for(let side of faces){
      m.rod(0xb05b3a,[side*.992,y,-.519],[side*.992,7.163,-.519],.047,5)
      m.rod(0xa3513a,[side*.992,y,.519],[side*.992,7.163,.519],.047,5)
      for(let i=0;i<9;i++)m.box(0x797775,side*.992,4.508+i*.328,0,.056,.047,1.069)
    }
    for(let i=0;i<3;i++){
      const a=1.462+i*2.357
      m.box(0xaa8660,0,a,0,2.199,.087,1.091)
      m.rod(0x97523a,[-.984,a,.527],[.984,a+1.333,.527],.039,5)
      m.rod(0x97523a,[.984,a,.527],[-.984,a+1.333,.527],.039,5)
    }
  })
  const arm=0xd58b36
  m.rod(arm,[-5.635,.391,-1.091],[-3.171,2.732,-1.101],.153,5)
  m.rod(arm,[-3.171,2.732,-1.104],[1.573,1.526,-1.094],.123,5)
  m.box(0xa36226,-5.236,.394,-1.117,2.498,.824,1.173)
  for(let i of [-.529,.531]){
    m.rod(arm,[1.535+i,1.521,-1.055],[1.535+i,2.382,-1.055],.048,4)
    m.box(arm,1.535,1.958+i*.801,-1.059,1.091,.09,.096)
  }
}

function streetPoster(m,g){
  // Vertical case at the Makenzijeva corner, on a dark slotted support.
  const x=-3.59,z=2.485
  const a=2.46-Math.atan2(12.05,-9.75)
  m.at(x,g(x,z),z,a,()=>{
    m.box(0x333738,0,1.177,0,.348,2.626,.286,'td')
    m.box(0x333738,0,3.786,0,1.938,3.073,.259)
    m.box(0x817970,0,.137,0,.568,.421,.456,'td')
    for(let side of faces)m.at(0,0,0,side<0?pi:0,()=>{
      m.wall(0xe6e2d4,0,3.792,.143,1.754,2.884)
      m.wall(0x2c758a,0,3.793,.156,1.652,2.79)
      disc(m,0xd8b875,0,4.345,.167,.477,24)
      disc(m,0x2b5368,0,4.218,.174,.415,23)
      if(!m.near)return
      m.lit(()=>{
        sign(m,white,'SCENA',0,3.264,.194,.258,.122)
        sign(m,0xf3d193,'2026',0,2.91,.195,.213,.171)
      })
      for(let k=0;k<4;k++)m.wall(0xe7e7db,0,2.598+k*.046,.197,1.036-.107*k,.023)
      for(let k=0;k<3;k++)m.wall(0x636565,0,.67+k*.287,.153,.21,.067)
    })
  })
}

function fence(m,w,g,posted=false){
  // The temporary site fence follows grade. Each framed section is separate.
  const n=Math.max(1,Math.round(w/1.87)),gap=w/n
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5),y=g(x,.38)
    m.wall(m.shade(0x85939b,.1),x,y+.876,.335,gap,2.4)
    if(!m.near)continue
    m.box(0x414b53,x-gap*.5,y+1,.36,.056,2.315,.09,'b')
    m.box(0xb7b8b4,x,y+2.069,.35,gap,.045,.088,'bd')
    if(posted&&i%6!==0){
      for(let j=0;j<3;j++){
        const u=x+(j-1)*gap/3
        playbill(m,u,y+1.576,gap/3,(i+1)%5)
        if(i%4!==0)playbill(m,u,y+.73,gap/3,(i+3)%5)
      }
    }else if(i%7===1||i%5===2){
      const c=i%5===2?0x99543a:0x1e3553
      m.wall(c,x,y+1.38,.374,1.47,1.14)
      for(let j=0;j<3;j++)m.wall(0xe1e7ed,x-.255,y+1.69-j*.147,.395,.68-j*.078,.044)
      m.wall(0xede7dc,x+.399,y+1.41,.392,.474,.89)
      sign(m,white,'BG',x-.419,y+.951,.4,.236,.131)
      disc(m,c,x+.393,y+1.65,.421,.145,7)
    }else{
      range(9,x-gap*.45,x+gap*.45,u=>m.wall(0x76828a,u,y+.971,.349,.03,2.12))
    }
  }
}

function podium(m){
  const {pts,all}=facade(m,towerAnchor,base)
  m.plan(0x8f8e89,pts,-3.2,-1.39,0x656568)
  m.plan(0xaca697,pts,3.59,4.35,0x6a6e72)
  m.plan(0x777a7a,pts,8.22,8.51,0x606467)
  // Recessed surfaces give the open structure a genuine depth.
  const inset=pts.map(([x,z])=>[x*.6,z*.56])
  m.plan(0x383739,inset,-2,8.41,0x385664)
  for(let i of [-1,1])m.at(0,0,0,yaw,()=>{
    for(let x of [-12.2,-6.2,0,6.2,12.2]){
      m.box(0x858381,x,3.77,6.09*i,.64,10.45,.69,'td')
      m.box(0x423f3a,x,8.53,5.97*i,.791,.71,1.05,'td')
    }
  })
  all((w,g,i)=>{
    if(i===2){
      m.wall(bandCol,0,4.03,-.03,w,8.73)
      glazing(m,w-.25,5.65,7.56,9,1,.042)
      m.reflect(()=>m.wall(0x2c3842,0,3.32,.019,w-.29,3.98))
      if(m.near){
        for(let x=-4;x<=4;x+=.967)m.box(0x656c75,x,3.32,.069,.07,4.06,.076,'btd')
        m.box(0x343943,0,4.354,.11,w,.18,.478,'b')
      }
      return
    }
    if(i===3||i===4){
      m.wall(bandCol,0,4.237,0,w,8.28)
      return
    }
    const supports=Math.max(2,Math.round(w/2.31))
    range(supports,-w*.5+.17,w*.5-.17,(x,k)=>{
      const h=i===5||i===0?0x9e9b94:0x797e82
      m.box(h,x,3.42,-.17,.21,9.9,.34,'td')
      if(m.near){
        m.box(lightGrey,x,5.93,-.003,.094,3.84,.163,'bd')
        m.box(steel,x,8,-.083,.24,.238,.31,'td')
        if(k%2===1)m.box(0x656466,x,6.32,-1.248,.081,3.9,2.22,'tbd')
      }
    })
    m.box(bandCol,0,8.3,-.224,w,.74,.46,'b')
    if(i===5){
      m.wall(0x41484e,0,4.152,.01,w,8.08)
      glazing(m,w-.43,4.69,7.57,Math.round((w-.43)/.95),1,.057)
      fence(m,w,g)
    }
    if(i===6||i===7){
      truss(m,w,8.32,.1)
      if(i===7){
        if(m.near)frame(m,w,g)
        streetPoster(m,g)
      }
      if(i===6){
        m.wall(0x273444,-2.72,3.13,-.427,w-5.65,8.85)
        m.wall(0x404b52,-1.91,3.99,.058,w-3.9,.88)
        glazing(m,w-3.9,4.473,7.87,Math.round(w/1.19),1,-.197,true)
        glazing(m,w-4.1,-.59,3.5,Math.round(w/1.32),1,-.196,false)
      }
      fence(m,w,g,true)
    }
    if(i===1){
      m.wall(0x303437,-.66,3.47,-.49,w-1.94,8.83)
      m.box(graphite,w*.5-5.27,4.206,.967,10.447,.79,2.989)
      for(const x of [w*.5-10.14,w*.5-.47]){
        const foot=g(x,2.023)-.185
        m.box(0x4d5252,x,(4.1+foot)/2,2.023,.27,4.1-foot,.297)
        m.box(0xb4b3a9,x,foot+.815,2.026,.48,1.62,.45)
      }
      m.at(w*.5-5.28,0,2.523,0,()=>{
        m.lit(()=>{
          sign(m,white,'HOTEL',0,5.594,.017,.736,.156,0,.99)
          sign(m,white,'SLAVIJA',0,4.702,.015,.71,.17,0,.99)
        })
        m.wall(bandCol,0,4.216,0,10.29,.794)
        if(m.near){
          for(let x of [-2.12,2.12])m.box(graphite,x,5.392,-.22,.076,1.743,.086)
          for(let y of [4.861,5.327,5.779,6.105])m.wall(0x33353a,0,y,-.161,4.54,.062)
        }
      })
      glazing(m,9.11,.572,3.92,7,1,-.156)
      m.at(-6.41,0,0,0,()=>fence(m,w-12,x=>g(x-6.41,.38)))
    }
    if(i===0)fence(m,w,g)
  })
  if(m.near){
    m.at(-10.41,0,-5.2,yaw,()=>{
      const orange=0xab4b28
      for(const x of [-.97,.97]){
        m.box(orange,x,5.73,0,.073,2.71,.076)
        for(let j=0;j<5;j++)m.box(orange,x,4.54+.57*j,0,.062,.057,1.224)
      }
      m.box(0x7f7269,0,6.14,0,2.063,.064,1.247)
      m.box(orange,0,6.937,.412,2.041,.047,.061)
      m.rod(orange,[-.97,4.45,.42],[.97,6.91,.42],.034,4)
    })
  }
}

export default function tower(m){
  podium(m)
  m.at(0,0,0,yaw,()=>{
    m.box(0x242b31,0,(high+down)/2-.33,0,tall-.18,high-down+.66,short-.18)
    const specs=[[0,short/2,0,tall,32],[-tall/2,0,pi/2,short,17],[0,-short/2,pi,tall,32],[tall/2,0,-pi/2,short,17]]
    specs.forEach(([x,z,angle,w,n],side)=>m.at(x,0,z,angle,()=>curtain(m,w,n,side)))
    crown(m)
  })
}

