import {lot,bays,rear,ledge,roofRoom,pilaster,shops,sash,ink,ribbon,cooler,rail,cornice,crown,
  iron,stone,trim,glass,bone,steel,bronze,both,pi} from './kolar-kit.mjs'
const centre=[-9,-502],plaster=0xc7bcae,granite=0x8c8072

function cupola(m){
  m.at(-6.427,0,-521.566,0,()=>{
    m.drum(granite,0,21.845,0,2.653,4.246,12)
    m.radial(10,2.62,23.269,()=>{
      m.reflect(()=>m.archFill(glass,0,.287,.051,.389,.454,7,1.221))
      if(m.near){
        m.arch(stone,0,.287,.145,.387,.454,.094,.125,7,1.23)
        pilaster(m,-.724,-.993,1.026,.145,stone,.157)
      }
    })
    m.drum(0x796650,0,24.231,0,2.806,.294,14)
    m.lathe(0x825444,0,24.282,0,[[2.789,0],[2.526,.351],[2.311,1.045],[1.915,1.622],[1.294,1.998],[.738,2.097],[.54,2.254],[.391,2.282],[0,2.573]],20)
    if(m.near)m.drum(iron,0,27.057,0,.048,.532,6)
  })
}
function evropa(m){
  lot(m,centre,38539629,[2,3],20.785,plaster,(front,side)=>{
    const level=(w,n,pediment)=>{
      ledge(m,w+.075,4.063,.373,.243,0x726457)
      m.dressed(()=>m.wall(granite,0,6.019,.038,w,3.673),2)
      ledge(m,w+.075,7.964,.467,.332,trim)
      bays(w,n,(x,b,i)=>{
        for(let r=0;r<4;r++){
          const y=6.162+r*3.946
          const width=Math.min(2.133,b*.639)
          sash(m,x,y,.124,width,2.033,{frame:0xe1dfdc,blinds:.352,blindCol:0x6c5544})
          if(r===0){
            m.reflect(()=>m.archFill(glass,x,y+.864,.191,width*.496,.351,8))
            if(m.near)m.arch(trim,x,y+.854,.285,width*.521,.38,.11,.114,8)
          }
          if(m.near&&r>0)m.box(0xafa394,x,y+1.289,.125,width+.122,.106,.309,'b')
        }
        if(pediment&&i===1){
          for(const s of both){
            pilaster(m,x+s*(b*.47),8.075,15.768,.521,stone,.47,4)
            m.box(trim,x+s*b*.491,7.721,.407,.831,.615,.886)
            m.ball(stone,x+s*b*.491,7.588,.867,.266,.311,.182,7,4)
          }
          crown(m,x,16.068,.471,b+1.44,.822,trim,true)
          m.arch(trim,x,16.122,.707,.269,.271,.115,.178,10,0,0,2*pi)
        }
      },Math.min(.338,w*.086))
      ledge(m,w+.163,15.981,.533,.28,trim)
      cornice(m,w+.123,20.747,0xbeb2a2,.552,pediment)
      if(pediment){
        m.gable(plaster,0,20.794,.171,w,2.754,4.4,granite)
        m.rod(trim,[-w*.505,20.785,.267],[0,23.543,.267],.158,6)
        m.rod(trim,[w*.505,20.785,.267],[0,23.543,.267],.158,6)
        m.arch(granite,0,23.381,.396,.433,.388,.177,.224,12,0,0,2*pi)
      }
    }
    front((w,g)=>{
      shops(m,w,g,[[6.1,'Cover me',0x35333b,bone,'tech'],[4.1,'2',0x594c44]])
      level(w,3,true)
    })
    side(3,5,(w,g)=>{shops(m,w,g,[[1,'',0x645b4e]]);level(w,1,false)})
    side(5,7,(w,g)=>{shops(m,w,g,[[1,'',0x63513a]]);level(w,1,false)})
    side(7,8,(w,g)=>{
      shops(m,w,g,[[1,'',0x544633]])
      level(w,1,false)
      ink(m,'HOTEL',0,8.933,.866,2.993,.391,stone)
      ink(m,'EVROPA',0,8.34,.869,3.274,.531,bone,{font:'serif'})
    })
    side(8,9,(w,g)=>{shops(m,w,g,[[1,'',0x524231]]);level(w,1,false)})
    side(9,10,(w,g)=>{
      shops(m,w,g,[[6,'EVROPA',0x645847,bone,'glass',{sign:{font:'serif'}}],[7,'Бутик 13',0x2e2928,bone,'fashion']])
      level(w,3,true)
    })
    side(11,12,(w,g)=>{
      shops(m,w,g,[[1,'ZOE',iron,bone,'perfume']])
      level(w,3,false)
    })
    side(12,14,(w,g)=>{
      shops(m,w,g,[[1,'Diva',0x534039,bone,'perfume']])
      level(w,3,false)
    })
    cupola(m)
    rear(m,side,[[0,1]],4)
  })
}
function lumiere(m){
  lot(m,centre,295686325,[3,4],34.518,0xd7cfc2,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[6.291,'LAGUNA',0x833b36,bone,'books'],[2.561,'Lumière',iron,0xdaa953],[5,'Tiffany',0x473631,bone,'fashion',{sign:{font:'serif'}}]])
      const width=w*.697,x=-w*.103
      for(let r=0;r<9;r++){
        const y=5.968+3.024*r
        m.wall(0x979892,x,y,.063,width,2.121)
        bays(width,4,(u,b,j)=>{
          sash(m,u+x,y,.103,b-.124,1.866,{parts:2,frame:0x959991,blinds:.408,sill:false})
          if(j===1&&(r===3||r===7)||j===3&&r===1)cooler(m,x+u+.526,y-1.032,.165)
        },.031)
        sash(m,w*.362,y,.064,1.524,1.611,{frame:0x71685b,blinds:.592,sill:false})
        ledge(m,width,y+1.414,.186,.071,trim,x)
      }
      for(const k of [-.462,.241,.477])m.box(0xbbb4a8,w*k,17.447,.107,.279,27.012,.381,'b')
      ribbon(m,0x474e56,0,32.557,.104,w-.576,2.238,6,iron)
      ledge(m,w,34.398,.612,.227,trim)
      ink(m,'LUMIÈRE',w*.309,31.081,.436,w*.307,.676,0xab8762,{font:'serif'})
      roofRoom(m,w,34.518,.712)
    })
    rear(m,side,[[0,1],[1,2]],9,3.046)
  })
}
function sixth(m){
  lot(m,centre,295686324,[4,5],27.96,0xe7dfd2,front=>{
    front((w,g)=>{
      shops(m,w,g,[[4,'6',0x544840],[6,'dm',0x203c66,bone,'perfume',{sign:{slant:.153}}]])
      for(let r=0;r<7;r++){
        const y=6.029+r*3.375
        for(const s of both)sash(m,s*w*.325,y,.047,1.248,1.676,{frame:0x554c44,blinds:.562,sill:false})
        m.wall(0x766150,0,y,.067,2.55,2.287)
        sash(m,0,y,.089,1.913,2.093,{frame:0xbcb5ab,blinds:.376,sill:false})
        rail(m,0,y-1.152,.032,2.718,iron,.841,.688)
        m.box(0xe3dacc,0,y-.789,.72,2.789,.693,.159,'b')
      }
      ledge(m,w,27.871,.415,.236,trim)
      roofRoom(m,w,27.96,.661)
    })
  })
}
export default function build(m){evropa(m);lumiere(m);sixth(m)}
