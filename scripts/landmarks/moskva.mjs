import {pi,tau,rad,range} from './kit.mjs'
import {sign} from './lettering.mjs'
import {cupola} from './ornament.mjs'

const walls=0xe9cb98,cream=0xf7dcac,cedar=0x58372d,trim=0x957b5d,green=0x417147,deep=0x224731
const brown=0x673e36,roof=0x396447,lead=0x413c39,gold=0xd8a553,glass=0x76919e
const signs=[-1,1]
const outer=[[9.28,0],[21.79,-42.54],[-14.17,-46.76],[-9.28,0]]
const lightCourt=[[4.7,-23.79],[-.52,-22.54],[-1.36,-41.31],[8.63,-40.21]]
function tile(m,p,q,r,s){
  m.dressed(()=>m.face(0xa0bb8d,p,q,r,s),5)
}
function window(m,x,y,z,w,h,detailed=true) {
  const col=m.shade(y<6?0x414949:glass,.161)
  m.wall(cedar,x,y,z+.034,w+.143,h+.158)
  m.reflect(()=>m.wall(col,x,y,z+.064,w,h))
  if(!m.near)return
  m.wall(cedar,x,y+.181*h,z+.095,w,.085)
  m.wall(cedar,x,y-.15*h,z+.106,.071,h*.675)
  m.box(trim,x,y-h/2-.086,z+.067,w+.216,.076,.171,'b')
  if(detailed) {
    range(4,-w*.37,w*.37,u=>m.wall(cedar,x+u,y+h*.347,z+.097,.019,h*.291))
    range(2,y+h*.289,y+h*.398,v=>m.wall(cedar,x,v,z+.096,w,.019))
    m.wall(cedar,x,y-h*.366,z+.099,w,.026)
  }
}
function ceramic(m,x,y,z,w,h){
  m.wall(green,x,y,z+.036,w,h)
  if(!m.near)return
  const n=Math.max(1,Math.round(w/.573))
  for(let i=0;i<n;i++){
    const u=x+(i+.5-n/2)*w/n
    m.arch(deep,u,y,z+.104,.177,.176,.061,.062,6,0,pi*.13,pi*1.7)
    m.ball(0x618764,u+.028,y+.018,z+.086,.082,.085,.053,5,3)
  }
}
function facade(m,w,n,main,cafe,back=false){
  const h=main?22.76:25.313
  const ground=cafe?brown:0xbc8e80
  m.box(ground,0,.864,.064,w,13.282,.16,'b')
  m.box(cedar,0,7.76,.162,w,.331,.372,'b')
  m.wall(green,0,8.361,.116,w,.838)
  m.box(cream,0,21.651,.062,w,.718,.124,'b')
  if(!back)ceramic(m,0,21.651,.103,w-.231,.557)
  m.box(lead,0,h,.038,w+.17,.213,.481)
  const dx=w/n
  if(!main){
    range(n,-w/2+dx/2,w/2-dx/2,(x,j)=>{
      if(cafe){
        window(m,x,4.251,.164,Math.min(1.825,dx*.731),5.489)
        m.box(0xb09473,x,1.448,.209,dx-.112,.164,.199,'b')
      } else {
        for(const y of [1.337,5.514])window(m,x,y,.155,dx*.548,2.174,false)
      }
      for(const y of [10.741,15.328,19.69,23.528])window(m,x,y,.017,Math.min(1.299,dx*.511),y<23?2.747:1.992,j%3===0)
      if(!back&&j%3===1){
        m.box(cream,x,25.328,.159,dx*2.626,.367,.596,'b')
        m.gable(walls,x,25.521,.39,dx*2.637,.792,1.91,green)
        m.box(green,x,12.924,.072,dx*2.463,.71,.155,'b')
        if(m.near)for(const s of signs)m.box(cream,x+s*dx*1.324,17.007,.058,.164,16.599,.232,'b')
      }
    })
    return
  }
  for(const s of signs) {
    window(m,s*5.528,4.283,.176,1.729,5.376)
    window(m,s*8.676,4.325,.177,1.45,5.427)
    for(const y of [10.485,15.365,19.655])window(m,s*5.661,y,.023,1.273,y>19?2.365:2.813)
    m.wall(green,s*5.639,12.933,.075,2.84,1.381)
    m.box(cream,s*4.01,15.049,.114,.227,12.89,.243,'b')
    window(m,s*2.443,19.816,.244,1.17,2.336)
  }
}
function bay(m,x,z,angle){
  m.at(x,0,z,angle,()=>{
    m.drum(walls,0,16.726,0,1.263,17.81,8,1.263,pi/8,false)
    m.drum(green,0,8.341,0,1.345,.895,8,1.345,pi/8,false)
    m.drum(deep,0,12.971,0,1.277,1.418,8,1.277,pi/8,false)
    m.drum(green,0,21.745,0,1.304,.768,8,1.304,pi/8,false)
    m.radial(8,1.179,0,i=>{
      if(i>2&&i<6)return
      for(const [y,h] of [[10.552,2.866],[15.474,2.839],[19.748,2.38],[23.55,2.349]])window(m,0,y,.023,.514,h,false)
      if(m.near){
        ceramic(m,0,13.014,.063,.821,.842)
        m.arch(deep,0,17.861,.091,.21,.234,.069,.053,8,0,pi,tau)
      }
    })
    m.drum(deep,0,25.224,0,1.273,.284,8,1.273,pi/8,false)
    m.drum(roof,0,25.688,0,1.31,.722,8,.916,pi/8,false)
    cupola(m,0x74a390,0,26.001,0,.907,.822,8)
    m.drum(lead,0,27.563,0,.041,1.645,7)
    m.ball(lead,0,26.837,0,.181,.199,.181,7,4)
  })
}
function parapet(m) {
  m.box(walls,0,15.892,.084,8.13,15.42,.242,'b')
  m.box(cream,0,21.739,.172,8.31,.867,.28,'b')
  m.gable(cream,0,23.629,.269,4.748,.883,1.44,deep)
  m.archFill(glass,0,22.262,.252,1.42,1.209,12)
  m.arch(cedar,0,22.264,.336,1.437,1.307,.122,.215,12)
  m.arch(green,0,22.247,.404,1.656,1.492,.111,.193,14)
  for(const s of signs){
    m.box(cedar,.488*s,22.896,.284,.076,1.153,.095,'b')
    m.at(s*2.376,0,.11,0,()=>{
      m.drum(walls,0,13.405,0,1.422,9.874,6,1.422,pi/6,false)
      m.drum(deep,0,18.344,0,1.561,.144,6,1.561,pi/6,false)
      m.drum(cream,0,18.854,0,1.476,.923,6,1.476,pi/6,false)
      m.drum(lead,0,19.284,0,1.557,.136,6,1.557,pi/6,false)
      m.radial(6,1.267,0,i=>{
        if (i>1&&i<5)return
        for(const y of [10.637,15.517])window(m,0,y,0,i===0?1.065:.43,2.882,i===0)
        m.wall(green,0,13.004,.035,1.176,1.319)
        m.ball(deep,0,18.831,.072,.142,.153,.068,6,4)
      })
    })
    m.box(deep,s*.891,20.201,.218,.124,2.211,.161)
  }
  for(const y of [19.13,21.242])m.box(green,0,y,.248,1.901,.121,.193,'b')
  m.archFill(trim,0,16.398,.284,.63,.617,10,2.049)
  m.arch(deep,0,16.398,.336,.648,.623,.091,.117,11,2.059)
  m.ball(cream,0,15.984,.378,.191,.249,.183,7,4)
  m.drum(cream,0,15.192,.393,.362,1.389,8,.181)
  m.box(deep,0,14.39,.386,1.486,.143,.464)
  if(!m.near)return
  range(6,-3.48,3.48,x=>{
    m.arch(green,x,21.861,.362,.487,.251,.091,.068,9,0,pi,tau)
    m.ball(deep,x,21.854,.331,.093,.114,.104,7,3)
  })
  for(let j=0;j<5;j++){
    m.ball(deep,0,9.763+j*.881,.311,.127,.19,.131,8,4)
    for(const s of signs)m.ball(green,s*.381,9.838+j*.876,.288,.362,.124,.099,7,4,0,s*.517)
  }
}
function entrance(m){
  const granite=0xc2b5a9
  m.box(brown,0,8.251,.801,7.551,1.541,1.697)
  m.box(lead,0,8.96,.841,7.599,.116,1.696)
  m.box(lead,0,3.814,.264,4.653,5.417,.31,'b')
  m.reflect(()=>m.wall(0x353332,0,3.636,.483,4.123,4.024))
  m.box(gold,0,5.819,.281,4.324,.174,.557)
  for(const x of [-1.911,-.578,.578,1.911])m.box(gold,x,3.574,.524,.109,4.416,.098)
  m.box(cedar,0,6.557,1.322,5.364,1.263,2.573)
  m.box(0xd6a347,0,6.578,2.531,5.288,.669,.253)
  m.box(gold,0,7.255,1.311,5.413,.162,2.585)
  range(9,-2.511,2.511,x=>m.box(cedar,x,6.561,2.669,.044,.654,.077))
  sign(m,0xffda92,'HOTEL MOSKVA',0,5.934,2.634,.242,.108,0,1.037)
  const steps=m.near?11:3
  for(let j=0;j<steps;j++) {
    const h=-.097+1.879*(j+1)/steps
    const d=5.391-3.619*j/steps
    m.box(granite,0,h-1.722,d/2,9.707,3.451,d)
    m.box(0x83102a,0,h-.072,d/2,1.993,.198,d+.061)
  }
  for(const s of signs){
    const x=s*4.552
    m.rod(gold,[x,1.183,5.538],[x,2.817,1.676],.046,7)
    range(8,1.71,5.441,(z,i)=>{
      const y=1.81-.217*i
      m.rod(lead,[x,y,z],[x,y+1.01,z],.039,5)
      m.ball(gold,x,y+1.047,z,.074,.089,.071,6,4)
    })
    m.drum(lead,s*5.162,.398,1.916,.381,.983,8,.587)
    m.ball(0x395434,s*5.162,1.516,1.916,.717,.684,.717,9,6)
  }
}
function crown(m){
  tile(m,[-9.297,22.782,.151],[9.297,22.782,.151],[6.076,28.795,-5.54],[-6.076,28.795,-5.54])
  m.face(roof,[-6.076,28.795,-5.54],[6.076,28.795,-5.54],[7.386,28.795,-41.161],[-6.321,28.795,-41.161])
  for(const s of signs){
    const a=[s*9.295,22.778,.142],b=[s*6.071,28.786,-5.541]
    const c=[s<0?-14.247:21.863,25.377,s<0?-46.878:-42.66],d=[s<0?-6.317:7.394,28.791,-41.163]
    if(s>0)tile(m,a,c,d,b);else tile(m,a,b,d,c)
    m.rod(green,a,b,.114,7)
    m.lathe(lead,s*6.096,28.717,-5.473,[[.777,-.601],[.764,1.775],[.83,1.842],[.819,2.054],[.111,6.185],[0,6.852]],8,pi/8,false)
    m.rod(lead,[s*3.595,28.822,-5.46],[s*3.595,31.432,-5.46],.041,6)
  }
  m.box(lead,0,29.131,-5.493,8.267,.041,.081)
  m.box(lead,0,30.692,-5.493,5.611,.036,.066)
  for(const [word,y,h] of [['ХОТЕЛ',30.743,1.025],['МОСКВА',29.193,1.216]]){
    sign(m,0x433e37,word,.04,y,-5.407,h,.123,0,1.056)
    sign(m,0xf9ead8,word,0,y+.056,-5.276,h,.084,0,1.056)
  }
}
function sidewalkCafe(m,w){
  if(!m.near)return
  m.box(0x78523e,0,-.273,1.713,w*.869,.912,3.359)
  range(8,-w*.38,w*.38,(x,i)=>{
    const z=2.358
    m.drum(lead,x,1.548,z,.052,3.218,6)
    m.drum(deep,x,3.476,z,1.969,.639,8,.081)
    m.drum(0x36553e,x,3.116,z,1.983,.193,8)
    m.drum(0x937c5b,x,1.002,z,.673,.094,9)
    for(const s of signs){
      m.box(0x604439,x+s*.963,.549,z,.536,.171,.561)
      m.box(0x674937,x+s*1.214,.789,z,.065,.673,.563)
      for(const k of signs)m.box(lead,x+s*.958,.324,z+k*.219,.416,.413,.054)
    }
    m.box(0x85533a,x,.513,3.195,3.296,.589,.326)
    m.ball(0x496437,x,.912,3.204,1.536,.319,.266,7,4)
  })
}
export default function moskva(m) {
  m.at(-7.61,0,-20.57,156.555*rad,()=>{
    m.plan(walls,outer,-7.341,22.787,roof,[lightCourt])
    for(let j=0;j<3;j++){
      const [x,z]=outer[j],[X,Z]=outer[j+1]
      const w=Math.hypot(x-X,z-Z)
      const a=Math.atan2(Z-z,X-x)
      m.at((x+X)/2,0,(z+Z)/2,a,()=>{
        m.box(walls,0,23.861,-.46,w,2.934,.933)
        facade(m,w,j===1?11:16,false,j===2,j===1)
        if(j===2)m.at(0,.865,0,0,()=>sidewalkCafe(m,w))
      })
    }
    facade(m,18.561,4,true,true)
    parapet(m)
    entrance(m)
    for(const k of signs)bay(m,k*8.384,-.312,-k*.576)
    crown(m)
  })
}
