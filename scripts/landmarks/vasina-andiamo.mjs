// The middle of the downhill side, numbers 51, 53 and 55. The map
// still labels the pizzeria at 55. It has closed, keep the windows dark.
import {section,range,pi,sash,ink,door,ac,mould,balcony,crown,glassPanel,
  address,iron,cream,light,both,drain,tympanum} from './vasina-kit.mjs'
const black=0x181b20,brass=0x9d7953,stone=0xccc1aa,putty=0xd6c9af
function luff(F){
  const {m,w,l,r,h,y}=F
  const center=l+3.593,b=y(center),height=3.984-b
  mould(m,0,1.718,.041,w,5.294,.125,0x978776)
  door(m,r-1.076,y(r-1.076),.228,1.657,3.489,0x5a4537)
  address(m,r-.243,2.489,.395,'51')
  m.at(center,b,0,0,()=>{
    const w=6.728
    mould(m,0,1.724,.016,w,4.467,.215,black)
    m.reflect(()=>m.wall(0x816347,0,height*.476,.257,w-.417,height*.911))
    mould(m,0,height-.049,.061,w,.437,.855,black)
    for(const u of [-3.184,-1.659,-.11,2.158,3.184])mould(m,u,height*.479,.279,.073,height*.956,.161,black)
    if(!m.near)return
    ink(m,'LUFF',0,height+.416,.299,w-.428,.717,light,{lit:true,space:.267,font:'book',depth:.079})
    for(const d of both)for(let k=0;k<5;k++)m.wall(0x49505a,d*2.99,.334+.644*k,.461,.084,.094)
    for(const t of [1.681,2.559,3.26]){
      m.lit(()=>m.wall(0xffdfa2,-1.663,t,.293,2.899,.036))
      for(let i=0;i<4;i++){
        const u=-2.709+i*.687
        m.wall(0xe6d9b9,u,t-.269,.338,.564,.269)
        for(let j=0;j<3;j++)m.wall(0x674e38,u,t-.202-j*.061,.355,.359-.046*(j%2),.028)
      }
    }
    // Stainless cold case and stepped gelato pans.
    mould(m,-1.616,.461,.266,2.842,.744,.241,0xb7986b)
    mould(m,-1.616,.872,.271,2.906,.123,.257,light)
    range(7,-2.787,-.437,(u,j)=>{
      m.box(0x707775,u,.932,.398,.296,.107,.19)
      m.ball([0xe2bfa2,0xa4bb75,0x6c4737,0xdcac99,0xede3bc,0x93424c,0xc48546][j],
        u,.989,.408,.144,.084,.082,7,4)
    })
    for(const s of both)m.box(0x47555c,-1.633+s*1.414,1.079,.548,.036,.455,.044)
    m.box(0x5c7179,-1.633,1.321,.54,2.834,.048,.064)
    m.lit(()=>m.wall(cream,-1.633,.794,.538,2.806,.046))
    // Fan of slender blades suspended under the timber soffit.
    for(let j=0;j<7;j++){
      const t=j*.898
      m.lit(()=>m.rod(0xffe0a3,[1.104,2.792,.338],[1.104+.636*Math.cos(t),2.792+.427*Math.sin(t),.348],.028,4))
    }
    m.rod(brass,[1.104,2.792,.342],[1.104,height,.344],.025,5)
    for(let j=0;j<6;j++)m.wall(0x856548,1.014,height-.375-j*.074,.309,2.021,.044)
    for(const u of [.041,1.97])m.box(black,u,1.397,.438,.046,.694,.068)
    for(const s of both)m.wall(0x675448,2.655,.68+s*.24,.38,.687,.047)
    m.lit(()=>m.wall(0xffe2b0,0,height-.281,.792,w-.715,.044))
  })
  for(let f=0;f<3;f++){
    const t=5.952+f*3.376
    range(3,l+1.697,r-1.738,(x,j)=>{
      const center=j===1
      sash(m,x,t,.133,1.671,center?2.611:2.277,{frame:f===0?light:0x584736,trim:stone,n:3,fan:true,brow:f===2,reveal:true,blind:j+f*3===2?.574:0})
      if(center)balcony(m,x,t-1.368,.209,2.841,'stone',.976,stone)
      if(m.near&&j===2&&f===1)ac(m,x+.227,t-1.411,.258)
      if(f===2)mould(m,x,14.079,.039,1.953,.182,.213,stone)
    })
  }
  for(const u of [-w*.439,w*.439])mould(m,u,9.821,.022,.282,10.091,.189,stone)
  crown(F,h,stone,.41)
}
function small(F){
  const {m,w,h,y,l}=F
  m.dressed(()=>mould(m,0,2.013,.012,w,5.21,.103,0xb1a28b),2)
  door(m,-.246,y(-.246),.194,2.783,3.504,0x463632)
  address(m,1.58,2.47,.31,'53')
  if(m.near)for(const s of both){
    for(let j=0;j<5;j++)m.wall(j%2?0x6b5242:0x674c39,-.246+s*(.141+.259*j),1.482,.362,.247,2.608)
    m.box(0xa98259,-.246+s*.138,1.473,.398,.058,.384,.087)
    m.rod(0x2d2c2c,[-.246+s*1.195,3.521,.36],[-.246+s*1.195,2.816,.364],.043,5)
  }
  mould(m,0,4.161,.025,w,.236,.35,stone)
  for(const s of both)sash(m,s*1.059,6.077,.082,1.294,2.42,{frame:light,fan:true,reveal:true,trim:putty,brow:true})
  drain(m,l+.057,-.329,h)
  crown(F,h,putty,.342)
}
function turret(F){
  const {m,l,r,h,y,w}=F
  const board=0x796049
  m.dressed(()=>mould(m,0,1.811,.016,w,5.022,.154,0xb8a882),2)
  for(const [x,d]of [[l+1.894,2.868],[r-1.633,2.391]]){
    mould(m,x,1.849,.196,d,3.451,.166,board)
    m.wall(0x2a2829,x,1.876,.377,d-.188,3.245)
    if(m.near){
      for(let i=0;i<14;i++)m.wall(i%3?0x443b33:0x3b342c,x,.598+i*.18,.397,d-.241,.151)
      for(const s of both)mould(m,x+.664*s,1.861,.384,.061,3.217,.061,board)
      m.wall(0x29252a,x,2.94,.462,d-.06,.864)
    }
  }
  door(m,.232,y(.232),.272,1.919,3.467,0x5e4a37,0x282b2b)
  address(m,-1.017,2.385,.346,'55')
  mould(m,0,3.716,.171,w-.46,.361,.253,0x553f33)
  const center=r-2.228,wide=4.356
  for(const t of [4.09,8.086,14.388])mould(m,0,t,.051,w,.186,.386,putty)
  // Rounded, shallow oriel and the fluted silver cap visible uphill.
  m.at(center,4.201,0,0,()=>{
    m.box(putty,0,5.421,.35,wide,10.843,.729,'b')
    for(let j=0;j<5;j++){
      const a=(j-2)*.359
      m.at(2.651*Math.sin(a),0,2.651*Math.cos(a)-1.219,-a,()=>{
        mould(m,0,5.308,-.791,1.013,10.621,.794,putty)
        for(let f=0;f<3;f++){
          sash(m,0,1.814+3.467*f,.065,.754,2.241,{frame:light,n:1,fan:true,trim:0xe2d5bc})
          if(f<2&&m.near)mould(m,0,3.576,.049,.681,.565,.082,stone)
        }
        for(const t of [.224,10.478])mould(m,0,t,.043,1.062,.287,.22,light)
      })
    }
    m.drum(0xe1d1b4,0,10.776,-.521,2.141,.358,18,2.242)
    m.drum(0xbbb8ad,0,11.798,-.521,2.197,1.796,18,1.801)
    m.drum(0x7c7977,0,12.978,-.521,1.806,.635,18,.863)
    if(m.near){
      m.drum(iron,0,13.473,-.521,.069,.533,7,.01)
      for(let j=0;j<21;j++){
        const a=j*2*pi/21,c=Math.cos(a),s=Math.sin(a)
        m.rod(0x848487,[2.217*c,10.998,2.217*s-.521],[1.814*c,12.7,1.814*s-.521],.04,4)
      }
    }
  })
  for(let f=0;f<3;f++){
    const t=6.041+f*3.439
    for(const x of [l+1.138,l+3.173]){
      sash(m,x,t,.063,1.187,2.124,{frame:light,trim:putty,fan:true,reveal:true,brow:true})
      if(f===2)tympanum(m,x,t+1.469,.121,1.907,.443)
    }
  }
  crown(F,h,putty,.446)
}
export default function build(m){
  section(m,'andiamo',plot=>{
    const a=plot(170181168,{ref:7,h:14.979,c:0xbeb099,finish:2})
    a.side(7,8,luff)
    a.rear([2,4,8,23,24],4,3.15,2.381)
    const b=plot(170181170,{ref:1,h:8.302,c:0xc8b898})
    b.side(1,2,small)
    const t=plot(170181171,{ref:2,h:15.147,c:0xe2cd9e})
    t.side(2,3,turret)
    t.rear([4,6,8,9],4,3.4,2.482)
  })
}
