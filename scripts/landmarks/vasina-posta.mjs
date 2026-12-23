// The low hipped unit at 9, the terracotta-tiled tower with framed office
// bays on the Zmaj Jovina corner, and the light stone at 15.
import {section,crown,sash,balcony,ink,glassPanel,door,retail,mould,drain,range,both,light,iron,blue,brass,cream,ac,pi,tint,tympanum} from './vasina-kit.mjs'
const orange=0xd5ac71,stone=0xd5cab7,concrete=0xa7a39c,grid=0xafa69c,black=0x282a2b
function chemist(m,plot){
  const p=plot(119738805,{ref:4,c:0xc8b9a2,h:8.352,finish:2,roof:0xa55338})
  p.side(4,6,F=>{
    const {w,l,r}=F
    retail(F,[
      ['STEFANOVIĆ',5.743,'optics',0x292724,0xe3bf85,{font:'serif',relief:true,space:.02}],
      ['Lilly',7.345,'beauty',0x3e427c,cream,{number:'9',italic:.12,cap:.688,project:true,side:1}],
      ['HLEB & KIFLE',7.027,'bakery',0x392e27,0xf1d5ac,{font:'book',awning:0x54372c}]
    ],3.802)
    crown(F,8.34,light,.414)
    mould(m,0,3.938,0,w,.271,.33,stone)
    range(6,l+1.81,r-1.801,(x,k)=>{
      sash(m,x,5.884,.054,1.483,2.014,{n:2,fan:true,reveal:true,trim:light,brow:true,glass:0x554f42})
      mould(m,x-1.55,5.922,.042,.256,3.88,.161,stone)
    })
    if(m.near){
      for(const d of both)drain(m,d*(w*.5-.197),0,8.367)
      range(43,l+.173,r-.176,x=>m.box(light,x,7.817,.217,.155,.123,.17,'b'))
    }
    m.face(0x96472f,[l,8.331,.299],[r,8.331,.299],[r-3.714,11.622,-6.75],[l+3.169,11.622,-6.75])
    m.face(0x884631,[r-3.714,11.622,-6.75],[r,8.331,.299],[r,8.331,-14.8],[r-3.714,11.622,-6.81])
    m.face(0x7a402c,[r,8.33,-14.83],[l,8.33,-14.83],[l+3.17,11.622,-6.8],[r-3.714,11.622,-6.8])
    if(m.near)range(52,l+.103,r-.157,(x,i)=>{
      m.rod(i%3?0xb46143:0x9a4a36,[x,8.37,.28],[x*.659,11.66,-6.75],.039,4)
    })
  })
  p.side(6,0,F=>{
    retail(F,[['Hleb & Kifle',7,'bakery',0x392e27,cream,{font:'serif'}],['',6,'portal',0x948b7c]],3.813)
    crown(F)
    range(5,F.l+1.482,F.r-1.519,x=>sash(m,x,5.857,.015,1.421,2.043,{fan:true,reveal:true,brow:true}))
    tympanum(m,0,7.54,.32,11.61,1.102,0xe3d7c5)
  })
  p.rear([0,3],2,3.55,2.18)
}
function zmaj(m,plot){
  const p=plot(393491067,{h:25.972,c:0xbcb2a1,ref:3,finish:9,roof:0x817f7b})
  function offices(F,cols,cross){
    const {l,r,w,h}=F
    crown(F,h,concrete,.181)
    if(cross){
      retail(F,[['',3,'shop',0x69655a],['ПОШТА',9.79,'bank',0xffc525,0x222c4e,{project:true,short:'П',number:'17',cap:.604}],['Мој киоск',4,'market',0xbe232a,cream,{font:'narrow'}]],4.245)
    }else retail(F,[['',4.42,'shop',0x4e5553],['ПОШТА СРБИЈЕ',10.449,'bank',0x263d57,0xffd337,{space:.081}],['',5.32,'portal',0x716c62]],4.294)
    m.dressed(()=>mould(m,0,4.552,.022,w+.17,.447,.474,0x414445),9)
    const inc=(w-.418)/cols
    for(let f=0;f<7;f++){
      const y=6.158+f*2.963
      for(let k=0;k<cols;k++){
        const x=l+.209+inc*(k+.5)
        const c=(k===0&&cross)||(k===cols-1&&!cross)?orange:0xb19b80
        mould(m,x,y-1.3,.041,inc-.024,.875,.159,tint(c,.94+.054*((f+k)%3)))
        sash(m,x,y+.175,.159,inc-.283,1.993,{n:cross?3:4,fan:true,sill:false,frame:0xd1d1cc,blind:(f*11+k)%7===0?.53:0})
        if(m.near){
          mould(m,x-inc/2,y,.022,.169,2.953,.288,grid)
          if(k===0||k===cols-1)mould(m,x+Math.sign(x)*(inc*.5-.474),y,.053,.733,2.947,.228,c)
          if((k+f*2)%8===6)ac(m,x+.628,y-1.229,.225)
        }
      }
      mould(m,0,y+1.359,0,w+.086,.136,.253,concrete)
    }
    for(const d of both)mould(m,d*(w/2-.059),14.975,.048,.266,21.585,.236,grid)
  }
  p.side(2,3,F=>offices(F,5,true))
  p.side(3,4,F=>offices(F,5,false))
  p.rear([0,4],8,2.765,3.179)
  m.box(0x79736b,-113.52,p.top+.952,-876.72,6.41,1.904,5.208)
}
export default function build(m){
  section(m,'posta',plot=>{
    chemist(m,plot);zmaj(m,plot)
    const maxi=plot(393491068,{h:21.52,ref:3,c:0xc5b9a8,roof:0x826559})
    maxi.side(3,4,F=>{
      crown(F,21.511,light,.29)
      retail(F,[['Maxi Go',9.858,'market',0x9a2626,cream,{italic:.16,project:true,short:'GO',doorAt:.85,number:'15',cap:.654}],['',2.678,'portal',0xa19887,light,{number:'15'}]],3.902)
      for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
        const x=j*3.932,y=5.936+i*3.323
        sash(m,x,y,.016,j===0?2.511:1.845,2.162,{n:j===0?3:2,fan:true,trim:0xdfd3be,blind:(i+j*5+9)%5===1?.38:0})
        if(j===0)balcony(m,x,y-1.177,.08,3.684,'metal',.837)
        if(j===1&&i===2&&m.near)ac(m,3.74,y-1.48,.117)
      }
      mould(m,0,4.04,.028,F.w,.306,.258,0xe3d7c3)
      for(const d of both)drain(m,d*(F.w/2-.13),.015,F.h)
    })
    maxi.rear([0,1,4],6)
  })
}
