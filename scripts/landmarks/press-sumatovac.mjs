
import {
  parcel,bays,frameRow,rear,ledge,cornice,pilaster,shops,sash,ribbon,ink,cooler,roofRoom,
  parasols,bow,rail,iron,stone,trim,glass,bone,steel,both,pi
} from './press-kit.mjs'
import {relative} from './ground.mjs'
const centre=[420,-634]
function radioFountain(m){
  // Two tapering, open-lattice radio masts on pink stone with a dove basin.
  const x=425.52,z=-608.23, pink=0xa78568, edge=0xb99d7e, brass=0x665239, metal=0x2b3b3e
  m.at(x-centre[0],relative(x,z,...centre),z-centre[1],.105,()=>{
    m.box(pink,0,-.127,0,4.431,.67,1.569,'d')
    m.box(edge,0,.199,0,4.526,.084,1.642)
    m.box(0x725e4b,0,.255,0,4.381,.052,1.517)
    m.lathe(pink,0,0,0,[[1.042,-.091],[1.046,.221],[.841,.257],[.881,.776],[.909,.893],[.849,.941],[.748,.943],[.712,.802],[0,.802]],16)
    m.reflect(()=>m.drum(0x736d5f,0,.821,0,.735,.045,16))
    for(const s of both){
      const cx=1.42*s
      m.box(pink,cx,.729,0,1.034,.967,1.174)
      m.box(edge,cx,1.191,0,1.156,.115,1.242)
      m.box(metal,cx,1.278,0,1.082,.128,1.136)
      m.box(metal,cx,1.372,0,.926,.094,.976)
      for(const t of both)for(const v of both){
        m.rod(metal,[cx+t*.484,1.351,v*.489],[cx+t*.121,3.324,v*.123],.044,5,.031)
      }
      if(m.near){
        for(const [y,r] of [[1.653,.421],[3.025,.186],[3.332,.137]])for(const t of both){
          m.box(metal,cx,y,t*r,r*2,.048,.061)
          m.box(metal,cx+t*r,y,0,.057,.048,r*2)
        }
        for(const t of both){
          m.rod(brass,[cx,.882,t*.573],[cx,.875,t*.736],.043,6,.055)
          m.rod(brass,[cx,.875,t*.721],[cx,.764,t*.761],.047,6,.057)
          m.rod(brass,[cx,.869,t*.588],[cx,.877,t*.613],.097,8,.103,true)
        }
      }
      m.lathe(metal,cx,3.28,0,[[.144,0],[.059,.169],[.13,.257],[.13,.301]],8)
      m.lit(()=>m.drum(0xffe8bc,cx,3.686,0,.125,.206,10,.161))
      m.drum(metal,cx,3.824,0,.182,.084,10,.142)
      if(m.near){
        m.ball(stone,s*.143,1.065,0,.142,.207,.122,7,5,0,-s*.371)
        m.ball(0xe0d7c6,s*.212,1.266,0,.071,.082,.068,7,4)
        m.ball(trim,s*.112,1.093,.088,.093,.181,.04,6,4,0,-s*.265)
        m.rod(trim,[s*.245,1.292,0],[s*.343,1.286,0],.044,5,.007)
      }
    }
  })
}
function attic(m){
  const grey=0xb1a18c
  parcel(m,centre,393520201,[0,1],21.995,grey,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[4,'',0x705543,bone,'glass'],[5,'3',0x655849],[4,'',0x4d483e]],0,4.576)
      for(let i=0;i<4;i++){
        const y=6.539+i*3.863
        frameRow(m,w,y,3,{width:.394,height:2.165,parts:2,frame:0xbdb39e,ac:.119})
        if(i===2)bow(m,0,y-1.412,.223,2.711)
      }
      for(const s of both){
        pilaster(m,s*2.375,8.218,16.108,.493,0xaaa08b,.379,4)
        for(let k=0;k<7;k++)m.box(0xada28e,s*(w*.5-.571),4.998+.463*k,.169,.982,.409,.371,'b')
      }
      if(m.near){
        for(let j=0;j<3;j++){
          const x=(j-1)*4.315
          m.box(0xc3b8a5,x,11.624,.167,1.846,.286,.43,'b')
          m.rod(0x8e7f68,[x,7.954,.091],[x,7.954,.534],.231,7,.163,true)
        }
      }
      ledge(m,w,4.41,.441,.382,trim)
      cornice(m,w,16.293,0xc3b6a3,.527,true)
      ledge(m,w,19.783,.673,.267,trim)
      m.box(0x604338,0,20.859,.276,w,2.202,.651,'b')
      bays(w,3,x=>{
        m.box(0xd8c9b3,x,20.91,.643,2.423,2.268,.356,'b')
        sash(m,x,20.911,.847,1.669,1.892,{frame:trim})
        m.box(0x6f5546,x,22.073,.235,2.536,.154,1.453)
      })
      roofRoom(m,w,22,.592)
    })
    rear(m,side,[[2,3],[3,4]],6,3.17)
  })
}
function bistro(m){
  const limestone=0xb8b09e
  parcel(m,centre,393520202,[0,1],22.813,limestone,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[10,'Šumatovac',0x3b302b,bone,'glass',{awning:0x4b3d34,length:1.486,sign:{font:'serif',slant:.163}}],[3,'5',0x695748]],0,4.518)
      parasols(m,w,g,4,0xece5cd,3.811)
      for(let i=0;i<4;i++){
        const y=6.893+i*3.752
        for(const s of both){
          sash(m,s*5.129,y,.082,1.672,2.18,{frame:stone,parts:3,blinds:.258})
          m.box(0xa99d8e,s*2.365,y,.364,2.973,3.738,.803,'btd')
          sash(m,s*2.366,y,.869,1.977,2.221,{frame:stone,parts:3,blinds:.337})
          if(i%2===1)cooler(m,s*2.566,y-1.431,.854,.791)
        }
        sash(m,0,y,.107,1.317,2.417,{frame:0x837766,parts:1})
        rail(m,0,y-1.518,.206,1.899,iron,.929,.883)
      }
      ledge(m,w,4.731,.451,.266,trim)
      cornice(m,w,20.236,trim,1.187)
      frameRow(m,w,21.409,7,{height:1.61,width:.776,frame:trim,parts:1,blinds:.078})
      ledge(m,w,22.823,.491,.181,0xc5bdad)
      roofRoom(m,w,22.819,.853,5.782)
    })
    rear(m,side,[[2,3],[3,4]],6,3.181)
  })
}
function cetinjska(m){
  parcel(m,centre,393068165,[0,1],23.8,0xc2b5a3,(front,side)=>{
    const levels=(w,n)=>{
      for(let i=0;i<5;i++){
        const y=6.423+i*3.239
        frameRow(m,w,y,n,{height:1.736,width:.68,parts:3,frame:0x917b68,ac:.255})
        if((i===1||i===2)&&n===4)for(const s of both)rail(m,s*5.093,y-1.534,.095,4.04,0x51483f,.964,.663)
      }
      ledge(m,w,4.591,.471,.258,trim)
      ledge(m,w,20.599,.507,.267,trim)
      frameRow(m,w,21.964,n+1,{height:1.443,width:.71,frame:trim})
      cornice(m,w,23.814,0xcabeaf,.407)
    }
    front((w,g)=>{
      shops(m,w,g,[
        [9,'Dr.Max',0xf2ede4,0x128269,'beauty',{cross:true,sign:{lit:false}}],
        [3,'7',iron],[6,'Moon',0x2d2722,0xfff2c2,'glass',{awning:0x806c51,sign:{font:'book'}}]
      ],0,4.413)
      m.at(w*.33,0,0,0,()=>parasols(m,w*.333,g,2,0xe3cb9e,3.308))
      levels(w,4)
    })
    side(1,2,(w,g)=>{
      shops(m,w,g,[[6,'Moon',0x332c25,bone,'glass',{awning:0x655541}],[4,'',iron]])
      levels(w,3)
    })
    rear(m,side,[[2,3],[4,5]],6,3.16)
  })
  parcel(m,centre,393068166,[5,6],18.693,0xbdb29f,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[8,'',0x5a5145],[7,'Blic',0xa7282a,bone,'glass',{sign:{slant:.119}}],[10,'',iron],[10,'',0x796f60]],0,4.442)
      for(let i=0;i<4;i++){
        ribbon(m,0x65727a,0,6.48+3.47*i,.089,w-.821,2.282,19,0x3f474b)
        ledge(m,w,8.126+3.47*i,.287,.243,trim)
      }
      ledge(m,w,18.665,.47,.223)
      roofRoom(m,w,18.697)
    })
    side(4,5,w=>{
      m.box(0xab2a2c,0,12.522,.116,w-.536,2.384,.36,'b')
      ink(m,'Blic',0,12.538,.329,w-.793,1.318,bone,{slant:.144})
    })
    rear(m,side,[[6,7],[1,2]],4,3.47)
  })
}
export default function build(m){attic(m);bistro(m);cetinjska(m);radioFountain(m)}
