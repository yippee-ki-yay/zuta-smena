
import {
  parcel,cutback,pressFootings,edge,bays,rear,ledge,shops,sash,ribbon,ink,cooler,roofRoom,
  notices,iron,stone,trim,glass,bone,steel,both,pi,portal,interior
} from './press-kit.mjs'
const centre=[385,-572]

function municipal(m){
  const white=0xd9d4c7,frame=0x363838,dark=0x565048
  const arcade=[[397.49,-576.75],[383.12,-580.24],[373.77,-582.53],[370.34,-581.96],[366.13,-579.66],
    [365.03,-578.83],[354.57,-572.215],[347.44,-567.87]]
  cutback(m,centre,41235076,[9,11],23.452,white,6.109,()=>[[...pressFootings[41235076][0].slice(0,9),...arcade]],(front,side)=>{
    const windows=(w,n,curve=false)=>{
      for(let i=0;i<5;i++){
        const y=7.465+3.444*i
        bays(w,n,(x,b,j)=>{
          sash(m,x,y,.114,b*.798,i===4?1.812:2.042,{frame,parts:1,blinds:.065,sill:false})
          if(i!==4&&m.near){
            m.box(0xbcb7a9,x,y-1.127,.149,b*.813,.126,.241,'b')
            if((i*n+j)%3===1||m.random()<.156)cooler(m,x+.091,y-1.466,.232,.779)
          }
        },.069)
        if(curve&&i<4){
          ledge(m,w,8.831+3.444*i,.281,.096,0xc1bcae)
          ledge(m,w,9.034+3.444*i,.34,.14,white)
        }
      }
      for(let j=0;j<=n;j++){
        const x=w*(j/n-.5)
        m.box(white,x,12.579,.215,curve?.209:.281,13.983,curve?.479:.573,'btd')
      }
      ledge(m,w,5.865,.56,.746,white)
      ledge(m,w,19.583,.427,.192,white)
      ledge(m,w,23.415,.316,.129,steel)
      if(m.near)for(let i=0;i<5;i++)m.wall(0xbcb7a9,0,9.143+i*3.456,.089,w,.03)
    }
    front(w=>windows(w,11))
    side(11,12,w=>windows(w,2,true))
    side(12,13,w=>windows(w,2,true))
    side(13,15,w=>windows(w,6,true))
    side(15,16,w=>windows(w,5,true))
    side(16,0,w=>windows(w,1,true))
    // Glazing is set back behind the ground-floor colonnade.
    const arc=(i,j,n,entry=false)=>edge(m,arcade[i],arcade[j],w=>{
      bays(w,n,(x,b,k)=>{
        m.at(x,0,0,0,()=>{
          if(entry&&k===1){
            portal(m,b,4.247,.537,dark)
            ink(m,'ОПШТИНА СТАРИ ГРАД',0,4.76,.612,b*.964,.297,0xe1cda4,{font:'narrow'})
            if(m.near)for(const s of both){
              m.rod(steel,[s*b*.477,3.79,.507],[s*b*.477,6.237,2.346],.036,5)
              for(let q=0;q<3;q++)m.box(s>0?[0xa4342b,0x233b68,bone][q]:0x336492,s*b*.477-.632,5.98-.337*q,2.169,1.333,.333,.047)
            }
          }else{
            if(m.near)interior(m,b-.104,4.226,.387,k,'bank')
            else ribbon(m,glass,0,2.161,.375,b-.067,4.248,2)
            ribbon(m,0x525955,0,4.902,.429,b-.022,1.265,2,frame,.024)
            if(m.near)notices(m,.418,1.692,.553,.784,1.116,0x425c72)
          }
          m.box(frame,-b*.496,2.642,.298,.084,5.833,.587,'btd')
          m.box(0x8d8576,0,-.203,.593,b,.622,1.257,'bd')
        })
      },0)
      for(let k=0;k<n;k++){
        const u=w*(k/n-.5)
        m.drum(0x928e86,u,2.619,2.24,.366,6.149,m.near?10:5)
        if(m.near){
          m.drum(0x736c62,u,.232,2.24,.392,.67,9)
          m.drum(0xada597,u,5.369,2.24,.394,.405,9)
        }
      }
    })
    arc(0,2,5)
    arc(2,4,2)
    arc(4,6,3,true)
    arc(6,7,2)
    side(9,11,w=>{
      roofRoom(m,w,23.453,.823,5.498,0xdbd6cc)
      if(m.near)for(let j=0;j<10;j++)m.box(0xc4b9a8,-w*.5+(j+.5)*w/10,23.767,-.387,.033,.638,.043)
    })
    rear(m,side,[[0,1],[1,2],[3,4],[4,5],[5,6],[6,7],[7,8]],5,3.444,7.465)
  })
}
function marera(m){
  const ivory=0xe5dfd5,aluminium=0x474743
  parcel(m,centre,393190779,[3,5],23.368,ivory,(front,side)=>{
    const curtain=(w,n,corner=false)=>{
      for(let r=0;r<5;r++){
        const y=6.505+r*3.675
        bays(w,n,(x,b,j)=>{
          if(r===0&&corner&&j===n-2)return
          ribbon(m,0x768491,x,y,.184,b-.348,2.604,1,aluminium,.994)
          if(m.near){
            m.box(aluminium,x,y-1.309,.34,b-.373,.084,.462,'b')
            m.box(aluminium,x,y+1.311,.359,b-.382,.077,.457,'b')
            if((j*3+r)%7===0)m.wall(0x717271,x,y+.784,.265,b-.58,.815)
          }
        },.037)
        if(r!==0||!corner)ledge(m,w,y-1.838,.687,.986,ivory)
        if(m.near)m.wall(0xadaaa5,0,y+1.741,.702,w,.024)
      }
      for(let k=0;k<=n;k++){
        const x=w*(k/n-.5),low=k%2===0?-.776:4.434
        m.box(ivory,x,(23.247+low)*.5,.299,.603,23.247-low,.79,'bt')
        if(m.near)for(let j=0;j<5;j++)m.wall(0xc8bcb2,x,8.094+j*3.677,.708,.596,.029)
      }
      ledge(m,w,23.196,.724,.514,ivory)
      ledge(m,w,23.484,.734,.086,steel)
    }
    front((w,g)=>{
      shops(m,w-.721,g,[
        [11,'dm',0xf0eadd,0x254073,'beauty',{depth:.467,sign:{slant:.117,lit:false}}],
        [15,'API Bank',0x344147,bone,'bank',{depth:.483}],
        [7,'',0x332c24,bone,'glass',{depth:.541}]
      ],.017,4.552)
      curtain(w,9,true)
      const x=w*.326
      m.box(ivory,x,4.172,.391,1.55,8.347,.747,'b')
      ink(m,'M',x,4.998,.836,1.017,.862,iron,{font:'book',lit:false})
      ink(m,'44',x,3.949,.836,1.051,.836,iron,{font:'book',lit:false})
      if(m.near)for(const col of [0xa52b2d,0xf49c3e]){
        const ux=-w*.34,up=col===0xa52b2d?0:-.075
        m.rod(col,[ux-1.276,3.521+up,.644],[ux,3.447+up,.657],.048,4)
        m.rod(col,[ux,3.447+up,.657],[ux+1.276,3.511+up,.673],.046,4)
      }
      roofRoom(m,w,23.403,.684,5.497,ivory)
    })
    side(2,3,(w,g)=>{
      shops(m,w-.661,g,[[16,'dm',0xf0eadd,0x254073,'beauty',{depth:.501,sign:{slant:.167,lit:false}}]],0,4.548)
      curtain(w,4)
    })
    rear(m,side,[[0,1],[1,2]],5,3.675,6.505)
  })
}
export default function build(m){municipal(m);marera(m)}
