
import {
  parcel,bays,frameRow,rear,ledge,shops,sash,ribbon,ink,cooler,roofRoom,rail,solid,both,
  trim,steel,bone,iron,stone,glass,pi,cornice,notices
} from './press-kit.mjs'
import {nusic} from './nusic-plots.mjs'
const centre=[302,-531]
function post(m){
  const concrete=0x83776b, brown=0x9d7164
  parcel(m,centre,nusic[393068142],[4,0],28.628,brown,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [9,'Пошта',0xe9e3d8,0x224469,'bank',{depth:.631,sign:{slant:.189,lit:false}}],
        [3,'16',0x4c4239,bone,'glass'],[8,'',0x685443,bone,'books'],[6,'',0x5b4637,bone,'glass']
      ],0,4.033)
      // Ochre colonnade below the weathered office floor.
      for(let j=0;j<=6;j++){
        const x=(w-.871)*(j/6-.5)
        m.box(0xbe9577,x,1.837,1.71,.387,5.013,.526,'td')
        if(m.near){
          m.box(0x685e55,x,.617,1.696,.403,1.493,.561,'td')
          m.box(0x514c46,x,3.997,1.226,.417,.126,1.335,'b')
          m.lit(()=>m.box(0xffd8a8,x,3.827,1.241,.306,.112,.189,'t'))
        }
      }
      if(m.near){
        m.at(-w*.373,3.532,1.871,pi*.5,()=>{
          m.box(0xe8e6d3,0,0,0,1.329,.656,.207)
          for(const a of [0,pi])m.at(0,0,0,a,()=>ink(m,'Пошта',0,0,.153,1.219,.321,0x234662,{lit:false,slant:.166}))
        })
        notices(m,-w*.438,1.701,.941,.802,1.109,0x2a415b,'11103')
      }
      m.dressed(()=>m.box(concrete,0,6.799,.969,w-.137,5.438,2.166,'b'),2)
      bays(w,7,(x,b,j)=>{
        sash(m,x,6.896,2.104,b*.645,2.313,{frame:0xb3aa9b,parts:3,blinds:.16})
        cooler(m,x+.217,5.427,2.139,.815)
        if(m.near){
          m.box(0x9d8d79,x-b*.486,6.81,2.062,.173,5.189,.146,'btd')
          if(j<6){
            const a=[x+.518,5.242,2.317],p=[x+.517,4.79,2.239],q=[x+b*.331,4.522,2.179],d=[x+b*.679,4.698,2.171]
            for(const [u,v] of [[a,p],[p,q],[q,d]])m.rod(iron,u,v,.023,4)
          }
        }
      })
      ledge(m,w,9.445,2.241,.198,0x826f5d)
      for(let j=0;j<5;j++){
        const y=11.362+3.139*j
        bays(w,8,(x,b,k)=>{
          sash(m,x,y,.126,1.768,2.138,{frame:0xb8a89a,parts:2,blinds:.629})
          if((j*4+k)%5===2)cooler(m,x+.716,y-.979,.296,.766)
          if(m.near){
            m.box(0x965f54,x-b*.472,y,.168,.216,3.17,.437,'btd')
            for(let q=0;q<7;q++)m.wall(0x905e54,x,y-1.342+.437*q,.038,b-.066,.022)
          }
        })
      }
      ledge(m,w,25.629,.51,.231,0xa69280)
      frameRow(m,w,27.037,8,{height:1.557,width:.564,frame:trim})
      ledge(m,w,28.684,.395,.187,0x796554)
      roofRoom(m,w,28.641,.83,6.236)
    })
    rear(m,side,[[1,2],[2,3],[3,4]],7,3.296,6.79)
  })
}
function pharmacy(m){
  const ash=0x978e80
  parcel(m,centre,nusic[393068143],[4,0],21.169,ash,(front,side)=>{
    front((w,g)=>{
      shops(m,w-.137,g,[
        [4,'Ultra m',0x353335,bone,'jewelry',{depth:.524}],
        [5,'Апотека Кршенковић',0x166648,bone,'perfume',{depth:.561,cross:true,sign:{font:'narrow'}}],
        [2,'20',iron,bone,'glass',{depth:.433}],[5,'VESNA',0x6d4438,bone,'shoes',{depth:.554}],
        [3,'hodajte zdravo',0x345346,bone,'shoes',{depth:.517,sign:{font:'narrow'}}]
      ],0,4.228)
      for(let i=0;i<5;i++){
        const y=6.273+i*3.119
        frameRow(m,w,y,5,{width:.652,height:1.89,frame:0x9e8d76,parts:2,ac:.203})
        if(i<4){
          solid(m,-w*.397,y-1.421,3.236,0x8b7e6a,.779)
          if(i%2===0)rail(m,-w*.397,y-.937,.097,3.023,iron,.625,.694)
        }
        if(i===0)ledge(m,w,4.474,.392,.337,0x766b5f)
        if(i===3)ledge(m,w,16.918,.355,.213,0x786b5b)
      }
      cornice(m,w,21.149,trim,.532)
      roofRoom(m,w,21.163,.645)
    })
    side(3,4,(w,g)=>{
      shops(m,w-.631,g,[[6,'Mara',0x493a32,bone,'perfume',{depth:.429,sign:{font:'serif'}}],[4,'',iron,bone,'glass',{depth:.381}]])
      for(let i=0;i<5;i++){
        const y=6.18+i*3.146
        frameRow(m,w,y,3,{width:.611,height:2.031,frame:trim,ac:.242})
        if(i>0&&i<4)solid(m,w*.34,y-1.352,2.817,0x918475,.864)
      }
      ledge(m,w,20.981,.633,.264,trim)
    })
    rear(m,side,[[1,2],[2,3]],5,3.146)
  })
}
export default function build(m){post(m);pharmacy(m)}
