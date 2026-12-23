// Jurija Gagarina 89a and 89b. Isolated pumps each side of the through
// lane. Coordinates and sizes match the colliders in jgw.sites.ts.
import {pi,sin,tint} from './kit.mjs'
import {court} from './jgw-forecourt.mjs'
import {siteBuilder,light,graphite,soot,word,line,underside,strip,trim,glazing,plant,ceiling} from './jgw-kit.mjs'
const navy=0x13497a,lime=0x8fbd38,mint=0x0ca481,red=0xb32229
const white=0xe1e4e1

function badge(m,x,y,z,k){
  m.at(x,y,z,0,()=>{
    for(const d of [-1,1]){
      m.face(d===-1?mint:lime,[0,0,0],[d*.618*k,0,0],[d*.949*k,k*.656,0],[d*.399*k,k*.632,0])
      line(m,d===1?mint:lime,[0,0],[d*k*.579,k*.353],.014,.14*k)
    }
  })
}
export function pump(m,id,paint=navy,accent=lime){
  m.box(0x94918a,0,-.083,0,4.988,.467,1.427)
  m.box(0xd0d1c7,0,.143,0,4.984,.062,1.43,'d')
  m.box(paint,0,2.337,0,.533,4.653,.533,'td')
  for(const sx of [-1,1]){
    const x=sx*1.393
    m.box(0x50585e,x,.771,0,1.29,1.217,.481,'d')
    m.box(0xb4b8ae,x,1.517,0,.824,1.415,.483,'d')
    m.box(paint,x,2.173,0,1.416,.232,.598,'d')
    if(!m.near)continue
    m.rod(0xa2a6a0,[sx*2.263,.15,-.428],[sx*2.263,1.04,-.428],.061,6)
    m.rod(0xa2a6a0,[sx*2.263,1.04,-.428],[sx*2.263,1.04,.428],.061,6)
    m.rod(0xa2a6a0,[sx*2.263,1.04,.428],[sx*2.263,.15,.428],.061,6)
    for(const side of [0,pi])m.at(x,0,0,side,()=>{
      m.wall(soot,0,1.615,.259,.695,.648)
      strip(m,0xc8eccf,0,1.704,.272,.503,.185)
      m.wall(mint,0,.577,.261,1.177,.227)
      m.wall(white,-.08,1.413,.283,.293,.126)
      word(m,String(id),0,2.174,.317,.171,.144,white)
      for(let j=0;j<2;j++){
        const sx=j===0?-1:1
        const p=t=>[sx*(.474+.223*sin(pi*t)),2.048-1.536*t,.295]
        for(let i=0;i<5;i++)m.rod(soot,p(i/5),p((i+1)/5),.019,4)
        m.rod(soot,p(1),[sx*.47,1.116,.399],.019,4)
        m.box(j===0?accent:0x30383c,sx*.47,1.216,.34,.13,.349,.128)
      }
    })
  }
  if(m.near)for(const turn of [0,pi]){
    m.at(0,3.69,0,turn,()=>{
      m.box(paint,0,0,.382,1.219,.752,.186)
      word(m,String(id),0,0,.489,.41,.45)
    })
  }
}
function forecourt(m,b){
  m.plan(white,b.shape,4.695,5.748,0xa6a9a2)
  b.each(w=>{
    m.wall(navy,0,5.262,.026,w,.948)
    m.wall(lime,0,5.573,.049,w,.227)
    strip(m,0xb0dda8,0,5.4,.06,w,.05)
    strip(m,0xe4f7e8,0,4.829,.06,w,.054)
    if(w>10){
      m.at(-w*.225,5.263,0,0,()=>{
        m.box(white,0,0,.142,5.24,1.386,.226,'b')
        word(m,'OMV',.542,-.015,.268,3.547,.896,navy,false,.179)
        badge(m,-1.719,-.386,.285,.788)
      })
    }
  })
  // A complete underside is visible when the taxi drives underneath.
  underside(m,b.shape,4.695,0xbfc3bc)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const u=14.39+sx*6.644,v=8.946+sz*3.733
    m.at(u,b.grade(u,v)+.145,v,0,()=>pump(m,1+Number(sx>0)+2*Number(sz>0)))
  }
  if(!m.near)return
  for(let i=0;i<10;i++){
    const x=1.52+i*2.846
    m.box(0x737b7e,x,4.683,8.68,.039,.054,17.272,'t')
    for(let j=0;j<3;j++){
      const z=2.627+j*6.22
      m.box(0x8e948e,x+1.15,4.635,z,.887,.164,.621)
      m.lit(()=>m.box(0xf4ecca,x+1.15,4.538,z,.811,.043,.562,'t'))
    }
  }
}
function viva(m,b){
  m.plan(0x929da1,b.shape,-1,4.372,0x747c7e)
  b.each((w,_,i)=>{
    trim(m,navy,0,3.948,.231,w,.819,.273)
    if(i===2){
      for(let j=0;j<Math.floor(w/1.5);j++)m.wall(0xb6bcc0,1.5*j-w/2,1.815,.032,.042,3.219)
      return
    }
    glazing(m,w-.22,1.812,3.324,.068,Math.round(w/1.238))
    trim(m,0xbbd3ae,0,.31,.172,w,.529,.183)
    strip(m,lime,0,3.62,.259,w,.093)
    word(m,'VIVA',0,3.996,.267,3.928,.671,0xf2f2e4,true,.166,.141)
    if(m.near)for(let j=0;j<4;j++){
      const x=(j-1.5)*w/5.206
      m.wall([0x935d30,0x573225,0x628b54,0x703829][j],x,1.71,.141,1.301,1.734)
      m.wall(0xe6d091,x,2.288,.155,.924,.138)
      line(m,0xe6d7b9,[x-.189,1.268],[x+.195,2],.166,.283)
    }
  })
}

function wash(m,b){
  m.plan(0xe4e4dc,b.shape,-1,4.987,0x686f6e)
  b.each((w,_,i)=>{
    trim(m,navy,0,4.471,.178,w,1.04,.217)
    m.wall(lime,0,4.785,.199,w,.122)
    if(i===0||i===4){
      glazing(m,w-.525,2.229,2.218,.09,Math.round(w/1.53))
      word(m,'TOP WASH',0,4.343,.246,7.034,.494)
    }else if(w>5){
      m.wall(0x63787c,0,1.881,.037,4.423,3.709)
      if(m.near){
        for(let row=0;row<15;row++)m.wall(0x939c9c,0,.24*row,.071,4.323,.052)
        strip(m,0xe5e9d6,0,3.841,.145,3.141,.075)
        word(m,'WASH',0,4.341,.218,3.665,.487)
      }
    }
  })
}
function kfc(m,b){
  m.plan(0x8f3926,b.shape,-1.05,6.512,graphite)
  b.each((w,_,i)=>{
    trim(m,graphite,0,6.506,.123,w+.115,.15,.163)
    if(w<5)return
    const side=i===3||i===4
    const q=side?0x9e6448:0x995033
    if(m.near){
      for(let j=0;j<45;j++)m.wall(tint(q,.778+.367*m.random()),0,.143*j+.041,.03,w,.134)
      for(let j=0;j<Math.round(w/.554);j++)m.wall(0x95604b,-w/2+.554*j,3.655,.04,.022,5.618)
    }
    if(i===0||i===7||i===4){
      const u=Math.min(12.5,w*.795),x=i===0?Math.max(-w*.5+u*.5,w*.5-u*.5):0
      m.at(x,0,0,0,()=>{
        m.box(red,0,3.582,.164,u,7.207,.334,'bd')
        if(m.near){
          for(let j=1;j<=5;j++)m.wall(0x8f2123,0,j*1.185,.355,u,.026)
          for(let j=1;j<=6;j++)m.wall(0x8f2223,-u/2+j*u/7,3.604,.347,.017,7.141)
        }
        word(m,'KFC',u*.113,5.537,.407,u*.477,1.277,light,true,.223,.147)
        // Striped bucket fascia.
        const dx=-u*.326
        m.wall(white,dx,5.467,.384,1.47,1.883)
        for(const dir of [-1,1]){
          m.face(red,[dx+dir*.191,4.91,.396],[dx+dir*.374,4.91,.396],[dx+dir*.493,5.94,.396],[dx+dir*.236,5.94,.396])
          m.face(red,[dx+dir*.374,4.91,.396],[dx+dir*.191,4.91,.396],[dx+dir*.236,5.94,.396],[dx+dir*.493,5.94,.396])
        }
        m.wall(red,dx,5.96,.401,1.128,.125)
      })
    }
    const span=i===4?w*.42:w*.86
    glazing(m,span,1.932,3.331,.388,Math.max(3,Math.round(span/1.293)),soot,0x444c51)
    trim(m,light,0,3.766,.94,span+.808,.369,1.023)
    for(const s of [-1,1])trim(m,light,s*(span/2+.226),1.803,.948,.383,3.694,.98)
    if(m.near){
      ceiling(m,span*.87,3.551,.683)
      for(let j=0;j<Math.ceil(span/2.54);j++){
        const u=(j+.5)*span/Math.ceil(span/2.54)-span/2
        m.wall(0xe3bd8d,u,.877,.447,1.212,.13)
        m.wall(0x302721,u,.481,.439,.066,.732)
        m.wall(0xc98262,u+.258,.824,.45,.474,.583)
      }
    }
  })
  plant(m,8,6.505,6.523,4.27,3.462)
  plant(m,15.92,6.51,9.431,3.121,1.923,.98)
}
export default function omv(m){
  const build=siteBuilder(m,-5425,746)
  court(m,-5425,746,true)
  build(1093119444,b=>forecourt(m,b))
  build(817648961,b=>viva(m,b))
  build(302947850,b=>wash(m,b))
  build(1112744790,b=>kfc(m,b))
}
