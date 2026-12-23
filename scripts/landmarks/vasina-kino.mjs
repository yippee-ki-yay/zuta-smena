// Former city hall, Singidunum's reflective curtain wall, and the
// sculpted corner tower with shoe shop display windows at Uzun Mirkova 5.
import {section,sash,mould,retail,door,glassPanel,range,crown,ink,brass,iron,both,light,zinc,cream,address,pi,tympanum,tint,balcony,ac} from './vasina-kit.mjs'
const sandstone=0xc8ae91,base=0xb8a187,oak=0x795744,trim=0xddcbae,silver=0x889497
function bill(m,x,y,z,n){
  const c=[0x75442e,0x355967,0x953f35,0x3b4446,0x714861,0x385668][n]
  m.box(0x2e2a26,x,y,z,1.443,2.462,.184,'b')
  m.wall(cream,x,y,z+.117,1.342,2.364)
  m.wall(c,x,y+.23,z+.14,1.207,1.407)
  const flip=n%2?1:-1
  m.rod(0xd6a77c,[x-.143*flip,y+.363,z+.153],[x-.143*flip,y+.363,z+.175],.359,9)
  m.tri(0x292829,[x-.493,y-.45,z+.18],[x+.515,y-.45,z+.18],[x+.239*flip,y+.639,z+.18])
  ink(m,'КИНОТЕКА',x,y-.698,z+.156,1.151,.213,0x3f2b23,{font:'narrow',lit:false})
  if(m.near){
    for(const d of both)range(8,x-.523,x+.514,u=>m.wall(0x46302a,u,y+d*1.067,z+.149,.08,.063))
    for(const s of [0,1])m.wall(c,x,y-.881-s*.064,z+.153,1.056-s*.337,.027)
  }
}
function cinema(F){
  const {m,l,r,w,h,b,y}=F
  const pitch=(w-.566)/7
  m.dressed(()=>mould(m,0,(b+5.732)*.5,-.092,w,5.732-b,.166,base),2)
  for(let j=-3;j<=3;j++){
    const x=j*pitch,edge=Math.abs(j)===3,bot=y(x)
    m.archFill(0x9c886e,x,3.517,.137,.97,.88,11,4.431)
    m.arch(0xe2c8a8,x,3.517,.216,.969,.891,.115,.106,12,4.324)
    if(m.near){
      m.arch(base,x,3.519,.267,1.098,1.019,.101,.118,13,4.244)
      for(let i=1;i<7;i++){
        const t=pi*i/7
        m.rod(sandstone,[x,3.488,.237],[x+.744*Math.cos(t),3.473+.629*Math.sin(t),.224],.074,4)
      }
    }
    if(!j)door(m,x,bot+.09,.232,1.699,3.294-bot,oak,0x322421)
    else bill(m,x,2.081,.283,j<0?j+3:j+2)
    for(const d of both)mould(m,x+pitch*d*.484,2.159,.034,.227,5.817,.279,sandstone)
    if(!edge){
      m.archFill(0xb89e81,x,13.072,.024,1.158,1.292,14,7.078)
      m.arch(sandstone,x,13.072,.198,1.137,1.266,.175,.174,14,7.197)
      sash(m,x,12.313,.164,1.151,2.244,{fan:true,frame:oak,trim:trim})
      m.rod(trim,[x,10.247,.104],[x,10.247,.212],.39,14)
      m.rod(base,[x,10.247,.216],[x,10.247,.244],.307,14)
      if(m.near)for(const d of both)m.rod(0x96795d,[x-.237,10.226+d*.136,.251],[x+.243,10.263-d*.199,.263],.054,5)
    }
    sash(m,x,7.617,.164,1.163,2.39,{fan:true,frame:oak,trim:trim,reveal:true})
    mould(m,x,5.373,.111,.595,.565,.514,0xbfa488)
    m.rod(sandstone,[x,5.416,.635],[x,5.416,.747],.166,10)
  }
  mould(m,0,5.724,.043,w+.286,.198,.818,base)
  for(let i=-1;i<=1;i++){
    m.rod(silver,[i*3.755,6.217,.335],[i*3.755,9.568,1.695],.03,5)
    const colours=i===0?[0xba2c38,0x2e4874,0xfff8dc]:[0x8c3333,0x72282e,0x9e4238]
    for(let k=0;k<3;k++){
      const pt=(a,b)=>[i*3.755+a*1.527,9.526-b*.335-.247*a,1.683-.145*b+.196*a]
      m.face(colours[k],pt(0,k),pt(1,k),pt(1,k+1),pt(0,k+1))
      m.face(colours[k],pt(0,k+1),pt(1,k+1),pt(1,k),pt(0,k))
    }
  }
  address(m,1.454,2.371,.323,'1')
  ink(m,'ЈУГОСЛОВЕНСКА КИНОТЕКА',0,4.858,.286,7.611,.235,0x4b372c,{space:.128,font:'book',lit:false})
  for(const d of both){
    const x=d*(w*.5-1.444)
    m.box(0x813330,x,10.864,.319,.704,6.008,.049,'b')
    if(m.near)Array.from('КИНОТЕКА').forEach((ch,k)=>ink(m,ch,x,13.261-k*.68,.374,.415,.411,0xffdeb6,{font:'book'}))
  }
  crown(F,h,sandstone,.425)
  m.gable(sandstone,0,h+1.09,.143,w*.546,1.111,5.343,0x755343)
  m.box(sandstone,0,h+.482,-2.546,w*.676,1.229,5.321)
  m.box(0x806253,0,h+.577,.235,1.715,1.193,.159)
  m.rod(sandstone,[0,h+.587,.325],[0,h+.587,.416],.551,9)
  for(const d of both)m.rod(trim,[.577*d,h+.944,.426],[-.577*d,h+.23,.426],.085,5)
}
function glasshouse(F,end){
  const {m,w,l,r,h,y}=F
  const n=Math.floor(w/1.437),inc=w/n
  for(let f=0;f<7;f++){
    for(let i=0;i<n;i++){
      const x=l+inc*(i+.5)
      m.reflect(()=>m.wall(m.shade(f===2||f===5?0x617480:0x637b87,.093),x,5.618+3.166*f,.074,inc-.037,3.117))
      if(m.near)m.wall(silver,x-inc/2,5.61+3.166*f,.104,.057,3.184)
    }
    m.wall(silver,0,4.037+f*3.166,.107,w,.056)
  }
  glassPanel(m,0,-.818,4.036,.071,w,0x48545a,zinc,3.389,n)
  if(end){
    door(m,-1.258,y(-1.258)+.055,.157,3.254,3.286,iron)
    m.box(iron,0,3.896,.638,w-.946,.338,1.315)
    ink(m,'СИНГИДУНУМ',0,3.898,1.331,6.918,.206,cream,{font:'book',space:.224})
    m.box(0x4a5156,0,h-1.041,.385,w+.022,1.995,.669)
  }
  // Circular glazed stair tower rising above the adjoining cornice.
  if(end){
    const x=l+1.747
    m.reflect(()=>m.drum(0x68808c,x,24.762,-2.066,2.304,9.477,24))
    for(const dy of [20.31,22.6,24.89,27.123,29.456])m.drum(silver,x,dy,-2.066,2.35,.101,24)
    for(let i=0;i<16;i++){
      const t=i*pi/8
      m.box(0xb0baba,x+2.322*Math.sin(t),24.762,-2.066+2.322*Math.cos(t),.069,9.333,.054)
    }
    m.drum(0x343539,x,29.534,-2.066,2.471,.358,24)
    m.ball(0x6a6d71,x,29.631,-2.066,2.33,2.05,2.33,18,9)
  }
}
function sculpted(m,x,y,z,w){
  sash(m,x,y,z,w,2.472,{n:2,fan:true,frame:0x58483c,trim:trim,brow:true,reveal:true})
  if(m.near){
    for(const d of both){
      const u=x+d*(w*.5+.204)
      m.box(trim,u,y+1.002,z+.273,.303,.579,.281,'b')
      m.rod(base,[u,y+1.317,z+.382],[u,y+1.317,z+.534],.179,10)
      m.rod(trim,[u,y+1.317,z+.535],[u,y+1.317,z+.573],.102,10)
    }
    mould(m,x,y-1.664,z,w+.577,.281,.21,trim)
    range(3,x-.39,x+.39,t=>m.box(trim,t,y-1.911,z+.137,.121,.318,.195,'b'))
  }
}
const tau=2*pi
function rotunda(F){
  const {m,l,r,w,h,y}=F
  // The last bay turns ninety degrees into Kralja Petra.
  const R=3.633
  m.at(0,0,-1.858,0,()=>{
    m.drum(base,0,13.636,0,R,16.217,26)
    m.drum(sandstone,0,22.011,0,R+.141,.237,28)
    m.drum(0x89705c,0,22.258,0,R+.291,.187,28)
    m.drum(trim,0,23.277,0,R-.079,1.861,28)
    m.ball(0x5e686b,0,23.949,0,3.692,2.433,3.692,24,8)
    if(m.near)for(let k=0;k<13;k++){
      const a=pi*(k/12-.5)
      const p=u=>[3.708*Math.sin(a)*Math.cos(u),23.989+2.453*Math.sin(u),3.708*Math.cos(a)*Math.cos(u)]
      for(let i=0;i<6;i++)m.rod(0x7d807c,p(i*pi/12),p((i+1)*pi/12),.034,4)
    }
    for(const f of [0,1,2,3]){
      const t=6.018+3.991*f
      m.drum(trim,0,t-.065,0,R+.327,.237,29)
      if(f%2===1){
        m.drum(0xae9986,0,t+.103,0,R+.649,.148,29)
        m.drum(trim,0,t+.939,0,R+.652,.117,29)
        m.drum(base,0,t+.585,0,R+.511,.614,29)
        if(m.near)range(34,-1.344,1.344,a=>m.drum(trim,(R+.577)*Math.sin(a),t+.556,(R+.577)*Math.cos(a),.092,.721,5,.061))
      }
      for(const a of [-.692,0,.692])m.at(R*Math.sin(a),t,R*Math.cos(a),-a,()=>{
        sash(m,0,1.878,.019,1.512,2.599,{fan:true,arch:f===3?.32:0,reveal:true,brow:f!==3,frame:0x6c6055,trim})
      })
    }
    range(5,-1.064,1.064,a=>m.at(R*Math.sin(a),0,R*Math.cos(a),-a,()=>{
      sash(m,0,23.177,.023,.929,1.36,{frame:oak,arch:.397,sill:false})
    }))
  })
  retail(F,[['ecco',1,'shoes',0x242828,light,{cap:.716,number:'5',font:'book'}]],4.813)
  mould(m,0,5.034,-.021,w+.131,.222,.61,trim)
}
function loja(F,side=false){
  const {m,l,r,w,h}=F
  const n=side?5:6
  if(side){
    retail(F,[['FLY LONDON',5.616,'shoes',0x363832,cream,{cap:.444}],['GRUBIN',7.001,'shoes',0xede3d5,0x373b3b,{project:true,short:'G',lit:false}]],4.791)
  }else{
    retail(F,[['housewife',7.698,'cafe',0x30332e,0xffe8bd,{font:'serif',awning:0x4b463a,project:true,short:'h'}],['',3.107,'portal',0x93836f,cream,{number:'5'}],['ecco',5.929,'shoes',0x302f32,light,{font:'book',cap:.687}]],4.797)
    for(const d of both){
      const x=.847+d*1.691
      mould(m,x,2.161,.039,.318,5.344,.341,base)
      if(m.near)range(7,.215,4.315,v=>m.wall(0x645849,x,v,.398,.354,.027))
    }
    m.arch(trim,.847,3.692,.451,1.564,1.044,.182,.277,16)
    address(m,2.728,2.813,.388,'5')
  }
  mould(m,0,5.183,0,w,.421,.383,base)
  mould(m,0,5.494,.052,w+.053,.181,.624,trim)
  if(m.near)range(4*n,l+.344,r-.34,u=>m.box(trim,u,4.903,.288,.188,.298,.239,'b'))
  range(n,l+1.493,r-1.52,(x,j)=>{
    for(let f=0;f<4;f++){
      const t=7.358+3.999*f
      if(f===1||f===2){
        sculpted(m,x,t,.028,1.357)
        if(!(j%2))balcony(m,x,t-1.207,.156,2.182,'curve',.69,trim)
      }else sash(m,x,t,.079,1.418,2.397,{n:2,frame:oak,trim,brow:true,fan:true,reveal:true,blind:f===0&&j===1?.627:0})
    }
    if(m.near){
      for(let k=0;k<7;k++)mould(m,x,5.884+k*.497,.015,2.588,.464,.048,0xcabca7)
      m.rod(trim,[x,21.052,.119],[x,21.052,.325],.299,9)
      ac(m,x+.178,17.763,.054,.699)
    }
  })
  crown(F,h,trim,.621)
}
export default function build(m){
  section(m,'kino',plot=>{
    const k=plot(38572597,{ref:3,end:5,h:15.491,c:sandstone,finish:2})
    k.side(3,5,cinema)
    k.side(2,3,F=>{
      const {w,l,r,y}=F
      for(const t of [2.802,7.611,12.274])range(10,l+1.799,r-1.883,(x,i)=>{
        if(t===2.802&&i===9)door(m,x,y(x),.177,2.674,3.882)
        else sash(m,x,t,.038,1.372,2.311,{frame:oak,fan:true,trim:base})
      })
      if(m.near)mould(m,0,5.721,.028,w,.216,.633,base)
      crown(F,15.491,base)
    })
    k.rear([0,1,5,6],3,3.967,2.187)
    const a=plot(393274443,{h:25.889,c:0x4b5459,ref:6,end:8,finish:7})
    a.side(6,8,F=>glasshouse(F,true))
    a.side(5,6,F=>glasshouse(F,false))
    a.rear([0,2,3,4,8],6,2.672,3.993)
    const t=plot(393274191,{h:22.606,c:0xc4b49e,finish:2,ref:6,end:8})
    t.side(6,8,F=>loja(F,false))
    t.side(8,9,rotunda)
    t.side(9,0,F=>loja(F,true))
    t.rear([0,1,2,3,5],5,3.213,2.372)
  })
}
