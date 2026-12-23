
import {
  parcel,bays,rear,frameRow,pilaster,ledge,shops,sash,ink,ribbon,rail,canopy,bow,
  steel,stone,iron,bone,glass,trim,both,cooler,cornice,roofRoom,pitched
} from './press-kit.mjs'
import {nusic} from './nusic-plots.mjs'
const centre=[239,-534]

function decanska(m){
  parcel(m,centre,nusic[393068174],[0,2],28.611,0xc6b6a5,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[4,'TREF',0x302e2d,bone,'books'],[2,'7',0x53473e],[4,'Todoxin',0xede9d7,0x506d70,'perfume',{sign:{lit:false}}]])
      for(let i=0;i<5;i++){
        const y=6.182+2.994*i
        frameRow(m,w,y,3,{width:.557,height:1.809,frame:0x958879,blinds:.541})
        if(i===0){
          for(let j=0;j<5;j++)ledge(m,w,4.48+.604*j,.061,.039,0x887766)
          for(const s of both)pilaster(m,s*1.631,4.363,7.719,.443,stone,.319,3)
        }
        if(i===1)bow(m,0,7.966,.128,w-.737,true)
        if(i===2||i===3){
          rail(m,0,y-1.271,.143,2.547,iron,.951,.996)
          cooler(m,1.743,y-.76,.086,.67)
        }
      }
      ledge(m,w,19.86,.281,.163,trim)
      m.box(0xe1d7c6,0,24.138,.137,w,8.561,.313,'b')
      for(let i=0;i<3;i++){
        const y=21.141+i*2.677
        for(const s of both){
          sash(m,s*1.559,y,.345,1.909,1.237,{frame:trim,blinds:.671,cross:false})
          m.wall(0xa99d92,s*3.963,y+.137,.342,1.044,.052)
        }
      }
      ledge(m,w,28.486,.53,.221,trim)
    })
    rear(m,side,[[3,4],[4,5]],8,2.991)
  })
}
function billboard(m,x){
  // The large vertical screen on the end of the façade carries an original
  // concert poster, avoiding a permanent copy of a temporary advertisement.
  m.at(x,14.141,.479,0,()=>{
    m.box(0x353036,0,0,0,5.618,11.626,.312,'b')
    m.lit(()=>m.wall(0xaa3245,0,0,.176,5.281,11.211))
    if(!m.near)return
    m.lit(()=>{
      m.arch(0xf9c676,0,.741,.203,1.787,1.787,.434,.046,24,0,0,2*Math.PI)
      for(let j=0;j<13;j++)m.wall(0xf6dcc1,(j-6)*.204,.621,.251,.117,.321+2.001*Math.sin(j*.504)**2)
    })
    ink(m,'ВЕЧЕ',0,4.436,.26,3.877,.991,bone)
    ink(m,'ЏЕЗА',0,3.358,.26,3.914,.89,0xffd391,{font:'book'})
    ink(m,'БЕОГРАД',0,-2.874,.267,4.451,.773,bone,{font:'narrow'})
    ink(m,'20.00',0,-4.163,.269,3.086,.594,0xffcf77)
  })
}
function businessCentre(m){
  const chalk=0xe0dbd4, black=0x343331
  parcel(m,centre,nusic[393068173],[0,2],29.832,chalk,(front,side)=>{
    const panels=(w,n,sign=false)=>{
      ribbon(m,0x43484c,0,5.37,.232,w-.024,2.774,n,black,.698)
      ledge(m,w,7.016,.463,.403,chalk)
      for(let i=0;i<6;i++){
        const y=8.756+i*3.465
        bays(w,n,(x,b,j)=>{
          if(sign&&j<=2&&i<4)return
          ribbon(m,0x627681,x,y,.239,b*.676,1.813,2,black,.747)
          m.box(black,x,y+.906,.235,b*.696,.072,.262,'b')
          if(m.near)m.box(0xaaa192,x,y-.935,.237,b*.688,.081,.26,'b')
        },.311)
      }
      if(m.near){
        for(let j=0;j<20;j++)m.wall(0xc3bdb4,0,7.593+j*1.137,.092,w,.033)
        bays(w,n,(x,b)=>m.wall(0xc4bfb7,x-b*.5,18.507,.088,.031,22.713),.311)
      }
      ledge(m,w,29.888,.324,.165,0xbeb8af)
      if(sign)billboard(m,-w*.5+3.388)
    }
    // The two surveyed edges bend inward at the middle window bay.
    front((w,g)=>{
      shops(m,w,g,[
        [5,'',0xe5e1d7,bone,'glass',{depth:.664}],
        [17,'АПОТЕКА    Prima    PHARMACY',0xebe9e2,0xab2637,'perfume',{sign:{font:'bold',lit:false}}],
        [4,'',0x514942,bone,'glass']
      ],.07,4.038)
      panels(w,12,true)
      if(m.near)for(const s of both){
        const x=s*w*.379
        m.box(0xeeeae0,x,3.602,.864,1.057,.746,.138,'b')
        for(const [a,b]of [[.526,.19],[.19,.525]])m.lit(()=>m.wall(0x35aa68,x,3.61,.954,a,b))
      }
      roofRoom(m,w,29.853,.623)
      m.at(-w*.323,0,.81,0,()=>{
        m.box(chalk,0,2.292,.032,3.131,4.849,.284,'b')
        ink(m,'Nušićeva',0,2.834,.211,2.621,.558,iron,{font:'serif',slant:.196,lit:false})
        ink(m,'BUSINESS CENTER',0,2.194,.218,2.434,.239,iron,{font:'narrow',lit:false})
      })
    })
    side(2,4,(w,g)=>{
      shops(m,w,g,[
        [7,'Prima',0xf0ede7,0xb02c37,'perfume',{depth:.594,sign:{lit:false}}],
        [3,'15',0x4e473d,bone,'glass',{depth:.556}],
        [7,'Bergamot',0x38352f,bone,'glass',{depth:.585,sign:{font:'serif'}}]
      ],0,4.033)
      panels(w,8)
    })
  })
}
function seventeen(m){
  const grey=0xa49884
  parcel(m,centre,nusic[393068172],[2,4],19.156,grey,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [7,'',0x4b493e,bone,'glass',{depth:.56}],[2,'17',iron,bone,'glass',{depth:.439}],
        [3,'',0x615441,bone,'books',{depth:.519}]
      ])
      for(let i=0;i<4;i++){
        const y=6.414+i*3.537
        for(const s of both){
          sash(m,s*4.339,y,.134,1.744,2.157,{frame:0x857560,blinds:.632})
          if(m.near)m.box(0x938372,s*4.352,y-1.259,.149,2.064,.174,.378,'b')
        }
        m.box(0x9a907e,0,y,.319,5.821,3.618,.78,'btd')
        ribbon(m,0x696d65,0,y+.093,.751,5.19,2.231,5,0x9c8e79,.73)
        if(i===0)bow(m,0,6.117,.473,5.829,true)
        if(i===2)cooler(m,1.526,y-1.397,.731)
      }
      for(const s of both)pilaster(m,s*3.047,4.437,18.491,.436,0xb7ac97,.437,2)
      cornice(m,w,19.169,0xbeb19a,.955,true)
      pitched(m,w,19.187,4.71,0x755146,1.611)
    })
    rear(m,side,[[6,7],[7,0],[0,1]],4,3.537)
  },2)
}
export default function build(m){decanska(m);businessCentre(m);seventeen(m)}
