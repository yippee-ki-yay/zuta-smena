
import {
  cutback,pressFootings,parcel,bays,frameRow,rear,ledge,shops,sash,rail,bow,ink,cooler,
  notices,iron,stone,trim,bone,both,cornice,pitched,pilaster
} from './press-kit.mjs'
const centre=[452,-550]
function corner(m){
  const sand=0xb5a58f
  cutback(m,centre,393520261,[4,5],16.994,sand,5.714,()=>pressFootings[393520261],(front,side)=>{
    const tiers=(w,n)=>{
      for(let j=0;j<3;j++){
        const y=6.51+j*3.796
        frameRow(m,w,y,n,{frame:0xb7aa96,parts:3,width:.496,height:2.174,ac:.147,blinds:.479})
        if(j===2)ledge(m,w,12.523,.53,.288,0x8d7b69)
      }
      ledge(m,w,4.447,.117,.253,0x8d7f6c)
      cornice(m,w,16.746,trim,.635,true)
      pitched(m,w,16.925,4.287,0x6e4f3d,1.976)
    }
    front((w,g)=>{
      shops(m,w,g,[
        [5,'Mega Star',0x462f26,0xe7c996,'fashion'],[6,'Mademoiselle',0x473431,bone,'fashion',{sign:{font:'serif'}}],
        [2,'Maxi Go',0x8f3428,bone,'bakery',{depth:.527}]
      ])
      tiers(w,3)
    })
    side(5,6,(w,g)=>{
      m.at(-.233,0,-.518,0,()=>shops(m,w-.481,g,[[1,'Maxi Go',0x8f3428,bone,'glass',{depth:.574}]]))
      for(let j=0;j<3;j++){
        sash(m,0,6.479+j*3.793,.144,1.62,2.449,{frame:trim})
        bow(m,j?0:-.341,j?4.712+j*3.79:5.162,j?.083:-.257,j?2.606:2.968,true)
      }
      cornice(m,w,16.845,trim,.434)
      m.gable(0xbaa888,0,16.856,.079,w+.225,1.069,2.383)
      m.arch(0xd0c1a8,0,16.962,.326,1.144,.883,.151,.308,11)
      for(const s of both)m.lathe(trim,s*1.284,16.742,.097,[[.241,0],[.13,.291],[.269,.43],[.117,.653],[0,.809]],8)
    })
    side(6,0,(w,g)=>{
      m.at(.197,0,-1.023,0,()=>shops(m,w-.652,g,[
        [7,'Maxi Go',0x8f3428,bone,'bakery'],[3,'26',iron],
        [6,'Kapuleti',0x605341,stone,'beauty'],[8,'Artist',0x393129,bone,'glass']
      ]))
      tiers(w,5)
      for(const s of both)pilaster(m,s*4.793,4.716,15.668,.276,0x988672,.173,2)
    })
    rear(m,side,[[0,1],[2,3]],3,3.796,6.51)
  },2)
}
function restaurant(m){
  parcel(m,centre,393520264,[2,3],23.933,0x9b8e7c,(front,side)=>{
    front((w,g)=>{
      const walnut=0x422d20
      shops(m,w,g,[[4,'',0x524232],[12,'HANAN',0x2d211d,bone,'glass',{sign:{font:'book',space:.21}}],[2,'2',iron],[3,'',0x3e342e]])
      if(m.near){
        for(const s of both){
          const x=s*4.239-.36
          m.box(0xe8d2ac,x,3.67,.921,2.916,.782,.109,'b')
          for(let j=0;j<3;j++){
            const u=x+.837*(j-1)
            m.rod(0xffedde,[u,3.674,.983],[u,3.674,1.009],.316,10,.317,true)
            m.rod([0x8f4624,0xa47844,0x9f6a26][j],[u,3.674,1.016],[u,3.674,1.038],.257,9,.242,true)
            for(const k of both)m.rod(0x70643e,[u+.146*k,3.746,1.017],[u+.155*k,3.739,1.047],.073,5,.067,true)
          }
          m.box(walnut,x,.427,.728,3.984,.764,.173,'b')
          m.wall(0xc6ad87,x,.377,.843,3.824,.619)
        }
        notices(m,-2.319,1.364,.991,.921,1.715,0x997450,'HANAN')
      }
      for(let j=0;j<6;j++){
        const y=6.038+3.176*j
        frameRow(m,w,y,6,{frame:0xc1b69c,parts:3,width:.776,height:1.978,blinds:.539,ac:.142})
        if(j<5)rail(m,0,y-1.452,.128,w*.536,0x594639,.966,.818)
        if(j===0){
          ledge(m,w,4.45,.479,.257,trim)
          m.box(0x756454,0,5.177,.143,w-.495,1.137,.431,'b')
        }
      }
      cornice(m,w,23.932,trim,.433)
    })
    rear(m,side,[[0,1],[1,2]],6,3.176,6.038)
  })
}
export default function build(m){corner(m);restaurant(m)}
