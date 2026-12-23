import {range,pi} from './kit.mjs'
import {siteFrame,sides,frame} from './savski-common.mjs'
import {sign} from './lettering.mjs'

// Former disability insurance institute at the bend of Nemanjina. Eleven
// bays face Savski trg. The inner court stays open in both levels of detail.
const outline=[[-285.93,282.14],[-280.04,296.84],[-272.96,314.48],[-268.35,319.13],[-256.66,323.84],[-247.12,327.69],[-242.64,327.03],[-239.11,324.52],[-237.09,321.0],[-230.92,305.84],[-226.71,295.53],[-227.56,287.78],[-255.66,262.68],[-262.3,268.21],[-268.96,272.97]]
const inside=[[-269.41,292.46],[-264.06,289.45],[-262.8,291.01],[-255.98,286.27],[-257.14,284.76],[-249.29,278.54],[-233.31,292.51],[-236.38,299.6],[-241.75,297.33],[-242.58,299.44],[-245.83,297.93],[-246.57,299.84],[-247.53,299.8],[-248.03,300.15],[-248.44,301.1],[-249.44,300.6],[-249.89,302.15],[-247.88,302.81],[-252.87,313.51],[-262.7,309.44]]
const white=0xf3eee5,alum=0xe6e4da,sand=0xd8cdbb,limestone=0xe2ded3,brick=0xb3a696,sill=0x898174
const gray=0x60584e,roof=0x6d6964,glass=0x63717a,bronze=0x413a2e,brass=0xd0a566
function cooler(m,x,y){
  if(!m.near)return
  const c=m.shade(0xa9a69a,.102)
  m.box(c,x,y,.513,.812,.607,.422,'b')
  m.rod(0x655f53,[x-.101,y,.712],[x-.101,y,.778],.226,10,.226,true)
  for(const s of sides)m.rod(gray,[x+s*.289,y-.357,.177],[x+s*.289,y-.357,.727],.031,4)
}
function bay(m,x,i,pedestal,skipGround,ext){
  const g=pedestal(x),w=ext?1.816:1.716
  for(let j=0;j<4;j++){
    const y=[7.085,11.17,14.973,18.801][j]
    const ac=j>0&&((i*61+j*7)%11<3)||j===0&&i%3===1
    frame(m,x,y,.159,w,j?2.202:2.713,3,alum,glass,.205)
    if(!m.near)continue
    if(j===0)m.wall(0x77919b,x,y+.992,.243,w-.066,.634)
    m.box(sill,x,y-(j?1.166:1.454),.198,w+.217,.107,.428,'b')
    if(ac)cooler(m,x+.881,y-.989)
  }
  const low=Math.max(g+1.223,1.314),high=4.547
  if(skipGround)return
  frame(m,x,(low+high)*.5,.163,w,high-low,3,white,0x4f6065,.199)
  if(!m.near)return
  if(ext){
    m.box(white,x,4.139,.261,w+.036,.618,.169,'b')
    const names=['APOTEKA','BEOGRAD','PRIMA I','PRIMA','APOTEKA','PRIMA I','APOTEKA','PRIMA I','APOTEKA','00 - 24','PHARMACY']
    // The opening-hours panel is represented with a separate hyphen below.
    if(i===9){
      sign(m,bronze,'00   24',x,4.051,.374,.182,.132)
      m.wall(bronze,x,4.141,.377,.18,.032)
    }else sign(m,bronze,names[i],x,4.057,.377,i===10?.152:.174,.137)
    const colors=[0x4f777a,0xb0dccc,0x7ca8a7]
    if(i%2)m.wall(colors[i%3],x,(low+3.055)*.5,.273,1.364,3.044-low)
  }else if(i%2===0){
    for(let j=-4;j<=4;j++)m.wall(gray,x+j*.181,(low+high)*.5,.341,.029,high-low)
    for(let j=0;j<3;j++)m.box(gray,x,low+.274+j*.894,.298,1.739,.056,.069,'b')
  }
  if(i%3===2)cooler(m,x+.789,low)
}
function ribbons(m,w,low){
  m.box(0x9a9287,0,-.5,.066,w+.069,2*low+1,.183,'b')
  m.box(white,0,4.474,.041,w+.039,8.931,.107,'b')
  m.box(white,0,9.049,.188,w+.139,.22,.491,'b')
  m.box(0x675942,0,9.207,.171,w+.106,.108,.52,'b')
  m.box(0xe7dfd0,0,21.101,.241,w+.517,.391,.929,'b')
  m.box(brick,0,21.338,.249,w+.665,.118,1.121,'b')
  if(!m.near)return
  m.box(sand,0,21.784,.021,w+.239,.953,.221,'b')
  m.box(gray,0,22.311,.095,w+.44,.113,.445,'b')
  for(let i=0;i<9;i++)m.wall(brick,0,1.469+.881*i,.123,w,.034)
  const n=Math.ceil(w/1.657)
  for(let j=0;j<n;j++)for(let i=0;i<8;i++){
    const x=w*((j+.117+.51*(i%2))/n-.5)
    m.wall(brick,x,1.909+.881*i,.133,.027,.851)
  }
  range(Math.floor(w/.602),-w/2+.217,w/2-.217,x=>m.box(sand,x,20.806,.358,.212,.222,.648,'bt'))
}
function elevation(m,w,h,n,first=0,front=false,service=false){
  const span=w/n
  ribbons(m,w,Math.max(.902,h()+.972))
  for(let j=0;j<n;j++){
    const x=(-n*.5+j+.5)*span,i=first+j
    const skip=front&&Math.abs(i-5)<2||service&&Math.abs(j-4)<2
    bay(m,x,i,h,skip,front)
    if(!m.near)continue
    m.box(limestone,x-span*.5+.054,14.706,.094,.812,10.862,.204,'b')
  }
  if(!service)return
  const u=(-n*.5+4.5)*span
  m.box(0x33342d,u,4.811,1.782,10.04,.501,3.797,'b')
  for(let j=-1;j<=1;j++){
    const low=h(u+j*span)
    m.box(white,u+j*span,2.264,.093,span+.041,4.602,.494,'b')
    frame(m,u+j*span,(low+3.652)*.5,.367,2.065,3.634-low,2,gray,0x3c4643,.252)
    if(m.near)m.box(white,u+j*span+.971,2.329,.444,.411,4.314,.583,'b')
  }
}
function stonePortal(m){
  m.box(gray,0,2.483,.024,7.115,6.178,.647,'b')
  m.box(bronze,0,5.117,.443,7.265,1.053,.537,'b')
  m.box(0x262c2b,0,5.841,.611,7.69,.324,1.298,'b')
  m.box(0x302e29,0,2.127,.367,4.647,4.392,.446,'b')
  m.lit(()=>sign(m,0xffd496,'СВЕТИ САВА',0,4.859,.736,.299,.129,.036,1.129))
  if(!m.near)return
  sign(m,brass,'СПЕЦИЈАЛНА БОЛНИЦА',0,5.313,.737,.143,.117)
  sign(m,brass,'APOTEKA    PRIMA I    PHARMACY',0,3.957,.647,.121,.118)
  m.box(brass,0,4.495,.431,6.999,.107,.48,'b')
  for(const s of sides){
    m.box(0x796f62,s*2.813,2.121,.391,1.044,4.68,.475,'b')
    m.box(bronze,s*2.862,2.167,.641,.608,.851,.057,'b')
    m.rod(brass,[s*2.856,2.176,.641],[s*2.856,2.176,.71],.222,10,.222,true)
    frame(m,s*1.024,2.043,.571,1.919,3.198,2,bronze,0x2a3936,.194)
    m.box(brass,s*.199,1.814,.713,.074,.733,.088)
    m.box(0x365f43,s*1.316,2.071,.692,.388,.109,.056)
    m.box(0x365f43,s*1.316,2.071,.692,.109,.388,.06)
  }
  for(let j=0;j<4;j++)m.box(0xbdb5a4,0,.394-j*.136,1.053+j*.365,5.147,.193,.495,'bd')
  m.rod(gray,[0,5.942,.132],[0,7.483,1.603],.051,7)
  for(let j=0;j<3;j++){
    const a=7.468-.238*j,b=1.598-.221*j
    const p=[-.771,a-.311,b+.123],q=[0,a,b],r=[0,a-.238,b-.221],s=[-.746,a-.541,b-.118]
    const col=[0xb13b48,0x263c76,0xefece3][j]
    m.face(col,s,r,q,p);m.face(col,p,q,r,s)
  }
}
export default function hospital(m){
  const anchor=[-269.48,273.25]
  const {pts,face}=siteFrame(m,anchor,outline)
  const court=inside.map(([x,z])=>[x-anchor[0],z-anchor[1]])
  m.plan(sand,pts,-2.017,21.232,roof,[court])
  for(const [a,b,n] of [[0,2,11],[2,3,2],[3,5,7],[5,6,1],[6,7,1],[7,8,1],[8,10,8],[10,11,2],[11,12,12]]){
    face(a,(w,h)=>elevation(m,w,h,n,0,false,a===0),b)
  }
  face(12,(w,h)=>elevation(m,w,h,3,0,true))
  face(13,(w,h)=>elevation(m,w,h,2,3,true))
  face(14,(w,h)=>elevation(m,w,h,6,5,true))
  // Recessed portal straddles the two short front bends.
  m.at(0,0,-.224,149.7*pi/180,()=>stonePortal(m))
  if(!m.near)return
  for(let j=0;j<4;j++){
    m.box(0xa39b8d,4.2+j*4.5,22.121,10.332-j*2.25,1.311,2.068,1.398)
    m.box(gray,4.2+j*4.5,23.154,10.332-j*2.25,1.482,.212,1.631)
  }
  m.rod(gray,[0,21.789,0],[0,24.235,0],.046,6)
}
