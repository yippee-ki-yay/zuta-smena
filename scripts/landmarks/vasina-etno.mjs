// Studentski trg 13 and Uzun Mirkova 2–4. The Ethnographic Museum
// has a much deeper entrance than the galleries along Uzun Mirkova.
import {section,range,both,ink,door,ac,mould,sash,glassPanel,crown,retail,tint,address,iron,cream,light,brass,pi} from './vasina-kit.mjs'
const grey=0xb6aea0,limestone=0xcabeac,glass=0x37434a,pier=0x999283,stone=0xb2a48f
function poster(m,x,y,z,n){
  if(!m.near)return
  const colours=[0xb95843,0xd7a954,0x985450]
  const c=colours[n]
  m.box(c,x,y,z,1.538,3.279,.034,'b')
  for(const d of both)m.box(0x5e5147,x,y+d*1.67,z,.04,.033,.089)
  // Woven lozenge motifs, each layer has a different thread colour.
  for(let k=0;k<6;k++){
    const t=.629-k*.099
    m.face([0x682c2b,0xd5a558,0x31565d,0xd8c281,0x961f33,0x352e2f][k],
      [x-t,y+.14,z+.037+.012*k],[x,y-t+.14,z+.037+.012*k],[x+t,y+.14,z+.037+.012*k],[x,y+t+.14,z+.037+.012*k])
  }
  for(const [s,t] of [[1.334,.112],[1.183,.052],[-1.368,.06]])m.wall(0xf0e0be,x,y+s,z+.042,1.322,t)
  m.wall(cream,x,y-.826,z+.046,1.493,.495)
  ink(m,['НИТ','НАСЛЕЂЕ','ВЕЗ'][n],x,y-.814,z+.066,1.239,.244,0x49271d,{lit:false,font:'book',space:.149})
}
function museumWindows(F,front){
  const {m,l,r,w,h}=F
  const count=front?9:15
  const xs=front?[-.415,-.347,-.174,-.086,0,.086,.174,.347,.415].map(a=>a*w):Array.from({length:count},(_,j)=>l+1.682+j*(w-3.364)/(count-1))
  for(let j=0;j<count;j++){
    const x=xs[j],wing=front&&(j<2||j>6)
    const z=wing?.388:.036
    for(let f=0;f<6;f++){
      const y=8.936+f*3.666,closed=(j*3+f*7)%11
      const width=front&&wing?1.431:1.573
      if(closed<4||front&&f===0){
        mould(m,x,y,z,width,2.021,.096,pier)
        m.wall(m.shade(0xcac6b9,.073),x,y,z+.109,width-.057,1.956)
        if(m.near)range(8,x-.617,x+.617,u=>m.wall(0xa7a397,u,y,z+.121,.029,1.943))
      }else{
        glassPanel(m,x,y-1.018,y+1.016,z+.051,width,glass,light,y+.656,2)
        if(m.near&&(f*3+j*17)%11<2)ac(m,x+.25,y-1.304,z+.064)
      }
      if(m.near)mould(m,x,y-1.073,z,width+.164,.119,.19,0x897f72)
    }
    if(!front||j>1&&j<7){
      mould(m,x-1.244,17.436,-.1,.619,20.417,.569,pier)
      mould(m,x-1.244,17.48,.455,.441,20.423,.078,grey)
    }
    if(front&&!wing)glassPanel(m,x,28.095,29.167,z+.054,1.546,glass,light,0,2)
  }
  if(front)for(const d of both){
    const t=d*w*.377
    m.dressed(()=>mould(m,t,19.613,-.369,w*.234,24.511,.744,grey),2)
    for(const u of both){
      mould(m,t+u*.092*w,19.09,.309,.532,24.728,.482,pier)
      mould(m,t+u*.092*w,31.246,.119,.806,.598,.79,limestone)
    }
    mould(m,t,30.214,.39,1.043,1.072,.173,pier)
    mould(m,t,30.221,.555,.864,.913,.074,limestone)
    m.box(grey,t,h+.883,-3.059,w*.238,2.989,6.867)
    m.box(0x766f66,t,h+2.465,-3.054,w*.241,.176,6.944)
    for(const t2 of [6.332,9.321])mould(m,d*t2,17.376,-.103,.37,20.143,.669,pier)
  }
  mould(m,0,7.233,-.103,w+.217,.357,.936,stone)
  mould(m,0,7.564,.203,w+.261,.195,.729,limestone)
  mould(m,0,27.989,0,w,.161,.316,grey)
  crown(F,h,limestone,.373)
}
function museumEntrance(F){
  const {m,w,l,r,b,y}=F
  museumWindows(F,true)
  m.dressed(()=>mould(m,0,2.325,-.247,w,9.246,.344,0xb6a998),2)
  for(const d of both){
    const u=d*10.78
    glassPanel(m,u,y(u)-.467,3.334,.171,4.132,glass,iron,2.564,3)
    if(d===-1){
      glassPanel(m,u,3.37,6.271,.179,4.134,0x526c6e,iron,0,1)
      m.wall(0xe4d8b9,u,4.887,.25,3.718,2.532)
      ink(m,'ОРНАМЕНТ',u,4.857,.279,3.245,.438,0x374d46,{font:'book',space:.037,lit:false})
      for(const s of both)m.ball(0xbe6244,u+s*1.158,5.57,.31,.295,.289,.033,7,4)
    }else{
      for(const j of both)glassPanel(m,u+j*1.196,4.495,5.534,.181,1.469,iron,iron,0,3)
    }
  }
  glassPanel(m,0,-1.176,5.549,.176,12.998,0x282c2c,iron,4.626,5)
  for(let j=-2;j<=2;j++){
    const x=j*2.468
    if(Math.abs(j)<2)door(m,x,y(x)+.176,.333,1.763,2.198,0x847b69)
    else mould(m,x,2.928,.096,2.329,5.659,.194,0x7f7568)
  }
  for(let j=-2.5;j<3;j++){
    const x=j*2.468
    m.drum(0x898478,x,2.395,1.404,.381,6.528,14,.354)
    m.drum(0x676256,x,y(x)+.154,1.404,.416,.328,14)
    if(m.near)for(let i=0;i<6;i++){
      const t=.247+i*.498
      m.box(0x625b52,x+.382*Math.cos(t),2.588,1.404+.382*Math.sin(t),.017,5.768,.024)
    }
  }
  for(let i=-1;i<=1;i++){
    poster(m,i*2.468,3.762,1.511,i+1)
    mould(m,i*2.468,1.628,1.757,.661,1.003,.106,0x3c3c38)
    m.wall(0xece6cf,i*2.468,1.653,1.879,.561,.882)
  }
  mould(m,0,6.042,.072,14.655,1.083,1.644,0xb9afa0)
  ink(m,'ЕТНОГРАФСКИ МУЗЕЈ',0,6.029,1.808,11.709,.594,0x322a24,{font:'serif',lit:false,depth:.074,space:.089})
  mould(m,0,6.843,.022,16.276,.328,3.077,limestone)
  mould(m,0,7.026,.042,16.71,.099,3.157,pier)
  if(m.near)range(7,-5.769,5.769,x=>m.lit(()=>m.box(0xf6d2a2,x,6.652,2.199,.377,.055,.124,'bt')))
  address(m,l+.23,2.453,.247,'13')
  for(const j of [-3,-2,2,3]){
    const x=3.278*j
    m.box(limestone,x,y(x,3.581)+.312,3.581,1.201,.592,1.157)
    m.ball(0x405439,x,y(x,3.581)+.774,3.581,.586,.484,.532,7,4)
  }
}
function museumSide(F){
  const {m,w,l,r,h,y}=F
  museumWindows(F,false)
  const pitch=(w-1.478)/10
  for(let k=0;k<10;k++){
    const u=l+.737+pitch*(k+.5)
    glassPanel(m,u,y(u)-.292,6.373,.087,pitch-.635,0x2d3536,iron,3.335,2)
    if(k===4||k===8)door(m,u,y(u)+.082,.157,pitch-.813,3.217-y(u),iron)
    if(m.near)range(16,4.035,6.323,t=>mould(m,u,t,.023,pitch-.461,.066,.252,0x948f83))
    if(k>=2&&k<=6){
      const b=y(u,1.482)
      m.box(limestone,u,b+.322,1.482,1.333,.63,1.178)
      m.ball(0x566337,u,b+.85,1.482,.642,.612,.653,7,5)
    }
  }
  const placard=(x,text)=>{
    m.box(iron,x,3.367,.826,.174,1.092,1.611)
    for(const d of both)m.at(x,3.367,.826,d*pi/2,()=>{
      m.wall(cream,0,0,.11,1.503,.997)
      ink(m,text,0,.219,.139,1.329,.171,iron,{font:'serif',lit:false})
      ink(m,'MUSEUM',0,-.188,.141,1.335,.247,iron,{font:'serif',lit:false})
    })
  }
  placard(-pitch*.81,'Art BIOSKOP')
  mould(m,3.143*pitch,3.662,.077,2*pitch-.511,.747,.315,0x536059)
  ink(m,'ORNAMENT',3.143*pitch,3.662,.427,6.571,.366,cream,{font:'book',space:.237})
}
function diamond(m,x,y,w,h){
  const l=x-w/2+.018,r=x+w/2-.018,t=y+h*.5-.018,b=y-h*.5+.018,o=[x,y,.226]
  const bl=[l,b,.033],br=[r,b,.033],tr=[r,t,.033],tl=[l,t,.033]
  m.tri(0xb39b79,bl,br,o);m.tri(0xcab493,br,tr,o)
  m.tri(0xd3ba94,tr,tl,o);m.tri(0xc2ad8c,tl,bl,o)
}
function aero(F,n,side=false){
  const {m,w,l,r,b,y,h}=F,pitch=(w-2.188)/n
  m.dressed(()=>mould(m,0,(9.762+b)*.5,-.072,w,9.762-b,.089,0xbda787),2)
  if(m.near){
    const count=2*n+2,dy=.847
    range(count,l+w/count/2,r-w/count/2,x=>{
      for(let f=0;f<6;f++)diamond(m,x,5.073+dy*f,w/count,dy)
      if(Math.abs(x)>w/2-1.433)for(let i=0;i<6;i++)diamond(m,x,4.228-dy*i,w/count,dy)
    })
  }
  for(let j=0;j<n;j++){
    const x=l+1.094+pitch*(.5+j),center=7.119
    if(j%3!==1||!side)glassPanel(m,x,6.415,7.839,.28,1.216,glass,light,0,2)
    if(j%3===0)ac(m,x+.992,5.787,.196)
    for(let i=0;i<3;i++){
      const u=11.614+4.032*i
      const z=.047
      mould(m,x,15.52,-.044,1.799,11.394,.089,0x6c6156)
      glassPanel(m,x,u-1.19,u+1.193,.119,1.538,m.shade(glass,.089),0xcac8bf,u+.511,3)
      if(m.near)for(let k=0;k<2;k++)m.wall(0xf0d9bf,x,u+.778+k*.223,.201,1.552,.04)
      if((i*13+j*5)%11===4)ac(m,x+.938,u-.739,.125)
    }
    const portal=side?j===Math.floor(n/2):j===4
    if(portal){
      mould(m,x,2.188,.138,pitch-.375,4.913,.109,0x4c4a42)
      door(m,x,y(x),.286,pitch-.998,3.961-y(x),0x342d27,0x514436)
      ink(m,side?'КОШАВА':'АЕРО КЛУБ',x,4.288,.309,pitch-1.061,.298,0xffdb94,{font:'serif'})
    }else{
      const col=side?0x222222:0x2c2928
      glassPanel(m,x,y(x)-.581,4.386,.237,pitch-.634,col,iron,3.409,2)
      if(j===1||j===n-2)door(m,x,y(x),.308,pitch-.959,3.458-y(x))
      m.face(col,[x-pitch*.435,3.19,1.347],[x+pitch*.435,3.19,1.347],[x+pitch*.435,4.268,.194],[x-pitch*.435,4.268,.194])
      mould(m,x,3.112,1.238,pitch*.876,.249,.134,col)
      if(m.near)for(const d of both)m.rod(iron,[x+d*pitch*.422,2.839,.291],[x+d*pitch*.422,3.201,1.329],.036,4)
      if(j===2||j===n-1||j===0)ink(m,side?'KOŠAVA':'Fratelli e Amici',x,3.121,1.399,pitch-.626,.124,0xf9e9bf,{font:'serif'})
    }
  }
  for(const d of both)mould(m,(w*.5-.611)*d,16.722,.041,1.237,13.966,.216,limestone)
  mould(m,0,9.734,.097,w+.134,.181,.332,0x7f7468)
  mould(m,0,21.479,.129,w-1.422,.391,.803,limestone)
  mould(m,0,22.424,.077,w-3.577,.213,.381,0x877865)
  if(m.near)range(4*n,l+1.243,r-1.243,x=>m.box(limestone,x,21.121,.352,.213,.372,.586,'b'))
  crown(F,h,stone,.432)
}
export default function build(m){
  section(m,'etno',plot=>{
    const e=plot(38575527,{ref:2,end:4,h:29.426,c:grey,finish:2})
    e.side(2,4,museumEntrance)
    e.side(0,2,museumSide)
    e.rear([4,5,6,7,8,9],7,2.727,3.9)
    const x=plot(38575528,{h:16.49,c:0xb4aa9c,finish:2})
    x.rear([2,4,5,6,7],5,3.293,2.638)
    const a=plot(392852573,{ref:0,end:2,h:24.251,c:0xb1a490,finish:2})
    a.side(0,2,F=>aero(F,9))
    a.side(7,0,F=>aero(F,4,true))
    a.side(6,7,F=>aero(F,1,true))
    a.rear([2,3,4,5],5,3.991,2.862)
  })
}
