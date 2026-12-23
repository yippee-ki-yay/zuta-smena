// Pijaca Blok 44, Nehruova 49. Six paired stays along the two roof
// valleys, each above the corresponding transverse truss. Retail units on
// three sides, including the extension at 51.
import {pi} from './kit.mjs'
import {siteBuilder,cream,graphite,aluminium,word,line,strip,trim,glazing,plant,ceiling,shops} from './jgw-kit.mjs'
import {upperFloor} from './blok-kit.mjs'

const green=0x166249,teal=0x087458,litGreen=0x74e3ae
const gray=0xc9caca,white=0xe3e5df,left=21.4,right=76.9,centre=(left+right)/2,edge=98.3
const curve=x=>{
  if(x>right||x<left){
    const t=x<left?left-x:x-right
    return 7.792+t*.168-t*t*.00242
  }
  return 9.344-(x-centre)**2*.00203
}

function roof(m){
  for(const [a,b,n] of [[0,left,5],[left,right,14],[right,edge,5]]){
    for(let i=0;i<n;i++){
      const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n
      const x=curve(u),y=curve(v)
      const p=[u,x,-1.415],q=[v,y,-1.415]
      const r=[v,y,58.31],s=[u,x,58.31]
      const outer=a!==left
      m.face(i%2===1?0x7d9996:0x71908d,q,p,s,r)
      m.face(outer?0x738789:gray,[u,x-.238,-1.395],[v,y-.238,-1.395],[v,y-.238,58.295],[u,x-.238,58.295])
      // White entrance shell arches over the centre only.
      if(!outer)m.face(gray,[v,3.64,0],[u,3.64,0],[u,x-.237,0],[v,y-.237,0])
      for(const z of [-1.42,58.32]){
        const a=[u,x-.38,z],b=[v,y-.38,z],c=[v,y,z],d=[u,x,z]
        if(z<0)m.face(green,b,a,d,c)
        else m.face(green,a,b,c,d)
      }
      m.lit(()=>m.rod(litGreen,[u,x-.101,-1.46],[v,y-.101,-1.46],.048,4))
      if(m.near){
        m.rod(0x477262,[u,x+.046,-1.46],[u,x+.046,58.31],.047,4)
        for(let j=0;j<6;j++){
          const z=-1.256+j*11.822
          m.rod(0x6d807a,[u,x+.038,z],[v,y+.038,z],.068,4)
          if(outer){
            m.rod(green,[u,x-.333,z],[v,y-.333,z],.174,4)
            m.rod(teal,[u,x-.333,z],[v,y-.739,z],.063,4)
          }
        }
      }
    }
  }
  for(const x of [left,right]){
    for(let j=0;j<6;j++){
      const z=-1.256+j*11.822
      m.rod(green,[x,-.639,z],[x,14.792,z],.262,m.near?8:5)
      m.rod(0x344953,[x,14.792,z],[x,15.789,z],.054,5)
      for(const s of [-1,1]){
        const u=x+s*9.26
        m.rod(teal,[u,curve(u)+.03,z],[x,13.634,z],.129,m.near?6:4)
      }
      if(m.near){
        m.box(0x133f37,x,.57,z,.79,1.296,.785,'d')
        m.rod(0x215b40,[x,14.153,z],[x,14.399,z],.369,8)
      }
    }
    m.rod(teal,[x,7.785,-1.466],[x,7.785,58.311],.288,6)
  }
  m.box(green,centre,9.468,27,12.5,.566,40.337,'d')
  m.box(0x829b9d,centre,9.757,27,12.164,.186,40.04,'d')
  if(m.near)for(let j=0;j<21;j++)m.box(0xa9b9b7,centre,9.891,7.45+j*1.937,12.385,.082,.076,'d')
}

function stands(m,w,seed){
  const pitch=w/5
  for(let i=0;i<5;i++)m.at(pitch*(i-2),0,0,0,()=>{
    m.wall(0x23352f,0,2.38,.074,pitch,5.279)
    trim(m,green,0,3.201,.498,pitch,.667,.566)
    trim(m,0x3c655a,0,.546,.457,pitch-.275,.916,.476)
    trim(m,0xa09d8a,0,1.109,.513,pitch-.247,.121,.533)
    if(!m.near)return
    for(const s of [-1,1])m.box(teal,s*(pitch/2-.199),1.971,.371,.053,2.13,.081,'td')
    for(let j=0;j<5;j++){
      const x=(j-2)*pitch*.166
      const col=[0x954539,0x638642,0xcd7b2c,0x763331,0x8c9c50][(seed+i+j)%5]
      m.box(0x706343,x,1.213,.362,pitch*.152,.167,.384,'bd')
      m.box(col,x,1.326,.368,pitch*.136,.104+.148*m.random(),.348,'bd')
      m.wall(0xe5e5cb,x+.103,1.276,.568,.135,.096)
    }
    ceiling(m,pitch*.65,2.85,.355,0xffedca)
  })
}

function poster(m,index){
  const ink=[0x776463,0x9f8a5e,0xc83333,0x6c402c,0xc07c3f,0x996543][index]
  const tan=0xe2d4a7
  trim(m,graphite,0,6.474,.276,4.656,2.711,.312)
  strip(m,0xffe9bc,0,6.487,.301,4.442,2.517)
  if(!m.near)return
  m.wall(ink,.007,6.46,.329,4.326,2.331)
  const caption=['KLAS','AMAN','SLAVIJA','GRAND','PIU PIU','MIR MAS'][index]
  m.wall(index%2?0x34352d:0xd0aa74,0,5.96,.35,4.309,1.065)
  word(m,caption,0,5.942,.382,3.925,.505,0xffefcf)
  for(let i=0;i<3;i++)line(m,tan,[-1.973+.397*i,6.688],[-1.329+.382*i,7.537],.38,.239)
  m.wall(tan,1.112,7.021,.381,1.345,.084)
  m.wall(tan,1.202,6.86,.381,1.176,.071)
}

function entrance(m,b){
  const w=right-left
  m.at(centre,0,0,pi,()=>{
    if(m.near){
      for(let i=0;i<24;i++)m.wall(0x969b9b,(i+.5-12)*w/24,5.944,.056,.026,4.119)
      for(let j=0;j<3;j++)m.wall(0x989b9a,0,3.863+1.859*j,.031,w,.036)
    }
    for(let j=0;j<6;j++)m.at((j-2.5)*5.36,0,0,0,()=>poster(m,j))
    word(m,'BLOK 44',w*.399,5.942,.215,7.884,1.237,0x278e67,true,.183)
    word(m,'PIJACA',-w*.396,5.94,.219,7.417,1.179,0x278e67,true,.186)
    // Small mapped retail bays on either side of the central sliding doors.
    for(const s of [-1,1]){
      const units=b.shops.filter(([i,t])=>i===0&&(s===1?t<476:t>659))
      m.at(s*(w/4+3.407),0,0,0,()=>shops(m,w/2-6.814,units,29+s,b.grade))
    }
    glazing(m,13.625,1.966,3.709,.124,9,aluminium,0x65888b)
    trim(m,white,0,3.835,.383,w-.047,.409,.412)
    for(let i=0;i<12;i++){
      const x=(i-6)*2.507,u=x+2.507
      const point=(v,h)=>[v,4.177+.00273*v*v+h,1.557+.004*(226-v*v)]
      const a=point(x,0),c=point(u,.41),d=point(x,.41),e=point(u,0)
      m.face(teal,a,e,c,d)
      m.face(0x829897,[x,4.031,.114],[u,4.031,.114],e,a)
      m.face(0x8ba6a7,d,c,[u,4.412,.071],[x,4.412,.071])
      m.lit(()=>m.rod(litGreen,a,e,.043,4))
    }
    if(m.near){
      for(let j=-4;j<=4;j++)m.at(j*2.742,0,0,0,()=>ceiling(m,1.557,3.997,1.05))
      for(const s of [-1,1]){
        const x=s*22.227
        trim(m,0x6c898f,x,3.697,1.327,6.24,.159,1.381)
        for(const dx of [-2.361,2.361])m.rod(teal,[x+dx,4.857,.176],[x+dx,3.748,1.3],.034,5)
      }
    }
  })
  for(const x of [left/2,edge-left/2])m.at(x,0,0,pi,()=>stands(m,left-.317,Math.floor(x)))
}
function market(m,b){
  m.plan(0x445954,b.shape,-.95,4.831,0x344948)
  b.each((w,units,i)=>{
    if(i===0)return
    if(i===3||i===5){
      trim(m,green,0,5.051,.272,w,.513,.293)
      if(m.near){
        for(let j=0;j<Math.round(w/1.66);j++)m.wall(teal,j*1.66-w*.5,6.227,.17,.113,2.334)
      }
    }
    shops(m,w,units,54+i,b.grade)
    trim(m,teal,0,3.938,.41,w,.451,.464)
    trim(m,white,0,4.503,.21,w,.784,.238)
  })
  entrance(m,b)
  roof(m)
}
function plus(m,b){
  m.dressed(()=>m.plan(0xc3b8a8,b.shape,-1,11.564,0x969a93),2)
  b.each((w,units,i)=>{
    shops(m,w,units,81+i,b.grade)
    trim(m,0x9e5a49,0,3.779,.478,w,.438,.534)
    for(let j=0;j<2;j++){
      upperFloor(m,w,5.777+j*3.437,i+j)
      trim(m,cream,0,7.399+3.437*j,.473,w,.354,.486)
    }
    trim(m,0x5e696d,0,11.493,.673,w,.35,.693)
    if(i===0||i===12){
      trim(m,0x26536a,0,10.983,.799,18.133,1.832,.827)
      word(m,'PIRAMIDA PLUS',0,10.964,.838,16.808,1.055)
    }
  })
  for(let j=0;j<3;j++)plant(m,12.88,11.555,9.84+j*16.604,6.41,4.118,1.574)
}

export default function(m){
  const build=siteBuilder(m,-6113,950)
  build(276981940,b=>market(m,b))
  build(277001001,b=>plus(m,b))
}
