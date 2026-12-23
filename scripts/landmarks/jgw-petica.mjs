// Petica, the rounded south-west corner at Dr Ivana Ribara. Brick piers
// and white balcony plates turn the corner. The other wing has a much
// tighter, vertically louvred rhythm and a setback mechanical storey.
import {tint} from './kit.mjs'
import {siteBuilder,light,graphite,soot,aluminium,word,panel,trim,glazing,plant,ceiling,shops} from './jgw-kit.mjs'

const white=0xe4e3dc,brick=0x924934,black=0x343537,glass=0x344955
const lobby=7.237,step=2.967,top=lobby+10*step

function terrace(m,w,y,corner,n){
  const d=corner?1.02:.784
  glazing(m,w-.093,y+1.352,2.412,.116,n,black,glass)
  trim(m,light,0,y+.119,d,w+.065,.246,d+.083)
  m.wall(black,0,y+.292,d-.062,w+.02,.08)
  m.wall(0x98a3a6,0,y+1.214,d-.042,w+.047,.088)
  if(m.near){
    for(let j=1;j<=n;j++)m.wall(0x93989a,-w/2+j*w/n,y+.715,d-.047,.044,.939)
    m.wall(0x52636b,0,y+.589,d-.128,w,.461)
  }
}

function housing(m,w,i,corner){
  if(corner){
    for(let j=0;j<10;j++)terrace(m,w,lobby+j*step,true,2)
    return
  }
  const n=Math.max(1,Math.round(w/3.18)),pitch=w/n
  const end=i===29||i===23
  const facade=i===23||i===29||i===5
  for(let j=0;j<n;j++){
    let balcony=facade&&[3,9,14].includes(i===29?n-1-j:j)
    if(!facade&&n>6&&j===3)balcony=true
    const x=(j+.5-n*.5)*pitch
    const cornerSide=end&&(i===23?j===0:j===n-1)
    const col=cornerSide?0x68686a:facade?tint(brick,.897+.17*m.random()):0xb9bab9
    if(balcony){
      m.at(x,0,0,0,()=>{for(let f=0;f<10;f++)terrace(m,pitch,lobby+f*step,false,2)})
      continue
    }
    const span=Math.min(cornerSide?.839:1.493,pitch*.51)
    const paneX=x+(cornerSide?(i===23?.431:-.431):0)
    trim(m,col,x,(lobby+top)/2,.353,pitch,10*step,.387)
    const frame=facade?0x373737:0x5c6265
    m.wall(frame,paneX,(lobby+top)/2,.405,span+.256,10*step)
    if(!m.near){
      panel(m,glass,paneX,(lobby+top)/2,.422,span,10*step-.239)
      continue
    }
    for(let f=0;f<10;f++){
      const y=lobby+step*(f+.5)
      panel(m,tint(glass,.94+.22*m.random()),paneX,y+.166,.433,span,1.924)
      m.wall(0xa5a4a2,paneX,y-.848,.51,span+.116,.062)
      if(!cornerSide)m.wall(aluminium,paneX+span*.17,y+.166,.457,.056,1.935)
      const blind=m.random()
      if(blind<.31){
        const h=.34+blind*4.706
        m.wall(blind<.14?0x888b8a:0xb8b4a7,paneX,y+1.144-h/2,.498,span,h)
      }
    }
  }
}

function office(m,w){
  const n=Math.max(1,Math.round(w/1.616)),pitch=w/n
  if(m.near)for(let j=0;j<8;j++){
    const y=lobby+j*3.71
    glazing(m,w-.08,y+1.807,2.698,.117,n,graphite,glass)
  }
  else panel(m,glass,0,(lobby+top)/2,.079,w,top-lobby)
  for(let j=0;j<n;j++){
    const x=(j+.52-n*.5)*pitch
    trim(m,j%4===3?0xc6c7c3:white,x,(lobby+top)/2,.599,pitch*(j%4===0?.61:.48),10*step,.655)
  }
}

function petica(m,b){
  m.plan(0x3a3d3f,b.shape,-1,top+4.244,0xa6a8a3)
  b.each((w,units,i)=>{
    const commercial=i>=6&&i<=20
    const corner=i>=24&&i<=28
    if(units.length&&w>=2.94)shops(m,w,units,31+i,b.grade)
    else {
      glazing(m,w-.065,1.767,3.503,.063,Math.ceil(w/1.731))
      if(w>4)trim(m,0xbabeba,-w/2+.21,1.73,.215,.359,3.716,.232)
    }
    trim(m,white,0,3.969,.938,w+.114,.745,.995)
    glazing(m,w-.055,5.291,1.857,.106,Math.ceil(w/1.662),black,0x2b3c44)
    trim(m,white,0,lobby-.296,1.053,w+.072,1.241,1.092)
    if(m.near&&w>4){
      for(let j=0;j<Math.round(w/6.5);j++){
        const x=(j+.5)*w/Math.round(w/6.5)-w/2
        m.at(x,0,0,0,()=>ceiling(m,2.955,3.568,.64))
      }
    }
    if(commercial)office(m,w)
    else housing(m,w,i,corner)

    // Dark continuous sky lounge with a white floating cornice.
    trim(m,white,0,top+.268,.987,w+.068,1.269,1.024)
    glazing(m,w-.074,top+2.407,2.992,.121,Math.ceil(w/1.287),black,0x313c45)
    trim(m,0x848684,0,top+3.93,1.084,w+.105,.211,1.098)
    trim(m,white,0,top+4.138,1.138,w+.117,.384,1.155)
    if(i===26||i===15||i===29)word(m,'PETICA',0,3.977,.97,Math.min(5.721,w-.156),.482,soot,false,.192)
  })
  for(const [x,z,w,d,h] of [[10,13,6,9,2.76],[13,41,8,6,2.17],[48,41,11,6,2.296],[57,11,12,6,2.061],[81,9,7,5,1.47],[105,47,14,14,3.446],[105,14,9,8,1.82]]){
    plant(m,x,top+4.245,z,w,d,h)
  }
}

export default function(m){
  siteBuilder(m,-6200,829)(856138828,b=>petica(m,b))
}
