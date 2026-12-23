// Metres along Francuska and offsets to the right, measured from the VOZI
// stop. The street drops nearly a metre across one shopfront in places.
// Sample the same terrain as the vehicle at every threshold and signpost.
import {atan2,cos,sin,pi,range,tint,mix,lerp} from './kit.mjs'
import {basis,site,drain} from './hram-kit.mjs'
import {ac,apartment,baguette,door,glassPanel,sign,disc,rail,menu,hotelLamp,serif} from './madera-kit.mjs'
import {parcels} from './skadarlija-data.mjs'
export {ac,apartment,baguette,door,glassPanel,sign,disc,rail,menu,hotelLamp,serif,drain,cos,sin,pi,range,tint,mix,lerp}
export const streetAngle=.86045-pi/2
export const taxi=[281.75,-918.63]
export const world=basis(...taxi,streetAngle)
export const ivory=0xeae5d8,iron=0x282e34,gold=0xd2b16c,slate=0x545451,walnut=0x614333,post=0x293236,sides=[-1,1]
export const addressBlue=0x1e5081
export const local=(m,center,fn)=>site(m,center).local(...taxi,streetAngle,fn)

// Index pairs run left to right as seen from the street, including a
// return down the side road. Avoid replacing the bends by one flat front.
export function house(m,g,name,indices,height,finish,roof=0x7c6253,style=0){
  const [,ring,...holes]=parcels[name],point=i=>ring.at(i)
  const [a,b]=indices.map(point),origin=(g(...a)+g(...b))*.5
  const base=Math.min(...ring.map(p=>g(...p)))-1.45
  m.dressed(()=>m.plan(finish,ring,base,origin+height,roof,holes),style)
  const facet=(i,j,draw)=>{
    const A=point(i),B=point(j),x=(A[0]+B[0])/2,z=(A[1]+B[1])/2
    const dx=B[0]-A[0],dz=B[1]-A[1],length=Math.hypot(dx,dz),ang=atan2(dz,dx)
    const at=basis(x,z,ang)
    const props={m,w:length,b:base-origin,top:height,finish,roof,
      y:(u,v=0)=>g(...at(u,v))-origin,first:A,last:B}
    m.at(x,origin,z,ang,()=>draw(props))
  }
  function back(i,j,floors,columns,first=2.45,pitch=3.36,color=ivory){
    facet(i,j,({m,w})=>{
      for(let row=0;row<floors;row++)range(columns,-.5*w+w/(2*columns),.5*w-w/(2*columns),(x,k)=>{
        if((k===0&&row===0)||m.random()<.09)return
        apartment(m,x,first+pitch*row,.015,Math.min(w*.54/columns,1.49),1.74,2,color,0,true)
      })
    })
  }
  return {face:draw=>facet(...indices,draw),facet,back,origin,ring}
}
export function course(m,c,x,y,z,w,h,d=.15){
  m.box(c,x,y,z+d*.5,w,h,d,'b')
}
export function plinth(a,top=.87,color=0x85766a,kind=2){
  const {m,w,b}=a
  m.dressed(()=>m.wall(color,0,(top+b)/2,.026,w,top-b,4,2),kind)
  course(m,tint(color,1.15),0,top+.016,0,w,.076,.129)
}
export function bands(a,lower,upper,col,pitch=.45,z=.016){
  const {m,w}=a
  if(!m.near)return
  for(let y=lower;y<=upper;y+=pitch){
    m.wall(tint(col,.72),0,y,z,w,.039)
    m.wall(tint(col,1.16),0,y+.034,z+.007,w,.021)
  }
}
export function cornice(a,height=a.top,col=ivory,dentils=false){
  const {m,w}=a
  course(m,col,0,height-.091,.019,w+.112,.225,.363)
  if(!m.near)return
  course(m,tint(col,.76),0,height-.336,0,w,.115,.192)
  course(m,tint(col,.92),0,height-.514,0,w,.094,.118)
  course(m,tint(col,1.12),0,height-.208,.126,w+.061,.088,.163)
  course(m,0x5f605e,0,height+.026,.021,w+.204,.066,.425)
  if(dentils)range(Math.ceil(w/.36),.239-w/2,w/2-.239,x=>m.box(col,x,height-.374,.235,.135,.175,.117,'bt'))
}
export function pier(m,x,b,t,z,w=.424,c=ivory){
  m.box(c,x,(b+t)*.5,z+.079,w,t-b,.162,'btd')
  if(!m.near)return
  course(m,tint(c,.855),x,b+.14,z,w+.163,.245,.235)
  course(m,tint(c,.95),x,b+.343,z,w+.136,.118,.23)
  for(const [y,k,h,d] of [[.411,1.086,.082,.21],[.249,1.21,.21,.251],[.124,1.35,.093,.275],[.043,1.49,.091,.32]])
    course(m,tint(c,1-y*.293),x,t-y,z,w*k,h,d)
}
export function pediment(m,x,y,z,w,rise,col=ivory){
  const l=[x-w*.5,y,z],r=[x+w*.5,y,z],c=[x,y+rise,z]
  m.tri(tint(col,.82),l,r,c)
  course(m,col,x,y,z-.064,w+.061,.102,.236)
  for(const p of [l,r]){
    m.rod(tint(col,.94),c,p,.082,4)
    if(m.near)m.rod(col,[x,y+rise+.068,z+.037],[p[0],y+.066,z+.037],.043,4)
  }
}
export function sash(m,x,y,w=1.32,h=2.26,opts={}){
  const {frame=ivory,trim=ivory,n=2,crown=0,z=.029,bars=1,blind=false}=opts
  apartment(m,x,y,z,w,h,n,frame,1,false,blind)
  if(!m.near)return
  const b=y-h*.5,t=y+h*.5
  for(const s of sides){
    m.box(tint(trim,.867),x+s*(w*.5+.101),y,z+.082,.127,h+.26,.174,'btd')
    m.wall(trim,x+s*(w*.5+.145),y,z+.172,.05,h+.218)
  }
  if(bars>1)for(let k=0;k<n;k++)range(bars-1,0,1,(_,j)=>{
    m.wall(frame,x+w*((k+(j+1)/bars)/n-.5),y+.35*h,z+.108,.036,.282*h)
  })
  course(m,trim,x,t+.091,z,w+.356,.134,.176)
  course(m,trim,x,b-.109,z,w+.458,.115,.264)
  if(crown){
    for(const s of sides)m.box(tint(trim,.937),x+s*(w*.5+.122),t+.18,z+.131,.165,.187,.233,'b')
    course(m,tint(trim,.891),x,t+.313,z,w+.563,.116,.292)
    course(m,trim,x,t+.387,z,w+.656,.047,.339)
    if(crown===2)pediment(m,x,t+.451,z+.228,w+.584,.34,trim)
  }
}
export function fan(m,x,b,w,h,arched=true,z=.052,frame=walnut,glass=0x33424a){
  const r=w/2,high=h-(arched?r:0),spring=b+high
  const pane=m.shade(glass,.103)
  if(arched){
    m.reflect(()=>m.archFill(pane,x,spring,z,r,r,m.near?12:7))
    if(m.near){
      m.arch(frame,x,spring,z+.119,r-.036,r-.036,.074,.123,13)
      for(let j=1;j<6;j++)baguette(m,frame,[x,spring,z+.053],[x+r*cos(j*pi/6),spring+r*sin(j*pi/6),z+.053],.024)
      m.arch(tint(ivory,.84),x,spring,z+.136,r+.041,r+.041,.106,.148,13)
      course(m,ivory,x,spring+r+.087,z+.084,.211,.252,.154)
    }
  }
  m.reflect(()=>m.wall(pane,x,b+high*.5,z,w,high))
  if(!m.near)return
  range(3,x-r,x+r,q=>m.box(frame,q,b+high*.5,z+.057,.083,high,.107,'btd'))
  for(const a of [spring,b+.042])course(m,frame,x,a,z,w+.095,.11,.125)
}
function glyph5(m,c,x,y,z,s){
  const path=[[.722,1],[.071,1],[.059,.56],[.501,.561],[.693,.445],[.702,.136],[.534,.003],[.112,0],[.016,.094]]
  const point=i=>[x+s*(path[i][0]-.385),y+s*path[i][1],z]
  for(let k=1;k<path.length;k++)baguette(m,c,point(k-1),point(k),s*.085)
}
export function label(m,c,word,x,y,z,s,bold=.148,pitch=1.135){
  if(!m.near)return
  const copy=word.replaceAll('5',' ').replaceAll('Ф','О').replaceAll('Š','S').replaceAll('Č','C').replaceAll('Ć','C')
  sign(m,c,copy,x,y,z,s,bold,0,pitch)
  for(let j=0;j<word.length;j++){
    const u=x+(j-(word.length-1)*.5)*s*pitch
    if(word[j]==='Ф')m.wall(c,u,y+.5*s,z,s*.139,s*1.35)
    if(word[j]==='5')glyph5(m,c,u,y,z,s)
    if('ČŠĆ'.includes(word[j])){
      for(const d of word[j]==='Ć'?[1]:sides)baguette(m,c,[u,y+1.13*s,z],[u+d*s*.251,y+1.34*s,z],s*.06)
    }
  }
}
export function plaque(m,x,y,z,text,h=.267,c=addressBlue,ink=0xf6f6eb){
  if(!m.near)return
  const w=Math.max(h*1.16,text.length*h*.703+.114)
  m.box(c,x,y,z+.033,w,h,.061,'b')
  for(const d of sides){
    m.wall(ink,x+d*(w*.5-.027),y,z+.079,.017,h-.043)
    m.wall(ink,x,y+d*(h*.5-.021),z+.079,w-.04,.017)
  }
  label(m,ink,text,x,y-h*.277,z+.084,h*.55,.155,1.089)
}
export function doors(m,x,b,z,w,h,paint=walnut,round=false){
  const top=b+h,fanH=round?.5*w:.526,panel=h-fanH
  fan(m,x,b+panel,w,fanH,round,z+.01,paint)
  m.box(tint(paint,.59),x,b+panel*.5,z+.052,w,panel,.139,'b')
  if(!m.near)return
  for(const side of sides){
    const q=x+w*.25*side
    const col=m.shade(paint,.042)
    m.box(col,q,b+panel*.5,z+.132,w*.48,panel,.074,'btd')
    const rw=w*.355
    m.reflect(()=>m.wall(0x2f393c,q,b+panel*.636,z+.194,rw,panel*.56))
    m.wall(tint(col,.52),q,b+panel*.175,z+.185,rw,panel*.238)
    m.wall(col,q,b+panel*.175,z+.201,rw-.116,panel*.238-.108)
    for(const d of sides)m.wall(iron,q+rw*.207*d,b+panel*.636,z+.229,.024,panel*.56)
    m.wall(iron,q,b+panel*.636,z+.229,rw,.025)
    m.box(gold,x+side*.108,b+.976,z+.249,.038,.308,.078,'b')
    m.wall(tint(paint,1.28),q,b+.089,z+.182,w*.44,.089)
  }
  course(m,tint(ivory,.75),x,b+.04,z,w+.31,.108,.475)
}
export function roof(m,w,top,depth,rise=2.81,color=0x984e34,plaster=0xb6a389){
  const p=(x,v)=>[x,top+(v===1?rise:-.151),v===0?.066:v===1?-depth*.48:-depth]
  const left=-w/2,right=w/2
  m.dressed(()=>{
    m.face(color,p(left,0),p(right,0),p(right,1),p(left,1))
    m.face(tint(color,.89),p(left,1),p(right,1),p(right,2),p(left,2))
  },6)
  m.tri(plaster,p(left,0),p(left,1),p(left,2))
  m.tri(plaster,p(right,2),p(right,1),p(right,0))
  if(!m.near)return
  m.rod(tint(color,.77),p(left,1),p(right,1),.113,6)
  for(const s of sides){
    for(let k=0;k<2;k++)m.rod(tint(color,.65),p(s*w*.497,k),p(s*w*.497,k+1),.078,5)
    const x=w*.417*s
    m.dressed(()=>m.box(0xb38967,x,top+rise-.47,-depth*.48,.644,2.895,.857),6)
    m.box(0x635954,x,top+rise+1.01,-depth*.48,.733,.164,.941)
  }
}
export function masonry(a,color,top,lower=.63,pitch=.463){
  const {m,w}=a
  m.wall(color,0,(top+lower)/2,.012,w,top-lower)
  bands(a,lower,top,color,pitch,.024)
}
export function dormer(m,x,y,z,w=1.28,h=1.16,col=0x974f38){
  m.box(tint(col,.937),x,y+h*.46,z-1.13,w,h,2.24,'bd')
  m.gable(tint(col,1.127),x,y+h*.94,z+.057,w+.23,.431,2.36,tint(col,.852))
  apartment(m,x,y+h*.515,z,w-.299,h-.221,2,0x82452b,0,true)
}
export function closedBlinds(m,x,y,z,w,h,c=0xc8bdac){
  m.wall(c,x,y,z,w,h)
  if(!m.near)return
  for(let u=y-h*.5+.078;u<y+h*.5;u+=.089)m.wall(tint(c,.717),x,u,z+.019,w,.018)
}
export function grille(m,c,x,y,z,w,h,n=8){
  if(!m.near)return
  range(n,x-.46*w,x+.46*w,u=>m.wall(c,u,y,z,.022,h))
  for(const d of sides)m.wall(c,x,y+h*.33*d,z,.032+w,.022)
}


// Fine weathering for the dirty rendered gables and worn low sills.
export function scar(m,c,x,y,z,w,h){
  if(!m.near)return
  const p=[x,y,z],n=13
  const edge=i=>[x+cos(2*pi*i/n)*w*(.139+.391*m.random()),y+sin(2*pi*i/n)*h*(.151+.397*m.random()),z]
  let first=edge(0),a=first
  for(let i=1;i<=n;i++){
    const b=i===n?first:edge(i)
    m.tri(c,p,a,b)
    a=b
  }
}
// Sloping storefront shades in solid canvas or broad coloured bands.
export function canvas(m,x,y,z,w,d,rise,colors,drop=.171){
  const n=colors.length
  for(let i=0;i<n;i++){
    const col=colors[i],x0=x+w*(i/n-.5),x1=x+w*((i+1)/n-.5)
    const a=[x0,y,z],b=[x1,y,z],c=[x1,y-rise,z+d],e=[x0,y-rise,z+d]
    m.face(col,a,e,c,b)
    m.box(tint(col,.913),(x0+x1)*.5,y-rise-drop*.5,z+d,w/n,drop,.046,'bt')
    if(i===0||i===n-1)for(const k of sides){
      if((i===0&&k===-1)||(i===n-1&&k===1)){
        const u=k<0?x0:x1
        m.tri(tint(col,.839),[u,y-rise,z],k<0?e:b,k<0?a:c)
      }
    }
  }
  if(!m.near)return
  for(const side of sides){
    const u=x+side*(w*.5-.071)
    m.rod(0x8a887e,[u,y-rise-.392,z],[u,y-rise-.031,z+d*.876],.026,5)
    m.rod(0xe0d6b8,[u,y-.025,z],[u,y-rise-.04,z+d],.029,4)
  }
}
export function slab(m,x,y,z,w,d,c,railColor=iron,h=.962){
  course(m,c,x,y-.104,z,w,.208,d)
  rail(m,x,y,z+d-.036,w-.116,railColor,h)
  if(m.near){
    course(m,tint(c,.731),x,y-.162,z+d-.064,w,.036,.11)
    for(const dir of sides)m.at(x+dir*(w*.5-.06),y,z+d*.5,-dir*pi/2,()=>rail(m,0,0,0,d-.084,railColor,h))
  }
}
export function bollard(m,g,u,v,h=.795,col=post){
  if(!m.near)return
  m.lathe(col,u,g(u,v),v,[[.078,-.147],[.076,.133],[.054,.168],[.043,h-.172],[.065,h-.139],[.066,h-.069],[.051,h-.018],[0,h]],7)
  m.rod(0xc3baa8,[u,g(u,v)+h-.185,v],[u,g(u,v)+h-.151,v],.057,7)
}
