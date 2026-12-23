// Gandijeva crossing, north corner. Reproduce the low aqua windows over
// the bakery, dark chocolate shopfront and Gigatron's yellow entrance.
import {tint} from './kit.mjs'
import {siteBuilder,light,cream,graphite,aluminium,word,line,panel,strip,trim,glazing,ac,plant,ceiling,shops} from './jgw-kit.mjs'

const glass=0x405965,white=0xd7d9d3,yellow=0xe1b826
function bakery(m,w){
  const wood=0x6b4033
  m.at(-w*.232,0,0,0,()=>{
    const span=w*.539
    trim(m,wood,0,3.289,.47,span,1.098,.502)
    word(m,'СКРОЗ ДОБРА ПЕКАРА',0,3.298,.502,span*.783,.646,0xffe2af,true,.166)
    if(!m.near)return
    for(let j=0;j<=4;j++){
      const u=span*(j*.25-.5)
      trim(m,wood,u,1.435,.461,.463,2.827,.494)
      for(let k=0;k<13;k++)m.wall(0x402720,u,.273+k*.191,.486,.446,.022)
      strip(m,0xffdb9e,u,3.722,.489,.269,.08)
    }
    for(const s of [-1,1]){
      const x=s*span*.378
      m.wall(0xe0b986,x,.569,.364,4.543,.884)
      m.wall(0x785237,x,.569,.381,4.131,.644)
      for(let j=0;j<3;j++){
        const y=.98+.351*j
        strip(m,0xf3bb79,x,y-.036,.387,4.392,.105)
        for(let k=0;k<7;k++){
          m.wall(tint(0xcc9555,.836+.308*m.random()),x+.542*(k-3),y+.128,.365,.477,.202)
        }
      }
    }
  })
  m.at(w*.264,0,0,0,()=>{
    trim(m,0x16456b,0,3.285,.487,w*.447,.984,.496)
    word(m,'HALKBANK',0,3.288,.517,9.208,.61,0xdde9ec)
  })
}
function electronics(m,w){
  trim(m,0x252626,0,3.892,.447,w,1.969,.426)
  word(m,'GIGATRON',0,3.718,.489,8.129,.916,yellow,true,.171)
  for(const s of [-1,1]){
    trim(m,yellow,s*2.793,1.562,.468,.812,3.094,.505)
    trim(m,0x232728,s*3.813,2.739,.567,.523,5.476,.602)
    trim(m,0x232728,s*5.568,5.485,.571,4.039,.521,.671)
  }
  if(!m.near)return
  trim(m,yellow,0,2.885,.491,6.24,.428,.521)
  for(const u of [-.376,.376]){
    const x=w*u
    m.wall(0x1d1e20,x,1.707,.397,3.844,2.474)
    m.wall(yellow,x,2.542,.424,2.674,.135)
    m.wall(glass,x,1.644,.428,2.136,1.106)
    line(m,0xe9b826,[x-.723,1.204],[x+.579,2.1],.459,.486)
    word(m,'MEGA',x,.726,.445,2.84,.315,light)
  }
}

function frontage(m,b,levels,entry,kind){
  const cafe=kind==='bakery',pub=kind==='pub',office=kind==='sales'
  const start=cafe?7.109:4.119,step=3.061,top=start+step*(levels-(cafe?2:1))
  const col=cafe?0xc9c9c0:pub?0xbcbabb:office?0x697074:0xb5bbb4
  m.plan(col,b.shape,-1.16,top,0x858990)
  b.each((w,units,i)=>{
    const front=i===entry
    if(!cafe&&!pub&&i!==2&&i!==0){
      if(kind!=='end'||i!==1)return
    }
    if(front&&units.length)shops(m,w,units,19+i,b.grade)
    else if(units.length&&w>2.94)shops(m,w,units,35+i,b.grade)
    else glazing(m,w-.125,1.876,3.438,.117,Math.ceil(w/1.84),graphite,glass)
    trim(m,0x525454,0,3.879,.384,w+.058,.327,.425)
    if(cafe){
      glazing(m,w-.094,5.354,2.699,.157,Math.ceil(w/1.841),graphite,0x417683)
      trim(m,0x787c79,0,start-.12,.888,w+.113,.339,.953)
    }
    if(front){
      if(cafe)bakery(m,w)
      if(office)electronics(m,w)
      if(pub){
        trim(m,0x402b24,0,3.252,.461,w*.381,1.09,.573)
        word(m,'HELGAS PUB',0,3.234,.507,w*.319,.491,0xf2d5a9)
      }
    }
    const count=levels-(cafe?2:1)
    if(w<4.6){
      for(let j=0;j<count;j++)panel(m,glass,0,start+step*(j+.534),.108,w-.27,1.836)
      trim(m,cream,0,top,.673,w+.143,.278,.756)
      return
    }
    const n=Math.max(1,Math.round(w/3.171))
    const d=w/n
    for(let j=0;j<n;j++){
      const x=d*(j+.5-n*.5)
      const wide=j%5===0||j%5===1
      const width=(wide?.915:.625)*d
      const back=wide?.176:.068
      if(!wide||!cafe){
        trim(m,tint(col,.924+.129*m.random()),x,(top+start)*.5,.233,d-.04,top-start,.259)
      }else{
        m.wall(graphite,x,(top+start)*.5,.107,d-.053,top-start)
      }
      for(let k=0;k<count;k++){
        const y=start+(k+.5)*step
        const z=(wide&&cafe)?back:.298
        const height=wide?2.41:1.572
        panel(m,tint(glass,.884+.265*m.random()),x,y,z,width,height)
        if(!m.near)continue
        m.wall(white,x+width*.091,y,z+.031,.087,height+.042)
        m.wall(aluminium,x,y-height/2,z+.044,width+.102,.092)
        if(m.random()<.233)m.wall(0x9c968e,x,y+.252*height,z+.067,width,height*.47)
        if(m.random()<.154&&!wide)ac(m,x+d*.32,y-1.077,z)
      }
    }
    trim(m,0xe0ded5,0,top,.779,w+.14,.351,.845)
    if(m.near){
      m.wall(0x71716e,0,top-.186,.805,w+.119,.058)
      if(front){
        for(let j=0;j<n;j++){
          const x=(j+.5-n*.5)*d
          m.at(x,0,0,0,()=>ceiling(m,1.546,3.842,.5))
        }
      }
    }
  })
  const u=cafe?21:b.shape[1][0]*.359,v=cafe?2:6.386
  plant(m,u,top,v,4.086,3.226,1.274)
}

export default function(m){
  const build=siteBuilder(m,-5620,667)
  for(const [id,levels,entry,kind] of [
    [277000998,7,10,'bakery'],[845110718,6,3,'pub'],
    [722682086,5,2,'contra'],[277000999,4,2,'sales'],
    [722682087,7,2,'flats'],[722682088,3,2,'end']
  ])build(id,b=>frontage(m,b,levels,entry,kind))
}
