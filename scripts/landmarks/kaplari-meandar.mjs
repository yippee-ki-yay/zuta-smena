// The first turn of the Meandar behind the two rows of towers. Each
// stairwell has its mapped street entrance and a corresponding return.
import {atSite,footprint,edges,wall,roof,heightAt,glass,doors,label,interior,panes,
  drying,blower,canopy,hedge,tint,white,iron,poured,alabaster,sides} from './kaplari-kit.mjs'
const concrete=0xbdb9ac,weather=0x847f73,render=0xd2cdbf,deep=0x55544c

export function threshold(m,b,w,x,g,door){
  const n=Math.round(w/3.189),d=w/n
  wall(m,w,b.low-1.058,g,0x555044)
  for(let j=0;j<n;j++){
    const a=d*(j+.5-n*.5)
    if(door&&Math.abs(a-x)<1.579)continue
    panes(m,a,g-1.337,.063,d-.17,2.159,0x3d4c50,2,deep)
    if(!m.near)continue
    const r=m.random()
    if(r<.284){
      m.wall(0x7e817a,a,g-1.648,.158,d-.244,2.889)
      for(let k=0;k<7;k++)m.wall(0x646d6a,a,g-.492-k*.383,.178,d-.338,.072)
    }else{
      m.wall(r>.6?0x866553:0x857767,a,g-2.627,.182,d-.231,1.11)
      if(r>.818)interior(m,a,heightAt(m,a),.146,d-.396,j+2,'lobby')
    }
  }
  for(let i=0;i<=n;i++){
    const a=(i/n-.5)*(w-.361)
    if(door&&Math.abs(a-x)<1.81)continue
    m.box(i%3===0?weather:concrete,a,g-1.743,.387,.328,3.773,.924,'btd')
    if(m.near)m.wall(0x827c71,a+.099,g-1.423,.858,.069,2.656)
  }
  if(door){
    const y=heightAt(m,x)
    doors(m,x,y+.11,.357,3.225,2.494)
    canopy(m,x,g-.334,.292,4.068,1.116,concrete)
    label(m,b.address,x+1.285,y+2.123,.54,.622,.451,0x294c76,white)
    if(m.near){
      m.box(0x89837b,x,y+.075,.476,3.566,.176,.941,'bd')
      m.box(iron,x-1.324,y+1.237,.49,.196,.391,.144,'b')
      for(let j=-1;j<=1;j++)m.wall(render,x-1.327,y+1.253+j*.09,.581,.127,.033)
      m.lit(()=>m.wall(0xf1d4a3,x,g-.427,.434,1.432,.088))
    }
  }
  m.box(0x8c887d,0,g-.12,.421,w,.239,1.092,'b')
}
function rail(m,u,a,d,r,t,z){
  m.box(r<.294?0xaaa99c:0xbdbcb0,u,a+.523,z-.044,d,.811,.17,'bd')
  m.wall(0x77756d,u,a+1.126,z+.119,d,.059)
  m.wall(0x77756d,u,a+.993,z+.116,d,.047)
  if(!m.near)return
  for(const s of sides)m.wall(deep,u+s*d*.45,a+1.069,z+.136,.044,.305)
  if(r>.821)drying(m,u,a+1.094,z+.169,t)
  else if(r>.659){
    const x=u+d*.122
    m.box(0x78654e,x,a+1.037,z+.127,d*.418,.24,.278,'bd')
    for(let j=-2;j<3;j++){
      const k=x+.067*d*j,h=.23+.13*((j+t+2)%3)
      m.tri(j%2?0x506543:0x72885d,[k-.16,a+1.141,z+.243],[k+.167,a+1.141,z+.251],[k+.057*j,a+1.125+h,z+.179])
    }
  }
}
export function gallery(m,w,y,h,address,side){
  const n=Math.max(3,Math.round(w/3.475)),d=w/n,dy=(h-y-.827)/4
  const structural=(side===1||side===2)&&address%4<=1
  wall(m,w,y,h-.063,0x796d60)
  for(let k=0;k<4;k++){
    const a=y+k*dy
    const offset=(address+k+side)%5
    if(!m.near){
      glass(m,0,a+1.924,.162,w-.102,1.814,0x536268)
      m.wall(offset===1?0xaeac9f:concrete,0,a+.617,.299,w,1.139)
      continue
    }
    m.box(k===3?render:concrete,0,a+.083,.502,w,.264,1.123,'b')
    m.wall(weather,0,a-.058,1.087,w,.084)
    for(let j=0;j<n;j++){
      const u=(j+.5-n*.5)*d,r=m.random()
      const open=(j===1&&structural)||r<.231
      const exposed=(j===0||j===n-1)&&k%2===1
      const glassDepth=open?.203:exposed?.687:.964
      const frame=r<.211?0x746858:r>.861?0x80796d:alabaster
      panes(m,u,a+1.93,glassDepth,d-.197,1.671,r>.536?0x596b71:0x435865,3,frame)
      if(!open&&r<.435){
        const drop=r>.318?.577:1.368
        m.wall(r<.363?0xb9b3a7:0x8c9290,u,a+2.777-.5*drop,glassDepth+.059,d-.248,drop)
        m.wall(weather,u,a+2.764-drop,glassDepth+.077,d-.227,.052)
      }
      if(open||exposed){
        const variety=(address+17*k+5*j+side*3)%13
        rail(m,u,a,d,open&&r<.63?variety/12:r,k+j,.96)
        if(j===1&&k%2===0){
          m.wall(0x92694a,u,a+1.443,.313,d*.501,.07)
          m.wall(0x594139,u,a+1.253,.29,.112,.401)
        }
        for(const s of sides)m.box(concrete,u+d*.474*s,a+1.483,.497,.111,2.891,1.048,'btd')
      }else{
        const tone=r<.363?0xb6b3a8:r>.971?0xa8b9bc:render
        m.wall(tone,u,a+.67,1.014,d-.028,.983)
        m.wall(tint(tone,.809),u,a+.192,1.039,d-.044,.076)
        m.wall(0xbeb9ab,u-d*.5+.067,a+1.942,1.021,.138,1.868)
        if(r>.857)blower(m,u+.713,a+.712,1.162)
        if((address+j+side+3*k)%4===0)m.wall(r>.67?0x8d8c84:frame,u,a+2.346,1.003,d-.214,.06)
      }
    }
    if(offset===3)m.wall(0x6a6761,0,a+2.806,.959,w,.085)
  }
  m.box(0xa19b8e,0,h-.548,.393,w,.592,1.433,'b')
  m.box(concrete,0,h-.224,.529,w+.117,.427,1.789,'b')
  m.wall(weather,0,h-.081,1.458,w+.109,.107)
  if(m.near){
    const x=-w*.5+.157
    m.box(0xa59c8e,x,(y+h)*.5,.515,.142,h-y,1.151,'btd')
    for(let j=0;j<4;j++)m.wall(0x6d695f,x,y+2.276+j*dy,1.111,.162,.119)
  }
}
function house(m,b,group){
  const y=b.level+3.213,h=b.h,address=Number(b.address)
  const north=group===3,isEast=group===4
  const eastEnd=address===15,westEnd=address===31
  roof(m,b,h)
  edges(m,b,(i,w,x)=>{
    const door=b.doors.some(d=>d[0]===i)
    const outside=north?(i===1||i===3||i===2&&eastEnd||i===0&&westEnd):
      (i===0||i===2||i===3&&address===14)
    if(!outside){
      wall(m,w,b.low-.894,h-.064,weather)
      return
    }
    // Cut the end bays short where the side stairs share the same wall.
    const trim=i===3&&north&&(eastEnd||westEnd)?14.206:0
    const d=w-trim
    if(trim)wall(m,w,b.low-.903,h-.067,weather)
    m.at(trim*(eastEnd?-.5:.5),0,0,0,()=>{
      threshold(m,b,d,x,y,door)
      gallery(m,d,y,h,address,i)
      if(m.near&&door&&address%5===0&&w>12){
        const u=x>0?-w*.323:w*.323
        hedge(m,u,.384,2.342,.379)
      }
    })
  })
  if(!m.near)return
  const a=(isEast||group===5?Math.PI*.5:0)+32.86*Math.PI/180
  m.at(b.x,h,b.z,a,()=>{
    m.box(0x7c766c,0,.546,-1.342,3.685,1.167,2.431,'d')
    m.box(concrete,0,1.147,-1.341,4.097,.152,2.632,'d')
    for(const s of sides){
      const d=s*3.815
      m.box(0xa39a89,d,.597,3.619,.816,1.198,.936,'d')
      m.box(0x6b6963,d,1.137,3.619,.963,.238,1.043,'d')
    }
  })
}
export function meandar(m,x,z,ids,group){
  atSite(m,x,z,()=>{for(const id of ids)house(m,footprint(m,id),group)})
}
