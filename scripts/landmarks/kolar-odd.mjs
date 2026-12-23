import {lot,bays,rear,ledge,roofRoom,pilaster,shops,sash,ink,ribbon,cooler,rail,bow,cornice,
  iron,stone,trim,glass,bone,steel,amber,both,pi} from './kolar-kit.mjs'

const centre=[73,-574]
function travel(m){
  lot(m,centre,96940977,[4,0],26.941,0xcba893,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [2.5,'3',0x554f47,bone],[6,'Big Blue',0x15497e,bone,'glass',{sign:{slant:.092}}],
        [3.4,'',0x72675d],[2,'',0x403d39]
      ])
      for(let r=0;r<6;r++){
        const y=6.109+r*3.449
        m.wall(0x4b4140,0,y,.095,w-.624,2.149)
        ribbon(m,m.shade(0x545b64,.116),0,y,.123,w-.923,1.758,6,0x574f47,0)
        ledge(m,w-.27,y+1.635,.451,1.476,m.shade(0xc29c87,.041))
        if(m.near)bays(w,5,(x,b)=>m.wall(0x8d7665,x+b*.5,y+1.64,.486,.033,1.452))
      }
      for(const s of both)m.box(0xaa8c7d,s*(w*.5-.157),15.325,.232,.354,22.489,.537,'b')
      bays(w,3,(x,b)=>m.box(0x605651,x,25.926,.218,b-.322,1.619,.562,'b'))
      ledge(m,w,26.927,.629,.414,trim)
      roofRoom(m,w,26.941,.771,5.518,0x947763)
    })
    rear(m,side,[[1,2],[2,3]],6)
  })
}
function intesa(m){
  const stonework=0x9b9388
  lot(m,centre,96940979,[9,0],28.568,stonework,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [2,'5',0x8e857a,bone],[3.3,'ЗЛАТИБОРСКА ФАНТАЗИЈА',0x1b654d,bone,'bakery',{sign:{font:'narrow'}}],
        [2,'',0x676058],[1.8,'D&P',iron,amber,'perfume'],[4.6,'BANCA INTESA',iron,bone,'bank',{sign:{font:'book'}}]
      ],0,4.373)
      ledge(m,w,4.403,.368,.302,0x83796d)
      const grey=0x857b6d
      bays(w,3,(x,b,j)=>{
        for(let r=0;r<6;r++){
          const y=6.303+r*3.673
          const mid=j===1
          sash(m,x,y,.085,mid?2.136:2.293,mid?2.625:2.046,{frame:0xdddad0,parts:3,blinds:.533})
          if(mid&&r>0&&r<5)bow(m,x,y-1.443,.141,b*.857)
          if(!mid&&(r===2||r===4))rail(m,x,y-1.146,.12,b-.117,0x554f49,.876,.618)
          if((r+j*2)%5===0)cooler(m,x+.761,y-1.329,.16,.673)
        }
        if(m.near){
          for(const s of both)pilaster(m,x+s*b*.356,4.783,23.761,.22,stonework,.221)
          for(let r=0;r<3;r++)m.wall(grey,x,9.231+r*3.673,.062,1.764,.449)
        }
      })
      cornice(m,w,24.463,0xb2a79c,.743,true)
      ledge(m,w,28.433,.724,.327,trim)
      if(m.near){
        for(const x of [-w*.5+.078,w*.5-.078])m.drum(grey,x,14.192,.499,.074,28.622,6)
        for(const [x,y,c,txt]of [[-3.461,4.262,0x1b654d,'ЗФ'],[.576,4.849,0xe7d9c1,'D&P']]){
          m.box(c,x,y,.874,.129,1.037,1.073)
          for(const s of both)m.at(x+s*.099,y,.874,s*pi*.5,()=>ink(m,txt,0,0,0,.875,.272,s===1&&x>0?iron:bone))
        }
      }
    })
    // The rear passage wing is largely hidden from Kolarčeva.
    rear(m,side,[[3,5],[5,6],[6,8]],6,3.42,5.987)
  },2)
}
function media(m){
  const turquoise=0x298b79,granite=0xb0a79d
  lot(m,centre,96941236,[17,0],27.57,granite,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [6.3,'',0x766e60],[11.9,'',0x635853,bone,'tech',{trim:0x837c6b}],[3.9,'',0x787366]
      ],0,4.207)
      bays(w,6,(x,b,j)=>{
        const edge=x-b*.5
        m.dressed(()=>m.box(granite,edge,2.032,.893,.406,4.378,1.903,'b'),9)
        for(let r=0;r<7;r++){
          const y=4.207+r*3.315
          m.wall(m.shade(turquoise,.042),x,y+.523,.097,b-.261,.98)
          sash(m,x,y+2.043,.071,b-.226,1.946,{parts:3,blinds:.45,frame:0xc9cbc4,sill:false})
          if(m.near){
            for(const s of both)m.wall(0xcfcfc7,x+s*b*.153,y+.538,.126,.071,1.045)
            if((r*11+j*7)%13<3)cooler(m,x+b*.279,y+.87,.244,.81)
            m.box(0x928d83,edge,y+1.666,.23,.27,3.321,.528,'btd')
          }
        }
      },.277)
      for(let i=0;i<=7;i++)ledge(m,w,4.203+i*3.315,.562,.252,i?granite:0xa1988b)
      m.box(0xd61079,1.293,3.967,1.924,11.823,1.218,.18,'b')
      ink(m,'Tehnomedia',1.266,4.043,2.045,10.638,.978,bone,{slant:.322,font:'serif',space:.021})
      m.box(0xd61079,5.419,3.859,2.382,.141,.658,1.126)
      for(const s of both)m.at(5.419+s*.082,3.859,2.382,s*pi*.5,()=>ink(m,'Tehnomedia',0,0,0,1.031,.148,bone,{slant:.223,font:'narrow'}))
      for(const s of both)m.box(granite,s*(w*.5-.183),13.724,.232,.354,27.612,.662,'b')
      roofRoom(m,w,27.57,.684)
    })
    rear(m,side,[[3,5],[9,12]],7,3.21)
  })
}
export default function build(m){travel(m);intesa(m);media(m)}
