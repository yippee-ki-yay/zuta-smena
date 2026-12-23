import {lot,bays,rear,ledge,roofRoom,pilaster,shops,sash,ink,ribbon,cooler,rail,bow,cornice,crown,
  iron,stone,trim,glass,bone,steel,amber,both,pi} from './kolar-kit.mjs'
const centre=[9,-431],cream=0xe9e0ce,taupe=0x9e9084,light=0xf2e7d2

function zepter(m){
  lot(m,centre,38539631,[2,3],28.516,0xe1d8c8,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [6,'MONA',iron,bone,'fashion',{sign:{font:'serif'}}],
        [4,'ZEPTER',0x534e44,bone],[5,'Beyzade Lokum',0x824237,bone,'bakery',{sign:{font:'serif'}}],
        [7,'Diopta',0x403d39,bone,'glass']
      ])
      ledge(m,w,4.337,.477,.306,trim)
      bays(w,6,(x,b,j)=>{
        for(let r=0;r<6;r++){
          const y=6.784+r*3.612
          sash(m,x,y,.073,b*.616,r===0?2.717:2.146,{parts:3,frame:0xe5dbca,blinds:.297,sill:trim})
          if(r>0&&r<4){
            rail(m,x,y-1.251,.094,b*.603,iron,.847,r===1?.855:.452)
            if(r===1)m.box(0xc1b2a0,x,y-1.01,1.006,b*.652,.549,.178,'b')
          }
          if(j===5&&r===4)cooler(m,x+.834,y-1.328,.107)
        }
      })
      for(const y of [8.862,25.343,28.418])ledge(m,w,y,.382,.229,trim)
      ink(m,'Zepter Hotel',-2.186,8.967,1.14,8.766,.793,0xb7c5df,{font:'book'})
      m.box(0x505469,-2.198,8.983,1.052,9.44,1.439,.114,'b')
      ribbon(m,0x676b6c,0,26.797,.072,w-.754,1.766,10,iron,0)
      roofRoom(m,w,28.516,.651,5.067)
      for(const s of both)m.box(0x917f67,s*w*.487,15.295,.188,.081,23.947,.19,'b')
    })
    rear(m,side,[[0,1],[4,5],[5,6],[7,8]],6)
  })
}
function batinjol(m){
  lot(m,centre,38539633,[4,5],25.66,cream,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [6,'Azia Market',0x433e3a,bone,'books'],[3,'12',0x716552],
        [6,'maelia',0x294e36,bone,'perfume',{cross:true}]
      ])
      bays(w,3,(x,b,j)=>{
        const middle=j===1,z=middle?.537:.048
        if(middle)m.dressed(()=>m.box(0xe4d9c5,0,12.836,.211,b*.696,17.431,.572,'b'),9)
        for(let r=0;r<5;r++){
          const y=6.083+r*3.633
          for(const s of both)sash(m,x+s*.756,y,z,1.179,r===0?1.87:2.228,{frame:0xc9c4b9,blinds:.324})
          if(!middle&&r>0)bow(m,x,y-1.332,.045,b*.694)
          if(middle&&m.near){
            m.box(cream,0,y-1.512,z+.094,b*.733,.211,.286,'b')
            m.arch(trim,0,y-1.944,z+.102,.488,.249,.096,.117,11,0,0,pi*2)
          }
          if(r===0){
            m.reflect(()=>m.archFill(glass,x,y+.744,z+.129,1.699,1.341,10))
            if(m.near){
              m.arch(light,x,y+.743,z+.299,1.69,1.338,.179,.243,11)
              m.wall(bone,x,y+1.268,z+.17,.103,1.471)
              m.wall(bone,x,y+.747,z+.177,3.362,.117)
            }
          }
        }
        if(m.near){
          m.gable(light,x,24.851,.173,b*.892,1.856,3.914,trim)
          pilaster(m,x-b*.433,22.117,26.817,.297,trim,.317)
        }
      },.616)
      for(const s of both){
        const x=s*w*.306
        m.box(0xe9d6bc,x,20.418,.154,2.715,.311,.393,'b')
        m.archFill(cream,x,20.541,.244,1.311,.895,9)
        m.arch(trim,x,20.503,.441,1.294,.852,.117,.248,10)
        m.box(cream,x,24.776,.178,.264,2.548,.311,'b')
      }
      cornice(m,w,22.297,cream,.899,true)
      ledge(m,w,25.718,.386,.176,trim)
      for(const v of [4.341,8.047])ledge(m,w,v,.467,.254,light)
      roofRoom(m,w,25.66,.734,6.593)
    })
    rear(m,side,[[0,1],[1,2],[2,3]],5,3.361)
  })
}
function column(m,x){
  m.drum(0x857465,x,12.843,.374,.313,8.647,9,.242)
  m.drum(taupe,x,17.119,.327,.389,.321,7)
  m.box(0xc1af99,x,17.274,.459,.941,.26,1.118)
  if(!m.near)return
  for(const s of both)m.arch(0x716458,x+.274*s,17.004,.787,.126,.131,.068,.107,7,0,0,2*pi)
  m.drum(0x837664,x,17.725,.414,.289,.674,6,.15)
  m.ball(taupe,x,18.157,.419,.233,.321,.197,5,3)
  m.ball(0xad9d88,x,18.624,.439,.132,.171,.141,6,4)
}
function fourteenth(m){
  lot(m,centre,295686313,[4,5],26.63,0x81756a,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[6,'СКРОЗ ДОБРА ПЕКАРА',0xae3124,bone,'bakery',{sign:{font:'narrow'}}],[4,'14',iron],[6,'UMBRELLA',0x453b34,bone,'perfume']])
      for(const y of [4.494,8.215,17.364,20.638,24.57,26.544])ledge(m,w,y,.431,.248,taupe)
      bays(w,4,(x,b,j)=>{
        for(const y of [6.421,10.347,14.641,18.564,22.357,25.476]){
          sash(m,x,y,.088,1.912,y===25.476?1.202:y===18.564?1.837:2.343,{frame:0xbec4c3,blinds:.174})
          if(y===18.564){
            m.reflect(()=>m.archFill(glass,x,y+.689,.181,1.032,.977,9))
            if(m.near)m.arch(0xa19687,x,y+.674,.291,1.047,.984,.143,.127,10)
          }
        }
        if(m.near){
          for(const s of both)pilaster(m,x+s*1.144,8.646,16.413,.216,0x998B7C,.194)
          m.ball(0x6f635a,x,12.311,.088,.238,.317,.221,7,4)
          m.wall(0x948273,x,12.28,.09,.691,1.141)
          if(j===1)cooler(m,x+.278,13.518,.257,.775)
        }
        bow(m,x,8.976,.194,b*.776)
        column(m,x-b*.5)
        if(j===3)column(m,x+b*.5)
      },.661)
    })
    rear(m,side,[[0,1],[2,3]],5,3.745)
  },2)
}
function sixteenth(m){
  lot(m,centre,1375675401,[1,2],23.778,0x97877a,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[9,'Папић',0x3a332a,amber,'jewelry'],[5,'ТЕРАЗИЈЕ 16',iron,bone],[4,'',iron]])
      bays(w,5,(x,b,j)=>{
        for(let r=0;r<5;r++){
          const y=6.389+r*3.782
          sash(m,x,y,.094,b*.569,2.176,{frame:0xd7d2ca,blinds:.274})
          if(r===0){
            crown(m,x,y+1.24,.241,b*.754,.497,taupe)
            if(j===1||j===3)rail(m,x,y-1.277,.106,b*.68,iron,.788,.408)
          }else if(m.near)m.arch(0x817369,x,y-1.779,.182,.256,.267,.064,.099,9,0,0,pi*2)
        }
        pilaster(m,x-b*.498,4.611,20.945,.402,taupe,.286)
      })
      cornice(m,w,21.556,taupe,.564,true)
      ledge(m,w,23.735,.416,.177,taupe)
      roofRoom(m,w,23.778,.667,4.37,taupe)
    })
    rear(m,side,[[3,4],[4,5]],5,3.637)
  },2)
}
export default function build(m){zepter(m);batinjol(m);fourteenth(m);sixteenth(m)}
