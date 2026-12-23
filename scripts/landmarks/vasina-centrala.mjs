// Kralja Petra 57–59, the green corner building with black canopies.
import {section,sash,balcony,mould,ink,range,retail,address,crown,both,ac,
  glassPanel,light,iron,pi,cream,door,drain} from './vasina-kit.mjs'
const sage=0xc6cbb5,base=0xb8b89f,rim=0xe6e7d6,wood=0x534239,black=0x222327
function wing(F,front){
  const {l,r,m,w,y,h}=F
  const a=front?r-1.681:l+1.738
  const b=front?l+1.818:r-1.361
  m.dressed(()=>mould(m,0,1.809,-.121,w,5.103,.218,base),3)
  for(const t of [3.982,4.421])mould(m,0,t,.041,w,.188,.272,sage)
  mould(m,a,8.997,.026,3.017,9.683,.521,sage)
  mould(m,a,4.109,.017,3.201,.282,.634,base)
  if(front){
    for(const [i,x] of [b-.174,a-.113].entries()){
      const g=y(x)
      if(i)glassPanel(m,x,g+.277,3.144,.197,2.057,0x423b36,black,2.93,2)
      else door(m,x,g+.038,.124,1.781,3.11-g,black)
      if(m.near){
        mould(m,x,3.191,.126,2.218,.494,.758,black)
        m.lit(()=>m.wall(0xffd088,x,2.937,.745,1.713,.035))
        ink(m,'BAR CENTRAL',x,3.184,.931,1.87,.174,cream,{font:'serif',space:.039,lit:true})
        for(const s of both){
          m.rod(black,[x+s*1.033,2.661,.143],[x+s*1.033,3.079,.819],.029,5)
          m.wall(light,x+s*.771,2.82,.432,.197,.019)
        }
        if(i){
          for(let f=0;f<3;f++){
            const t=g+.822+f*.508
            mould(m,x,t,.298,2.03,.073,.152,wood)
            m.lit(()=>m.wall(0xe6ad55,x,t-.044,.439,1.98,.041))
            range(9,x-.826,x+.826,(u,k)=>{
              const c=[0x2f594e,0xa76231,0x627875,0xa7844f][(k+3*f)%4]
              m.drum(c,u,t+.163,.362,.062,.243,6,.057)
              m.drum(c,u,t+.311,.362,.028,.098,6)
              m.wall(cream,u,t+.151,.438,.109,.081)
            })
          }
        }else address(m,x-1.214,2.414,.131,'59')
      }
    }
    if(m.near){
      const x=b+1.504
      mould(m,x,2.363,.095,.632,.739,.178,black)
      for(const s of both)m.rod(light,[x+s*.208,2.548,.299],[x,2.382,.301],.016,4)
      m.wall(light,x,2.544,.301,.432,.021)
      m.wall(light,x,2.315,.301,.021,.177)
      m.wall(light,x,2.226,.301,.17,.021)
      ac(m,r-.523,3.449,.119,.721)
    }
  }else{
    range(2,r-7.104,r-2.064,(x,i)=>{
      if(i)door(m,x,y(x),.192,1.594,3.026,0x453936)
      else glassPanel(m,x,.639,2.852,.17,1.417,0x435353,wood,2.252,2)
    })
    mould(m,l+3.024,1.29,.102,5.986,.048,.051,base)
    address(m,r-3.251,2.498,.172,'10')
  }
  for(let f=0;f<3;f++){
    const t=6.029+f*3.566
    sash(m,a,t,.568,1.425,2.318,{frame:f?wood:light,fan:true,trim:rim,reveal:true})
    sash(m,b,t,.111,1.412,2.842,{frame:wood,trim:rim,fan:true,reveal:true})
    if(front){
      balcony(m,b,t-1.471,.072,2.024,'metal',.835,sage)
      for(const d of both)if(m.near)m.rod(base,[b+d*.566,t-2.117,.102],[b+d*.566,t-1.544,.716],.136,5)
    }else range(3,l+5.086,r-4.218,(x,i)=>{
      sash(m,x,t,.082,1.427,2.166,{frame:light,trim:rim,fan:true,blind:i===f?.38:0})
      if(m.near&&i===f)ac(m,x-.22,t-1.624,.077)
    })
  }
  balcony(m,a,h-1.237,.494,3.003,'metal',.554,rim)
  if(m.near){
    for(const s of both)mould(m,a+s*1.426,9.233,.493,.182,9.482,.197,rim)
    m.wall(0xb0b6a6,a,14.771,.587,2.287,.062)
  }
  crown(F,h,rim,.404)
}
function leather(F){
  const {m,l,r,w,h}=F
  retail(F,[['derma',6.018,'leather',0xe3e1db,0x234583,{number:'57',frame:0x777572,signH:.858,project:true,lit:false,space:.019}],
    ['',2.89,'portal',0x9a897a,light,{frame:wood}]],3.984)
  if(m.near){
    const u=l+3.01
    mould(m,u,3.195,.411,5.806,.194,.044,0x243e6d)
    ink(m,'PREDUZEĆE ZA UNUTRAŠNJU I SPOLJNU TRGOVINU',u,3.191,.481,5.631,.107,cream,{font:'narrow',lit:false})
  }
  m.dressed(()=>mould(m,0,8.643,.016,w,9.158,.047,0xc6b29d),2)
  for(let i=0;i<3;i++){
    const x=l+w*(i+.5)/3,center=i===1
    if(center){
      mould(m,x,8.317,-.064,3.085,8.496,.81,0xccb79d)
      mould(m,x,4.348,-.063,3.258,.231,.925,0xb6a28f)
    }
    for(let f=0;f<3;f++){
      const t=5.643+f*3.094,d=center?.787:.115
      sash(m,x,t,d,1.417,2.081,{frame:light,fan:true,reveal:true,brow:f===1,trim:0xe4d6bf,arch:center&&f===2?.467:0})
      if(center&&f<2)mould(m,x,t+1.437,d,2.174,.422,.053,0xe5d7bd)
      if(m.near&&i===0&&f===0)ac(m,x+.774,t-1.193,.243,.742)
    }
  }
  drain(m,r-.083,-.277,h)
  crown(F,h,0xdedacb,.443)
}
export default function build(m){
  section(m,'centrala',plot=>{
    const a=plot(170181167,{ref:6,h:13.552,c:0xbfac98})
    a.side(6,7,leather)
    a.rear([0,2,4,8],4,2.985,1.893)
    const b=plot(170181169,{ref:1,end:3,h:15.414,c:sage,roof:0x756358})
    b.side(1,3,F=>wing(F,true))
    b.side(3,5,F=>wing(F,false))
    b.rear([5],4,2.787,1.923)
    b.side(1,3,({w,h})=>{
      m.gable(0xbd8266,0,h,-.891,w,1.672,9.66,0x82564a)
      m.box(0x9d8c80,-1.167,h+.809,-4.591,1.358,1.824,.588)
      m.box(0x6b6b64,-1.167,h+1.745,-4.591,1.48,.122,.658)
      m.drum(iron,.912,h+1.849,-2.33,.028,3.374,5)
    })
  })
}
