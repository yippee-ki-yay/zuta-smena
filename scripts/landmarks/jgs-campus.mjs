// Savski nasip 7, behind the frontage of Jurija Gagarina. Campus buildings
// retain the angled wings and the narrow service roads between them.
import {site,edges,door,glass,lamp,ink,sides,pi,white,steel,dark,silver,cream,red,amber} from './jgs-kit.mjs'
const ash=0x696e70,milk=0xe4e4db,claret=0xb3232f,cedar=0x85583c,slate=0x27343e
function wordmark(m,x,y,z,w,h){
  m.box(claret,x,y,z,w,h,.293,'b')
  ink(m,'COMTRADE',x,y,z+.186,w*.892,h*.569,white,{stretch:true,slant:.068})
}
function slab(m,s,id,high,base,cb){
  const p=s.building(id).p
  m.plan(base,p,-1.562,high,ash)
  edges(m,p,(i,w)=>{
    if(w<2)return
    if(!m.near){
      m.wall(silver,0,high-.297,.143,w,.591)
      if(high<4.1)return
      if(id===1213794029){
        glass(m,0x476271,0,8.043,.089,w-.535,4.91)
        if(i%2===0)wordmark(m,0,10.267,.322,12.285,1.417)
      }else{
        const levels=id===38497079?2:id===1259371929?4:3
        for(let j=0;j<levels;j++)glass(m,0x45606e,0,(j+.485)*high/levels,.093,w-.515,high/levels*.679)
        if(id===38497079||i===0)wordmark(m,0,high-.943,.191,w*.496,1.337)
      }
      return
    }
    m.box(silver,0,high-.084,.094,w+.101,.347,.32,'b')
    m.box(steel,0,.044,.069,w,.715,.183,'bd')
    cb(i,w,high)
  })
}
function windows(m,w,y,h,pitch=1.71){
  glass(m,0x46606f,0,y,.075,w-.383,h)
  if(!m.near)return
  const n=Math.ceil(w/pitch)
  for(let i=0;i<=n;i++){
    const x=(i/n-.5)*(w-.395)
    m.wall(silver,x,y,.144,.069,h)
    if(i>0&&i%7===1)m.wall(0xabb3b1,x-w*.48/n,y+h*.29,.178,w*.857/n,h*.224)
  }
  m.wall(steel,0,y+h*.239,.169,w-.337,.072)
}
function awning(m,w,height=3.245,depth=1.681){
  m.box(steel,0,height,depth*.5,w,.154,depth,'b')
  m.box(silver,0,height+.073,depth,w,.304,.137,'b')
  lamp(m,amber,0,height-.058,depth+.092,w*.914,.053)
  if(!m.near)return
  for(const d of sides)m.rod(steel,[d*(w/2-.454),height+.124,depth-.18],[d*(w/2-.454),height+.971,.223],.048,4)
}
function headquarters(m,s){
  slab(m,s,38497079,10.748,dark,(i,w,h)=>{
    // Original office wing is framed in white with long runs of timber
    // brise-soleil. The red logo panels are visible over the workshops.
    for(let j=0;j<2;j++)windows(m,w,2.312+j*4.506,3.831)
    for(const y of [4.565,9.192])m.box(milk,0,y,.038,w-.252,.716,.454,'b')
    m.box(milk,0,9.951,.259,w+.688,1.34,.861,'b')
    const n=Math.ceil(w/7.81)
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5)
      m.box(0xd6d6d0,x-w/(2*n)+.241,4.693,i===1?-.19:.421,.366,10.553,.837,'bdt')
      if((j===Math.floor(n/2)&&i%2===0)||j%4===2)continue
      for(let k=0;k<12;k++)m.box(k%2===0?cedar:0x75533c,x,5.658+k*.278,.457,w/n-.558,.156,.299,'bd')
    }
    // A service lane bends tightly around the south-east corner. The
    // return on that side sits behind the front edge of the cladding.
    for(const side of sides)m.box(milk,side*(w*.5-(i===2?1.16:.496)),4.674,i===1?-.14:.379,.616,11.235,.775,'bd')
    if(i%2===1){
      wordmark(m,w*.26,9.854,.748,17.53,1.717)
      return
    }
    wordmark(m,0,10.284,.856,23.331,2.319)
    awning(m,13.621,3.773,2.154)
    for(const d of sides){
      door(m,d*1.69,.328,2.982,2.783)
      m.box(red,d*5.71,1.672,.258,1.768,4.478,.415,'bdt')
    }
  })
}
function sports(m,s){
  slab(m,s,1213794029,12.726,0xabb4b6,(i,w)=>{
    windows(m,w,8.045,4.918,2.11)
    const n=Math.round(w/3.69)
    for(let j=0;j<n;j++){
      const x=(j+.5-n/2)*w/n
      if(j%4===0&&i%2)m.box(claret,x,5.856,.209,w/n-.11,11.872,.479,'bd')
      m.box(cream,x-w/(2*n),5.955,.168,.21,12.567,.514,'bdt')
      if(m.near)for(let k=0;k<6;k++)m.wall(0x929da2,x+w/n*(k/6-.5),3.047,.067,.046,4.946)
    }
    m.box(milk,0,11.447,.213,w+.49,1.779,.524,'b')
    if(i===0||i===2){
      m.box(slate,0,6.252,.334,14.528,12.543,.531,'bd')
      glass(m,0x31576b,0,5.88,.636,13.561,10.647)
      for(let j=-3;j<=3;j++)m.box(silver,j*1.955,5.851,.721,.143,10.666,.224,'b')
      wordmark(m,0,10.267,.816,12.285,1.417)
      ink(m,'SPORTS AND EVENT CENTER',0,8.537,.762,12.164,.483,white)
      for(const d of sides)door(m,d*1.488,.822,2.841,2.557)
      awning(m,9.157,3.347,2.561)
    }
  })
}
function school(m,s,id,annex){
  const g=annex==='G'
  slab(m,s,id,g?11.814:11.436,milk,(i,w)=>{
    for(let j=0;j<3;j++)windows(m,w,1.998+3.673*j,2.776)
    for(const d of sides)m.box(steel,d*(w*.5-.216),5.542,.131,.379,11.611,.391,'bd')
    for(const y of [3.76,7.396,10.978])m.wall(0x99a4a5,0,y,.104,w-.186,.114)
    if(i!==0&&i!==4)return
    const width=Math.min(w*.641,12.637)
    for(const d of sides)m.box(claret,d*(width*.5+1.07),5.75,.257,1.669,11.45,.514,'bd')
    awning(m,width+.34,3.871,1.423)
    if(m.near){
      for(let k=0;k<3;k++)m.box(0xb9b6b4,0,.128-.058*k,.626+.342*k,7.693,.572-.109*k,.393,'d')
      for(const d of sides)door(m,d*1.435,.389,3.052,2.416)
      m.box(slate,0,4.807,.222,width,1.637,.351)
      ink(m,'ITS',-2.082,4.79,.414,2.563,1.003,white)
      ink(m,'ITHS',1.82,4.79,.414,3.396,1.003,white)
      ink(m,'ANEKS '+annex,width*.5+1.043,2.47,.536,1.431,.252,white)
    }
    if(i===0&&g)wordmark(m,0,10.907,.379,13.527,1.439)
  })
}
function telegraf(m,s){
  slab(m,s,1259371929,12.994,0xb5bec0,(i,w)=>{
    if(w<4.612)return
    for(let j=0;j<4;j++)windows(m,w,1.845+3.229*j,2.134,2.321)
    if(i===2){
      awning(m,7.532)
      door(m,0,.387)
      m.box(0x253441,0,7.018,.285,13.443,2.631,.449,'b')
      ink(m,'Telegraf.rs',0,7.194,.541,11.235,1.325,white,{stretch:true,slant:.058})
      lamp(m,0x79b2f4,0,5.913,.512,13.381,.121)
    }
  })
}
function cafe(m,s){
  slab(m,s,1213794019,4.065,cedar,(i,w)=>{
    windows(m,w,1.771,2.859,1.753)
    if(i===0||i===3){
      m.box(0x664731,0,3.52,.196,w,.649,.596,'b')
      lamp(m,amber,0,3.316,.509,w*.92,.082)
      door(m,-2.8,.322)
      if(m.near)ink(m,'COMTRADE',1.624,3.569,.534,6.328,.433,cream)
    }
  })
  if(m.near)s.put(-3271,884,-.551,()=>{
    for(let j=-1;j<=1;j++){
      const x=5*j,y=s.atGround(x,0)
      m.drum(steel,x,y+1.064,0,.059,2.484,6)
      m.drum(cream,x,y+.773,0,.734,.108,8)
      m.drum(0xc6af95,x,y+2.424,0,1.759,.503,8,.168)
      for(const d of sides){
        m.box(cedar,x+d*1.091,y+.436,0,.486,.125,.533)
        m.box(cedar,x+d*1.291,y+.656,0,.091,.566,.533)
        m.box(dark,x+d*1.091,y+.189,0,.114,.426,.127,'dt')
      }
    }
  })
}
function entrance(m,s){
  for(const id of [1259371958,1259371959,1259371961]){
    slab(m,s,id,3.614,0xc3c4bc,(i,w)=>{
      if(id===1259371961){
        windows(m,w,2.166,1.619)
        return
      }
      if(w<7)return
      const n=Math.floor(w/3.498)
      for(let k=0;k<n;k++){
        const x=w*((k+.5)/n-.5)
        m.box(0x60717a,x,1.425,.113,w/n-.424,2.901,.185,'bd')
        if(m.near)for(let j=1;j<9;j++)m.wall(steel,x,.333*j,.232,w/n-.604,.054)
      }
    })
  }
  // At the west end of the campus the mapped Comtrade advertising
  // board sits clear of both the through lane and the site entrance.
  s.put(-3348.12,793.941,pi+.137,()=>{
    const y=s.atGround(0,0)
    m.box(steel,0,y+2.117,0,.473,5.266,.551,'d')
    m.box(dark,0,y+4.981,0,8.6,3.7,.33)
    m.box(cream,0,y+7.119,0,8.77,.158,.582)
    wordmark(m,0,y+5.611,.322,8.157,1.648)
    ink(m,'SAVSKI NASIP 7',-.623,y+3.983,.194,5.245,.426,white)
    lamp(m,amber,0,y+6.748,.28,7.946,.057)
    m.lit(()=>m.tri(white,[2.573,y+3.996,.198],[3.31,y+3.569,.198],[3.31,y+4.431,.198]))
  })
}
export default function campus(m){
  const s=site(m,-3244,858)
  headquarters(m,s)
  sports(m,s)
  school(m,s,1259371928,'G')
  school(m,s,1213794032,'M')
  telegraf(m,s)
  cafe(m,s)
  entrance(m,s)
}
