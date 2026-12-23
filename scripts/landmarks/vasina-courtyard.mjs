// The hotel is two interlocked volumes. The glazed prow slopes back at the
// roof and a perforated dark secondary skin folds out over the bookshop.
import {section,retail,sash,balcony,drain,glassPanel,hotelLamp,door,ink,light,iron,night,zinc,cream,range,tint,both,mould,crown} from './vasina-kit.mjs'

const gold=0xc4a050,brass=0xb69561,walnut=0x745235,carbon=0x282b31,steel=0x393f44
function hotel(m,plot){
  const core=plot(90624665,{ref:0,end:3,h:28.7,finish:7,c:gold,roof:0x746e62})
  core.side(0,3,F=>{
    const {w,l,r,y}=F
    const length=w-5.11,x=l+length/2
    // The upper hotel wing is visible at either end of the folded screen.
    retail(F,[
      ['ДЕЛФИ',11.5,'book',0x862122,cream,{relief:true,number:'2-4',doorAt:1,font:'serif'}],
      ['КЊИЖАРА',5.9,'book',0x862122,cream,{doorAt:-1,font:'book'}],
      ['',13.1,'hotel',carbon,0xfff3cf],
      ['CREDO',6.5,'cafe',0x333131,cream,{font:'book'}]
    ],4.077)
    m.dressed(()=>mould(m,x,14.05,.003,length,19.69,.293,steel),9)
    // Glass panels and the exposed double-height dining level behind the veil.
    for(let j=0;j<5;j++)range(12,l+length/24,l+23*length/24,(u,i)=>{
      m.reflect(()=>m.wall(m.shade(j===4?0x45474a:0x282e36,.178),u,6.24+3.632*j,.32,length/12-.088,j===4?3.5:2.83))
      if(m.near){
        m.wall(carbon,u,4.699+3.632*j,.352,length/12,.37)
        m.wall(carbon,u+length/24,6.24+3.632*j,.39,.084,3.64)
        if(j===4)m.wall(iron,u,21.822,.395,length/12,.079)
        if(j===0&&i%2===1)m.lit(()=>m.wall(0xe3b375,u,4.654,.407,length/13,.036))
      }
    })
    const u=t=>l+t*length
    const poly=[[[0,4.14,.52],[.45,4.14,.55],[.274,11.6,1.011],[0,15.43,1.318]],
      [[0,15.43,1.318],[.274,11.6,1.011],[.628,22.42,1.616],[0,22.42,.91]],
      [[.274,11.6,1.011],[.45,4.14,.55],[.747,4.14,.51],[.86,13.01,1.808]],
      [[.274,11.6,1.011],[.86,13.01,1.808],[1,17.1,.966],[.628,22.42,1.616]],
      [[.747,4.14,.51],[1,4.14,.53],[1,17.1,.966],[.86,13.01,1.808]]]
    // Leave alternate vertical slots open, so reflected rooms and light
    // behind the screen read from the moving taxi as well as from the square.
    const zAt=(t,h)=>.51+.93*Math.sin(t*Math.PI*.943)*Math.min(1,(h-4.1)/9.12)
    if(m.near){
      const steps=135
      for(let i=0;i<steps;i++){
        const t=(i+.5)/steps
        const bot=4.252+.53*Math.sin(t*Math.PI)
        const top=17+2.34*t+2.27*Math.sin(t*Math.PI)
        const end=zAt(t,top)
        const center=u(t),halfw=length/steps*.349
        m.face(carbon,[center-halfw,bot,.475],[center+halfw,bot,.475],[center+halfw,top,end],[center-halfw,top,end])
      }
      for(let j=0;j<21;j++)m.wall(steel,x,4.719+j*.812,.449,length,.038)
    }
    const pos=([t,h,k])=>[u(t),h,k+.035]
    for(const verts of poly)for(let i=0;i<verts.length;i++){
      m.rod(0x191b1e,pos(verts[i]),pos(verts[(i+1)%verts.length]),.107,5)
    }
    for(const h of [4.06,22.52])mould(m,x,h,.038,length+.244,.183,h>20?1.313:.634,carbon)
    // The visible upper apron sits in front of the hotel plan's face.
    m.reflect(()=>m.wall(0x424a55,x,24.818,.025,length,4.276))
    for(let i=0;i<12;i++){
      const a=u(i/12),b=u((i+1)/12)
      m.face(i%3===1?0x536272:0x373b41,[a,22.617,1.344],[b,22.617,1.344],[b,27.07,.083],[a,27.07,.083])
      if(m.near)m.rod(carbon,[a,22.584,1.39],[a,27.08,.118],.066,5)
    }
    mould(m,x,27.064,0,length+.31,.189,.215,carbon)
    const signX=r-4.412
    mould(m,signX,27.21,0,7.985,2.38,.23,gold)
    ink(m,'COURTYARD',signX,27.498,.321,7.812,.815,cream,{font:'serif',space:.006,depth:.071,far:true})
    ink(m,'Marriott',signX,26.64,.312,4,.498,0xc32c2a,{font:'serif',depth:.044})
    if(!m.near)return
    for(const dx of [l+.19,r-.14])hotelLamp(m,dx,y(dx)+2.043,.311)
    range(8,l+1.2,r-1.2,x=>m.lit(()=>m.wall(0xffdeb0,x,3.911,.733,.284,.062)))
    mould(m,r-10.77,3.871,.28,11.78,.445,1.871,carbon)
    mould(m,r-10.77,3.637,.285,11.79,.084,1.879,brass)
    ink(m,'COURTYARD',r-10.77,3.855,2.201,5,.325,cream,{font:'serif',space:.117})
    for(const s of both){
      const p=r-10.77+s*2.975
      m.wall(0x393032,p,1.717,.343,3.56,2.832)
      range(11,p-1.646,p+1.646,u=>mould(m,u,1.737,.359,.099,2.874,.093,walnut))
      const a=p-s*1.13
      m.lit(()=>m.wall(0xffbd6d,a,1.745,.471,.08,2.701))
      m.wall(0x6e5947,p,.39,.475,3.66,.497)
      m.lit(()=>m.wall(0xe7b576,p,.663,.489,3.53,.039))
    }
    door(m,r-10.77,-.093,.428,2.103,3.25,carbon,0x323235,true,brass)
    for(const p of [r-15.7,r-6.072])m.drum(steel,p,(3.91+y(p))*.5,2.018,.103,3.91-y(p),9)
  })
  core.side(3,4,F=>{
    const {m,w,y}=F
    glassPanel(m,0,y()-.057,4.11,.046,w-.061,night,iron,2.77,4)
    for(let k=0;k<7;k++)for(const s of both){
      const x=s*w*.204
      m.reflect(()=>m.wall(0x2b3339,x,5.779+k*3.249,.047,1.28,1.652))
      if(m.near)m.wall(iron,x,5.787+k*3.249,.071,.044,1.673)
    }
  })
  core.side(4,5,F=>{
    glassPanel(m,0,F.y(),4.1,.045,F.w,night,iron,2.934,3)
    for(let j=0;j<7;j++)sash(m,0,5.781+j*3.249,0,1.297,1.64,{frame:iron,sill:false})
  })
  core.side(5,6,F=>{
    const {m,y,w}=F
    door(m,0,y(),.065,2.84,3.04,iron)
    for(const s of both)glassPanel(m,s*2.921,y(2.9*s),3.11,.071,w*.303)
    for(let j=0;j<7;j++)for(const s of both)sash(m,s*1.98,5.77+j*3.248,.004,1.3,1.72,{frame:iron,sill:false})
    ink(m,'CREDO',0,3.721,.144,4.5,.503,light,{space:.207,depth:.093})
  })
  core.rear([7,8],7,3.3,4.866)
  m.box(zinc,17,core.top+.86,-790,16,1.762,5.28)
}
export default function build(m){
  section(m,'courtyard',plot=>{
    hotel(m,plot)
    const da=plot(392951420,{h:15.91,c:0xcdb897,roof:0x6b5446})
    da.side(0,1,F=>{
      crown(F)
      retail(F,[['VOJN',3.96,'fashion',iron,light,{font:'book'}],['Tell Me',5.21,'cafe',0x473939,cream,{font:'serif',number:'10'}]])
      for(let i=0;i<3;i++)for(const s of [-1,0,1]){
        const x=s*2.836,y=5.854+i*3.449
        sash(m,x,y,0,1.493,1.968,{fan:true,brow:i===0,pediment:i===0&&s===0,reveal:true})
        if(!s&&i===0)balcony(m,x,4.88,.124,2.399)
      }
      drain(m,F.r-.218,0,F.h)
    })
    da.rear([2],4)
    const corner=plot(392951419,{h:18.119,c:0xddcfb6,ref:1})
    for(let i of [0,1,5,6,7,8])corner.side(i,i+1,F=>{
      const n=i===1?2:i===5?4:1
      crown(F,F.h,F.c,.153)
      if(F.w>2.55)retail(F,[['',1,i===5?'portal':'shop',0x696253,light,i===5?{number:'2'}:{}]])
      else mould(m,0,1.508,0,F.w,4.283,.132,0x998774)
      for(let j=0;j<4;j++)range(n,F.w*(1/n-1)*.5,F.w*(1-1/n)*.5,x=>{
        if(i===6||i===8||i===0)return
        const y=5.665+j*3.353
        sash(m,x,y,0,Math.min(F.w*.736,1.577),1.857,{fan:true,reveal:i===1,blind:(j+i)%3===1?.36:0})
        if(i===7&&j<3)balcony(m,x,y-.956,.08,1.882,'curve',.67)
      })
    })
    corner.rear([4],5,3.622)
  })
}
