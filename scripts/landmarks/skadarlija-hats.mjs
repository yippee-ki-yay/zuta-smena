// Gospodar Jevremova descends into the pedestrian street. All outdoor
// furniture, flower boxes and monuments follow the sampled grade.
import {house,local,sash,doors,canvas,range,course,cornice,plinth,apartment,hotelLamp,plaque,menu,drain,roof,bollard,ac,label,tint,iron,ivory,gold,pi,sides,walnut} from './skadarlija-kit.mjs'
const center=[346.42,-901.71],pine=0x284f3c,clay=0x994f35,white=0xe6e0d3,brass=0xaf8956,green=0x416135
const tables=[[50.458,69.122],[52.406,69.187],[56.419,69.396],[58.43,69.571],[45.871,68.745]]
const lanterns=[[20.517,25.089],[36.541,47.193],[30.319,65.218],[36.794,77.827]]
function blooms(m,x,y,z,w){
  if(!m.near)return
  m.box(0x75442c,x,y,z,w,.24,.301,'bd')
  m.box(0xb27247,x,y+.112,z,w+.051,.074,.342,'b')
  range(Math.ceil(w/.196),x-w*.422,x+w*.422,(q,j)=>{
    const h=.153+m.random()*.167
    m.box(m.shade(green,.169),q,y+.174,z+.048,.237,h,.287,'bd')
    if(j%3!==2)m.ball(m.shade(0xbb2723,.17),q,y+.195+h*.417,z+.122,.106,.094,.112,5,3)
  })
}
function threeHats(m,x,y,z){
  for(const [j,c]of [0x262222,0xb33325,0xe9e1bf].entries())m.at(x+(j-1)*.849,y+(j===1?.089:0),z,0,()=>{
    m.drum(tint(c,.91),0,0,0,.411,.064,12)
    m.lathe(c,0,.023,0,[[.262,0],[.226,.149],[.287,.543],[.221,.598],[0,.598]],12)
    m.drum(j===2?0x923729:0x1f1c1a,0,.147,0,.269,.124,12,.249)
    if(m.near)m.drum(gold,0,.092,0,.274,.026,12)
  })
}
function three(m,g){
  const a=house(m,g,'S29',[1,2],5.141,white,clay)
  a.face(p=>{
    const {w,y,top}=p
    plinth(p,.582,0x857161)
    cornice(p,top,white,true)
    doors(m,0,y(0),.057,1.791,2.859-y(0),0x4d3427)
    plaque(m,1.12,2.382,.135,'29')
    course(m,0x3e3326,0,3.262,.063,3.392,.658,.356)
    m.lit(()=>label(m,0xf0d5a2,'ТРИ ШЕШИРА',0,3.162,.449,.186,.117,1.197))
    threeHats(m,0,3.607,.336)
    for(const side of sides){
      for(const dist of [2.371,4.567]){
        const x=side*dist
        sash(m,x,1.867,1.714,1.912,{trim:0xa49477,frame:walnut,n:3,bars:2})
        if(m.near)m.lit(()=>m.wall(0xeda759,x,2.391,.193,1.503,.067))
        blooms(m,x,.858,.291,1.781)
      }
      const x=side*3.543
      canvas(m,x,3.329,.189,4.228,2.961,.538,[pine],.274)
      label(m,0xece9d5,'ТРИ ШЕШИРА',x,2.589,3.194,.128,.116,1.181)
      hotelLamp(m,side*1.264,2.734,.196,.208)
      drain(m,side*(w*.5-.119),-.625,top,.112,.056,0x6a6355)
      for(const d of sides){
        const u=x+d*2.039
        m.rod(0x453c30,[u,y(u,3)-.1,3],[u,2.789,3],.048,6)
        m.lit(()=>m.drum(0xffc876,u,2.294,3,.099,.162,6,.154))
        m.drum(iron,u,2.441,3,.164,.118,6,.023)
      }
    }
    roof(m,w,top,6.371,2.33,clay)
    menu(m,-1.091,1.668,.299,.549,1.133,12,0x3a352b,0xefce8e,'1864',true)
  })
}
function table(m,g,x,z,glumac){
  const y=g(x,z)
  m.at(x,y,z,.051,()=>{
    const red=glumac?pine:0xa6352a
    m.box(0xf4e8d5,0,.734,0,1.057,.178,.902)
    m.box(red,0,.726,0,.331,.21,.929)
    if(!m.near)return
    for(const d of sides){
      m.drum(ivory,d*.312,.841,0,.143,.026,8)
      for(const k of sides)m.box(walnut,d*.362,.347,k*.358,.06,.848,.06,'td')
      m.at(d*.784,0,0,-d*pi*.5,()=>{
        m.box(0x633822,0,.447,0,.438,.061,.411,'d')
        for(const s of sides){
          m.box(walnut,s*.179,.426,.162,.046,.954,.044,'d')
          m.box(walnut,s*.179,.183,-.166,.052,.545,.051,'td')
        }
        m.box(walnut,0,.83,.166,.403,.123,.042,'d')
      })
    }
    m.drum(brass,0,.949,0,.057,.218,6,.039)
    m.ball(0xcb3829,0,1.094,0,.104,.107,.113,6,3)
    blooms(m,0,.653,1.206,1.865)
    m.box(0x6b4730,0,.279,1.193,1.854,.513,.109,'bd')
  })
}
function glumac(m,g){
  const face=0xd3b18b
  const a=house(m,g,'S29a',[2,4],14.37,face,clay,9)
  function wall(p,front){
    const {w,top,y}=p
    plinth(p,.637,0x776452)
    const n=front?2:5
    range(n,-w*.5+1.49,w*.5-1.49,(x,j)=>{
      if(front&&j===1)doors(m,x,y(x),.063,1.345,2.886-y(x),walnut)
      else{
        sash(m,x,1.884,1.391,1.86,{frame:pine,trim:ivory,n:3})
        blooms(m,x,.894,.268,1.527)
      }
      for(let row=0;row<3;row++)apartment(m,x,5.192+row*3.291,.041,1.541,1.817,3,ivory,1,false,row===j)
    })
    course(m,ivory,0,3.922,.039,w,.163,.282)
    if(front){
      course(m,walnut,0,3.306,.035,4.362,.621,.129)
      label(m,0xf5deaa,'ПУТУЈУЋИ ГЛУМАЦ',0,3.206,.195,.189,.134,1.177)
      hotelLamp(m,.196,2.81,.106,.173)
    }else{
      for(const side of sides)drain(m,side*(w*.5-.113),-1.215,top,.142,.057)
      ac(m,-3.381,7.716,.076)
    }
    cornice(p,top,ivory)
  }
  a.face(p=>wall(p,true))
  a.facet(0,2,p=>wall(p,false))
  a.back(5,7,3,4,4.713,3.266)
}
function lane(m,g){
  function side(key,pair,h,col,n,levels,entrance,depth){
    const a=house(m,g,key,pair,h,col,clay)
    a.face(p=>{
      const {w,y,top}=p
      plinth(p,.812,0x836f57)
      const d=w/n
      range(n,-.5*w+.5*d,.5*w-.5*d,(x,j)=>{
        if(j===entrance){
          doors(m,x,y(x),.061,1.589,3.291-y(x),0x5e4230)
          hotelLamp(m,x+1.046,2.548,.139,.163)
          plaque(m,x-1.033,2.416,.079,key.slice(1))
        }else{
          sash(m,x,2.334,1.372,2.066,{frame:key==='S36'?walnut:pine,trim:ivory,crown:key==='S36'?1:0})
          if(j%2===0)blooms(m,x,1.082,.268,1.591)
        }
        if(levels===2)apartment(m,x,5.797,.056,1.451,1.988,2,ivory,1,false,j%3===1)
      })
      if(levels===2)course(m,tint(col,.811),0,4.09,.034,w,.121,.263)
      for(const d of sides)drain(m,d*(w*.5-.15),-.884,top,.128,.057)
      cornice(p,top,ivory)
      if(depth)roof(m,w,top,depth,depth*.306,clay)
    })
    return a
  }
  const north=side('J63',[0,1],5.235,0xdabaab,7,1,2,7.345)
  north.back(1,3,1,2,2.622)
  const south=side('J54',[3,4],8.22,0xe0ccaa,3,2,1,9.658)
  south.back(4,0,2,4,2.271,3.575)
  const gallery=side('S27',[5,7],8.105,0xd8cdb9,7,2,3,7.526)
  gallery.facet(3,5,p=>{
    plinth(p,.607,0x85786b)
    for(const x of [-4.189,-1.394,1.394,4.189]){
      sash(m,x,1.902,1.866,2.159,{frame:walnut,n:3})
      apartment(m,x,5.824,.021,1.399,1.961,2,ivory,1)
    }
    course(m,0x4d4235,0,3.691,.015,3.911,.751,.189)
    label(m,0xe8c980,'ANTIK',0,3.569,.232,.233,.139,1.259)
  })
  const restaurant=side('S31',[3,4],4.986,0xdcb479,3,1,1,6.169)
  restaurant.back(4,5,1,5,2.544)
  const art=side('S36',[3,0],5.02,0xceccc7,5,1,2,12.13)
  art.face(p=>{
    course(m,0x473a2b,0,3.836,.041,2.624,.369,.127)
    label(m,0xe6d3a2,'KUĆA',0,3.773,.198,.124)
  })
  art.back(2,3,1,4,2.729)
  const inn=side('S38',[4,0],4.953,0xdfc6a2,5,1,3,9.22)
  inn.face(p=>{
    canvas(m,0,3.789,.15,p.w-.41,2.463,.517,[0x7b3734],.273)
    label(m,0xf2deb2,'ИМА ДАНА',0,3.062,2.656,.144,.124,1.216)
  })
}
function lamp(m,g,u,v){
  if(!m.near)return
  m.at(u,g(u,v),v,0,()=>{
    m.lathe(iron,0,0,0,[[.156,-.209],[.156,.144],[.123,.235],[.106,.656],[.064,.759],[.041,2.926],[.102,3.007],[.209,3.075]],7)
    m.lit(()=>m.drum(0xffd791,0,3.313,0,.184,.466,6,.267))
    m.drum(iron,0,3.651,0,.341,.236,6,.029)
    for(let j=0;j<6;j++)m.at(0,0,0,j*pi/3,()=>m.rod(iron,[0,3.074,.18],[0,3.543,.268],.016,4))
    m.drum(iron,0,3.831,0,.062,.126,5,.012)
  })
}
function monument(m,g,u,v,sitting){
  const bronze=0x526156,shade=0x384640
  m.at(u,g(u,v),v,sitting?pi-.224:.473,()=>{
    m.dressed(()=>m.box(0x958d7e,0,.208,0,sitting?1.684:.87,.615,.721,'d'),2)
    m.box(0x726752,0,.292,.359,.496,.193,.043,'b')
    if(!m.near)return
    const h=sitting?.614:1.393
    m.ball(bronze,0,h+.302,.013,.282,.411,.193,8,6,.139)
    m.ball(bronze,-.018,h+.831,.087,.137,.184,.149,8,5)
    m.ball(shade,-.038,h+.902,.034,.146,.131,.169,7,4)
    m.ball(bronze,-.022,h+.808,.237,.035,.046,.051,5,3)
    if(sitting)m.ball(shade,0,h+.723,.157,.129,.124,.113,7,4)
    else{
      m.drum(shade,-.041,h+.921,.05,.219,.034,10)
      m.drum(bronze,-.041,h+1.019,.05,.141,.177,9,.124)
    }
    for(const d of sides){
      const k=[.164*d,h-(sitting?.051:.439),sitting?.584:.113],f=[d*.209,sitting?.093:.602,sitting?.683:d*.165]
      m.rod(bronze,[d*.144,h+.029,0],k,.137,7,.091)
      m.ball(bronze,...k,.099,.106,.104,7,4)
      m.rod(bronze,k,f,.091,7,.069)
      m.ball(shade,f[0],f[1]-.016,f[2]+.065,.09,.073,.157,7,4)
      const arm=[d*.273,h+.197,.288],fist=sitting?[d*.106,h+.166,.517]:[d*.371,h+(d<0?.752:.04),.572]
      m.ball(bronze,d*.209,h+.547,.029,.114,.112,.118,7,4)
      m.ball(bronze,...arm,.099,.105,.104,7,4)
      m.rod(bronze,[d*.209,h+.547,.029],arm,.112,6,.096)
      m.rod(shade,[d*.148,h+.578,.128],[0,h+.372,.224],.026,4)
      m.rod(bronze,arm,fist,.096,6,.062)
      m.ball(bronze,...fist,.091,.066,.083,6,4)
    }
  })
}
export default function hats(m){
  local(m,center,g=>{
    three(m,g)
    glumac(m,g)
    lane(m,g)
    for(const [x,z]of tables)table(m,g,x,z,x<47)
    for(const [x,z]of lanterns)lamp(m,g,x,z)
    monument(m,g,41.77,68.15,false)
    monument(m,g,9.36,78.79,true)
    for(const x of [25.38,27.18,31.03,32.84])bollard(m,g,x,42.71-(x-29.06)*.227)
  })
}
