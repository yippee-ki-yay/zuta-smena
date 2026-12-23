// Even side of Kralja Petra between the tower block at 42 and the
// corner of Zmaja od Noćaja. Preserve the courtyard at number 44.
import {section,range,both,mould,sash,ac,crown,retail,door,tint,glassPanel,
  balcony,light,cream,iron,tympanum,drain,ink,pi} from './vasina-kit.mjs'
const honey=0xd5c7aa,linen=0xe8dfcb,umber=0xa89276,stone=0xc6b696,brown=0x5b473c
function mercer(F){
  const {m,w,l,r,h,y}=F
  retail(F,[['GRAFFITI',7.663,'fashion',0x35302e,cream,{font:'narrow',italic:.096,doorAt:.65}],
    ['',3.317,'portal',0xa1947b,cream,{frame:brown,number:'44'}],
    ['TEXTILE HOUSE',8.053,'fashion',0xd12f33,cream,{frame:0x6c6259,short:'TH',project:true,font:'narrow',italic:-.066,space:.046,doorAt:-.489}],
    ['Distante',7.68,'fashion',0x201f20,light,{font:'serif',cap:.63,space:.12}]],4.061)
  m.dressed(()=>mould(m,0,6.214,.029,w,4.31,.084,stone),2)
  for(const t of [4.347,8.362,18.78])mould(m,0,t,.015,w,.279,.497,linen)
  const span=w/8
  for(let j=0;j<8;j++){
    const x=l+(j+.5)*span,out=j===0||j===7,pair=j===3||j===4
    const d=out?.429:pair?.319:.153
    if(out||pair){
      mould(m,x,13.118,.013,span+.008,17.187,d-.044,out?honey:0xe0d2bc)
      for(const s of both)mould(m,x+s*(span*.5-.092),13.217,d*.37,.246,17.226,d*.863,linen)
    }
    for(let f=0;f<5;f++){
      const t=6.369+3.439*f
      const open=(out&&f%2===1)||(pair&&f===1)
      sash(m,x,t-(open?.246:0),d+.073,1.728,open?2.812:2.243,{trim:linen,frame:(j+f*3)%4===0?brown:light,
        fan:true,n:3,reveal:true,arch:f===0?.531:0,brow:f===2,pediment:f===3&&out,blind:(j*7+f*11)%13===3?.465:0})
      if(open)balcony(m,x,t-1.716,d+.074,2.569,f===3?'metal':'stone',.966,linen)
      if(f===0||f===2){
        mould(m,x,t+1.409,d+.026,1.902,.366,.181,honey)
        if(m.near)for(const u of [-.587,0,.587])m.rod(umber,[x+u,t+1.446,d+.213],[x+u,t+1.446,d+.327],.118,6)
      }
      if(m.near&&(j*11+f)%9===1)ac(m,x+.651,t-1.464,d+.113)
    }
    if(m.near)range(4,x-1.207,x+1.207,u=>mould(m,u,h-.694,.185,.173,.236,.284,linen))
  }
  for(const d of both)drain(m,d*(w/2-.164),-.127,h,.574)
  crown(F,h,linen,.73)
  if(m.near){
    const u=l+9.336
    m.arch(iron,u,3.921,.593,.833,.552,.088,.118,14)
    m.wall(0x5d513c,u,3.767,.537,1.617,.344)
    ink(m,'1922',u,3.77,.559,1.074,.186,cream,{font:'serif',lit:false})
    for(let j=-1;j<=1;j++){
      const x=(w*.326)*j
      m.gable(stone,x,h+.241,-1.651,3.129,1.418,3.766,0x825e4b)
      m.box(honey,x,h+.163,-3.591,3.144,.364,3.941)
      m.reflect(()=>m.wall(0x414243,x,h+.598,-1.611,.779,.855))
    }
  }
}
function panels(F){
  const {m,l,w,r,h,y}=F
  // Two independent portals are set at the surveyed entrance offsets.
  m.dressed(()=>mould(m,0,1.681,-.075,w,5.571,.312,0x997f68),9)
  const doors=[l+5.885,l+10.938]
  for(const [i,u] of doors.entries()){
    const b=y(u)
    m.box(0x50423b,u,b+1.934,.362,2.472,3.977,.344,'b')
    door(m,u,b,.524,2.069,3.689,0x72533e)
    if(m.near){
      m.lit(()=>m.wall(0xffdc9b,u,b+3.377,.727,1.839,.108))
      mould(m,u,b+3.719,.287,2.694,.183,.684,stone)
      m.wall(0x163963,u+1.491,b+2.379,.292,.433,.259)
      ink(m,i?'46':'46a',u+1.491,b+2.385,.314,.345,.132,light,{lit:false})
    }
  }
  for(const u of [l+2.337,l+8.478,l+14.402,l+17.277,l+20.056]){
    glassPanel(m,u,y(u)+.235,3.438,.274,1.997,0x484639,brown,2.721,2)
    if(m.near)for(let j=0;j<8;j++)m.wall(0x433a36,u-.871+.248*j,1.754,.371,.037,3.019)
  }
  for(let f=0;f<5;f++){
    const t=5.828+3.184*f
    range(7,l+1.871,r-1.743,(u,i)=>{
      const lodge=i===1||i===5
      const d=lodge?.028:.669
      if(!lodge)mould(m,u,t-.17,.046,3.192,3.184,.637,tint(0xb6ae9d,1+(i%2)*.043))
      sash(m,u,t,d+.104,lodge?2.451:1.877,lodge?2.635:1.879,{trim:linen,frame:(i+f)%4===1?brown:light,fan:true,n:3,blind:(i*3+f*11)%9===1?.517:0})
      if(lodge)balcony(m,u,t-1.466,.161,3.149,f%3===0?'metal':'solid',1.178,honey)
      if(!lodge&&m.near&&(i*2+f)%5===0)ac(m,u-.408,t-1.284,.846)
    })
  }
  mould(m,0,4.149,.073,w,.278,1.177,stone)
  mould(m,0,20.127,.012,w,.252,1.162,honey)
  range(7,l+1.872,r-1.743,u=>glassPanel(m,u,20.491,21.471,.072,1.479,0x435364,light,0,2))
  crown(F,h,linen,.517)
}
export default function build(m){
  section(m,'tekstil',plot=>{
    const a=plot(-2017026,{ref:5,end:0,h:22.468,c:honey,finish:3})
    a.side(5,0,mercer)
    a.rear([1,2,3],6,3.369,2.194)
    const b=plot(149626620,{ref:4,end:0,h:22.16,c:0xbeb097,finish:2})
    b.side(4,0,panels)
    b.rear([1,2],6,3.448,2.608)
  })
}
