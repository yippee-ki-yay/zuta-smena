import {lot,bays,rear,ledge,roofRoom,pilaster,shops,sash,ink,ribbon,cooler,cornice,canopy,
  iron,stone,trim,glass,bone,steel,amber,both,pi} from './kolar-kit.mjs'
const centre=[-38,-687],limestone=0xd8cebe,ochre=0xa57847,corniceTrim=0xbfb09d,lead=0x514744
function shade(m,x,y,z,closed){
  m.drum(0x533f2c,x,y+1.523,z,.062,3.11,6)
  m.drum(0x5b4637,x,y+.434,z,.087,.779,6)
  m.drum(0x443a36,x,y+.863,z,.659,.084,8)
  m.drum(0xd6b18b,x,y+3.122,z,.093,.164,6)
  if(closed)m.lathe(0xc6ad8e,x,y,z,[[.207,1.154],[.173,2.021],[.351,2.038],[.159,3.054]],8,0,false)
  else m.lathe(0xc6ad8e,x,y,z,[[2.161,2.24],[2.161,2.392],[.563,2.881],[0,3.092]],8,0,false)
  if(!m.near)return
  for(const s of both)for(const k of both){
    const u=x+s*.651,v=z+k*.641
    m.box(0x362821,u,y+.461,v,.481,.078,.445)
    m.box(0x58412f,u+s*.198,y+.726,v,.056,.474,.446)
    for(const i of both)m.box(iron,u+s*.203,y+.233,v+i*.176,.044,.419,.04)
  }
}
function baysOfStone(m,w,n){
  m.wall(0x9a825f,0,4.159,.033,w,8.531)
  ribbon(m,0x414449,0,5.823,.195,w-.351,2.824,n,iron,0)
  bays(w,n,(x,b,j)=>{
    for(let r=0;r<6;r++){
      const y=10.112+r*3.769
      sash(m,x,y,.112,Math.min(1.816,b*.447),2.052,{frame:0xd4cfc7,blinds:.418,blindCol:0x7e7363,parts:2,sill:limestone})
      if(m.near){
        m.box(0xcabbab,x,y+1.216,.169,b-.176,.123,.358,'b')
        if(r>0){
          for(const s of both)m.box(0xb7ad9c,x+s*b*.359,y,.121,.084,2.454,.257,'b')
        }
      }
    }
    const u=x-b*.5
    pilaster(m,u,11.413,30.337,.626,limestone,.303)
    m.box(ochre,u,4.213,.298,.556,8.553,.861,'btd')
    if(m.near){
      for(let r=0;r<5;r++){
        const y=11.397+r*3.787
        m.box(corniceTrim,u,y,.247,.861,.149,.472,'b')
        m.gable(stone,u,y+.024,.404,.624,.391,.269)
      }
      m.box(trim,x,30.211,.432,.339,.736,.736,'b')
      if(j%3===1)cooler(m,x+1.06,8.993,.142,.739)
    }
  },.304)
  ledge(m,w,8.069,.445,1.157,ochre)
  ledge(m,w,11.429,.458,.324,corniceTrim)
  for(let r=1;r<=4;r++)ledge(m,w,11.429+r*3.784,.225,.111,corniceTrim)
  cornice(m,w,30.886,0xab9d8a,.819)
  ribbon(m,0x4b4c51,0,31.877,.119,w-.471,1.571,n,lead,.592)
  ledge(m,w,33.011,.443,.724,lead)
  ledge(m,w,33.552,.626,.322,lead)
}
function palace(m){
  lot(m,centre,170353929,[7,10],33.663,limestone,(front,side)=>{
    front((w,g)=>{
      baysOfStone(m,w,9)
      shops(m,w,g,[
        [14,'BOUTIQUE',iron,bone,'glass',{awning:0x3b3736}],
        [6,'PIZZA',0x2d2b27,0xd97254],[9,'ПОЗОРИШТЕ БОШКО БУХА',0x865c38,bone,'glass',{sign:{font:'narrow'}}],
        [6,'',0x916a47],[5,'',0x664a32]
      ],0,4.251)
      const theatre=w*.105
      m.box(ochre,theatre,8.529,.557,10.938,2.531,.92,'b')
      m.box(limestone,theatre,8.629,1.076,1.861,1.923,.131,'b')
      ink(m,'ББ',theatre,8.657,1.174,1.512,.964,0x803d31,{lit:false,font:'serif'})
      ink(m,'ПОЗОРИШТЕ БОШКО БУХА',theatre,7.485,1.072,9.997,.363,0xeee0b7,{font:'narrow'})
      if(m.near)for(let j=0;j<5;j++){
        const x=-w*.438+j*4.576
        shade(m,x,g(x,3.429),3.429,j>2)
      }
      roofRoom(m,w,33.663,.732,5.388,0x86817c)
    })
    side(5,7,(w,g)=>{
      baysOfStone(m,w,6)
      shops(m,w,g,[[9,'',0x5b382e],[16,'BOUTIQUE',iron,bone,'glass',{awning:0x363433}]])
      canopy(m,-3.114,4.522,.641,w*.522,2.011,0x594538)
      if(m.near)for(let j=0;j<4;j++){
        const x=-w*.337+j*5.048
        shade(m,x,g(x,3.846),3.846,j%2===1)
      }
    })
    side(10,0,w=>baysOfStone(m,w,5))
    rear(m,side,[[1,2],[2,3],[3,4]],6,3.832,9.534)
  })
}
function cika(m){
  lot(m,centre,170353927,[3,4],20.34,0xc49980,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[6,'Aurelio',0x524139,amber,'fashion',{sign:{font:'serif'}}],[4,'1',iron]])
      for(let r=0;r<4;r++)bays(w,3,(x,b,j)=>{
        const y=6.064+3.746*r
        sash(m,x,y,.079,1.583,2.157,{frame:0xb5a18a,blinds:.264})
        if(j===0&&r===1)cooler(m,x-.51,y-1.247,.137)
      })
      cornice(m,w,20.383,0xc49b81,.592,true)
      roofRoom(m,w,20.34,.762,5.795,0xa5816d)
    })
    side(4,0,(w,g)=>{
      shops(m,w,g,[[5,'',iron],[7,'',0x5d4438],[9,'',iron],[8,'',0x553e31]])
      for(let r=0;r<4;r++)bays(w,8,(x,b,j)=>{
        const y=6.161+3.669*r
        const proj=j===0||j===1
        if(proj)m.box(0xb0826b,x,y,.448,b,3.74,.942,'b')
        sash(m,x,y,proj?.945:.123,proj?1.792:1.457,2.017,{frame:0x826854,blinds:.227})
      })
      ledge(m,w,4.095,.984,.281,trim)
      cornice(m,w,20.246,0xb68b72,.483)
    })
  },2)
}
function office(m){
  lot(m,centre,23067344,[5,6],33.652,0x91867a,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[6,'Jasmin',0x423636,bone,'perfume',{sign:{font:'serif'}}],[7,'',iron]])
      for(let r=0;r<7;r++){
        const y=6.121+r*3.637
        ribbon(m,0x62717a,0,y,.095,w-.411,2.859,8,0x8d8580,.711)
        ledge(m,w,y+1.674,.288,.475,0x998c79)
        if(m.near)bays(w,4,(x,b,j)=>{
          if((r*3+j)%5===1)cooler(m,x+b*.301,y-1.302,.143,.759)
        })
      }
      ledge(m,w,30.886,.841,.499,trim)
      ledge(m,w,33.018,.322,.872,lead)
      const x=w*.118
      m.arch(0x807b76,x,32.222,.658,2.273,2.292,.068,.086,24,0,0,pi*2)
      ink(m,'РЕПУБЛИЧКИ',-.312,32.354,.789,w-.414,1.032,trim,{lit:false,font:'narrow'})
    })
    side(4,5,(w,g)=>{
      shops(m,w,g,[[8,'Metalac',0x264978,bone,'tech'],[9,'',iron],[10,'Jasmin',0x463936,bone,'perfume']])
      for(let r=0;r<7;r++){
        const y=6.086+r*3.642
        ribbon(m,0x63727c,0,y,.074,w-.411,2.592,12,0x9a9390,.819)
        ledge(m,w,y+1.688,.391,.698,0x918775)
      }
      ledge(m,w,30.876,.634,.265,trim)
    })
    rear(m,side,[[0,2],[10,12]],7,3.693,5.972)
  })
}
export default function build(m){palace(m);cika(m);office(m)}
