
import {
  parcel,bays,frameRow,rear,ledge,shops,sash,ribbon,ink,cooler,roofRoom,rail,both,pilaster,
  trim,steel,bone,iron,stone,glass,pi,cornice,notices
} from './press-kit.mjs'
import {nusic} from './nusic-plots.mjs'
const centre=[259,-495]
function bend(m,w,g){
  const pale=0xddcfba, railGrey=0x766655
  shops(m,w-.148,g,[[1,'AROMA',0x493326,bone,'books',{depth:.723,sign:{slant:.167}}]],0,4.201)
  const rim=Array.from({length:15},(_,k)=>{
    const a=(k/14-.5)*1.679
    return [4.957*Math.sin(a),4.957*Math.cos(a)-3.665]
  })
  for(let j=0;j<5;j++){
    const y=4.684+j*3.783
    m.plan(0xac9b85,[...rim,[2.413,-.947],[-2.413,-.947]],y-.203,y)
    if(j===0){
      const parapet=rim.map(([x,z])=>[x,z-.089])
      m.plan(stone,[...rim,...parapet.reverse()],y,y+.934)
      ink(m,'ЗДРАВА СРБИЈА',0,y+.544,1.371,3.111,.286,0x4a5949,{lit:false,font:'serif'})
    }
    const line=rim.map(([x,z])=>[x*.904,z-.505])
    m.plan(pale,[...line,[2.597,-1.34],[-2.597,-1.34]],y,y+3.618)
    for(const s of both){
      m.at(s*1.349,0,.537,-s*.29,()=>{
        sash(m,0,y+1.861,.117,1.681,2.387,{parts:2,frame:stone,blinds:.443})
        if(m.near&&j%3===1)cooler(m,s*.936,y+2.151,.057,.632)
      })
    }
    if(m.near&&j>0){
      for(let k=1;k<rim.length;k++){
        const [ax,az]=rim[k-1],[bx,bz]=rim[k]
        for(const q of [.129,.916])m.rod(railGrey,[ax,y+q,az],[bx,y+q,bz],.032,5)
        for(const f of [0,.33,.66])m.rod(railGrey,[ax+(bx-ax)*f,y,az+(bz-az)*f],[ax+(bx-ax)*f,y+.938,az+(bz-az)*f],.017,4)
      }
    }
  }
  m.plan(0xbda98d,[...rim,[2.413,-.947],[-2.413,-.947]],23.339,23.603)
  if(m.near)for(let k=1;k<rim.length;k++){
    const [ax,az]=rim[k-1],[bx,bz]=rim[k]
    m.rod(iron,[ax,24.176,az],[bx,24.176,bz],.023,4)
    m.rod(iron,[ax,23.612,az],[ax,24.176,az],.022,4)
  }
}
function aroma(m){
  const limestone=0xcebea7, ochre=0xb8a48b
  parcel(m,centre,nusic[393068141],[8,10],23.574,limestone,(front,side)=>{
    side(10,0,(w,g)=>bend(m,w,g))
    front((w,g)=>{
      shops(m,w,g,[
        [5,'Ramen 011',0x663127,bone,'glass',{awning:0x96392d}],
        [6,'KG Radio bar',0x4a392f,bone,'glass',{sign:{font:'book'}}],
        [4,'14',0x725943],[10,'Textile House',0x992c29,bone,'fashion'],[4,'AROMA',0x4c3727,bone,'books',{sign:{slant:.201}}]
      ],0,4.288)
      for(let r=0;r<5;r++){
        const y=6.498+r*3.777
        frameRow(m,w,y,8,{width:.652,height:2.153,parts:3,ac:.19,blinds:.544,frame:0xb3a28d})
        if(r<=1)for(const s of both){
          const x=s*7.557
          m.box(ochre,x,y,.378,5.734,3.781,.891,'btd')
          ribbon(m,glass,x,y+.121,.867,4.862,2.217,5,0x9e9389)
          ledge(m,5.782,y-1.598,1.037,.249,trim,x)
        }
        if(!r||r===2)rail(m,0,y-1.834,.122,7.846,iron,.943,1.106)
      }
      for(const s of both)pilaster(m,s*4.694,4.458,12.096,.542,trim,.391,4)
      m.arch(0xa6917b,0,4.702,.693,1.664,1.383,.268,.331,15)
      for(let i=0;i<4;i++)ledge(m,w,.493+.838*i,.083,.041,0xa49179)
      ledge(m,w,4.389,.497,.231,0xa48e73)
      ledge(m,w,12.287,.377,.245,trim)
      cornice(m,w,23.513,0xc1aa89,.637,true)
    })
    side(0,2,(w,g)=>{
      shops(m,w,g,[
        [7,'Market',0x483326,bone,'books'],[4,'',0x4c3a2d,bone,'glass'],
        [8,'COWORKING SPACE',0x847a6d,bone,'glass',{sign:{font:'narrow'}}],
        [5,'',0x4a4136],[8,'Nesal',0x644c34,bone,'fashion']
      ])
      const width=w*.698
      for(let i=0;i<2;i++){
        const y=6.612+i*3.893
        m.box(0x8d7e6d,0,y,.127,width,3.916,.321,'b')
        ribbon(m,0x52585b,0,y,.374,width-1.931,2.714,9,0x574737)
        rail(m,0,y-1.721,.336,width-1.218,iron,.968,.74)
        for(const s of both){
          const x=s*(width*.5-2.169)
          m.box(0xb7a085,x,y,.772,4.533,3.849,1.677,'btd')
          sash(m,x,y,1.693,2.48,2.597,{parts:4,frame:0x765f4c})
          sash(m,s*w*.423,y,.098,1.838,2.377,{parts:2,frame:stone,blinds:.317})
        }
      }
      for(const s of both){
        pilaster(m,s*width*.487,4.326,12.937,.53,0xc7b69e,1.512)
        if(m.near){
          const u=s*10.891
          for(let k=0;k<3;k++)m.box(0xb8ab94,u,4.334+k*.194,.826,4.473+k*.317,.168,1.581,'bt')
        }
      }
      ledge(m,width,12.692,2.013,.377,0xae9b7e)
      for(let i=0;i<3;i++)frameRow(m,w,14.192+i*3.491,9,{width:.559,height:2.014,frame:0xa7937a,parts:2,blinds:.273,ac:.218})
      cornice(m,w,23.498,trim,.581)
      roofRoom(m,w,23.61,.754,5.366,0xb8b49c)
    })
    rear(m,side,[[2,3],[3,5],[5,7]],5,3.73,6.533)
  },2)
}
function hostel(m){
  const taupe=0x898374
  parcel(m,centre,nusic[393178968],[4,0],24.477,taupe,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [3,'EM',0xe4d1ac,0x812927,'bakery'],[4,'Space coffee',0x443528,bone,'glass'],
        [3,'11',iron,bone,'glass']
      ])
      for(let r=0;r<7;r++){
        const y=5.861+r*2.797
        frameRow(m,w,y,3,{width:.714,height:1.684,frame:trim,blinds:.582,ac:.069})
        if(r<5)rail(m,w*.326,y-1.337,.067,2.572,0x504b42,.893,.743)
      }
      for(let r=0;r<2;r++){
        m.box(iron,w*.325,5.148+r*2.757,.881,2.551,.753,.132)
        ink(m,'HOSTEL',w*.325,5.166+r*2.757,.99,2.375,.362,bone,{font:'narrow'})
      }
      ledge(m,w,24.462,.382,.225,trim)
    })
    side(0,1,(w,g)=>{
      shops(m,w,g,[
        [5,'Џонијев ћошак',0x53392c,bone,'glass',{awning:0x483126}],
        [4,'Stella Di Notte',0x493c34,0xffe6b4,'glass',{sign:{font:'serif'}}],[4,'',iron]
      ])
      for(let r=0;r<7;r++)frameRow(m,w,5.858+r*2.815,4,{width:.713,height:1.645,frame:trim,ac:.251})
      m.box(iron,-.157,7.143,.441,w*.776,4.637,.387,'b')
      m.lit(()=>m.wall(0x823d22,-.157,7.146,.665,w*.746,4.309))
      notices(m,-3.111,7.048,.729,1.785,3.256,0x492a23,'BG')
      ink(m,'Београд',.973,7.673,.725,5.612,1.074,0xffd098,{font:'serif',slant:.116})
      ink(m,'11000',.842,6.343,.761,3.127,.731,bone)
      ledge(m,w,24.459,.355,.196,trim)
    })
    rear(m,side,[[1,2],[2,3],[3,4]],7,2.799,5.837)
  })
}
export default function build(m){aroma(m);hostel(m)}
