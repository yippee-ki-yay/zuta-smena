import {lot,bays,rear,ledge,roofRoom,shops,sash,ribbon,rail,cooler,iron,trim,glass,bone,steel,both,ink} from './kolar-kit.mjs'
const centre=[140,-613]

// A continuous, silver-framed curtain wall above an exposed concrete arcade.
// The west and east lots differ by several degrees at the junction.
function offices(m,id,p,q,entries){
  lot(m,centre,id,[p,q],26.081,0xbdbab4,(front,side)=>{
    front((w,g)=>{
      const n=Math.round(w/1.768)
      shops(m,w,g,entries,0,3.944)
      ledge(m,w,4.062,1.242,.399,0xb2aeaa)
      ribbon(m,0x73858e,0,5.877,.127,w-.177,2.538,Math.ceil(n*.64),0x9b9e9d,0)
      bays(w,Math.round(w/5.21),(x,b)=>{
        m.box(0x9c9991,x-b*.5,3.213,1.227,.416,8.014,.527,'btd')
        if(m.near)m.lit(()=>m.box(0xffedce,x,3.824,.962,.407,.062,.332))
      },.169)
      for(let r=0;r<5;r++){
        const y=8.931+r*3.072
        ribbon(m,m.shade(0x768491,.081),0,y,.273,w-.039,1.986,n,0x8c9799,0)
        m.wall(0x9eb4bf,0,y-1.515,.311,w,1.044)
        ledge(m,w,y-.993,.454,.069,steel)
      }
      bays(w,n,(x,b)=>{
        m.box(0xb2bcbf,x-b*.5,15.394,.398,.061,16.412,.077,'btd')
        m.box(0x515356,x,23.994,.123,b*.895,2.641,.371,'b')
      },0)
      ledge(m,w,25.46,1.086,1.206,0xdedbd3)
      if(id!==393169126)roofRoom(m,w,26.081,.836,5.081,0xb6b1aa)
    })
    rear(m,side,id===393169127?[[0,1],[2,3],[3,4]]:[[0,1],[1,2]],6,3.371)
  })
}
function corner(m){
  const taupe=0xb8ac9b
  lot(m,centre,393169128,[5,6],23.209,taupe,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[6,'BOLEDO',0xe7e5de,0x203d3b,'shoes',{trim:steel,sign:{lit:false}}],[4,'16',iron],[7,'LEKOFARMA',0x474449,bone,'perfume',{cross:true}]])
      for(let r=0;r<5;r++){
        const y=6.192+r*3.367
        bays(w,4,(x,b,i)=>{
          sash(m,x,y,.043,b*.593,i===1?2.699:1.971,{frame:0x6b5a49,blinds:.454})
          if(i===1){
            rail(m,x,y-1.389,.084,b+.245,iron,.929,1.129)
            m.box(taupe,x,y-1.072,1.129,b+.213,.639,.238,'b')
          }
          if((i+3*r)%9===3)cooler(m,x+.238,y-1.274,.171)
        })
      }
      ledge(m,w,21.39,.47,.244,trim)
      ledge(m,w,23.171,.39,.211,taupe)
      roofRoom(m,w,23.209,.717,4.371,taupe)
    })
    side(4,5,(w,g)=>{
      shops(m,w,g,[[1,'BOLEDO',0xe7e5de,0x203d3b,'shoes',{trim:steel,sign:{lit:false}}]])
      for(let r=0;r<5;r++)sash(m,0,6.417+3.377*r,.048,1.775,2.049,{frame:0x826858})
      ledge(m,w,21.39,.481,.229,trim)
    })
    side(3,4,(w,g)=>{
      shops(m,w,g,[[1,'BOLEDO',0xe7e5de,0x203d3b,'shoes',{trim:steel,sign:{lit:false}}]])
      for(const s of both)ink(m,'obuća',s*w*.321,3.665,.891,w*.196,.282,0xa05b5f,{font:'book',slant:.219,lit:false})
      for(let r=0;r<5;r++){
        for(const s of both)sash(m,s*w*.244,6.124+3.369*r,.062,2.012,2.117,{frame:0x76624f})
        rail(m,0,4.889+r*3.369,.183,w-.284,iron,.861,.866)
      }
    })
    rear(m,side,[[2,3]],5)
  },2)
}
export default function build(m){
  offices(m,393169125,6,7,[[7,'',0x484748],[4,'6',iron],[5,'',0x505555]])
  offices(m,393169126,2,3,[[3,'',iron],[4,'12',iron]])
  offices(m,393169127,6,7,[[4,'Knedla Bar',iron,bone,'bakery'],[12,'Super Dr.Max',0x364d27,bone,'perfume',{cross:true}]])
  corner(m)
}
