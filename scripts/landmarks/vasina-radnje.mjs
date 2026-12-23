// The continuous even side of Uzun Mirkova, up to Cara Uroša.
import {section,range,sash,ink,both,retail,ac,mould,crown,balcony,tympanum,door,tint,drain,light,iron,cream,stone,pi} from './vasina-kit.mjs'
const limestone=0xe0d3bb,zinc=0x74685b,base=0xb4aca1,warm=0xd1b995
function six(F,side=false){
  const {m,l,r,w,h}=F
  const start=side?l+1.366:l+1.869,end=side?r-1.212:r-1.721
  if(side)retail(F,[['Art of Blossom',5,'beauty',0x5d5740,cream,{font:'serif',awning:0x7e8166}],['Maxi Go',8,'market',0x9e292e]],4.478)
  else retail(F,[['',3.678,'portal',0x938674,cream,{number:'6'}],['MAXI GO',13.49,'market',0xc02c2a,cream,{project:true,short:'GO',italic:.124,doorAt:.38}]],4.478)
  for(const y of [4.678,8.186])mould(m,0,y,.037,w,.317,.403,base)
  for(let i=0;i<7;i++)m.wall(zinc,0,4.987+i*.437,.023,w,.035)
  range(side?4:6,start,end,(x,j)=>{
    for(let f=0;f<5;f++){
      const t=6.534+f*3.513
      sash(m,x,t,.053,1.566,2.221,{fan:true,n:2,brow:f===4,reveal:f>0,blind:(j*13+f)%11===1?.351:0,trim:limestone,frame:light})
      if(m.near&&j%2===1&&f===2)ac(m,x-.157,t-1.464,.226)
    }
    if(m.near){
      mould(m,x-1.211,14.75,0,.167,12.914,.286,limestone)
      range(3,x-.445,x+.445,u=>m.box(limestone,u,21.612,.224,.232,.254,.333,'b'))
    }
  })
  if(!side){
    for(const t of [9.19,12.742,16.252])balcony(m,-2.342,t,.193,2.315,'stone',.853,limestone)
    mould(m,-5.597,12.75,0,4.654,.226,.402,limestone)
    drain(m,l+.182,-.356,h)
  }
  crown(F,h,limestone,.485)
}
function corner({m,w,h}){
  retail({m,w,y:()=>0},[['Maxi Go',1,'market',0xaf3026,cream]],4.478)
  const u=1.131
  for(let k=0;k<5;k++){
    const y=6.509+k*3.501
    sash(m,0,y,.045,1.596,2.271,{fan:true,n:2,frame:light,trim:limestone,reveal:true})
    if(k>0){
      const radius=u+.921,z=-.374
      m.drum(0xd3c5ab,0,y-1.339,z,radius,.185,22)
      m.drum(limestone,0,y-.504,z,radius,.122,22)
      m.drum(limestone,0,y-1.237,z,radius,.094,22)
      if(m.near)range(19,-1.095,1.095,t=>{
        const x=(radius-.073)*Math.sin(t),v=z+(radius-.073)*Math.cos(t)
        m.drum(limestone,x,y-.863,v,.066,.716,6,.049)
        m.drum(limestone,x,y-.987,v,.086,.252,6,.067)
      })
    }
  }
  m.drum(limestone,0,h-.281,-.374,2.056,.591,20)
  m.drum(0x994d3c,0,h+.742,-.391,1.796,1.474,24)
  m.drum(0x4f4b49,0,h+1.729,-.391,1.964,.601,24,1.671)
}
function eight(F){
  const {m,l,r,h,w}=F
  retail(F,[['DISTANTE',8.869,'fashion',0x30302f,cream,{number:'8',space:.153,doorAt:-.76,font:'book'}],['',2.88,'portal',0x786d55]],4.186)
  mould(m,0,4.322,0,w,.282,.378,zinc)
  for(let i=0;i<4;i++){
    const y=6.331+3.412*i
    range(4,l+1.488,r-1.474,(x,j)=>{
      const out=i>0&&j===1?.887:0
      if(out)m.dressed(()=>mould(m,x,y+.106,0,3.464,3.481,.884,0xc6b59d),2)
      sash(m,x,y,.061+out,1.561,2.089,{n:3,frame:0xf4ebe0,fan:true,trim:stone,reveal:true,blind:(i+3*j)%7===3?.784:0})
      if(!i&&j===2||i===2&&j===3)ac(m,x+.309,y-1.397,.064)
    })
    if(!i)range(25,l+.228,r-.231,x=>m.box(0x978778,x,7.965,.434,.186,.426,.989,'bt'))
    else balcony(m,2.927,y-1.138,.064,2.876,'metal',.815,0xb8a58e)
  }
  mould(m,0,8.146,.029,w,.261,1.164,0x85796d)
  crown(F,h,stone,.554)
  drain(m,r-.16,0,h)
}
function ten(F){
  const {m,w,l,r,h}=F
  retail(F,[["Run'n More",7.345,'shoes',0x25272b,0xfcf8ea,{font:'narrow',italic:.147,doorAt:.69,cap:.787,number:'10'}],["Mom's pants",4.346,'fashion',0x31312b,cream,{font:'book'}]],4.286)
  m.dressed(()=>mould(m,0,6.116,.016,w,3.536,.087,0x978c7e),2)
  for(const i of [4.354,7.837,8.142])mould(m,0,i,.03,w,.192,.393,base)
  for(let i=0;i<4;i++){
    const y=6.114+3.616*i
    range(4,l+1.488,r-1.474,(x,j)=>{
      const z=i===0?.197:.052
      sash(m,x,y,z,1.796,2.231,{n:3,fan:true,frame:0xddd5c6,trim:stone,reveal:true,brow:i===3,blind:i===2-j%2?.349:0})
      if((j===3||j===0)&&i>0)balcony(m,x,y-1.199,.117,2.676,i===2?'metal':'solid',.939,base)
      if(!i&&j===2||i===2&&j===1)ac(m,x+.409,y-1.376,.055)
    })
  }
  if(m.near)range(22,l+.238,r-.224,x=>m.box(base,x,h-.649,.297,.279,.374,.565,'bt'))
  crown(F,h,stone,.703)
}
function twelve(F,side=false){
  const {m,w,l,r,h}=F
  if(side)retail(F,[['Taiyaki',6.731,'cafe',0x482e29,cream,{font:'book',project:true,short:'T'}],['Mario',5.414,'fashion',0x595343,cream,{font:'serif',awning:0x486c51}]],3.987)
  else retail(F,[['ANDRI',4.378,'fashion',0x493a34,cream,{font:'book',number:'12'}],['LaLam',4.03,'beauty',0x70615a],['CIEL',5.307,'fashion',0x403c39,light,{font:'book'}]],3.987)
  const n=side?4:5
  const pitch=w/n
  range(n,l+pitch*.5,r-pitch*.5,(x,j)=>{
    const column=side?j===0||j===2:j===0||j===3
    const z=column?.584:.041
    if(column){
      m.dressed(()=>mould(m,x,(h+4.098)*.5,.022,pitch-.098,h-4.083,.516,0xcab599),2)
      mould(m,x,4.245,.053,pitch+.084,.22,.712,limestone)
    }
    for(let i=0;i<4;i++){
      const y=5.955+i*3.317
      sash(m,x,y,z,1.289,2.069,{n:2,reveal:true,fan:true,frame:0x796759,trim:stone,blind:(i*3+j*5)%8===2?.494:0})
      if(!column&&j===1&&i>0)balcony(m,x,y-1.142,z,1.932,'solid',.81,warm)
      if(column&&m.near){
        const v=y-1.529
        mould(m,x,v,z,1.293,.713,.082,0xb09879)
        for(const d of both){
          m.rod(stone,[x-.551,v+.276*d,z+.11],[x+.551,v-.276*d,z+.11],.039,4)
          m.box(stone,x+d*.546,v,z+.122,.079,.57,.084)
        }
        m.rod(limestone,[x,v,z+.136],[x,v,z+.201],.166,9)
      }
    }
  })
  crown(F,h,limestone,.735)
}
export default function build(m){
  section(m,'radnje',plot=>{
    const s=plot(38575547,{h:22.432,ref:0,end:2,c:0xc3b7a4,finish:2})
    s.side(0,2,F=>six(F,false));s.side(2,3,corner);s.side(3,5,F=>six(F,true))
    s.rear([5,6,7],6,2.949,2.083)
    const d=plot(148792290,{h:18.432,ref:0,c:0xb3a692,finish:2})
    d.side(0,1,eight);d.rear([2,3,4],5,2.993,2.029)
    const t=plot(148792292,{h:19.002,ref:0,c:0xb5ac9f,finish:2})
    t.side(0,1,ten);t.rear([2,3,4],5,2.929,1.986)
    const a=plot(148792293,{h:17.944,ref:0,end:2,c:0xcaba99,finish:2,roof:0xa65943})
    a.side(0,2,F=>twelve(F))
    a.side(11,0,F=>retail(F,[['',3,'portal',0x796957]],3.987))
    a.side(10,11,F=>twelve(F,true))
    a.rear([2,8,9],5,2.522,2.077)
  })
}
