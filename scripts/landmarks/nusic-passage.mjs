
import {
  parcel,cutback,pressFootings,bays,frameRow,ledge,rear,cornice,shops,sash,ribbon,ink,cooler,
  roofRoom,pilaster,iron,trim,steel,glass,bone,stone,both,bow
} from './press-kit.mjs'
import {nusic} from './nusic-plots.mjs'
const centre=[277,-549]
function beteks(m){
  const umber=0x8c7964
  parcel(m,centre,nusic[1027712796],[3,5],15.767,umber,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [6,'Бетекс Плус',0x962632,bone,'books',{depth:.383,sign:{font:'serif'}}],
        [4,'СТЕФАН',0x483528,bone,'glass',{depth:.318,sign:{font:'narrow'}}]
      ])
      for(let j=0;j<3;j++){
        const y=6.302+j*3.647
        frameRow(m,w,y,3,{height:2.421,parts:2,frame:0xb5a692,width:.569})
        if(j===1||j===2)bow(m,3.224,y-1.53,.131,2.364,true)
        if(j===0)cooler(m,-.273,y-1.336,.084)
        for(let i=-1;i<=1;i++){
          if(m.near){
            const x=i*3.271
            m.box(0x9e8972,x,y+1.364,.174,2.443,.189,.394,'b')
            m.box(0x756654,x,y-1.433,.058,1.933,.252,.136,'b')
          }
        }
      }
      for(const s of both)pilaster(m,s*1.564,5.555,14.711,.247,trim,.196,2)
      ledge(m,w,4.364,.163,.166,0xb6a58a)
      cornice(m,w,15.781,0x998874,.502,true)
      roofRoom(m,w,15.774,.631,3.524,0xb5a58b)
    })
    rear(m,side,[[0,1],[1,2],[6,7]],3,3.649)
  })
}
function passage(m){
  const concrete=0xb9b2a7
  cutback(m,centre,nusic[393068171],[1,3],26.233,concrete,5.942,()=>pressFootings[393068171],(front,side)=>{
    front((w,g)=>{
      // Driveable service way 1218860233 passes under the block. All
      // shop panels, projecting jambs and lights end outside its width.
      m.at(-w*.5,0,0,0,()=>{
        m.at(7.566,0,-1.162,0,()=>shops(m,15.091,g,[
          [6,'Моја пекарица',0x72402d,0xffe4b3,'bakery',{depth:.613,sign:{font:'narrow'}}],
          [3,'21',iron],[6,'Plana tours',0x294967,bone,'glass']
        ],0,4.738))
        m.at((w+21.34)*.5,0,-1.162,0,()=>shops(m,w-21.371,g,[[5,'',iron]],0,4.738))
        for(const u of [.366,3.924,7.611,11.214,14.918,21.594,25.894]){
          m.box(0xb4a999,u,2.496,-.733,.528,6.837,.931,'td')
          if(m.near)m.box(0x7b7369,u,.236,-.724,.559,.769,.986,'td')
        }
        m.box(0x8e877d,7.575,5.316,-.623,15.151,1.234,1.159,'b')
        m.box(0x8e877d,w-2.562,5.316,-.623,5.15,1.234,1.159,'b')
        if(m.near){
          m.box(0x726d64,18.24,5.912,-4.296,6.278,.122,8.634,'t')
          for(const s of both)for(const z of [-2.341,-6.113]){
            m.lit(()=>m.box(0xffd995,18.24+s*2.221,5.791,z,.213,.075,1.336,'t'))
            m.box(0x5c5750,18.24+s*3.087,2.849,z,.087,5.873,.142,'td')
          }
        }
      })
      for(let i=0;i<6;i++){
        const y=7.467+i*2.961
        bays(w,4,(x,b,j)=>{
          ribbon(m,m.shade(glass,.156),x,y,.129,b-.235,1.632,4,0x726e65,.716)
          if(m.near){
            for(let k=0;k<4;k++)if(m.random()<.445)m.wall(0x8b8377,x+b*(k-1.5)*.24,y+.364,.209,b*.222,.864)
            if((i+j)%3!==1)cooler(m,x-b*.352,y-.896,.222,.854)
            if(j===3&&i%2)cooler(m,x+b*.253,y-.863,.196,.706)
          }
        })
        ledge(m,w,y-1.294,.24,.115,0x9e9689)
      }
      frameRow(m,w,24.94,9,{width:.739,height:1.488,parts:2,frame:steel,blinds:.188})
      ledge(m,w,23.558,.438,.161,trim)
      ledge(m,w,26.187,.523,.205,0x8e887b)
      roofRoom(m,w,26.228,.815,4.219)
    })
    rear(m,side,[[4,5],[5,0]],7,2.961,7.467)
  })
}
export default function build(m){beteks(m);passage(m)}
