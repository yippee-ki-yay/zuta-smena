import {cos,sin,pi,tau,range} from './kit.mjs'
import {siteFrame,frame,rear,hip,sides} from './savski-common.mjs'
import {sign} from './lettering.mjs'
import {pediment} from './ornament.mjs'

// 7 Savski trg, Belgrade City Hotel. Three street planes follow the bend
// from the former hotel entrance south towards the Nemanjina junction.
const outline=[[-212.66,141.9],[-211.05,151.8],[-210.14,177.91],[-210.48,190.51],[-191.95,191.39],[-191.45,185.58],[-178.62,186.02],[-178.82,156.26],[-197.13,155.88],[-199.74,141.4]]
const wall=0xe4ce95,cream=0xf3e5c5,trim=0xe3d1aa,shade=0xb89d73,ochre=0xb78c53,roof=0x6a544f,gray=0x86827b
const iron=0x292d2d,brass=0x9e7546,amber=0xffd793,pale=0xe6f2ff

function cornice(m,w,h,d=.39){
  m.box(cream,0,h,.15,w+.161,.179,d+.251,'b')
  if(!m.near)return
  m.box(trim,0,h-.247,.12,w+.113,.344,d+.163,'b')
  m.box(shade,0,h-.419,.137,w,.068,d+.239,'b')
  m.box(cream,0,h-.517,.063,w,.097,d+.094,'b')
  m.box(0x7b6852,0,h+.102,.121,w+.159,.051,d+.283,'b')
  range(Math.floor(w/.339),-w/2+.215,w/2-.215,x=>m.box(trim,x,h-.232,.166+d/2,.126,.214,.196,'b'))
}
function planter(m,x,y,z){
  m.box(0x324830,x,y+.265,z,.709,.631,.658)
  m.ball(0x43603d,x,y+1.006,z,.509,.687,.421,9,6)
  for(let j=0;j<7;j++){
    const a=j*tau/7
    m.ball(m.shade(0x45602d,.151),x+.329*sin(a),y+1.264+.113*sin(3*a),z+.277*cos(a),.248,.378,.218,6,4)
  }
}
function balcony(m,x,y,z){
  m.box(trim,x,y,z+.581,2.987,.229,1.249,'b')
  m.box(iron,x,y+.983,z+1.172,2.936,.068,.079)
  if(!m.near)return
  m.box(cream,x,y-.137,z+.571,2.913,.069,1.197,'bt')
  m.box(iron,x,y+.272,z+1.172,2.913,.049,.064)
  for(const s of sides){
    const u=x+.971*s
    m.rod(trim,[u,y-.635,z+.094],[u,y-.251,z+.901],.137,7)
    m.rod(cream,[u-.111,y-.336,z+.925],[u+.111,y-.336,z+.925],.119,9,.119,true)
    m.box(iron,x+1.443*s,y+.983,z+.57,.086,.071,1.149)
    m.box(iron,x+1.443*s,y+.238,z+.57,.046,.062,1.149)
    for(let i=0;i<6;i++)m.box(iron,x+1.443*s,y+.554,z+.074+.193*i,.048,.845,.05)
    m.box(0x8d4636,x+.862*s,y+.951,z+1.123,.827,.241,.359)
    for(let j=0;j<6;j++){
      const c=x+s*(.513+.136*j)
      m.ball(m.shade(0x4c632e,.22),c,y+1.124,z+1.199,.128,.119+m.random()*.142,.169,7,4)
      m.ball(m.shade(j%2?0xb74840:0xde6746,.144),c+.05,y+1.228,z+1.318,.041,.049,.063,5,3)
    }
  }
  range(17,x-1.436,x+1.436,t=>m.box(iron,t,y+.571,z+1.163,.042,.91,.04))
  for(let j=0;j<3;j++){
    const u=x+.947*(j-1)
    m.arch(iron,u,y+.581,z+1.219,.219,.282,.028,.053,11,0,0,tau)
  }
}
function window(m,x,y,z,w,h,orn,bal){
  const low=bal?y-h*.5-.524:y-h*.5
  frame(m,x,(low+y+h*.5)/2,z+.129,w,y+h*.5-low,2,0xf6f0dd,0x4a5864,.219)
  if(m.near){
    for(const s of sides)m.box(cream,x+s*(w*.5+.113),(low+y+h*.5)/2,z+.079,.16,y+h*.5-low+.213,.173,'b')
    m.box(trim,x,low-.145,z+.182,w+.425,.196,.452,'b')
    m.box(cream,x,y+h*.5+.151,z+.117,w+.391,.198,.289,'b')
    if(orn===1){
      m.arch(trim,x,y+h*.5+.27,z+.369,.777,.448,.123,.312,11)
      m.arch(shade,x,y+h*.5+.292,z+.315,.656,.383,.061,.161,10)
      m.ball(cream,x,y+h*.5+.521,z+.165,.13,.148,.114,7,4)
      for(const s of sides)m.box(cream,x+s*.849,y+h*.5+.264,z+.142,.403,.134,.421,'b')
    }
    if(orn===2)pediment(m,cream,x,y+h*.5+.196,z+.314,w+.608,.427,.434,trim)
  }
  if(bal)balcony(m,x,low-.147,z+.153)
}
function pilaster(m,x){
  m.box(trim,x,9.443,.159,.389,6.826,.331,'b')
  if(!m.near)return
  m.box(cream,x,12.711,.221,.514,.361,.514,'b')
  m.box(shade,x,12.438,.211,.431,.132,.411,'b')
  for(const s of sides)m.rod(trim,[x+.116*s,6.373,.344],[x+.116*s,12.491,.344],.053,6)
}
function lintel(m,x,y,half,side=false){
  m.arch(cream,x,y,.258,half,side?.989:1.281,.138,.273,m.near?14:6,y-.073)
  if(!m.near)return
  for(let j=0;j<9;j++){
    const a=pi*(j+1)/10
    m.rod(shade,[x+(half+.147)*cos(a),y+(side?1.146:1.424)*sin(a),.183],[x+(half+.298)*cos(a),y+(side?1.462:1.697)*sin(a),.167],.026,4)
  }
  m.box(cream,x,y+(side?1.171:1.459),.258,.223,.346,.238,'b')
}
function lobby(m,x,ground){
  const b=ground(x,.33),h=3.86,r=1.117
  m.archFill(0x2a2320,x,h,.142,r,.99,11,h-b)
  lintel(m,x,h,r,true)
  m.lit(()=>sign(m,pale,'HOTEL',x,h+.115,.203,.291,.129,.001,1.167))
  if(!m.near)return
  m.box(0xcbbfa6,x,b+1.578,.247,2.191,3.061,.227,'b')
  m.box(0x624637,x,b+1.394,.377,1.372,2.598,.167,'b')
  frame(m,x,b+1.464,.443,1.106,2.138,1,brass,0x856451,.204)
  m.lit(()=>m.wall(0xfcd198,x,b+1.663,.505,.866,.072))
  m.box(iron,x,b+.105,.697,2.087,.161,1.48)
  m.box(iron,x,b+.022,1.448,2.267,.102,.336)
  m.box(brass,x,b+2.924,.395,1.297,.221,.148,'b')
  sign(m,cream,'BELGRADE CITY HOTEL',x,b+2.885,.477,.055,.156)
  // Curved wrought-iron fan canopy with alternating scalloped panes.
  const at=(a,v=0)=>[x+1.876*sin(a),b+3.16+v,.31+1.67*cos(a)]
  const n=16
  for(let j=0;j<n;j++){
    const a=-pi/2+j*pi/n,d=a+pi/n
    const pa=at(a),pb=at(d),p=[x,b+3.253,.331]
    m.tri(0xb9bdb4,p,pa,pb)
    m.tri(0xe4dac7,p,pb,pa)
    m.rod(iron,pa,pb,.041,5)
    m.rod(iron,at(a,.224),at(d,.224),.035,5)
    m.rod(iron,pa,p,.028,5)
    m.rod(iron,pa,at(a,.381),.027,5)
    m.face(0xbec4b9,at(a,.239),at(d,.239),at(d,.43),at(a,.43))
    m.ball(0xc4cabf,...at((a+d)*.5,.426),.167,.093,.134,6,4)
  }
  for(const s of sides){
    m.rod(iron,[x+1.744*s,b+2.053,.216],at(1.109*s),.061,6)
    m.rod(iron,[x+1.483*s,b+2.861,.246],[x+1.483*s,b+2.944,.636],.047,6)
    m.lit(()=>m.drum(amber,x+1.483*s,b+2.623,.627,.096,.342,6,.148))
    m.drum(iron,x+1.483*s,b+2.865,.627,.184,.142,6,.058)
  }
  m.box(0x182a57,x+1.473,b+1.927,.208,.69,.47,.163,'b')
  sign(m,pale,'САВСКИ',x+1.473,b+1.99,.307,.079)
  sign(m,pale,'ТРГ 7',x+1.473,b+1.814,.307,.095)
}
function centre(m,b){
  m.archFill(iron,0,3.926,.077,1.174,1.012,14,3.872-b)
  lintel(m,0,3.926,1.176,true)
  if(!m.near)return
  m.reflect(()=>m.archFill(0x3a415a,0,3.924,.115,1.128,.98,11,1.03))
  m.wall(0x272a2b,0,b+1.446,.202,2.152,2.911)
  for(let j=-1;j<=1;j++){
    m.box(iron,j*1.026,b+1.459,.246,.091,2.628,.127)
    m.arch(j?0x8f8c82:0xb6af97,0,b+1.285,.241,.611+.136*j,.664+.086*j,.029,.036,19,0,0,tau)
  }
  for(let j=0;j<12;j++){
    const a=tau*j/12
    m.arch(iron,.537*sin(a),3.858+.469*cos(a),.196,.438,.343,.051,.047,12,0,0,tau)
  }
  m.box(0x6d6861,0,b+.064,.372,2.873,.222,.811,'b')
  for(const s of sides)planter(m,1.634*s,b,.571)
}
function display(m,x,b,restaurant){
  const r=2.114,h=3.768
  const base=restaurant?0x653135:0x29263f
  m.archFill(base,x,h,.146,r,1.285,m.near?16:7,h-b)
  lintel(m,x,h,r)
  const word=restaurant?'SAVAMALA':'ADMIRAL CLUB'
  m.lit(()=>sign(m,restaurant?0xffe7c4:0xb8cdfc,word,x,h+.073,.26,restaurant?.326:.256,.118,restaurant?.081:0,1.21))
  if(!m.near)return
  m.box(iron,x,3.497,.237,r*2,.213,.251,'b')
  m.box(0x524539,x,b+.231,.269,4.213,.491,.403,'b')
  for(let j=0;j<4;j++){
    const u=x+(j-1.5)*1.02
    frame(m,u,(3.344+b)/2,.236,.962,3.28-b,1,iron,restaurant?0x80513e:0x3a3548,.174)
    if(restaurant)m.lit(()=>m.wall(0xefbd84,u,2.953,.321,.828,.527))
  }
  if(restaurant){
    for(const s of sides){
      m.box(iron,x+s*.13,1.427,.382,.081,.703,.118)
      planter(m,x+s*1.774,b,.741)
    }
    m.box(iron,x-.163,b+.113,.694,2.536,.287,1.256,'b')
  }else{
    m.arch(ochre,x,1.012,.366,.571,.421,.084,.051,12)
    m.box(0x5f595a,x,b+.478,.404,4.156,.958,.416,'b')
  }
}
function portal(m,w,h,front){
  m.box(0xa8a399,0,-.288,.064,w,2.773,.234,'b')
  m.box(gray,0,1.136,.094,w,.073,.289,'b')
  m.box(trim,0,5.818,.113,w,.308,.303,'b')
  m.box(cream,0,6.079,.163,w,.142,.484,'b')
  if(m.near){
    for(let j=0;j<22;j++){
      const y=1.444+.499*j
      if(y>5.442&&y<6.247)continue
      m.wall(shade,0,y,.019,w,.031)
    }
  }
  cornice(m,w,13.77)
  if(front){
    for(let i=-3;i<=3;i++){
      const x=[-10.967,-7.059,-3.791,0,3.791,7.059,10.967][i+3]
      const balcony=i===0||Math.abs(i)===3
      if(balcony){
        m.box(wall,x,9.833,.119,3.841,7.581,.318,'b')
        m.box(wall,x,14.82,.119,3.853,3.67,.314,'b')
      }
      const z=balcony?.295:.032
      window(m,x,7.681,z,1.463,2.234,1,balcony)
      window(m,x,11.219,z,1.479,2.287,i===0?2:0,balcony)
      window(m,x,15.262,z,1.536,2.01,0,false)
    }
    for(const p of [-8.791,-5.417,-1.912,1.912,5.417,8.791])pilaster(m,p)
    centre(m,h())
    display(m,-5.782,h(-5.782),true)
    display(m,5.782,h(5.782),false)
    lobby(m,10.937,h)
    m.archFill(0x6c5439,-10.939,3.881,.225,1.035,.964,11,4.07)
    lintel(m,-10.939,3.881,1.052,true)
    frame(m,-10.939,1.591,.324,1.886,3.206,2,ochre,0x444950,.127)
    cornice(m,w,16.915,.248)
    return
  }
  const count=3
  range(count,-w*.335,w*.335,(x,j)=>{
    const b=h(x),r=Math.min(1.293,w*.119)
    m.archFill(0x404143,x,3.809,.177,r,1.035,12,3.93-b)
    lintel(m,x,3.809,r,true)
    frame(m,x,1.85+b*.5,.242,1.867,3.411-b,2,j?iron:ochre,0x564f45,.175)
    m.box(iron,x,3.048,.329,2.212,.505,.368,'b')
    if(m.near&&j!==2)m.wall(0xcdbdab,x,3.036,.532,2.059,.246)
    for(let k=0;k<2;k++)window(m,x,7.717+3.539*k,.053,1.41,2.25,k===0?1:0,false)
    if(j!==0)pilaster(m,x-w/6)
  })
}
function star(m,x,y,z,r){
  const p=j=>[x+sin(j*pi/5)*r*(j%2?.438:1),y+cos(j*pi/5)*r*(j%2?.438:1),z]
  for(let j=0;j<10;j++)m.tri(0xb9d6ff,[x,y,z],p(j+1),p(j))
}
function billboard(m){
  for(const x of [-7.97,-4.23,-1.97,1.661,4.457,7.241]){
    m.box(iron,x,17.645,-.754,.07,1.417,.067)
    m.rod(iron,[x,18.226,-.754],[x,17.618,-3.277],.041,5)
  }
  m.box(iron,0,17.382,-.728,17.096,.11,.093)
  m.lit(()=>{
    sign(m,0xc3ddff,'BELGRADE CITY HOTEL',0,17.569,-.671,.803,.145,0,1.083)
    for(const i of [-1.5,-.5,.5,1.5])star(m,i*.829,i*i<1?19.077:18.674,-.653,.378)
  })
}
export default function hotel(m){
  const {pts,face}=siteFrame(m,[-210.595,164.855],outline)
  m.plan(wall,pts,-2.131,13.792,0x735e52)
  face(0,(w,h)=>portal(m,w,h,false))
  face(2,(w,h)=>portal(m,w,h,false))
  face(1,(w,h)=>{
    m.box(wall,0,15.286,-6.381,w,3.143,12.74,'td')
    portal(m,w,h,true)
    hip(m,roof,0,17.049,-6.387,w+.643,13.517,2.524,4.812)
    m.at(0,0,-12.773,pi,()=>{
      for(let i=-3;i<=3;i++)frame(m,i*3.372,15.469,0,1.676,1.876)
    })
    billboard(m)
  })
  rear(m,face,[3,5,6,7,8,9],3,3.696,3.817)
  for(const i of [0,2])face(i,w=>{
    hip(m,roof,0,13.876,-5.283,w,10.883,1.822,1.056)
    if(m.near&&i===0)for(const s of sides){
      m.box(trim,2.242*s,14.845,-1.52,1.497,1.893,2.123)
      frame(m,2.242*s,14.884,-.469,1.132,1.321)
      m.gable(iron,2.242*s,15.787,-.179,1.731,.446,2.86,iron)
    }
  })
}
