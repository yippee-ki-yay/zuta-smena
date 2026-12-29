import {survey,opening} from './ground.mjs'
import {rad,pi,sin,cos,tint,lerp} from './kit.mjs'
import {shape,courts} from './nemanjina-data.mjs'
import {ground,sides,edge} from './slavija-nw-common.mjs'
import {sign} from './lettering.mjs'

export {shape,courts,ground,edge,sign,rad,pi,sin,cos,tint,lerp,sides}
// Nemanjina rises to the south-east. Use one horizontal frame for the
// crossroads so every return, arcade and gateway meets the same pavement.
const theta=40.45*rad,c=cos(theta),s=sin(theta),X=20.98,Z=473.85
export const uv=(u,v)=>[X+c*u-s*v,Z+s*u+c*v]
export const level=(u,v)=>ground(...uv(u,v))+.129
export const scene=(m,x,z,fn)=>{
  survey(m,x,z)
  m.at(X-x,-ground(x,z)-.115,Z-z,theta,fn)
}
export function indexed(n,w,fn,mid=0){
  for(let i=0;i<n;i++)fn(mid+w*((i+.5)/n-.5),i,w/n)
}
export function hull(m,id,y,h,color,roof=0x736960,texture=2){
  m.dressed(()=>m.plan(color,shape[id],y,y+h,roof,courts[id]||[]),texture)
}
export const palette={
  lime:0xe1d3bc,white:0xe9e1cc,light:0xd2bfa3,beige:0xc3b09a,brown:0x987f69,
  ashlar:0xc3b5a3,sand:0xbea98f,granite:0x978677,concrete:0xb4aba1,
  iron:0x3b3c3c,gate:0x423026,black:0x272629,glass:0x51606a,roof:0x6f6960,
  tile:0xa6593d,copper:0x527265,brick:0xb56b52,brass:0xcfa55c,blue:0x385b97,
}
const p=palette
export function frieze(m,color,x,y,w,h=.15,z=0,d=.29){
  m.box(color,x,y,z+d*.38,w,h,d,'b')
}
export function pane(m,x,y,z,w,h,trim=p.white,col=p.glass,options={}){
  ;[y,h]=opening(m,x,y,z,w,h)
  if(h<.45)return
  const {lit=false,sill=true,arch=false,transom=.21,gloss=true,split=true}=options
  const front=lit?0xf6cf8e:col
  const rx=w*.5,rh=arch?Math.min(.46*h,.5*w):0
  const rect=(tone,grow,depth)=>{
    if(arch&&m.near)m.archFill(tone,x,y+h/2-rh,z+depth,rx+grow,rh+grow,8,h-rh+grow)
    else m.wall(tone,x,y,z+depth,w+2*grow,h+2*grow)
  }
  if(trim&&m.near)rect(trim,.149,0)
  if(m.near)rect(0x342e2b,.043,.015)
  const glaze=()=>rect(front,0,.035)
  if(lit)m.lit(glaze)
  else if(gloss)m.reflect(glaze)
  else glaze()
  if(!m.near)return
  if(split){
    m.wall(trim||p.iron,x,y,z+.056,.043,h+.052)
    m.wall(trim||p.iron,x,y+h*transom-rh*.24,z+.064,w+.041,.053)
  }
  if(sill&&trim)frieze(m,trim,x,y-h*.5-.102,w+.412,.145,z,.287)
}
export function pilaster(m,x,y,z,h,w,c,band=false){
  m.box(c,x,y+h/2,z,w,h,.47,'btd')
  if(!m.near)return
  if(band){
    const n=Math.max(1,Math.floor(h/.54))
    indexed(n,h,(u)=>m.box(c,x,y+.5*h+u,z+.197,w+.067,h/n-.045,.158,'b'))
  }
  m.box(c,x,y+.189,z,w+.15,.379,.735,'bt')
  m.box(tint(c,.86),x,y+h-.473,z,w+.135,.105,.654,'b')
  m.box(c,x,y+h-.24,z,w+.18,.33,.724,'b')
  m.box(tint(c,1.13),x,y+h-.054,z,w+.29,.162,.836,'b')
}
export function classical(m,x,y,z,h,r,c=p.lime,order='ionic'){
  const foot=[[1.42,0],[1.42,.25],[1.26,.31],[1.26,.41],[1.05,.56],[1.08,.63],[.99,.71]]
  const top=[[.878,h-1.02],[.97,h-.93],[.97,h-.81],[1.14,h-.64],[1.32,h-.29],[1.32,h-.24]]
  const profile=m.near?[...foot,...top]:[[1.07,0],[.933,h-.51],[1.3,h-.24]]
  m.lathe(c,x,y,z,profile.map(([a,b])=>[a*r,b]),m.near?12:7)
  m.box(c,x,y+h-.103,z,2.97*r,.275,2.97*r,'bt')
  if(!m.near)return
  m.box(c,x,y+.151,z,2.96*r,.32,2.96*r,'bd')
  if(order==='ionic'){
    for(const side of sides)m.rod(c,[x+side*r,y+h-.45,z+.212],[x+side*r,y+h-.45,z+r*1.15],.236,8,.246,true)
  }else if(order==='corinthian'){
    for(let j=-2;j<=2;j++)m.ball(c,x+j*r*.48,y+h-.58,z+r*.9,.139,.32,.151,6,4,-.343,-.156*j)
  }
}
export function pediment(m,x,y,z,w,h,tone){
  m.gable(tone,x,y,z,w,h,.461)
  if(!m.near)return
  m.tri(tint(tone,.76),[x-w*.362,y+.205,z+.026],[x+w*.362,y+.205,z+.026],[x,y+h-.151,z+.026])
  frieze(m,tone,x,y+.011,w+.213,.22,z-.26,.616)
  for(const a of sides)m.rod(tone,[x+a*w*.523,y-.025,z+.014],[x,y+h+.063,z+.014],.124,6)
}
export function stairs(m,x,y,z,w,n,h=.156,d=.324){
  for(let i=0;i<n;i++)m.box(i%2?0xb7a897:0xc9bbae,x,y-(n+i)*h/2,z+(i+.5)*d,w,(n-i)*h,d+.035,'bd')
}
export function doors(m,x,y,z,w,h,c=p.gate){
  m.wall(c,x,y+h/2,z,w,h)
  if(!m.near)return
  for(const a of sides){
    const k=x+a*w*.24
    pane(m,k,y+h*.635,z+.054,w*.366,h*.566,p.brown,0x3b4340,{sill:false,split:false})
    m.wall(tint(c,1.16),k,y+h*.176,z+.048,w*.38,h*.2)
    m.wall(c,k,y+h*.176,z+.067,w*.314,h*.164)
    m.box(p.brass,x+a*.119,y+h*.431,z+.147,.035,.49,.077)
  }
}
export function coat(m,x,y,z,size=1){
  m.at(x,y,z,0,()=>{
    const r=size
    m.drum(p.brass,0,.413*r,0,r*.32,.09*r,7,.36*r)
    m.wall(0x9b2b2b,0,0,.04*r,.63*r,.756*r)
    m.tri(0x9b2b2b,[-.315*r,-.377*r,.04*r],[0,-.612*r,.04*r],[.315*r,-.377*r,.04*r])
    m.wall(0xf5e9df,0,.02*r,.075*r,.078*r,.61*r)
    m.wall(0xf5e9df,0,.038*r,.083*r,.516*r,.076*r)
    if(!m.near)return
    for(const s of sides){
      for(let j=0;j<3;j++)m.rod(0xe1d6bb,[s*.291*r,(.228-j*.092)*r,.079*r],[s*(.551+j*.071)*r,(-.198-.107*j)*r,.064*r],r*.077,5,.011)
      m.ball(p.brass,.21*s*r,.515*r,.053*r,.054*r,.073*r,.068*r,6,3)
    }
  })
}
export function flag(m,x,y,z,h,w=2.65,fabric=[0xb5333c,0x32508a,0xf4eddf]){
  m.rod(p.iron,[x,y,z],[x,y+h,z],.042,6)
  const n=m.near?9:3,t=.213*w
  for(let i=0;i<n;i++){
    const v=(j,k)=>[x+w*j/n,y+h-.16-k*t-.19*j/n,z+.215*sin(3*pi*j/n)+.31*j/n]
    for(let j=0;j<3;j++){
      const q=[v(i,j+1),v(i+1,j+1),v(i+1,j),v(i,j)]
      m.face(fabric[j],...q)
      m.face(fabric[j],...q.reverse())
    }
  }
  if(m.near&&fabric[0]===0xb5333c)coat(m,x+w*.28,y+h-.16-1.45*t,z+.241,w*.221)
}
export function plaque(m,x,y,z,text,w,h,c=0x304c61){
  m.box(c,x,y,z,w,h,.132,'b')
  if(!m.near)return
  sign(m,p.white,text,x,y-h*.216,z+.086,Math.min(h*.42,w/(text.length*1.112)),.135,0,1.03)
}
export function iron(m,a,b,h=1.81,posts=2.7,col=p.iron){
  const ya=level(...a),yb=level(...b),d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(d/posts)
  edge(m,a,b,w=>{
    const pt=(t,y)=>[w*(t-.5),lerp(ya,yb,t)+y,0]
    m.face(0x8f8175,pt(0,-.57),pt(1,-.57),pt(1,.32),pt(0,.32))
    m.face(0x8f8175,pt(1,-.57),pt(0,-.57),pt(0,.32),pt(1,.32))
    for(const y of [.43,h])m.rod(col,pt(0,y),pt(1,y),.053,4)
    for(let i=0;i<=n;i++){
      m.rod(col,pt(i/n,0),pt(i/n,h+.09),.072,5)
      if(m.near&&i<n)for(let j=1;j<11;j++)m.rod(col,pt((i+j/11)/n,.34),pt((i+j/11)/n,h+.063),.024,3)
    }
  })
}


// Four sloped faces joining an inset ridge. Width follows local X.
export function hip(m,x,y,z,w,d,h,color=p.tile,style=4){
  const a=w/2,b=d/2,c=Math.max(.073,a-b*.91)
  const left=[x-c,y+h,z],right=[x+c,y+h,z]
  const p1=[x-a,y,z+b],p2=[x+a,y,z+b],p3=[x+a,y,z-b],p4=[x-a,y,z-b]
  m.dressed(()=>{
    m.face(color,p1,p2,right,left)
    m.face(color,p3,p4,left,right)
    m.tri(tint(color,.92),p2,p3,right)
    m.tri(tint(color,.93),p4,p1,left)
  },style)
  if(!m.near)return
  for(const [a,b] of [[p1,left],[p2,right],[p3,right],[p4,left],[left,right]])m.rod(tint(color,1.154),a,b,.095,5)
}
export function balustrade(m,x,y,z,w,h=.95,c=p.lime){
  m.box(c,x,y+h-.071,z,w+.18,.191,.447)
  m.box(c,x,y+.114,z,w+.079,.231,.426)
  const n=Math.ceil(w/3.9),b=w/n
  for(let i=0;i<=n;i++)m.box(c,x+w*(i/n-.5),y+h*.477,z,.581,h,.496,'td')
  if(!m.near)return
  for(let i=0;i<n;i++)indexed(Math.max(3,Math.round((b-.52)/.356)),b-.52,(u)=>{
    const k=x-w*.5+(i+.5)*b+u
    m.drum(c,k,y+.39*h,z,.106,.399*h,5,.141)
    m.drum(c,k,y+.729*h,z,.114,.393*h,5,.061)
  })
}

// Painted aluminium window walls, with a repeatable mix of blinds,
// incandescent office lights and individual condensers on the spandrels.
export function condenser(m,x,y,z,tone=0xd6d4cb,pipe=false){
  if(!m.near)return
  m.box(0x585650,x,y-.286,z+.158,.871,.073,.473,'b')
  m.box(tone,x,y,z+.248,.842,.552,.412,'b')
  m.rod(0x686c68,[x-.111,y,z+.455],[x-.111,y,z+.473],.221,7,.211,true)
  for(let i=-2;i<=2;i++)m.wall(tone,x-.111,y+i*.068,z+.485,.347,.019)
  m.wall(0x777d84,x+.279,y+.135,z+.462,.147,.054)
  if(pipe)m.rod(tone,[x+.434,y-.037,z+.325],[x+.631,y+.498,z+.059],.036,4)
}
export function ribbon(m,w,h,n,y,z,seed,tone=0xb0a79b,glazing=0x657684,air=3,blinds=true){
  const b=w/n,H=h*.529
  m.wall(tone,0,y-h*.244,z-.026,w,h*.517)
  if(!m.near){
    m.reflect(()=>m.wall(glazing,0,y+h*.145,z+.028,w,H))
    indexed(Math.ceil(n/4),w,x=>m.wall(tone,x,y,z+.04,.146,h))
    return
  }
  indexed(n,w,(x,i)=>{
    const q=(i*97+seed*67+i*i*7)%323
    const wall=tint(tone,.932+(q%9)*.011)
    m.wall(wall,x,y-.272*h,z,b-.03,.462*h)
    const col=tint(glazing,.817+(q%37)*.0116)
    if(q%29===2)m.lit(()=>m.wall(0xf2d5a0,x,y+.141*h,z+.024,b-.081,H))
    else m.reflect(()=>m.wall(col,x,y+.141*h,z+.022,b-.077,H))
    m.wall(0xc4c4bd,x-b/2,y+.141*h,z+.068,.101,H+.074)
    if(blinds&&q%5===1){
      const hh=(.19+(q%11)*.067)*H
      m.wall(tint(0xc4c2bb,.879+(q%9)*.013),x,y+.141*h+H*.5-hh*.5,z+.049,b-.118,hh)
    }
    if(air&&q%air===1)condenser(m,x,y-.301*h,z+.02,0xd5d3ca,q%3===2)
  })
  for(const s of sides)frieze(m,0xaaa9a2,0,y+.141*h+s*H*.5,w+.028,.084,z+.042,.113)
}

// shop() takes the pavement threshold at the centre of a frontage.
// Display shelves and lettering are separate from the reflective doors.
export function shop(m,x,y,z,w,label,bg,ink=0xffefd2,kind='glass',top=4.013){
  const n=Math.max(3,Math.round(w/1.653)),frame=0x343734
  m.at(x,y,z,0,()=>{
    const cap=top-.837
    m.box(0x514941,0,1.291,-.182,w,top+1.214,.491,'b')
    indexed(n,w-.213,(q,i,b)=>{
      const door=i===Math.floor(n*.5)
      const glaze=kind==='bakery'?0x654431:kind==='bank'?0x5b736d:0x495057
      m.reflect(()=>m.wall(tint(glaze,door?.694:1),q,cap*.515,.116,b-.158,cap-.165))
      if(!m.near)return
      m.box(frame,q-b/2,cap*.5,.139,.087,cap,.17,'btd')
      m.wall(frame,q,cap-.571,.148,b,.063)
      if(door){
        m.rod(0xcfb795,[q-b*.299,.864,.197],[q-b*.299,1.557,.197],.033,4)
        m.box(0xcabb9e,q,-.067,.289,b+.153,.292,.603,'b')
        m.box(0x93938f,q,-.31,.429,b+.181,.196,.856,'b')
      }else if(kind==='bakery'||kind==='shoes'){
        for(let j=0;j<2;j++){
          const y=.881+j*.446
          m.box(0x957046,q,y,.218,b-.134,.082,.253,'b')
          m.lit(()=>m.wall(0xffcb7a,q,y+.052,.21,b-.14,.047))
          indexed(3,b-.172,(a,k)=>{
            const color=kind==='shoes'?[0xe9e2d3,0x252a2b,0xb05a3e]:[0xdf9c4f,0xeab86b,0xc88144]
            m.ball(color[(k+i+j)%3],q+a,y+.182,.175,(b-.493)*.15,.109,.105,5,3,0,.071)
          })
        }
      }else if(kind==='bank'){
        m.wall(0xeceadc,q,1.343,.165,b-.152,.481)
        m.wall(bg,q,1.344,.186,b-.188,.068)
      }
    })
    m.box(bg,0,top-.423,.143,w,.861,.576,'b')
    if(!m.near||!label)return
    const size=Math.min(.486,(w-.42)/(label.length*1.082))
    m.lit(()=>{
      sign(m,ink,label.replaceAll('Ф','О'),0,top-.422-size*.5,.451,size,.154,0,1.076)
      for(let j=0;j<label.length;j++)if(label[j]==='Ф')m.wall(ink,(j-label.length*.5+.5)*size*1.076,top-.422,.457,.143*size,1.362*size)
    })
    m.lit(()=>m.wall(kind==='bakery'?0xffcf8c:0xede3c6,0,cap-.108,.235,w-.376,.057))
  })
}
