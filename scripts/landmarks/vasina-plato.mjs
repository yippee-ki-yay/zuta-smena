// Philosophy faculty, two distinct concrete frame systems, the raised
// stone café terrace and the low bronze on the square behind it.
import {section,range,ink,mould,glassPanel,door,menu,retail,ac,plant,both,pi} from './vasina-kit.mjs'
const wash=0xd6d0c4,iron=0x303436,white=0xe1e2d8,brass=0xb3925d,wood=0x6a4936
const cladding=[0xb69a71,0xb09772,0xad936c,0xbaa988,0xc4ac89,0xb59b7b],copper=0x455857

function concrete(F,n,edge=0){
  const {m,w,l,r,h}=F
  const t=w/n
  for(let f=0;f<5;f++){
    const b=5.32+3.51*f
    for(let k=0;k<n;k++){
      const x=l+(k+.5)*t,o=(1+k*3+f*7)%15
      const win=t-.247
      const glass=m.shade([0x697475,0x465462,0x55616a,0x4e5b5d][o%4],.09)
      glassPanel(m,x,b+.288,b+2.634,.05,win,glass,edge?0x656e6b:white,b+2.123,edge?3:2)
      if(m.near){
        if(o===7||o===10||o===11)m.wall(o===11?0x7b756a:0x999788,x,b+2.104,.143,win-.061,.812)
        if(o===5||o===12)ac(m,x+.57,b+.061,.231,.786)
        if(edge){
          mould(m,x+.61,b+1.448,.026,.128,2.382,.162,wash)
          mould(m,x,b+.73,.109,win-.124,.148,.192,wash)
          if(k%3===0)m.wall(0x575953,x,b+.65,.116,win,.602)
        }
      }
      const c=edge?0xb5ae9e:cladding[(k*k+f*5+1)%6]
      m.dressed(()=>mould(m,x,b+3.061,0,t-.015,1.046,.166,c),edge?2:9)
      if(m.near){
        mould(m,x,b+2.602,.012,t,.114,.277,wash)
        mould(m,x,b+3.681,.012,t,.126,.255,white)
        for(const d of both)m.wall(0x847d6e,x+t*d*.25,b+3.065,.189,.018,1.069)
      }
    }
  }
  m.dressed(()=>mould(m,0,4.833,-.037,w+.011,.947,.405,copper),9)
  if(m.near)range(2*n,l+t/4,r-t/4,(u,j)=>{
    if(j%6===0)m.wall(0x3c4f4c,u,4.848,.391,t*.485,.854)
    m.wall(0x313836,u+t/4,4.828,.405,.033,.911)
    m.wall(0x83938a,u+t/4+.03,4.828,.41,.021,.891)
  })
  range(n+1,l,r,(u,i)=>{
    const span=edge?.384:.213
    mould(m,u,14.506,-.021,span,18.444,.309,wash)
    if(i%2===0||edge===2)mould(m,u,1.928,-.041,.391,5.124,.422,white)
  })
  mould(m,0,h-.258,-.015,w+.146,.445,.426,0xbab6ad)
  mould(m,0,h-.016,-.03,w+.212,.096,.503,0x6b6969)
  mould(m,0,5.376,0,w,.087,.345,white)
  m.wall(0x333d40,0,3.961,.034,w,.76)
}
function table(m,x,b,z){
  if(!m.near)return
  m.drum(iron,x,b+.339,z,.086,.679,6,.049)
  m.drum(wood,x,b+.749,z,.423,.083,11,.436)
  m.drum(0xdcbf8d,x+.103,b+.871,z,.08,.175,8,.09)
  m.lit(()=>m.ball(0xfaca7f,x+.103,b+.979,z,.052,.091,.05,5,3))
  for(const d of both){
    const u=x+d*.648
    m.box(0x564538,u,b+.414,z,.395,.111,.446)
    m.box(wood,u+d*.212,b+.652,z,.071,.532,.443)
    for(const a of both)for(const s of both)m.box(iron,u+a*.176,b+.18,z+s*.191,.034,.372,.034)
  }
}
function hosp(F){
  const {m,w,h,l,r,y}=F
  const b=.332
  m.box(0x74716d,0,b-.513,1.981,w,.991,4.015,'d')
  for(let i=0;i<3;i++)m.box(0x65605a,0,b-i*.163-.129,4.117+i*.318,w,.263,.337,'d')
  range(5,l+2.64,r-2.64,(x,i)=>{
    glassPanel(m,x,b,4.288,.061,4.489,0x394344,iron,3.262,3)
    if(i===2){
      door(m,x,b+.02,.227,2.922,3.162,iron)
      menu(m,x+1.896,b+1.541,.348,.538,.834,12,0x30312b,0xdbccad,'',true)
    }else table(m,x,b,2.411)
    if(i===2)return
    plant(m,x+1.364,b,3.586,.354)
  })
  m.dressed(()=>mould(m,0,3.84,.109,w,.88,.501,wood),6)
  ink(m,'ПЛАТО',0,3.832,.729,5.5,.464,0xffe5b3,{font:'serif',space:.246,depth:.062})
  for(const d of both){
    m.box(wood,d*w*.303,3.134,1.746,8.379,.145,3.443,'b')
    m.box(iron,d*w*.303,3.087,3.366,8.642,.328,.164,'b')
    m.lit(()=>m.box(0xffd58d,d*w*.303,2.941,3.17,8.146,.039,.046))
    range(3,d*w*.303-3.977,d*w*.303+3.977,x=>m.box(iron,x,1.655,3.316,.117,2.798,.117))
    if(m.near)range(8,d*w*.303-3.894,d*w*.303+3.894,x=>plant(m,x,b,3.602,.279))
  }
}
function lobby(F){
  const {w,l,r,m,y}=F
  const b=y(0)
  glassPanel(m,0,b-1.17,4.452,.029,w-.22,0x35464a,iron,3.116,12)
  door(m,0,b,.178,3.294,2.891)
  m.gable(0x262725,0,b+2.938,1.159,4.628,1.263,1.248)
  for(const s of both)m.box(iron,s*1.977,b+1.519,1.105,.123,3.044,.117)
  m.wall(brass,0,b+3.449,1.198,.681,.438)
  ink(m,'ФИЛОЗОФСКИ',0,b+3.527,1.216,.557,.077,iron,{lit:false})
  ink(m,'ФАКУЛТЕТ',0,b+3.369,1.216,.516,.077,iron,{lit:false})
  for(const x of [l+2.377,r-2.77])plant(m,x,y(x),1.303,.381)
}
function njegos(m){
  const c=0x39433e,metal=0x48554c,rose=0x93685b
  m.dressed(()=>{
    // The warm stone platform and its long, stepped approach.
    const stone=0x988278
    m.box(stone,0,.083,-4.897,4.309,1.048,14.201,'d')
    for(let i=0;i<5;i++)m.box(0x656064,0,.482-i*.155,2.324+i*.334,4.349,.238,.347,'d')
    for(const d of both){
      m.box(stone,d*2.068,.706,-5.982,.234,.292,11.764,'d')
      m.box(0xc8b8a7,d*2.068,.889,-5.982,.303,.1,11.822,'d')
    }
    m.box(rose,0,.175,0,2.776,.671,3.414,'d')
    m.box(rose,0,.877,-.187,2.476,.775,2.972,'d')
    m.box(rose,0,1.907,-.366,2.265,1.334,2.52,'d')
    m.box(rose,0,2.631,-.358,2.28,.131,2.574)
  },2)
  m.rod(metal,[0,1.981,.866],[0,1.981,.973],.366,19)
  m.ball(c,0,1.982,.974,.258,.273,.075)
  m.box(c,0,2.699,-.302,1.738,.105,2.337)
  // Seated figure with the book laid across the knees.
  m.box(c,0,3.178,-.718,1.204,.927,1.245,'d')
  m.box(c,0,3.883,-1.234,1.224,1.725,.225)
  m.drum(c,0,4.154,-.719,.45,1.07,9,.59)
  m.ball(metal,0,4.644,-.766,.639,.431,.424,10,6)
  m.ball(c,.032,5.234,-.657,.281,.39,.287,10,6)
  m.ball(c,.038,5.478,-.677,.322,.148,.319)
  m.ball(0x30382f,.018,5.094,-.469,.236,.257,.154)
  for(const d of both){
    m.box(c,d*.638,4.019,-.582,.197,.257,1.509)
    m.rod(metal,[d*.55,4.679,-.692],[d*.729,4.048,-.537],.197,7,.148)
    m.rod(metal,[d*.706,4.076,-.537],[d*.238,4.189,-.162],.16,7,.117)
    m.ball(metal,d*.23,4.182,-.155,.116,.082,.145,7,4)
    m.rod(c,[d*.25,3.748,-.746],[d*.296,3.771,.081],.292,7,.262)
    m.rod(c,[d*.305,3.77,.096],[d*.38,2.93,.519],.243,8,.156)
    m.ball(c,d*.364,2.873,.651,.194,.146,.394,8,5)
    m.box(metal,d*.141,4.059,-.118,.294,.055,.422)
    if(m.near)range(6,.031,.611,u=>{
      m.rod(c,[u*d,4.595,-.431],[u*d,4.079,-.221],.037,4)
      m.rod(c,[u*d,3.701,.224],[u*d,2.831,.255],.047,4)
    })
  }
}
export default function build(m){
  section(m,'plato',(plot,g)=>{
    const a=plot(393491064,{h:23.683,c:wash,finish:9,roof:0x706d69,ref:15,end:17})
    a.side(15,17,F=>{
      concrete(F,10)
      retail(F,[
        ['СЛУЖБЕНИ ГЛАСНИК',8.903,'book',copper,white,{font:'narrow',project:true,short:'СГ'}],
        ['АНТИКА',4.627,'book',0x393632,brass,{font:'book'}],
        ['НОВИ ПЛАТО',7.292,'book',0x33353a,white,{space:.111}],
        ['PLATO',10.064,'cafe',wood,white,{font:'serif',awning:0x36312f,space:.221}]
      ],4.226)
    })
    a.side(14,15,F=>{
      concrete(F,8)
      retail(F,[['DESK',5.29,'shop',0x3e4d59],['',3,'portal',0x595f60],['',7,'book',copper],['СЛУЖБЕНИ ГЛАСНИК',9,'book',copper]],4.27)
    })
    a.side(17,18,F=>{concrete(F,8);hosp(F)})
    for(const [i,j,n] of [[18,19,3],[19,20,9],[20,23,10],[12,13,9]]){
      a.side(i,j,F=>{
        concrete(F,n,1)
        if(i===20)lobby(F)
        else glassPanel(m,0,-.879,4.317,.057,F.w,0x35464c,iron,3.089,n*2)
      })
    }
    a.rear([2,3,5,9,10,11,13,23,24,25,26,27],6,2.826,2.427)
    const x=-175.53,z=-910.87
    m.at(x,g(x,z)+.124,z,-2.33,()=>njegos(m))
    for(const d of both){
      const u=x+d*3.456,v=z+d*3.38
      m.at(u,g(u,v)+.13,v,-2.33,()=>{
        m.box(0xac9e8c,0,.309,0,2.111,.624,1.107)
        if(m.near)range(4,-.768,.768,k=>plant(m,k,.505,0,.283))
      })
    }
  })
}
