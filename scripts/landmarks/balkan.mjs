import {rad,range} from './kit.mjs'
import {sign} from './lettering.mjs'
import {shop} from './storefront.mjs'
const cream=0xf3e5d3,roof=0x78746b
const wall=0xe1d3bd,frame=0xf8eee1,stone=0xeddfc8,trim=0xd1bda7,shade=0xad9481,lead=0x525252
const glass=0x526271, charcoal=0x343738, bronze=0x446458, dark=0x292825, brass=0x947758
const signs=[-1,1]
const plan=[[-27.938,5.511],[18.39,5.439],[27.961,-1.511],[27.895,-5.442],[-20.312,-5.511],[-20.371,-1.584],[-27.937,-1.558]]
function windows(m,x,y,z,w,h,arc=false,detail=true){
  m.wall(shade,x,y,z+.02,w+.183,h+.174)
  m.reflect(()=>m.wall(m.shade(glass,.13),x,y,z+.056,w,h))
  if(arc){
    m.archFill(shade,x,y+h*.5,z+.028,w*.543,w*.427,10)
    m.reflect(()=>m.archFill(glass,x,y+h*.5,z+.059,w*.5,w*.371,10))
    m.wall(frame,x,y+h*.49,z+.086,w,.081)
  }
  if(!m.near)return
  m.wall(frame,x,y,z+.082,.091,h)
  m.wall(frame,x,y+.223*h,z+.084,w,.082)
  for(const s of signs)m.wall(frame,x+s*w*.488,y,z+.089,.048,h)
  if(!detail)return
  m.box(stone,x,y-h*.5-.099,z+.126,w+.298,.111,.272,'b')
  m.box(0xb79c89,x,y-h*.5-.188,z+.085,w+.167,.087,.169,'b')
}
function terrace(m,w,n){
  const pitch=w/n
  m.box(charcoal,0,3.984,.077,w,.743,.293,'b')
  range(n,-w/2+pitch*.5,w/2-pitch*.5,(x,i)=>{
    const span=pitch*.844
    m.reflect(()=>m.wall(0x373b3c,x,1.831,.079,span,3.721))
    m.box(lead,x,3.611,.312,span,.479,.737,'b')
    if(!m.near)return
    m.box(dark,x,3.429,.737,span,.287,.133,'b')
    m.box(charcoal,x,3.528,.823,span,.31,.062,'b')
    sign(m,frame,'HOTEL BALKAN',x,3.459,.879,.132,.127)
    for(const s of signs){
      m.box(dark,x+s*.49*span,1.692,.146,.107,3.582,.184,'bd')
      m.wall(brass,x+s*.089*span,1.606,.115,.042,3.467)
    }
    m.wall(dark,x,2.839,.133,span,.093)
    m.box(lead,x,.294,.144,span,.412,.211,'b')
    if(i===0||i===n-1)return
    m.drum(lead,x,.442,1.779,.077,.696,7)
    m.drum(0x806350,x,.846,1.779,.504,.077,12)
    m.box(frame,x,.918,1.731,.122,.119,.104)
    for(const s of signs){
      m.box(charcoal,x+s*.778,.465,1.766,.493,.09,.526)
      m.box(charcoal,x+s*.996,.704,1.766,.057,.462,.496)
      for(const k of signs)m.box(lead,x+s*.776,.164,1.766+k*.233,.434,.568,.041)
    }
    m.box(charcoal,x,.319,2.941,pitch-.056,.822,.469)
    m.ball(0x48623a,x,.861,2.947,pitch*.48,.22,.291,9,4)
    range(6,-pitch*.439,pitch*.439,p=>m.ball(m.shade(i%2?0xcf665c:0xf4c99b,.131),x+p,1.095+.094*m.random(),2.93,.119,.085,.103,6,4))
  })
}
function relief(m,w,n,main){
  const pitch=w/n
  m.dressed(()=>m.box(stone,0,11.616,.128,w,13.389,.363,'b'),3)
  m.box(stone,0,4.722,.441,w+.328,.331,.927,'b')
  m.box(trim,0,4.992,.458,w+.384,.168,.935,'b')
  m.box(stone,0,6.056,.811,w+.086,.118,.19,'b')
  m.box(stone,0,8.594,.66,w+.302,.963,.339,'b')
  m.box(shade,0,9.077,.734,w+.416,.063,.361,'b')
  m.box(0xcfbfa9,0,15.892,.276,w+.313,.386,.433,'b')
  m.box(trim,0,16.313,.409,w+.616,.242,.73,'b')
  m.box(stone,0,16.577,.53,w+.866,.304,.888,'b')
  m.box(shade,0,16.781,.539,w+1.12,.111,1.168,'b')
  range(n,-w/2+pitch/2,w/2-pitch/2,(x,i)=>{
    for(const y of [6.944,10.797,14.338,17.998]){
      windows(m,x,y,.377,1.197,1.533)
    }
    if(!m.near)return
    m.box(0xe8d6be,x,12.421,.363,1.094,.823,.181,'b')
    m.tri(0xc8b29a,[x-.5,12.837,.461],[x+.5,12.039,.461],[x+.5,12.837,.461])
    range(5,x-.755,x+.755,u=>m.lathe(stone,u,5.039,.821,[[.104,0],[.083,.258],[.115,.416],[.066,.863],[.092,.964]],7))
  })
  range(n+1,-w/2,w/2,x=>{
    m.box(0xe1cdb8,x,12.496,.379,.391,6.667,.214,'b')
    m.box(trim,x,6.848,.519,.416,3.681,.429,'b')
    m.box(cream,x,5.498,.715,.643,1.081,.385,'b')
    if(!m.near)return
    range(4,x-.168,x+.168,k=>m.box(stone,k,7.084,.742,.062,2.131,.087,'b'))
    m.ball(shade,x,17.191,.819,.349,.292,.297,7,5)
    m.drum(trim,x,17.471,.824,.103,.394,8,.186)
    m.ball(stone,x,17.574,.825,.204,.238,.191,8,5)
  })
  if(m.near){
    range(n*6,-w/2+.096,w/2-.096,u=>m.box(cream,u,16.166,.489,.126,.249,.293,'b'))
    if(main){
      sign(m,0x76513f,'ЗАДУЖБИНА',0,8.655,.861,.239,.108)
      sign(m,0x76513f,'САМУИЛА И ГОЛУБА ЈАНИЋА ИЗ МАВРОВА',0,8.298,.861,.191,.098,0,1.011)
      for(const s of signs){
        const x=(w/2-.112)*s
        m.ball(bronze,x,6.418,.765,.241,.276,.212,8,6)
        m.ball(bronze,x,6.783,.773,.119,.173,.132,8,6)
        m.rod(bronze,[x,6.394,.761],[x,6.689,.769],.132,6,.093)
      }
    }
  }
}
function parapet(m,w,n,main){
  m.box(trim,0,19.851,.084,w,.352,.251,'b')
  m.box(stone,0,20.104,.132,w+.041,.117,.343,'b')
  if(m.near)range(Math.round(w/.332),-w/2+.128,w/2-.128,x=>m.box(cream,x,19.779,.213,.136,.173,.169,'b'))
  m.box(lead,0,24.39,.084,w+.066,.164,.237,'b')
  if(main){
    for(const s of signs){
      windows(m,s*4.715,20.721,.123,.986,1.089,true)
      m.wall(shade,s*4.716,22.651,.112,1.216,.588)
      if(m.near)range(6,-.484,.484,k=>m.drum(stone,s*4.716+k,22.656,.153,.047,.581,6))
    }
    m.archFill(shade,0,20.251,.08,1.691,1.423,15)
    m.reflect(()=>m.archFill(glass,0,20.276,.122,1.55,1.23,14))
    if(m.near){
      m.wall(frame,0,21.18,.177,1.616,.067)
      m.wall(frame,0,20.746,.177,.074,1.051)
      for(const s of signs)m.wall(frame,s*.807,20.737,.17,.083,1.025)
      m.gable(stone,0,24.402,.173,w*.733,.642,.424,lead)
      m.box(wall,0,24.326,-.168,w*.749,.327,.553)
      for(const s of signs){
        m.rod(lead,[s*w*.393,24.421,.206],[0,25.059,.206],.056,5)
        m.box(lead,s*3.617,24.911,-.094,.081,1.467,.118)
      }
      m.box(lead,0,24.983,-.067,10.997,.097,.139)
      sign(m,0x484644,'HOTEL BALKAN',.049,25.019,.061,.791,.183,0,1.021)
      sign(m,cream,'HOTEL BALKAN',0,25.089,.128,.791,.131,0,1.021)
    }
  }else if(n>=1){
    const pitch=w/n
    range(n,-w/2+pitch*.5,w/2-pitch*.5,x=>windows(m,x,20.68,.089,.992,1.046,true,false))
  }
}
export default function balkan(m){
  m.at(0,.117,0,28.93*rad,()=>{
    m.dressed(()=>m.plan(wall,plan,-4.151,24.427,roof),2)
    for(let i=0;i<plan.length;i++){
      const [x,z]=plan[i],[X,Z]=plan[(i+1)%plan.length]
      const w=Math.hypot(X-x,Z-z)
      m.at((x+X)/2,0,(z+Z)/2,Math.atan2(Z-z,X-x),()=>{
        if(i===0||i===1){
          const main=i===1
          terrace(m,w,main?3:12)
          parapet(m,w,main?3:16,main)
          if(main)relief(m,7.847,3,true)
          else{
            relief(m,31.833,11,false)
            for(const s of signs)for(const u of [18.41,21.331])for(const y of [6.937,10.827,14.346,17.977])windows(m,s*u,y,.078,1.231,1.49)
          }
          return
        }
        if(i===2)m.at(0,.221,-.018,0,()=>shop(m,w,'ПАПИЋ',2,0x363439,0xfce4b2,.942,'jewelry'))
        const n=Math.max(1,Math.round(w/3.013))
        parapet(m,w,n,false)
        range(n,-w*.468+w/n/2,w*.468-w/n/2,u=>{
          for(const y of [6.937,10.827,14.346,17.977])windows(m,u,y,.077,1.201,1.482,false,false)
        })
      })
    }
    m.box(lead,-4.332,24.815,0,22.573,.934,5.961)
    m.box(0x9c9488,6.849,25.172,-1.514,3.447,1.371,3.229)
    for(const x of [8.901,9.481,10.173])m.box(0xdcd7c8,x,25.693,-.469,.273,2.721,.223)
  })
}
