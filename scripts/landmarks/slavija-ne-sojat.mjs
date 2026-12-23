import {sides,edge,wallBase,shop,panel} from './slavija-ne-common.mjs'
import {sign} from './lettering.mjs'

const origin=[517,666]
const house=[[505.09,663.92],[516.75,674.29],[521.66,678.39],[529.23,669.75],[523.08,664.39],[524.39,662.9],[513.95,653.77]]
const savcic=[house[6],house[5],[526.55,664.78],[534.49,655.6],[532.6,653.98],[521.79,644.8]]
const rear=[savcic[5],savcic[4],[535.29,650.82],[539.45,654.34],[544.86,647.99],[543.61,646.92],[538.28,642.42],[534.64,646.71],[526.28,639.65]]
const no27=[[530.48,635.89],rear[6],rear[5],[551.94,637.03],[538.79,626.02]]
const ivory=0xdcc8a7,rust=0xb18e68,dark=0x423a33,sand=0xc6ae8a
function sash(m,x,y,w,h,arch,col=0x485461){
  const r=w*.5
  m.wall(0x393836,x,y,.129,w+.176,h+.141)
  m.reflect(()=>m.wall(m.shade(col,.128),x,y,.183,w,h))
  m.box(0xd3bd95,x,y-h*.5-.092,.179,w+.431,.147,.336,'b')
  if(arch){
    m.archFill(dark,x,y+h*.5,.16,r+.073,r+.07,14)
    m.reflect(()=>m.archFill(0x40515a,x,y+h*.5,.186,r-.032,r-.032,11))
    m.arch(0xe3d6c0,x,y+h*.5,.287,r+.044,r+.046,.137,.184,14,h+.117)
    if(m.near){
      for(let i=1;i<6;i++){
        const a=i*Math.PI/6
        m.rod(0x756b58,[x,y+h*.5,.205],[x+r*Math.cos(a),y+h*.5+r*Math.sin(a),.205],.026,4)
      }
      m.box(0xccb799,x,y+h*.5+r+.139,.303,.283,.352,.178)
    }
  }
  if(!m.near)return
  const tone=0xb0a391
  for(const dx of [-.334,0,.334])m.wall(tone,x+dx*w,y,.217,.064,h)
  for(const dy of [-.198,.231,.467])m.wall(tone,x,y+dy*h,.237,w,.056)
  m.box(0xcbb99e,x,y+h*.5,.224,w+.127,.097,.122,'b')
}
function figure(m,x,y,s=1){
  // Low relief between the three round-headed windows.
  const c=0xb69a74
  m.at(x,y,.286,0,()=>{
    m.box(0x8b7358,0,.992,.025,1.121,2.123,.112,'b')
    m.drum(c,0,.882,.174,.312,1.127,7,.197)
    m.ball(c,0,1.63,.166,.198,.247,.164,7,5)
    m.rod(c,[0,1.322,.22],[s*.35,1.669,.216],.092,5)
    m.rod(c,[0,1.25,.211],[-s*.354,.801,.273],.094,5)
    for(const k of sides){
      m.box(0xd9c39f,k*.616,.978,.058,.129,2.174,.282)
      m.rod(0xd2bd98,[k*.011,.507,.227],[k*.186,.094,.206],.099,5)
      m.rod(0xcab087,[k*.638,2.172,.167],[0,2.75,.129],.093,6)
    }
    m.ball(0xa4875e,0,2.39,.176,.156,.141,.102,6,4)
    m.box(0xdecba7,0,2.087,.043,1.46,.178,.427)
  })
}
function sojat(m,w) {
  // Based on the built five-level elevation in the Zloković archive.
  m.wall(0xc7b490,0,4.241,.021,w,9.721)
  m.wall(0xb99e7d,0,10.17,.027,w,3.863)
  m.wall(0xa28362,0,17.273,.026,w,3.59)
  if(m.near){
    for(let j=0;j<20;j++){
      const y=.174+j*.436
      m.wall(0x9e886a,0,y,.065,w,.025)
      for(let k=-5;k<=5;k++)m.wall(0x9a805e,(k+(j%2)*.5)*1.143,y+.214,.068,.029,.408)
    }
    // The restored upper fresco extends through the spandrels to the soffit.
    for(let k=-10;k<=10;k++){
      const x=k*.607
      for(const s of sides){
        m.rod(k%2===0?0x756044:0xbb9d74,[x,18.73,.081],[x+s*.248,18.309,.081],.067,4)
        m.rod(0x927757,[x,17.864,.078],[x+s*.248,18.309,.078],.054,4)
      }
    }
    for(let k=-14;k<=14;k++){
      const x=k*.464
      m.box(0xe0c9a3,x,19.205,.294,.237,.316,.537,'b')
      m.box(0xc7b696,x,19.715,.462,.289,.257,.627,'b')
    }
  }
  const dx=w*.289
  for(const j of [-1,0,1]){
    const x=j*dx
    sash(m,x,5.42,1.839,1.717,true)
    sash(m,x,9.401,2.203,2.013,true)
    sash(m,x,13.569,1.917,2.448,false)
    sash(m,x,16.808,2.455,1.489,true)
    if(m.near){
      const y=15.302
      m.ball(0xb49e7f,x,y,.241,.219,.263,.143,8,5)
      for(const s of sides)m.rod(0xbba785,[x+s*.315,y-.373,.219],[x,y+.113,.229],.092,5)
      m.box(0xcbb69b,x,12.177,.22,1.947,.208,.471,'b')
    }
  }
  for(const s of sides){
    if(m.near){
      figure(m,s*dx*.50,8.309,s)
      for(let k=0;k<5;k++)m.box(k%2?ivory:sand,s*(w*.5-.36),9.954+.436*(k-2),.166,k%2?.715:.982,.397,.233,'b')
    }
  }
  for(const [y,h,d] of [[3.992,.222,.361],[7.831,.174,.333],[8.137,.237,.426],[11.88,.113,.291],[15.822,.161,.362],[18.903,.267,.421],[19.428,.212,.657],[19.966,.24,1.12]]){
    m.box(m.shade(ivory,.049),0,y,d*.5,w+.19,h,d,'b')
    if(m.near)m.wall(rust,0,y-h*.5-.051,d+.012,w+.12,.08)
  }
  const base=wallBase(m,origin)-.23
  for(const s of [-1,0,1]){
    const x=s*dx
    m.at(x,0,.13,0,()=>{
      const w=2.822
      m.wall(0x34312c,0,(base+1.882)*.5,.105,w,1.882-base)
      m.archFill(0x3e3933,0,1.882,.106,w*.5,w*.5,14)
      m.arch(0xc3b090,0,1.882,.362,w*.5,w*.5,.213,.325,17,1.882-base)
      if(s===1){
        m.box(0x755540,0,1.319,.194,2.514,3.053,.108,'b')
        for(const k of sides){
          m.wall(0x3d3028,k*.591,1.412,.247,1.109,2.291)
          m.wall(0x795640,k*.592,1.418,.278,.981,2.121)
          m.box(0xb7a575,k*.134,1.25,.321,.067,.456,.071)
        }
        if(m.near)sign(m,0xe6decd,'33',0,2.508,.269,.236,.133)
      }else{
        m.reflect(()=>m.wall(0x4e5154,0,1.015,.196,w-.223,2.22))
        for(let k=-2;k<=2;k++)m.wall(dark,.512*k,1.019,.237,.054,2.396)
        m.wall(0x58402e,0,2.441,.257,2.42,.416)
        if(m.near)sign(m,0xe2c696,s===-1?'BAR':'EDEPRO',0,2.328,.291,.192,.141)
      }
    })
  }
}
function plain(m,w,rows,y,dx=3.33){
  const n=Math.round(w/dx),h=3.165
  for(let j=0;j<rows;j++){
    const b=y+j*h
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*w/n
      sash(m,x,b+1.405,w/n*.478,1.794,false,0x4a5660)
      if(m.near&&m.random()<.211){
        m.box(0xb9afa1,x+.478,b+.166,.29,.656,.369,.415,'b')
        m.wall(0x5b6264,x+.476,b+.166,.51,.431,.286)
      }
    }
    m.wall(0xa99679,0,b+.027,.041,w,.076)
  }
}
function roof(m,shape,y,shade=0x947568){
  m.plan(shade,shape,y,y+.417,0x957263)
  for(let j=0;j<shape.length;j++)edge(m,shape[j],shape[(j+1)%shape.length],w=>m.box(0x9f9688,0,y+.143,.044,w,.162,.427,'b'))
}
function business(m){
  m.dressed(()=>m.plan(0xc3b8ac,savcic,-1.782,14.821,0x937164))
  roof(m,savcic,14.824)
  edge(m,savcic[5],savcic[0],w=>{
    plain(m,w,3,4.791,2.891)
    const y=wallBase(m,origin)
    m.at(-w*.268,0,0,0,()=>shop(m,w*.464,y-.136,4.414,'MIKRO PRINC',{font:0xf8f1d9,band:0x233e66,letters:.396}))
    m.at(w*.232,0,0,0,()=>shop(m,w*.531,y-.342,4.396,'SAVČIĆ',{font:0xf6dcb4,band:0x792523,letters:.471,fold:true}))
    if(m.near){
      m.box(0x8c3031,w*.362,3.659,.928,.109,1.141,1.517)
      m.wall(0xdcaa65,w*.226,3.573,.522,1.416,.028)
    }
  })
  edge(m,savcic[2],savcic[3],w=>plain(m,w,4,1.528))
  edge(m,savcic[3],savcic[4],w=>plain(m,w,3,4.689))
  m.dressed(()=>m.plan(0xbdae91,rear,-1.73,5.834,0x9e6850))
  roof(m,rear,5.836)
  edge(m,rear[8],rear[0],w=>{
    m.wall(0x585653,0,2.859,.126,w-.53,3.782)
    if(m.near){
      for(let j=0;j<21;j++)m.wall(0x75706b,0,1.159+j*.168,.168,w-.53,.142)
      m.box(0x2a4563,w*.384,4.239,.237,.555,.428,.133)
      sign(m,0xebe5d8,'29',w*.384,4.166,.323,.161,.163)
    }
  })
  edge(m,rear[1],rear[2],w=>panel(m,w,2.02,4.735,3,1))
  edge(m,rear[3],rear[4],w=>plain(m,w,1,2.317))
  m.dressed(()=>m.plan(0xcfb297,no27,-1.126,17.817,0x935e49),9)
  roof(m,no27,17.817)
  for(const [i,j,wins] of [[4,0,3],[2,3,3],[0,1,2],[3,4,3]]){
    edge(m,no27[i],no27[j],w=>{
      plain(m,w,wins,7.719)
      panel(m,w,2.226,6.916,Math.round(w/1.665),1,{seam:true,trim:0x635748})
      m.box(ivory,0,7.121,.132,w,.391,.348,'b')
      if(i===4)for(let q=-1;q<=1;q++){
        const x=q*w*.287
        m.box(0x9e8771,x,11.075,.502,2.639,.166,1.124,'b')
        m.box(0x4b4541,x,12.091,.975,2.634,.048,.048)
        if(m.near)for(let k=-7;k<=7;k++)m.wall(0x584c45,x+k*.176,11.584,.975,.029,.961)
      }
    })
  }
}
export default function sojatRow(m) {
  m.at(-origin[0],0,-origin[1],0,()=>{
    m.dressed(()=>m.plan(0xd2c1a9,house,-1.66,19.952,0x8a796a))
    roof(m,house,19.962)
    edge(m,house[6],house[0],w=>sojat(m,w))
    edge(m,house[2],house[3],w=>plain(m,w,5,1.982))
    edge(m,house[3],house[4],w=>plain(m,w,4,4.189,4.262))
    edge(m,house[0],house[1],w=>plain(m,w,1,16.317))
    business(m)
  })
}

