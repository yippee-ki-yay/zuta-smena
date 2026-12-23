import {lot,bays,rear,ledge,pilaster,shops,sash,ink,ribbon,cooler,rail,bow,cornice,crown,
  iron,stone,trim,glass,bone,steel,amber,both,pi} from './kolar-kit.mjs'

const centre=[52,-529],limestone=0xeee3d2,apricot=0xdaae85,pewter=0x637978
function balustrade(m,x,y,w,z=.551){
  m.box(limestone,x,y,z*.48,w,.165,z*1.056,'b')
  m.box(limestone,x,y+.773,z*.654,w,.154,z*.807,'b')
  if(m.near)bays(w,Math.floor(w/.264),u=>m.box(trim,x+u,y+.394,z-.091,.141,.691,.149,'btd'),0)
}
function naumovic(m){
  lot(m,centre,393169139,[17,0],23.966,limestone,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [3.194,'',0x9e896e],[4.163,'Стефановић',0x373435,amber,'jewelry',{awning:0x3c3832,sign:{font:'serif'}}],
        [4.808,'Младост',0x394966,bone],[2.911,'9',0x584c41],[7.293,'',0x49403a]
      ])
      m.reflect(()=>m.archFill(glass,-w*.5+1.643,2.915,.923,1.276,1.198,11,2.907))
      if(m.near)m.arch(trim,-w*.5+1.643,2.915,1.132,1.274,1.198,.176,.216,14,2.945)
      ledge(m,w,4.258,.476,.314,stone)
      const middle=w*.575,out=w*.399
      m.wall(apricot,0,13.723,.06,middle,18.451)
      for(const s of both){
        const x=out*s
        for(const off of [-.086,.089])pilaster(m,x+off*w,4.385,22.844,.486,stone,.378,3)
        for(const y of [6.791,10.956,15.625,19.603]){
          sash(m,x,y,.122,1.849,2.739,{frame:0x6a5443,blinds:.394,sill:limestone})
          if(m.near)for(const k of both)m.box(limestone,x+k*1.038,y,.291,.189,3.057,.196,'b')
          if(y===6.791||y===15.625)crown(m,x,y+1.493,.259,2.758,.591,limestone,true)
          if(y===6.791||y===15.625)balustrade(m,x,y-1.658,2.298,.286)
        }
        for(const y of [5.032,13.762,22.149]){
          if(!m.near)continue
          for(const k of both)m.arch(trim,x+k*1.513,y,.447,.179,.189,.074,.136,7,0,0,pi*2)
        }
      }
      bays(middle,4,(x,b,i)=>{
        const end=i===0||i===3
        for(const y of [6.77,10.951,15.607,19.513]){
          const h=y<13?2.551:2.301
          sash(m,x,y,.14,1.682,h,{frame:0x77543e,blinds:.364,sill:stone})
          if(y===6.77)crown(m,x,y+h*.55,.13,2.248,.391,trim)
          if(y===10.951){
            m.reflect(()=>m.archFill(glass,x,y+.961,.218,.841,.719,9))
            if(m.near){
              m.arch(limestone,x,y+.947,.355,.861,.738,.114,.188,9,2.317)
              m.wall(trim,x,y+1.293,.252,.061,.751)
              m.rod(apricot,[x,y+1.867,.269],[x,y+1.867,.537],.132,6,.171,true)
            }
          }
          if(y===19.513&&end||y===15.607)balustrade(m,x,y-1.328,2.047,end?.772:.313)
        }
        if(m.near)for(const s of both)pilaster(m,x+s*b*.398,5.036,12.924,.207,trim,.367)
      },.211)
      ledge(m,w,13.488,.647,.336,stone)
      ledge(m,w,13.181,.34,.128,trim)
      ink(m,'ЗАДУЖБИНА ДИМИТРИЈА И АНКЕ НАУМОВИЋ',0,22.018,.236,middle-.581,.421,0x493d30,{lit:false,font:'narrow'})
      cornice(m,w,23.851,limestone,.856,true)
      // Slate caps, pierced stone parapet, gilded bell and iron cresting.
      m.dressed(()=>m.box(pewter,0,25.08,-4.11,w-.49,2.391,7.317,'d'),5)
      balustrade(m,0,24.083,w-.049,.237)
      for(const s of both){
        const x=s*w*.371
        m.box(limestone,x,24.647,-.211,3.612,1.694,1.196,'bd')
        m.archFill(limestone,x,25.409,.373,1.434,1.323,11)
        m.arch(trim,x,25.409,.471,1.419,1.312,.149,.298,11)
        m.rod(0xd4cbbd,[x,25.763,.414],[x,25.763,.568],.431,10,.428,true)
        m.dressed(()=>m.box(pewter,x,26.471,-2.434,3.193,2.683,3.901,'d'),5)
        m.box(iron,x,27.811,-2.423,3.372,.157,4.139,'d')
        if(m.near)for(const k of both){
          m.box(iron,x+k*1.604,28.259,-.532,.042,1.076,.069)
          m.ball(amber,x+k*1.604,28.793,-.532,.1,.131,.1,6,4)
        }
      }
      m.gable(limestone,0,25.218,.241,2.583,.767,.853)
      m.box(limestone,0,24.909,.082,2.23,1.727,.593)
      m.drum(0x926f33,0,24.925,.527,.358,.657,9,.213)
      if(m.near)bays(w*.575,22,x=>{
        m.wall(iron,x,26.632,-.527,.034,.943)
        m.arch(iron,x,26.636,-.508,.221,.366,.028,0,6)
      })
    })
    rear(m,side,[[6,8],[13,15],[2,3],[10,12]],5,3.673)
  },9)
}
function terrace(m){
  lot(m,centre,393169166,[0,2],27.411,0x988d80,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[5,'',0x4c4036],[5,'',iron]])
      ledge(m,w,4.487,.367,.179,trim)
      for(let r=0;r<5;r++){
        const y=6.728+r*3.811
        bays(w,3,(x,b,j)=>{
          sash(m,x,y,.159,1.838,2.246,{frame:0xe0dcd1,blindCol:0x764e41,blinds:.596})
          if(r===0||r===4){
            m.reflect(()=>m.archFill(glass,x,y+.986,.243,.913,.739,9))
            if(m.near)m.arch(stone,x,y+.991,.376,.922,.744,.103,.137,9)
          }
          if(j===1&&r>0&&r<4)bow(m,x,y-1.321,.188,2.969)
          if((j===2&&r===0)||(j===0&&r===2))cooler(m,x+.544,y-1.433,.27)
        },.377)
      }
      for(const x of [-.42,-.15,.15,.42])pilaster(m,x*w,8.144,19.216,.377,0xa59988,.372,3)
      cornice(m,w,19.827,trim,.683)
      ledge(m,w,8.216,.49,.314,trim)
      ledge(m,w,23.814,.631,.376,trim)
      ribbon(m,0x585c5f,0,25.456,.069,w-.713,2.421,6,iron)
      ledge(m,w,27.367,.917,.284,iron)
    })
    rear(m,side,[[3,4],[4,5]],6)
  },2)
}
function third(m){
  lot(m,centre,393169141,[0,2],33.254,0x928579,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[6,'',0x534741],[4,'3',iron]])
      for(let r=0;r<8;r++){
        const y=5.814+3.251*r
        ribbon(m,0x505258,0,y,.143,w-.694,1.81,5,iron,0)
        m.dressed(()=>m.box(m.shade(0x9a9089,.051),0,y+1.719,.274,w-.272,1.413,.645,'b'),9)
        ledge(m,w,y+2.395,.693,.072,steel)
        if(r===1||r===6)cooler(m,-2.373,y-.451,.194,.635)
      }
      for(const s of both)m.box(0x996b54,s*(w*.5-.129),18.415,.37,.299,29.961,.836,'b')
      ledge(m,w,4.592,.797,.247,0xa5998e)
      ribbon(m,0x45474b,0,31.778,.067,w-.614,2.012,4,iron)
      ledge(m,w,33.216,.619,.295,steel)
    })
    rear(m,side,[[3,4],[4,5],[5,6],[7,8]],8)
  })
}
export default function build(m){naumovic(m);terrace(m);third(m)}
