// Czech Embassy, Bulevar kralja Aleksandra 22. Alojz Mezera's façade is
// organised in nine narrow bays, flanked by two broad three-light groups.
// The full footprint preserves the rounded rear stair and both courtyard wings.
import {tau,sin,cos,range} from './kit.mjs'
import {pane,plate,directions,rear,label} from './bulevar-detail.mjs'
const plan=[[25.242,-35.986],[11.49,-36.084],[11.518,-27.128],[11.543,-21.211],[11.565,-16.413],[6.703,-16.373],[6.671,-22.978],[6.227,-24.28],[5.462,-25.419],[4.39,-26.3],[3.128,-26.866],[1.765,-27.05],[.401,-26.872],[-.866,-26.312],[-1.94,-25.443],[-2.726,-24.295],[-3.175,-22.99],[-3.148,-16.195],[-8.202,-16.159],[-8.27,-35.143],[-14.103,-35.099],[-20.51,-35.056],[-20.475,-25.758],[-16.719,-25.782],[-16.683,-16.725],[-20.212,-16.702],[-20.191,-10.155],[-20.145,-.274],[20.145,-.274],[20.205,-8.207],[20.219,-9.928],[20.273,-18.383],[17.04,-18.342],[17.006,-27.2],[25.159,-27.065]]
const stone=0xddd8c9,lintel=0xbab4a4,trim=0xe9e6dd,plinth=0xbcb4ab
const wood=0x443d2c,glass=0x607588,iron=0x3e4442
const pitch=2.642

function coat(m){
  // Bronze heraldic relief above the cornice. The two supporters flank a
  // quartered shield, standing on the ribbon above the five corbels.
  const bronze=0x443e39,warm=0x776654
  m.box(stone,0,17.452,.249,3.778,2.024,.675,'b')
  m.box(trim,0,18.491,.294,4.062,.124,.836,'b')
  m.box(0xaba08d,0,18.606,.211,3.726,.169,.805,'b')
  m.box(0x887d6d,0,16.447,.346,3.88,.152,.805,'b')
  m.box(trim,0,16.591,.346,3.846,.127,.774,'b')
  if(!m.near){m.box(bronze,0,17.463,.606,2.13,1.03,.206);return}
  range(5,-1.59,1.59,x=>m.box(lintel,x,16.28,.398,.486,.196,.372,'b'))
  const relief=(a,b,r=.04,R=r,c=bronze)=>m.rod(c,[...a,.751],[...b,.751],r,5,R)
  m.box(bronze,0,17.625,.669,1.063,.788,.168,'b')
  m.archFill(bronze,0,17.216,.695,.539,.22,8)
  m.ball(bronze,0,17.263,.67,.53,.359,.133,10,4)
  for(const s of directions){
    const p=(u,v)=>[s*u,v]
    relief(p(.023,17.966),p(.495,17.966),.034,.034,warm)
    relief(p(.495,17.966),p(.495,17.298),.036,.036,warm)
    relief(p(.495,17.298),p(.059,16.954),.035,.035,warm)
    for(const y of [17.315,17.718]){
      m.ball(warm,s*.246,y,.761,.132,.131,.056,7,4)
      relief(p(.346,y+.08),p(.224,y-.136),.046,.028)
    }
    m.ball(bronze,s*.949,17.548,.718,.235,.423,.156,7,4,0,-s*.53)
    m.ball(bronze,s*.927,17.976,.751,.217,.207,.137,8,4)
    m.ball(warm,s*.78,17.943,.779,.136,.087,.129,6,3)
    for(let i=0;i<3;i++)relief(p(.815+.114*i,18.091),p(.786+.143*i,18.24),.035,.064)
    relief(p(.908,17.741),p(.604,17.812),.088,.054)
    relief(p(.603,17.814),p(.523,17.997),.057,.067)
    relief(p(.987,17.282),p(.621,17.078),.107,.076)
    relief(p(.621,17.078),p(.864,16.958),.084,.041)
    relief(p(1.028,17.372),p(1.319,17.324),.076,.057)
    relief(p(1.319,17.324),p(1.21,16.993),.057,.032)
    for(let i=0;i<6;i++){
      const q=k=>p(1.14+.195*sin(k*.575),17.609+.467*cos(k*.575))
      relief(q(i),q(i+1),.058,.042)
    }
    for(let i=0;i<7;i++){
      const q=k=>p(.221*k,16.809+.112*sin(k*.739+.299))
      relief(q(i),q(i+1),.099,.087,i===5?warm:bronze)
    }
  }
  m.box(warm,0,17.514,.761,.058,1.039,.059)
  m.box(warm,0,17.565,.764,.997,.052,.048)
  m.box(bronze,0,17.577,.822,.325,.363,.081)
  m.box(warm,0,17.575,.873,.032,.257,.019)
  for(const y of [17.547,17.636])m.wall(warm,0,y,.886,.195,.024)
  m.rod(iron,[0,18.516,.294],[0,19.894,.29],.028,5)
}

function flag(m,x,czech){
  const pole=0x888782
  const cloth=(u,v)=>[x-.223*u-1.313*v+.187*v*sin(7*u+v*4),
    6.179+1.184*u-1.824*v-.232*v*v+.063*sin(7*u+4*v)*v,
    2.119+1.167*u+.329*v+.196*v*sin(4*v+8*u)]
  m.rod(pole,[x+.211,5.033,1.038],cloth(1,0),.067,8,.044)
  m.ball(0xb69b67,...cloth(1,0),.074,.077,.077,8,4)
  const n=m.near?10:4
  function piece(u,v,w,a,b,c){
    const p=cloth(u,v),q=cloth(w,a),r=cloth(b,c)
    const U=(u+w+b)/3,V=(v+a+c)/3
    const color=czech?(V<Math.min(U,1-U)?0x154b89:U<.5?0xd61a31:0xfffdf5):0x133ea7
    m.tri(color,p,q,r)
    m.tri(color,p,r,q)
  }
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const l=i/n,r=(i+1)/n,b=j/n,t=(j+1)/n
    if(i<n/2){piece(l,b,r,b,r,t);piece(l,b,r,t,l,t)}
    else {piece(l,b,r,b,l,t);piece(r,b,r,t,l,t)}
  }
  if(!m.near||czech)return
  // The stars follow the drape of the cloth.
  for(let i=0;i<12;i++){
    const u=.5+sin(i*tau/12)*.237,v=.496+cos(i*tau/12)*.169
    const p=(k,scale=1)=>{
      const angle=k*tau/10,r=(k%2?.016:.036)*scale
      const [a,b,c]=cloth(u+sin(angle)*r,v+cos(angle)*r*.732)
      return [a+.022,b-.011,c+.019]
    }
    for(let k=0;k<10;k++)m.tri(0xf6d24f,p(k,0),p(k+1),p(k))
  }
}

function row(m,x,group){
  const w=group?4.874:1.847
  for(const [y,h,bar] of [[7.183,3.116,.49],[11.851,1.878,.278]]){
    m.wall(0x777468,x,y,-.185,w-.09,h+.206)
    const sub=group?3:1
    for(let i=0;i<sub;i++){
      const u=x+(i-(sub-1)/2)*1.537
      const shade=(!group&&y>10&&(x>4&&x<9||x<-9))
      pane(m,u,y,-.162,1.186,h,2,trim,glass,bar,shade)
    }
    if(m.near){
      for(const s of directions)m.box(stone,x+s*(w/2-.069),y,-.069,.177,h+.211,.273,'btd')
      m.box(lintel,x,y+h*.5+.068,-.024,w,.128,.147,'b')
      m.box(lintel,x,y-h*.5-.067,.063,w+.07,.164,.235,'b')
    }
  }
  m.box(stone,x,9.837,-.088,w,1.997,.328,'b')
  if(m.near){
    for(const y of [9.547,10.068,10.393]){
      m.box(lintel,x,y-.056,.072,w,.084,.083,'btd')
      m.box(trim,x,y,.126,w,.094,.107,'b')
    }
    m.box(stone,x,13.307,-.069,w,.735,.231,'b')
  }
}

function upper(m){
  m.box(stone,0,15.685,-.107,40.276,4.541,.445,'b')
  m.box(stone,0,5.086,-.075,40.284,.887,.48,'b')
  for(let i=-4;i<5;i++)row(m,i*pitch,false)
  for(let i=-4;i<4;i++){
    const x=(i+.5)*pitch
    m.box(stone,x,9.592,.028,.778,8.076,.533,'b')
    m.box(trim,x,13.474,.055,.809,.312,.657,'b')
    if(!m.near)continue
    for(const s of directions)m.box(0xc1bcad,x+s*.357,9.512,.294,.051,7.876,.048,'btd')
  }
  for(const s of directions){
    row(m,s*15.698,true)
    for(const [x,w] of [[12.36,1.719],[19.131,2.028]])m.box(stone,s*x,9.629,.016,w,8.183,.495,'b')
    m.box(0xbbb8a9,s*16.032,4.785,.064,8.24,.205,.59,'b')
  }
  const belt=(color,y,h,d,w=40.33)=>m.box(color,0,y,(d-.274)*.5,w,h,d+.274,'b')
  belt(0xbab8ae,13.681,.165,.311)
  belt(stone,13.986,.502,.289)
  belt(lintel,14.479,.46,.347)
  belt(0xe1dbc7,14.789,.164,.594,40.49)
  belt(0x8c887a,14.967,.183,.643,40.52)
  belt(stone,15.138,.161,.731,40.53)
  belt(0x847d6e,15.271,.094,.757,40.57)
  belt(lintel,17.83,.125,.17)
  belt(0x958d7d,18.024,.163,.251)
  if(m.near){
    belt(trim,15.633,.092,.204,40.274)
    belt(0xe7e1cf,17.714,.066,.212,40.294)
    for(let i=0;i<29;i++){
      const x=(i-14)*1.382
      m.rod(0x756f66,[x,15.284,.681],[x,15.461,.683],.014,4)
    }
    m.rod(0x756f66,[-19.37,15.445,.684],[19.37,15.445,.684],.021,4)
  }
  coat(m)
}

function balcony(m){
  const w=25.835
  m.box(lintel,0,4.653,.423,w,.328,1.418,'b')
  m.box(stone,0,4.866,.504,w+.073,.157,1.471,'b')
  m.box(lintel,0,5.039,.573,w,.168,1.319,'b')
  m.box(stone,0,5.792,1.099,w+.108,.184,.363,'b')
  m.box(0x968f7f,0,5.912,1.107,w+.137,.075,.37,'b')
  range(9,-11.154,11.154,x=>{
    m.box(stone,x,5.438,1.101,.544,.653,.29,'b')
    m.box(lintel,x,4.367,.471,.821,.289,1.047,'b')
    if(m.near)m.box(stone,x,4.237,.248,.643,.164,.857,'b')
  })
  for(const s of directions)m.box(stone,s*12.838,5.423,.555,.151,.764,1.238,'b')
  if(m.near){
    m.box(iron,0,5.308,1.023,w,.048,.069,'b')
    m.box(iron,0,5.627,1.023,w,.048,.069,'b')
    for(let i=0;i<10;i++)m.box(iron,(i-4.5)*2.788,5.466,1.021,.048,.471,.062,'b')
  }
  flag(m,-2.324,true)
  flag(m,3.039,false)
}


function door(m,x){
  const base=.17-x*.0363, height=2.373, leg=height-base
  m.archFill(0x29261f,x,height,-.057,1.102,1.085,16,leg+.035)
  m.arch(stone,x,height,.124,1.117,1.108,.139,.249,16,leg)
  m.arch(0xb6a890,x,height,.143,1.253,1.246,.038,.13,14,leg)
  m.box(plinth,x,base-.128,.093,2.549,.238,.521,'b')
  if(!m.near)return
  m.box(lintel,x,base-.026,.092,2.53,.065,.457,'b')
  m.arch(wood,x,height,.02,.964,.985,.129,.11,16,leg)
  for(const s of directions){
    const u=x+s*.493
    m.box(wood,u,(base+height)/2,-.048,.951,leg,.126,'b')
    m.box(0x675733,x+s*.047,(base+height)/2,.062,.085,leg,.072,'b')
    m.box(0xb89657,x+s*.118,base+1.019,.108,.032,.565,.074,'b')
    for(const h of [.494,1.562]){
      const paneH=h<1?.513:1.122
      m.reflect(()=>m.wall(0x2c3536,u,base+h,.035,.651,paneH))
      for(let i=-1;i<=1;i++)m.wall(wood,u+i*.169,base+h,.052,.022,paneH)
    }
    m.box(0x705937,u,base+.913,.045,.867,.087,.039,'b')
    m.box(0x705937,u,base+.19,.045,.784,.073,.042,'b')
    m.box(0xbdb4a6,x+1.242*s,height,.092,.277,.121,.28,'b')
  }
  m.box(0x725d3a,x,height,.02,2.062,.128,.114,'b')
  for(let i=-4;i<=4;i++){
    const u=i*.204,dy=Math.sqrt(.997-u*u)
    m.box(wood,x+u,height+dy*.5,.018,.031,dy,.037,'b')
  }
  if(x===0){
    m.rod(iron,[x,3.485,.108],[x,2.94,.399],.018,5)
    m.ball(0xc3b8a5,x,2.817,.373,.18,.191,.097,8,4)
    m.wall(0x952b31,x,2.83,.482,.163,.188)
    m.wall(0xf5f3e6,x,2.837,.489,.022,.132)
    m.box(0xb29959,x+1.459,1.643,.141,.355,.327,.127,'b')
    m.box(0x292b2d,x+1.467,2.03,.104,.143,.315,.072,'b')
  }
}

function bars(m,x,w,y,h){
  m.reflect(()=>m.wall(0x374149,x,y,-.047,w,h))
  m.box(lintel,x,y-h/2,.04,w+.332,.119,.302,'b')
  if(!m.near)return
  m.box(0xdeddd3,x,y,.006,.073,h,.066,'btd')
  m.box(0xdeddd3,x,y+h*.084,.014,w,.064,.067,'b')
  for(const s of directions)m.box(0xc4bcaf,x+s*w/2,y,.041,.126,h,.253,'btd')
  range(Math.ceil(w/.151),x-w*.5+.081,x+w*.5-.081,u=>m.box(iron,u,y,.133,.033,h,.044,'btd'))
  for(const s of directions)m.box(iron,x,y+s*h*.36,.157,w,.049,.042,'b')
}

function notices(m,x){
  const y=1.253-.026*x
  m.box(wood,x,y,.033,.883,1.046,.186,'b')
  m.wall(0x7c323b,x,y,.136,.786,.942)
  for(let i=0;i<3;i++){
    const u=x+(i-1)*.233
    m.wall(i===1?0xe4d9b9:trim,u,y,.148,.194,.358)
    for(let j=0;j<4;j++)m.wall(0x695e51,u,y+.106-.047*j,.157,.139,.012)
  }
  label(m,trim,'ČESKÁ',x,y+.277,.159,.076,.11)
  m.wall(0xb58453,x,y-.306,.158,.624,.036)
}

function ground(m){
  m.dressed(()=>m.box(0xd2cab8,0,1.343,-.201,40.288,6.654,.211,'b'),2)
  m.box(plinth,0,-.847,-.042,40.259,2.243,.142,'b')
  m.box(0xbdb5a9,0,4.074,-.023,40.264,.112,.199,'b')
  for(const s of directions){
    for(const [x,w] of [[3.984,1.177],[12.343,1.089]]){
      m.box(stone,s*x,1.73,-.028,w,5.274,.234,'b')
      m.box(trim,s*x,4.009,-.018,w+.053,.107,.283,'b')
    }
    for(const x of [pitch,2*pitch,4*pitch]){
      const u=s*x
      bars(m,u,1.103,2.996,1.327)
      if(m.near&&x<4*pitch)notices(m,u)
    }
    m.box(lintel,s*6.727,2.319,-.012,11.568,.098,.165,'b')
    m.box(0xbdb4a8,s*16.511,1.114,-.041,7.246,.161,.199,'b')
    m.box(stone,s*16.511,1.222,-.039,7.248,.081,.238,'b')
    for(const x of [14.367,17.239]){
      bars(m,s*x,1.602,2.98,1.661)
      if(s===1)bars(m,s*x,.937,.694,.826)
    }
    m.box(lintel,s*15.814,2.117,.033,4.689,.125,.322,'b')
    m.box(0xd8d3c5,s*15.814,4.061,.019,4.819,.363,.389,'b')
  }
  for(let i=-1;i<=1;i++)door(m,i*pitch*3)
  plate(m,19.659,1.959,.133,'22')
  if(!m.near)return
  for(const s of directions){
    const x=s*4.621,y=-.035*x
    m.drum(0x918678,x,y+.204,.349,.184,.381,7,.265)
    m.drum(0x726255,x,y+.416,.349,.291,.087,8)
    for(let j=0;j<4;j++)m.drum(m.shade(0x496338,.153),x,y+.562+j*.178,.351,.243-j*.046,.313,7,.147-j*.043)
  }
}

function stair(m){
  if(!m.near)return
  const arc=plan.slice(6,17)
  for(let i=1;i<arc.length;i++){
    const [x,z]=arc[i-1],[u,v]=arc[i]
    const w=Math.hypot(x-u,z-v)
    m.at((x+u)/2,0,(z+v)/2,Math.atan2(v-z,u-x),()=>{
      m.reflect(()=>m.wall(0x667e8c,0,8.213,.034,w-.126,10.29))
      for(const y of [3.134,5.352,7.568,9.772,11.991,13.313])m.box(trim,0,y,.062,w-.118,.079,.089,'bd')
      m.box(trim,0,8.213,.062,.059,10.247,.087,'b')
      m.box(lintel,0,13.861,.074,w,.155,.216,'b')
      m.box(stone,0,14.061,.104,w,.23,.282,'b')
    })
  }
}

export default function ceska(m){
  m.at(0,0,0,-2.417836,()=>{
    m.plan(0xd4cfbf,plan,-2.367,15.363,0x9d978a)
    m.box(0xcfcbbd,0,16.588,-.594,40.242,2.663,.861,'b')
    ground(m)
    upper(m)
    balcony(m)
    rear(m,plan,[0,1,2,3,4,5,16,17,18,19,20,21,23,25,29,31,32,33,34],3,3.003,4.465,glass)
    stair(m)
    if(m.near){
      const slate=0x747575
      for(const s of directions){
        m.box(slate,0,15.679,-7.693+s*5.584,39.926,.187,.551,'d')
        m.box(slate,s*15.634,15.481,-20.284,.464,.226,27.219,'d')
        for(let j=0;j<3;j++){
          const x=s*(8.322+j*3.402)
          m.box(lintel,x,16.184,-11.978,.649,1.758,.806)
          m.box(slate,x,17.07,-11.978,.777,.161,.991)
        }
      }
    }
  })
}

