
import {
  cutback,pressFootings,bays,frameRow,ledge,cornice,pilaster,rear,shops,sash,ink,rail,
  steel,stone,bone,trim,iron,glass,both,pi,cooler,roofRoom,bow,solid,ribbon
} from './press-kit.mjs'
import {nusic} from './nusic-plots.mjs'
const centre=[319,-559]
function burgos(m){
  const plaster=0x998e7e
  cutback(m,centre,nusic[393068170],[2,3],21.85,plaster,5.682,()=>pressFootings[393068170],(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [6,'BURGOS',0x2f2a27,0xffbd34,'glass',{sign:{font:'bold'}}],
        [3,'23',0x5c5144,bone,'glass'],[6,'',0x72634e,bone,'fashion']
      ],-1.168,4.699)
      for(const s of both){
        m.box(0x7e7061,s*3.195,2.109,-.912,.473,6.77,.642,'btd')
        m.box(0x59534a,s*3.195,.252,-.881,.553,.732,.657,'bd')
      }
      m.box(0x817868,0,4.992,-.739,w,1.523,.949,'b')
      if(m.near){
        m.at(-5.956,3.266,-.449,pi*.5,()=>{
          m.rod(iron,[0,0,-.076],[0,0,.076],.389,13,.387,true)
          for(const a of [0,pi])m.at(0,0,0,a,()=>{
            for(const [y,w] of [[-.121,.392],[0,.433],[.115,.371]])m.lit(()=>m.wall(0xe4a836,0,y,.093,w,.056))
            m.arch(0xe2a834,0,.021,.106,.234,.224,.043,.03,10,0,0,2*pi)
          })
        })
      }
      for(let j=0;j<5;j++){
        const y=7.31+3.07*j
        frameRow(m,w,y,4,{frame:0xb8ab98,parts:2,width:.625,height:1.838,blinds:.391})
        for(const s of both){
          const x=s*w*.372
          solid(m,x,y-1.434,3.342,0x998978,.824)
          if(j%2===0)cooler(m,x*.48,y-.763,.075)
        }
      }
      for(const s of both)m.box(0x887b68,s*3.73,13.738,.141,.563,16.097,.331,'btd')
      cornice(m,w,21.853,trim,.517)
      roofRoom(m,w,21.858,.811)
    })
    rear(m,side,[[4,0]],5,3.071,7.31)
  })
}
function ornament(m,x,y,z,w,s=1){
  if(!m.near)return
  for(let k=0;k<5;k++){
    const u=x+(k-2)*w*.174
    m.arch(0x6d6251,u,y,z,w*.081,.186*s,.037,.023,7,0,0,2*pi)
    m.wall(0x796d59,u,y,z+.019,.034,.557*s)
  }
}
function jeweller(m){
  const base=0x92816b, limestone=0xd1c1a9,plaster=0xb7a991
  cutback(m,centre,nusic[393068169],[1,2],24.541,plaster,5.944,()=>pressFootings[393068169],(front,side)=>{
    front((w,g)=>{
      const wing=(w-3.626)*.5
      for(const s of both){
        const x=s*(1.829+wing*.5)
        m.at(x,0,-1.173,0,()=>{
          shops(m,wing-.147,g,[[1,'Sun   Moon & Stars',0x3d342d,0xe8d8ba,'jewelry',{sign:{font:'serif'}}]],0,4.219)
          m.box(base,0,4.983,.452,wing,1.562,.969,'b')
          // White winter gardens above twin shops. Small panels have their
          // own cross rails, then a continuous wrought iron balustrade.
          const wx=-s*.723
          m.box(base,wx,7.322,1.329,6.987,3.874,.576,'b')
          bays(6.726,6,(u,b,i)=>{
            sash(m,wx+u,7.227,1.664,b-.051,2.912,{frame:stone,parts:2,blinds:.093,sill:false})
            if(m.near)for(let j=0;j<4;j++)m.wall(0xd8d1bb,wx+u,6.224+.523*j,1.759,b-.08,.029)
          },.016)
          rail(m,wx,5.815,1.616,6.774,iron,.921,.376)
          for(let k=-2;k<=2;k++)ornament(m,wx+k*1.295,6.374,2.012,1.282)
          const outer=s*(wing*.5-1.342)
          sash(m,outer,7.031,1.295,1.436,2.354,{frame:stone,parts:2,blinds:.17})
          m.reflect(()=>m.archFill(glass,outer,8.21,1.35,.719,.528,8))
          m.arch(trim,outer,8.223,1.506,.724,.534,.103,.199,8,2.497)
          rail(m,outer,5.947,1.337,1.717,iron,.581,.283)
          for(let j=0;j<3;j++){
            const y=11.243+3.529*j
            bays(wing,4,(u,b,q)=>{
              const px=(q===0||q===3)
              sash(m,u,y,1.291,px?1.427:1.653,2.343,{frame:0xa8957f,parts:2,blinds:.303})
              if(m.near)m.box(0xb2a184,u,y-1.258,1.353,1.903,.157,.464,'b')
            })
            if(j===0||j===2)rail(m,wx,y-1.629,1.235,6.893,iron,1.026,.789)
            if(j===1)cooler(m,wx+1.782,y-1.29,1.417)
          }
        })
        for(const d of [2.383,9.639])pilaster(m,s*d,5.858,20.591,.513,limestone,.503,4)
        for(let k=0;k<9;k++)m.box(base,s*1.752,.226+k*.474,-.553,.417,.439,.417,'b')
      }
      const y=g(0)
      m.at(0,0,-.393,0,()=>{
        m.box(base,0,2.569,-.764,3.677,6.624,.858,'b')
        m.archFill(iron,0,3.616,-.298,1.197,.938,13,3.817)
        m.arch(0xa9997e,0,3.618,-.087,1.229,.984,.213,.367,13,3.865)
        if(m.near){
          for(let i=-5;i<=5;i++)m.wall(0x8a7a62,i*.199,1.977,-.197,.051,3.234)
          for(let k=0;k<5;k++)ornament(m,0,1.027+.534*k,-.156,2.356)
          for(const s of both){
            m.ball(0xb2a38c,s*.702,4.686,-.172,.233,.128,.211,7,4)
            m.rod(trim,[s*.839,4.514,-.076],[s*.286,4.894,-.057],.081,6,.142)
            m.box(0x473f33,s*1.549,2.671,-.044,.409,.661,.164,'b')
          }
        }
        m.box(0xb8a78f,0,4.881,-.153,.37,.465,.317)
        m.box(0x978777,0,.113+y,-.397,2.413,.262,.619,'bd')
      })
      sash(m,0,7.337,.126,1.817,2.497,{frame:stone,blinds:.153})
      for(let i=0;i<3;i++)sash(m,0,11.246+i*3.519,.117,1.653,2.295,{frame:trim})
      ledge(m,w,5.962,.278,.253,base)
      cornice(m,w,20.876,limestone,.642,true)
      frameRow(m,w,22.589,9,{height:1.879,width:.601,frame:stone,pitch:.747})
      cornice(m,w,24.547,trim,.473)
      roofRoom(m,w,24.549,.542)
    })
    rear(m,side,[[8,9],[9,10]],5,3.744,7.337)
  },2)
}
function roundRail(m,x,y,w,r){
  const rim=Array.from({length:11},(_,i)=>{
    const a=i*pi/10
    return [x-w*.5*Math.cos(a),r*Math.sin(a)]
  })
  m.plan(0x968777,rim,y-.228,y+.659)
  if(!m.near)return
  for(let j=0;j<10;j++){
    const [x0,z0]=rim[j],[x1,z1]=rim[j+1],a=Math.atan2(z1-z0,x1-x0)
    m.at((x0+x1)/2,0,(z0+z1)/2,a,()=>{
      m.box(0x6d6359,0,y+.696,.038,Math.hypot(x1-x0,z1-z0)+.047,.105,.169,'lr')
      if(j%2===0){
        m.rod(0x574c42,[0,y+.212,.012],[0,y+.212,.067],.159,9,.154,true)
        m.arch(0xb9a792,0,y+.214,.111,.144,.142,.046,.043,10,0,0,2*pi)
      }
    })
  }
}
function corner(m){
  const plaster=0xa99c8c
  cutback(m,centre,nusic[393190792],[5,6],22.871,plaster,5.544,()=>pressFootings[393190792],(front,side)=>{
    const rows=(w,n)=>{
      for(let i=0;i<5;i++){
        const y=7.486+i*3.226
        bays(w,n,(x,b,j)=>{
          sash(m,x,y,.134,b*.741,1.974,{frame:0x827260,blinds:.716})
          if(m.near){
            m.wall(0x6d6356,x,y-1.073,.302,b*.786,.067)
            if((j+i)%3===0)cooler(m,x+.72,y-.864,.279,.736)
          }
        })
      }
      cornice(m,w,22.883,trim,.462)
    }
    front((w,g)=>{
      // Tapered recess where the service stub meets Stari grad.
      m.at(1.222,0,-.251,0,()=>shops(m,w-2.725,g,[
        [4,'',0x64523d],[3,'50',0x554638],[5,'It\'s me',0x433b32,bone,'fashion',{sign:{slant:.178}}]
      ]))
      rows(w,4)
      for(let i=0;i<5;i++){
        const u=w*.432
        m.rod(0x5f5445,[u,7.533+i*3.226,.093],[u,7.533+i*3.226,.192],.476,12,.469,true)
        m.arch(0x837363,u,7.533+i*3.226,.226,.427,.486,.091,.114,12,0,0,2*pi)
      }
    })
    side(7,0,(w,g)=>{
      shops(m,w,g,[[1,'It\'s me',iron,bone,'fashion',{depth:.551,sign:{slant:.137}}]])
      for(let i=0;i<5;i++){
        const y=7.344+3.233*i
        sash(m,0,y,.147,w*.716,2.157,{frame:stone,parts:3,blinds:.191})
        roundRail(m,0,y-1.582,w-.124,1.187)
      }
      ledge(m,w,22.653,.557,.282,trim)
    })
    side(0,1,(w,g)=>{
      shops(m,w,g,[[7,'',0x615240],[4,'50',0x564636],[5,'',iron]])
      rows(w,5)
    })
    rear(m,side,[[1,2],[2,3],[3,4],[4,5]],5,3.227,7.394)
  })
}
export default function build(m){burgos(m);jeweller(m);corner(m)}
