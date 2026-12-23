import {
  cutback,pressFootings,parcel,bays,rear,ledge,roofRoom,pilaster,shops,sash,ink,ribbon,cooler,rail,frameRow,cornice,
  iron,stone,trim,glass,bone,steel,both,pi,solid,punched,portal,canopy,pitched,notices
} from './press-kit.mjs'
const centre=[167,-614]
function opera(m){
  const ochre=0xd4c7ad
  parcel(m,centre,393068157,[2,4],13.992,ochre,(front,side)=>{
    const levels=(w,n)=>{
      for(let r=0;r<2;r++){
        const y=6.413+r*4.493
        bays(w,n,(x,b,j)=>{
          for(const s of both)sash(m,x+s*.721,y,.081,1.179,2.766,{frame:0x494038,blinds:.128,parts:1})
          if(r===0&&(j===1||j===4||j===n-1))cooler(m,x+.817,y-.812,.118)
          if(m.near)m.box(trim,x,y+1.623,.152,3.223,.177,.319,'b')
        },.41)
      }
      for(const y of [4.458,8.183,9.047])ledge(m,w,y,.379,.147,trim)
      cornice(m,w,13.989,stone,.631,true)
      pitched(m,w,14.126,3.416,0x87523e,1.257)
    }
    front((w,g)=>{
      shops(m,w,g,[
        [5,'Maboo',iron,bone,'bakery'],[8,'Dogma',0x352a23,bone,'glass',{awning:0x393429}],
        [7,'',0x4d4335],[7,'',0x514639],[4,'OPERA',0x554739],[6,'India Shop',0x633626,bone,'fashion'],
        [6,'',0x625546],[7,'Panda',iron,bone],[6,'',iron]
      ],0,4.341)
      levels(w,12)
      for(let j=0;j<5;j++)ink(m,j%2?'OPERA':'HOTEL',-w*.442+6.377*j,8.621,.419,4.837,.666,bone,{font:'book'})
    })
    side(0,2,(w,g)=>{
      shops(m,w,g,[
        [2,'WU',0x50392b,0xffd335],[5,'DOGMA',0x302823,bone,'glass',{awning:0x3c3831}],
        [6,'Maboo & Kiflizza',0x622721,bone,'bakery',{sign:{font:'narrow'}}]
      ],0,4.339)
      levels(w,3)
    })
    side(4,5,w=>levels(w,2))
    rear(m,side,[[5,6]],2,3.467,6.257)
  },2)
}
function restaurant(m){
  parcel(m,centre,393169129,[3,4],25.673,0x91887c,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[3,'',0x4d4034],[7,'МОРНАР',0x493727,0xdabb84,'glass',{awning:0x473525,sign:{font:'serif'}}]])
      for(let r=0;r<6;r++){
        const y=5.928+3.331*r
        frameRow(m,w,y,3,{width:.694,frame:0x72665b,sill:false,ac:.119})
        solid(m,-w*.331,y-1.236,w*.344,0x938b7c)
      }
      ledge(m,w,25.518,.577,.24,trim)
      roofRoom(m,w,25.673,.688)
      if(m.near){
        notices(m,-1.021,1.607,.857,.583,.941,0x574437,'МЕНИ')
        m.box(0x483929,4.542,3.791,.936,.11,.798,.976)
        for(const s of both)m.at(4.542+s*.072,3.791,.936,s*pi*.5,()=>ink(m,'М',0,0,0,.479,.458,0xf1c991,{font:'serif'}))
      }
    })
    rear(m,side,[[0,1],[1,3]],6)
  })
}
function branch(m){
  cutback(m,centre,393169130,[6,7],22.688,0xc8b59e,5.435,()=>pressFootings[393169130].slice(0,2),(front,side)=>{
    // Paired service stubs stop at the building on either side.
    m.at(167.622,0,-585.028,0,()=>{
      m.box(0x373331,0,2.335,0,7.017,6.21,5.029,'td')
      m.box(0x55524a,0,5.478,0,13.381,.126,5.412,'t')
      if(m.near)for(const s of both){
        m.at(3.515*s,0,0,-s*pi*.5,()=>{
          for(let i=0;i<24;i++)m.wall(0x706b62,0,.066+.184*i,.057,4.624,.104)
        })
      }
    })
    front((w,g)=>{
      shops(m,w,g,[[4.216,'',0x3a3936],[11.908,'AIK Bank',0x263867,bone,'bank']],0,4.33)
      for(let r=0;r<5;r++){
        const y=6.338+r*3.317
        frameRow(m,w,y,4,{width:.757,parts:3,frame:0x948d81,ac:.068,sill:false})
        solid(m,-w*.361,y-1.068,w*.233,0xada08c)
      }
      m.box(0xe2d5c2,0,13.376,.106,.873,18.726,.219,'b')
      ledge(m,w,22.557,.426,.257,trim)
      roofRoom(m,w,22.688,.718)
    })
    side(5,6,(w,g)=>{
      shops(m,w,g,[[1,'AIK Bank',0x243664,bone,'bank']])
      punched(m,w,6.168,3.316,5,2,{width:.721,ac:.087})
    })
    side(3,5,(w,g)=>{
      m.at(w*.35,0,0,0,()=>shops(m,2.064,g,[[1,'Flat Burger',0x353331,bone,'bakery']]))
      punched(m,w,6.911,3.316,4,2,{width:.579,frame:0x8d857e})
    })
  })
}
function school(m){
  const rose=0xc8997f,base=0x746359
  parcel(m,centre,393169131,[4,5],18.017,rose,(front,side)=>{
    front((w,g)=>{
      const dx=-w*.125
      m.dressed(()=>m.wall(base,0,3.076,.054,w,8.357),2)
      for(let j=0;j<8&&m.near;j++)m.wall(0x514338,0,j*.813+.762,.077,w,.038)
      bays(w,13,(x,b,j)=>{
        if(j!==4){
          sash(m,x,.911+g(x),.143,1.852,.931,{frame:0x777579,parts:3,blinds:0,sill:false})
          sash(m,x,4.529,.154,1.819,2.438,{frame:0xd9d5cc,parts:3,blinds:.187})
        }
        for(const y of [9.124,14.067])sash(m,x,y,.121,1.971,2.789,{frame:0xe8ddca,parts:3,blinds:.183})
        if(m.near){
          m.arch(0xb58771,x,11.713,.229,.573,.493,.123,.142,11,0,0,2*pi)
          m.rod(0xd4a68d,[x,11.725,.111],[x,11.725,.15],.471,9,.456,true)
          if(j===1||j===7||j===9)cooler(m,x+1.146,13.989,.191,.697)
        }
        if([2,3,4,5,6].includes(j)){
          pilaster(m,x-b*.483,6.773,16.252,.591,0xc18a70,.329,3)
          ledge(m,b,6.883,.719,.261,trim,x)
          if(m.near){
            m.box(0xd0ae95,x,7.582,.552,b,.152,.171,'b')
            bays(b,11,u=>m.box(0xd0a992,x+u,7.294,.553,.142,.591,.148,'btd'),.092)
          }
        }
      },.54)
      m.at(dx-1.41,g(dx),.125,0,()=>{
        for(let j=0;j<5;j++)m.box(0x8d8177,0,.091+j*.158,.894-j*.136,4.064,.189,1.827-j*.271,'bd')
        portal(m,2.117,4.096,.709,0x514033)
        m.box(0x453b33,0,4.442,.643,3.941,.688,.181,'b')
        ink(m,'МУЗИЧКА ШКОЛА МОКРАЊАЦ',0,4.477,.778,3.664,.195,bone,{font:'narrow'})
      })
      for(const y of [2.027,6.364,16.296])ledge(m,w,y,.333,.256,0xc39d81)
      cornice(m,w,17.882,0xd7b79a,.787,true)
      pitched(m,w,18.064,5.493,0x874f36,1.387)
    })
    side(3,4,w=>{
      punched(m,w,4.641,4.609,3,3,{width:.527,parts:3,frame:0xd8d7cc})
      cornice(m,w,17.883,trim)
    })
    rear(m,side,[[0,1],[1,2],[5,6]],3,4.669,4.553)
  })
}
export default function build(m){opera(m);restaurant(m);branch(m);school(m)}
