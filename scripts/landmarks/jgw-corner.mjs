// Curved cladding and white rendered bays at Gandijeva 134, immediately
// east of Azzaro, wrapping from IDEA across the UniCredit storefront.
import {tint} from './kit.mjs'
import {siteBuilder,light,graphite,soot,word,panel,trim,glazing,plant,ceiling,shops} from './jgw-kit.mjs'

const bronze=0x98693c,render=0xd5d6cf,glass=0x3d525e,red=0xb7242c
const lobby=4.126,step=3.025,top=lobby+7*step
function windows(m,w,y,deep,index){
  if(deep){
    glazing(m,w-.118,y+1.556,2.437,.133,Math.max(2,Math.round(w/1.448)),soot,glass)
    trim(m,0x666761,0,y+.093,.884,w+.065,.205,.926)
    m.wall(0x656d72,0,y+.6,.834,w+.019,.573)
    m.wall(0x8f9895,0,y+1.062,.851,w,.065)
    if(m.near)for(const side of [-1,1])m.wall(0x414548,w*.345*side,y+.567,.868,.067,.976)
  }else{
    const width=Math.min(3.394,w*.757)
    m.wall(soot,0,y+1.606,.43,width+.19,1.754)
    panel(m,tint(glass,.792+.291*m.random()),0,y+1.606,.467,width,1.56)
    if(!m.near)return
    m.wall(0x8e9393,.426,y+1.602,.506,.069,1.604)
    if(index%6===1)m.wall(0xb5b6b0,-width*.218,y+1.594,.513,width*.509,1.573)
  }
}

function front(m,w,index,rounded){
  const n=rounded?1:Math.max(1,Math.round(w/3.922)),pitch=w/n
  for(let j=0;j<n;j++)m.at(pitch*(j+.5-n*.5),0,0,0,()=>{
    const deep=rounded||j%4===1||j%4===2
    if(!deep)trim(m,render,0,(lobby+top)*.5,.324,pitch+.011,top-lobby,.352)
    else trim(m,0x47494c,0,(lobby+top)*.5,.077,pitch,top-lobby,.113)
    for(let k=0;k<7;k++)windows(m,pitch,lobby+k*step,deep,index+j+k)
    if(deep){
      const width=rounded?pitch*.298:pitch*.309
      const x=(j%4===1?.5:-.5)*(pitch-width)
      trim(m,index%3===0?0x4d4a41:bronze,x,(lobby+top)/2,.897,width,top-lobby,.926)
      if(m.near)for(let k=1;k<7;k++)m.wall(soot,x,lobby+k*step,.915,width,.042)
    }
  })
  trim(m,rounded?bronze:light,0,top-.076,.91,w+.119,.402,.931)
  glazing(m,w-.18,top+1.016,1.749,.138,Math.ceil(w/1.538))
  trim(m,rounded?bronze:render,0,top+2.157,1.196,w+.17,.516,1.208)
  trim(m,graphite,0,top+2.497,1.213,w+.191,.174,1.231)
}

function corner(m,b,round){
  m.plan(0x585a59,b.shape,-.989,top+2.568,0x868681)
  b.each((w,units,i)=>{
    const curved=round&&i>=1&&i<=6
    if(units.length&&w>=2.932)shops(m,w,units,102+i,b.grade)
    else glazing(m,w-.151,1.842,3.731,.136,Math.ceil(w/1.94),soot,0x425966)
    trim(m,0x252a2f,0,lobby-.123,.448,w+.109,.381,.478)
    front(m,w,i,curved)
    if(round&&i===7){
      trim(m,0x222526,0,2.039,.472,w-.238,3.746,.486)
      word(m,'IDEA',0,1.951,.511,w*.852,2.997,0xecebe6,true,.201)
      for(const s of [-1,1])trim(m,red,s*(w/2-.121),2.01,.532,.198,3.952,.548)
    }
    if(round&&i>=3&&i<=6)trim(m,0xe0dfd6,0,3.311,.504,w+.117,.909,.536)
    if(round&&i===4)word(m,'UNICREDIT',0,3.323,.531,w*.919,.388,0x373733,false,.161)
    if(m.near&&w>3.032)ceiling(m,Math.min(3.764,w-.178),3.803,.427)
  })
  plant(m,11.2,top+2.574,7.774,5.381,4.134,1.769)
}

export default function(m){
  const build=siteBuilder(m,-5772,689)
  build(558878079,b=>corner(m,b,false))
  build(558878080,b=>corner(m,b,true))
  build(558878077,b=>corner(m,b,false))
  build(558878078,b=>corner(m,b,false))
}
