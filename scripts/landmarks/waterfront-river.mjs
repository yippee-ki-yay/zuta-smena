import {pi,tau,cos,sin,range} from './kit.mjs'
import {walk} from './waterfront-plan.mjs'
import {along,ground,lit,record,glassPane,strip,panels,treeBed,pave,lamp,plant,bench,rail,
  chalk,cream,black,glass,steel,white,silver,warm,brass,sand,wood,stone,sides} from './waterfront-kit.mjs'
import {retail,edge} from './waterfront-mall.mjs'

function terraceTable(m,x,z,umbrella,accent){
  const y=ground(m,x,z)
  m.at(x,y,z,0,()=>{
    m.drum(black,0,.034,0,.321,.057,7)
    m.drum(black,0,.375,0,.061,.742,6)
    m.drum(accent,0,.754,0,.555,.076,9)
    if(umbrella){
      m.drum(wood,0,1.532,0,.054,3.096,6)
      m.lathe(accent,0,0,0,[[1.845,2.41],[1.845,2.509],[.88,2.79],[.06,3.163]],8,pi/8,false)
      m.drum(black,0,3.149,0,.063,.107,6)
      for(let k=0;k<8;k++){
        const a=tau*k/8+pi/8
        m.rod(steel,[0,2.874,0],[1.805*sin(a),2.45,1.805*cos(a)],.023,3)
      }
    }
    for(const k of sides)m.at(k*.831,0,0,-k*pi/2,()=>{
      m.box(0x5d5246,0,.453,0,.481,.081,.446)
      m.box(accent,0,.788,-.196,.461,.323,.074)
      for(const d of sides){
        m.box(0x443831,d*.198,.466,-.186,.042,.912,.047)
        m.box(0x443831,d*.198,.236,.182,.042,.455,.047)
      }
    })
    record(m,0,0,2.1,1.06,.834)
  })
}
// Distinct restaurants mapped to the surveyed shop edges facing the Sava.
function riverShop(m,w,name,c,style,tex){
  const post=style%2?0x88796a:0xbeb39f
  const top=style===2?16.335:16.918
  m.box(c,0,9.17,.133,w,17.72,.24,'b')
  glassPane(m,0,4.65,9.713,.299,w-.93,Math.round(w/1.831),0x425768,black,8.511)
  glassPane(m,0,10.5,top,.299,w-.937,Math.round(w/2.1),0x394f5a,steel,14.24)
  strip(m,cream,0,4.681,2.744,w,.506,2.847)
  strip(m,post,0,10.075,.91,w,.79,1.063)
  strip(m,post,0,17.457,.887,w,1.127,1.121)
  for(const k of sides)strip(m,post,k*(w/2-.405),10.935,.91,.818,13.116,1.17)
  retail(m,0,w-.44,name,tex,.254,{top:3.15,dark:c})
  if(!m.near)return
  if(style===1||style===2){
    // Red cedar brise-soleil and the fixed curtain-wall spandrel.
    for(let j=0;j<(style===2?18:12);j++)
      strip(m,m.shade(0x895334,.174),0,10.821+j*.299,.731,w-1.207,.182,.285)
  }else{
    strip(m,chalk,0,14.183,.488,w-1.5,.338,.269)
    range(Math.round(w/3.52),-w*.411,w*.411,x=>strip(m,silver,x,13.99,.617,.169,6.591,.379))
  }
  m.reflect(()=>m.wall(0x6f888f,0,5.652,2.618,w-.353,1.16))
  rail(m,0,2.706,5.046,w-.201,1.238,Math.round(w/1.85))
  const dark=style===1?0x40362c:0x252e31
  const shade=style===2?0xd1b48a:style===3?0xded4c1:dark
  const out=style%2?4.25:5.46
  m.box(shade,0,3.365,out/2,w-.45,.183,out,'b')
  m.box(dark,0,3.18,out-.06,w-.36,.338,.113)
  for(const k of sides){
    const x=k*(w/2-.596),y=ground(m,x,out)
    m.box(dark,x,(y+3.24)/2,out-.224,.137,3.395-y,.147)
    record(m,x,out-.224,.15,.15,3.26-y)
  }
  lit(m,white,name,0,3.069,out+.017,Math.min(.196,(w-1)/name.length),.113,1.303)
  const chairs=Math.min(4,Math.max(1,Math.floor(w/4.7)))
  for(let i=0;i<chairs;i++){
    const x=(i-(chairs-1)*.5)*(w-1)/chairs
    terraceTable(m,x,out-1.612,false,0xb79366)
    if(style===1||style===3)terraceTable(m,x,out+1.19,true,style===1?0xddcda9:0xe2e1d9)
    m.lit(()=>m.drum(warm,x,3.239,out*.476,.187,.098,7))
  }
  if(w>10)for(const k of sides)plant(m,k*(w*.5-.9),out+.49,.89,dark)
}
export function bank(m,north){
  const dates=north?[
    [72,73,'XYZ',0x52423b,1,21],[75,78,'MIAMAYA',0x645146,0,40],
    [78,80,'MALO RIBARSKO SELO',0x624938,3,50],
    [80,81,'CROSS',0x383434,2,49],[81,83,'W',0x444140,1,51],
    [83,85,'COTTO',0x534039,0,54],[86,87,'GIULIA',0x49473e,1,52],[87,88,'KOLO',0x414134,3,50]
  ]:[
    [94,95,'MIYA',0x363535,3,55],[95,96,'MOMI',0x405864,1,51],
    [97,100,'MONUMENT',0x544533,0,50],[100,101,'SHANGRI LA',0x404943,2,49],
    [101,102,'SUPREME',0x372e2b,1,54],[102,105,'TISI',0x453c3a,0,53],
    [106,107,'BOTTEGA',0x35392d,3,51],[107,108,'',0x454d43,2,50]
  ]
  for(const [i,j,name,base,s,t] of dates)edge(m,i,j,w=>riverShop(m,w,name,base,s,t))
}
// The quayside path bends back in towards the mall by the Gazela ramps.
export function promenade(m,north){
  for(let i=north?8:4;i<(north?12:8);i++)along(m,walk[i],walk[i+1],w=>{
    if(!m.near)return
    const n=Math.ceil(w/2.9)
    pave(m,0,0,w,7.72,0xaba79d,.048,n,6)
    for(const k of sides)pave(m,0,k*3.771,w,.183,0x665e51,.064,n,1)
    const steps=Math.max(1,Math.round(w/10.72))
    for(let j=0;j<steps;j++){
      const u=w*((j+.5)/steps-.5)
      if(i===4&&j===0)continue
      treeBed(m,u,-2.4,6.13+m.random()*1.76,2.013,2.183,j%2===1)
      if(j%2===0)bench(m,u+2.73,-2.48,2.208,pi)
      if(j%2&&i!==6)lamp(m,u+1.91,2.811,4.56,.814)
    }
  })
}

