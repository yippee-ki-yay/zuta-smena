import {line,word} from './banovo-kit.mjs'
import {sin,cos,tau} from './kit.mjs'

const ivory=0xf5efe2,paprika=0xca203c

// Hand-drawn lower-case letters on the living wall and on the car park.
export function ada(m,x,y,z,size,ink=ivory,arc=ink,stacked=true){
  const scale=size
  const stroke=(pts,color=ink,width=.042)=>line(m,color,pts,x,y,z,scale,width)
  const n=m.near?14:9
  const seq=fn=>Array.from({length:n+1},(_,i)=>fn(i/n))
  const start=stacked?-.159:-.241
  const y0=stacked?.012:-.175
  const loop=(u,v,high=false)=>{
    stroke(seq(t=>[u+.088*cos(tau*t),v+.161+.15*sin(tau*t)]),ink,.048)
    stroke([[u+.089,v],[u+.089,v+(high?.522:.326)]],ink,.048)
  }
  loop(start,y0)
  loop(start+.242,y0,true)
  loop(start+.484,y0)
  const left=start-.189
  stroke(seq(t=>[left-.156*sin(Math.PI*t),.548-t*1.057]),arc,.058)
  if(!stacked)return
  stroke(seq(t=>[left+.148-.099*sin(Math.PI*(.336+.664*t)),-.068-t*.435]),arc,.048)
  stroke([[left,.545],[start+.113,.545]],arc,.014)
  stroke([[-.129,-.494],[-.129,-.177]],ink,.045)
  for(const u of [-.038,.139]){
    stroke([[u-.09,-.276],[u-.07,-.207],[u-.029,-.181],[u+.039,-.185],[u+.082,-.238],[u+.082,-.494]],ink,.045)
  }
  loop(.368,-.49)
  for(const u of [.548,.642])stroke([[u,-.492],[u,.021]],ink,.044)
  stroke([[left,-.514],[.633,-.514]],arc,.015)
}

export function hm(m,x,y,z,s){
  const slash=(pts,w)=>line(m,paprika,pts,x,y,z,s,w)
  slash([[-1.193,-.713],[-.867,.687]],.162)
  slash([[-.728,-.657],[-.326,.731]],.156)
  slash([[-1.241,-.119],[-.284,.133]],.114)
  slash([[.083,-.615],[.499,.595],[.441,-.462],[1.127,.631],[.827,-.685]],.159)
  slash([[.136,-.473],[-.167,-.173],[-.159,.004],[-.084,.096],[.014,.086],[.072,.017],
    [.053,-.093],[-.204,-.307],[-.204,-.41],[-.134,-.459],[-.039,-.428],[.117,-.195]],.066)
}

function arches(m,x,y,z){
  for(const u of [-.684,.684]){
    const points=Array.from({length:11},(_,j)=>[x+u+.674*cos(Math.PI*j/10),y+1.932*sin(Math.PI*j/10)])
    line(m,0xffc428,points,0,0,z,1,.326)
  }
}

export function directory(m){
  // Four bays face the lake, lit separately from the fluted metal screen.
  for(let j=0;j<3;j++){
    const x=50.572+j*9.204
    m.box(0x95745c,x-4.44,8.743,.084,.167,5.396,.361,'b')
    if(!m.near)continue
    m.box(0xede7d8,x,14.347,.021,8.217,4.989,.273,'b')
    const tint=[0x434e57,0x645048,0x56939f,0xc28574][j]
    m.wall(tint,x,14.381,.182,7.87,4.713)
    const toy=j<2?0xe6c87f:0xe4dbcd
    m.wall(toy,x,12.782,.195,7.483,.065)
    if(j===0){
      for(let i=0;i<5;i++){
        const t=i*tau/5+.22
        m.tri(0xffba52,[x-2.33,15.723,.213],[x-2.33+.81*cos(t),15.723+.81*sin(t),.213],[x-2.33+.81*cos(t+2.51),15.723+.81*sin(t+2.51),.213])
      }
    }else{
      const dy=j===2?-1:1
      m.tri(toy,[x-3.882,16.698,.208],[x-3.882,14.245,.208],[x-1.455,16.698,.208])
      for(let i=0;i<5;i++)m.wall(toy,x+dy*(1.779+.324*i),15.65,.222,.186,.617+.255*i)
    }
    const labels=['CINESTAR','RESERVED','CALLIOPE']
    m.lit(()=>word(m,ivory,labels[j],x,13.499,.256,.588,.129))
  }
  m.lit(()=>{
    m.at(43.033,0,.641,-.242,()=>hm(m,0,9.294,.19,1.741))
    arches(m,49.778,8.939,.491)
    m.box(0xa31629,52.902,10.176,.373,2.343,.737,.177,'b')
    word(m,ivory,'CCC',70.516,6.849,.552,.931,.195)
    if(!m.near)return
    word(m,ivory,'KFC',52.923,10.031,.551,.314,.175)
    word(m,ivory,'STARBUCKS',51.153,7.772,.567,.498)
    word(m,ivory,'CINESTAR',51.153,6.587,.54,.433)
    word(m,0x141819,'RESERVED',60.259,10.154,.528,.714)
    word(m,0x1d2524,'SINSAY',60.259,8.598,.536,.752)
    word(m,ivory,'LC WAIKIKI',60.259,6.748,.527,.468)
    word(m,ivory,'SPORT VISION',69.225,10.218,.52,.466)
    word(m,0x181c22,'PLANETA SPORT',69.225,8.604,.52,.449)
    m.at(43.033,0,.641,-.242,()=>word(m,ivory,'OFFICE SHOES',0,6.779,.19,.371))
  })
  if(m.near){
    m.lit(()=>ada(m,55.742,2.974,.618,4.577,ivory,ivory,false))
    m.box(0x997552,55.577,.377,.228,5.554,.41,.775,'bd')
  }
}

export function garage(m,w,y,exit){
  // Both service spurs terminate at the mall's collision footprint. The
  // recessed shutter and barrier distinguish them from through roads.
  m.box(0xe0ded5,w/2,y+4.414,.17,w,9.86,.465,'b')
  m.box(0xd4d3cc,w/2,y+4.557,.457,w+.153,.413,.72,'b')
  m.wall(0x292825,w/2,y+1.848,.425,w-1.775,4.926)
  const b=exit?0xc63936:0x1a4d93
  if(!exit)m.lit(()=>ada(m,w/2,y+7.065,.621,3.341,0x29985a,0x24589a))
  m.lit(()=>word(m,b,exit?'IZLAZ':'P',w/2,exit?y+5.763:y+3.539,.904,exit?.712:.579))
  if(!m.near)return
  m.wall(0x534b41,w/2,y+1.741,.452,w-2.224,4.345)
  for(let i=0;i<15;i++)m.wall(0x756e60,w/2,y-.217+i*.262,.49,w-2.304,.065)
  for(const x of [1.087,w-1.087]){
    m.box(0xc2beb0,x,y+1.69,.788,.467,5.268,1.383,'bd')
    m.box(0x4d4944,x,y+1.148,1.529,.292,2.975,.154,'bd')
    for(let i=0;i<4;i++)m.wall(0xffc544,x,y+.208+i*.612,1.623,.267,.302)
  }
  m.box(0x414247,w/2,y+.512,.712,.321,1.198,.273,'bd')
  m.box(0xede6de,w/2,y+.991,.927,w-2.656,.142,.122)
  for(let j=0;j<7;j++)m.wall(0xc43234,1.722+j*(w-3.444)/6,y+.991,1.02,.453,.137)
  for(const x of [w*.294,w*.714])m.lit(()=>m.wall(0xf5dcac,x,y+3.753,.645,1.742,.105))
  m.box(0x212528,w-.589,y+2.393,.526,.741,1.287,.206,'b')
  m.lit(()=>word(m,0x4eae72,'P',w-.589,y+2.173,.679,.426,.183))
}
