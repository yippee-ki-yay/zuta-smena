import {lot,bays,rear,ledge,roofRoom,pilaster,shops,sash,ink,ribbon,cooler,bow,cornice,
  iron,stone,trim,glass,bone,steel,amber,both,pi} from './kolar-kit.mjs'
const centre=[65,-477],ochre=0xc8b7a1,cream=0xe5d9c8,ash=0xc4bfb1

function bank(m){
  // The kink is part of the mapped building. The two flanking balcony
  // stacks and the stepped centre bay follow the separate tangents.
  lot(m,centre,393169142,[0,2],27.574,ochre,(_,side)=>{
    for(const s of both)side(s<0?0:1,s<0?1:2,(w,g)=>{
      const out=s*w*.221,inner=-s*w*.316
      if(s<0)shops(m,w,g,[[7,'',0x554b3f],[5,'',iron]])
      else shops(m,w,g,[[4,'ТЕРАЗИЈЕ 5',0x655243,amber],[10,'АПОТЕКА БЕОГРАД',0x41694f,bone,'perfume',{cross:true}]])
      for(let r=0;r<5;r++){
        const y=6.438+4.127*r
        for(const k of both){
          const x=out+k*w*.118
          sash(m,x,y,.108,Math.min(1.849,w*.146),2.737,{frame:0x685242,parts:2,sill:trim,blinds:.196})
          if(r===4){
            m.reflect(()=>m.archFill(glass,x,y+1.121,.195,.904,.453,8))
            if(m.near)m.arch(cream,x,y+1.121,.269,.912,.482,.115,.142,8)
          }
        }
        sash(m,inner,y,.107,2.561,2.674,{parts:3,frame:0x786a55,blinds:.361})
        if(r===1||r===2||r===3)bow(m,out,y-1.551,.079,w*.509,r===3)
        if(r===2&&s<0)cooler(m,inner-.607,y-1.491,.255)
      }
      pilaster(m,s*(w*.5-.528),4.186,26.419,.669,cream,.347,3)
      pilaster(m,inner+s*w*.146,4.186,26.411,.463,cream,.378,3)
      for(let j=0;j<24&&m.near;j++)m.box(0xd0beaa,s*(w*.5-.528),5.071+j*.842,.357,.896,.091,.132,'b')
      for(const y of [4.456,16.921,25.219])ledge(m,w,y,.482,.32,cream)
      ledge(m,w,13.026,.216,1.017,0xdbcdbb,0)
      if(s>0)ink(m,'ИЗВОЗНА БАНКА',inner,13.093,.271,4.918,.418,0x695442,{font:'serif',lit:false})
      cornice(m,w,27.446,cream,.771,true)
      if(m.near)for(const y of [7.628,11.769,16.144,20.331]){
        for(const k of both)m.box(cream,inner+k*1.314,y,.371,.169,.624,.273,'b')
      }
    })
    side(1,2,()=>{
      const x=-6.098
      m.box(cream,x,28.317,-1.013,7.086,2.629,3.307,'bd')
      m.archFill(cream,x,29.549,.659,3.366,2.469,12)
      m.arch(0xd5c0a3,x,29.543,.853,3.312,2.465,.259,.681,13)
      m.reflect(()=>m.archFill(glass,x,28.674,.718,2.261,1.814,11,.534))
      if(m.near){
        m.arch(stone,x,28.672,.832,2.243,1.853,.139,.167,12)
        for(const s of both){
          m.box(stone,x+s*.837,29.192,.763,.174,2.146,.143,'b')
          pilaster(m,x+s*3.354,27.316,31.929,.496,cream,.998)
          m.ball(cream,x+s*3.354,32.387,.537,.419,.499,.372,7,4)
        }
      }
    })
    rear(m,side,[[4,5],[5,7],[9,10],[10,11]],6,3.749)
  },2)
}
function fins(m){
  lot(m,centre,393169143,[0,2],27.483,ash,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [10,'AIK Banka',0x3a4042,0xf3c073,'bank'],[5,'',iron],
        [5,'',0x514c48],[8,'Super Vok',0x823326,amber,'glass',{awning:0xa43225}]
      ])
      ribbon(m,glass,0,5.695,.079,w-.241,2.663,12,steel,.804)
      for(let r=0;r<6;r++){
        const y=8.723+r*3.096
        ribbon(m,m.shade(0x656967,.094),0,y,.108,w-.221,2.536,20,0x777573,0)
        ledge(m,w,y-1.486,.937,.297,ash)
        for(let j=0;j<4;j++)if((r+j*4)%3!==0){
          const x=w*((j+.41)/4-.473)
          m.box(0xb8b6af,x,y-1.069,.92,w*.168,.716,.131,'b')
          if(m.near)for(const s of both)m.wall(0xd6d2cb,x+s*w*.041,y-1.063,1.014,.058,.718)
        }
      }
      bays(w,16,(x,b)=>m.box(ash,x-b*.5,16.551,.472,.194,18.867,1.132,'btd'),.091)
      m.box(ash,w*.5-.144,16.537,.482,.244,18.89,1.091,'btd')
      for(const y of [4.262,7.209,25.764])ledge(m,w,y,1.148,.221,trim)
      ribbon(m,glass,0,26.694,.074,w-.557,1.576,18,iron,.361)
      ledge(m,w,27.538,1.05,.132,ash)
      roofRoom(m,w,27.483,.883,5.835)
      if(m.near)bays(w,27,x=>m.box(0xe2dfd3,x,28.831,-.312,.109,.163,2.163))
    })
    rear(m,side,[[3,4]],6,3.461)
  })
}
function eden(m){
  lot(m,centre,393169167,[0,1],26.681,0xe0ded8,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [4.87,'GYROS IN CITY',0x2d455d,bone,'bakery'],[3.128,'13',0x6e6355,amber],[3.85,'Mama Africa',0x977239,bone]
      ],0,4.343)
      for(let i=0;i<4;i++)m.box(stone,(i/3-.5)*(w-.621),1.927,1.206,.366,5.046,.478,'btd')
      for(let r=0;r<6;r++){
        const y=6.156+3.456*r
        bays(w,3,(x,b,i)=>{
          sash(m,x,y,.068,b-.47,2.016,{frame:0xb7b7b4,parts:2,blinds:.378,sill:false})
          if((r*7+i*3)%5===2)cooler(m,x+.381,y-1.367,.189)
        },.206)
      }
      ledge(m,w,4.525,1.583,.343,0xd4d1cb)
      ledge(m,w,26.543,.491,.276,trim)
      ink(m,'EDEN',.121,4.471,1.612,2.6,.238,0x885e2c,{font:'serif'})
      roofRoom(m,w,26.681,.742)
    })
    rear(m,side,[[2,3],[3,4],[4,5]],6)
  })
}
export default function build(m){bank(m);fins(m);eden(m)}
