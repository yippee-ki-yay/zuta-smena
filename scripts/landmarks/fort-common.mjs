// Historic masonry, roofs and street furniture shared across the Belgrade Fortress.
import {cos,sin,pi,lerp,tint} from './kit.mjs'
import {edge,ground,sides} from './slavija-nw-common.mjs'
export {ground,edge,sides}
export const C={
  ashlar:0xd2c3af,rough:0xbba999,dark:0x907e70,brick:0xb06e55,mortar:0xcaa58a,
  lime:0xeadcc0,iron:0x343630,shade:0x292625,stone:0xd6c8ae,grass:0x8c9954,
  wood:0x72513b,slate:0x575f5c,glass:0x526366,red:0xb55c40,brass:0xcc9d4f,
}
export const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
export const at=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const span=(p,cb,loop=false)=>{
  for(let i=1;i<p.length+(loop?1:0);i++)cb(p[i-1],p[i%p.length],i-1)
}
export const world=(m,x,z,fn)=>m.at(-x,-ground(x,z)-.115,-z,0,fn)
export const centred=(n,w,cb)=>{for(let j=0;j<n;j++)cb(w*((j+.5)/n-.5),j)}
export function plane(m,c,p,y,style=0,holes=[]){
  m.dressed(()=>m.plan(c,p,y-.052,y,c,holes),style)
}
// A slope of coursed limestone with a brick replacement parapet on its lip.
// The left face is retained soil, +Z looks outward. Optional ledge and slots.
export function scarp(m,a,b,top,options={}){
  const {slope=.132,foot=Math.min(ground(...a),ground(...b))-2,
    colors=[C.rough,C.ashlar,C.brick],brick=1.42,coping=.24,reveal=true,depth=1.1}=options
  const H=top-foot
  if(H<.15)return
  const lower=top-Math.min(.55*H,brick+coping)
  edge(m,a,b,w=>{
    const band=(c,y,h,u,v,style=2)=>{
      const l=-w/2-.042,r=w/2+.042
      m.dressed(()=>{
        m.face(c,[l,y,u],[r,y,u],[r,h,v],[l,h,v])
        m.face(c,[l,y,-depth],[l,y,u],[l,h,v],[l,h,-depth])
        m.face(c,[r,y,u],[r,y,-depth],[r,h,-depth],[r,h,v])
      },style)
    }
    const angle=y=>(top-y)*slope
    band(colors[0],foot,lower,angle(foot),angle(lower))
    if(brick>0)band(colors[2],lower,top-coping,angle(lower),angle(top-coping),9)
    m.box(colors[1],0,top-coping*.5,-.39,w+.14,coping,1.19,'d')
    if(m.near&&reveal&&H>2){
      m.box(C.dark,0,lower-.173,angle(lower)-.08,w+.05,.13,.29,'d')
      m.box(colors[1],0,lower-.022,angle(lower)-.097,w+.1,.21,.46,'d')
      centred(Math.round(w/4.6),w,(x,i)=>{
        const y=lower-.74
        m.wall(C.shade,x,y,angle(y)+.04,.22,.29)
        m.box(C.dark,x,y-.156,angle(y),.37,.081,.27,'bd')
        if(i%2===0&&brick>1)m.wall(C.shade,x,top-.86,.16,.11,.46)
      })
      // Repaired patches and weathered single blocks.
      for(let j=0;j<w*.33;j++){
        const x=(m.random()-.5)*(w-.8),y=lower-.78-Math.floor(m.random()*(H-2.5)*2)*.45
        m.face(m.shade(colors[0],.14),[x-.35,y-.2,angle(y-.2)+.025],[x+.35,y-.2,angle(y-.2)+.025],
          [x+.35,y+.19,angle(y+.19)+.025],[x-.35,y+.19,angle(y+.19)+.025])
      }
    }
  })
}
export function rail(m,a,b,y,height=.99,tone=C.iron){
  edge(m,a,b,d=>{
    const n=Math.max(1,Math.round(d/2.5))
    for(let i=0;i<=n;i++){
      const x=d*(i/n-.5)
      m.box(tone,x,y+height/2,0,.081,height+.03,.081,'d')
    }
    m.box(tone,0,y+height,0,d+.093,.065,.088,'d')
    if(!m.near)return
    m.box(tone,0,y+.14,0,d+.03,.044,.051,'d')
    for(let i=0;i<n;i++){
      const x=d*(i/n-.5)
      for(let j=1;j<6;j++)m.wall(tone,x+j*d/(n*6),y+height*.5+.051,.009,.028,height-.16)
    }
  })
}
export function lantern(m,x,y,z,h=3.15){
  m.lathe(C.iron,x,y,z,[[.18,0],[.16,.38],[.106,.45],[.06,.68],[.048,h-.21],[.118,h-.131],[.076,h]],7)
  if(!m.near)return
  m.drum(C.iron,x,y+h,z,.139,.094,6,.21)
  m.lit(()=>m.drum(0xffe9b4,x,y+h+.255,z,.141,.439,6,.251))
  m.lathe(C.iron,x,y+h,z,[[.196,.421],[.291,.47],[.081,.611],[.019,.725],[0,.75]],6)
  m.at(x,y+h,z,0,()=>m.radial(6,.144,0,()=>m.rod(C.iron,[0,0,0],[0,.481,.108],.014,4)))
}
export function bench(m,x,y,z,angle,width=2.06){
  if(!m.near)return
  m.at(x,y,z,angle,()=>{
    for(const s of sides){
      m.box(C.iron,s*width*.34,.2,0,.121,.418,.454,'d')
      m.box(C.iron,s*width*.34,.651,-.254,.067,.51,.067,'d')
    }
    for(let i=0;i<4;i++)m.box(C.wood,0,.428,(i-1.5)*.12,width,.065,.1,'d')
    for(let i=0;i<3;i++)m.box(C.wood,0,.583+i*.128,-.193,width,.101,.045)
  })
}
export function cross(m,x,y,z,h,metal=C.brass){
  m.drum(metal,x,y+.5*h,z,h*.034,h,8)
  m.box(metal,x,y+.696*h,z,.59*h,h*.068,h*.068)
  if(m.near)for(const [a,b] of [[0,1],[.3,.696],[-.3,.696]])m.ball(metal,x+a*h,y+b*h,z,h*.055,h*.055,h*.055,8,4)
}
export function hip(m,x,y,z,w,d,h,r=.68,c=C.red){
  const a=[x-w*.5,y,z+d*.5],b=[x+w*.5,y,z+d*.5],e=[x-w*.5,y,z-d*.5],f=[x+w*.5,y,z-d*.5]
  const p=[x-r*w*.5,y+h,z],q=[x+r*w*.5,y+h,z]
  m.face(c,a,b,q,p);m.face(c,f,e,p,q)
  m.tri(tint(c,.94),e,a,p);m.tri(tint(c,.94),b,f,q)
  if(m.near){
    for(const [i,j] of [[p,q],[p,a],[p,e],[b,q],[f,q]])if(Math.hypot(i[0]-j[0],i[1]-j[1],i[2]-j[2])>.01)m.rod(tint(c,1.08),i,j,.096,5)
    m.box(tint(c,.78),x,y-.086,z,w,.18,d,'t')
  }
}
export function casement(m,x,y,z,w,h,trim=C.stone,c=C.glass,lit=false){
  m.wall(trim,x,y,z,w+.28,h+.32)
  m.wall(C.shade,x,y,z+.021,w+.09,h+.115)
  const pane=()=>m.wall(lit?0xf8ce85:c,x,y,z+.032,w,h)
  if(lit)m.lit(pane)
  else m.reflect(pane)
  if(m.near){
    m.box(trim,x,y-h*.5-.11,z+.031,w+.4,.143,.311,'bd')
    m.wall(trim,x,y,z+.056,.054,h+.045)
    m.wall(trim,x,y+h*.22,z+.064,w+.02,.066)
  }
}
export function archway(m,x,y,z,w,h,trim=C.stone,face=C.shade){
  const radius=w/2,H=h-radius
  m.archFill(face,x,y+H,z,radius,radius,12,H)
  m.arch(trim,x,y+H,z+.16,radius,radius,.248,.227,14,H)
  if(!m.near)return
  for(const s of sides)m.box(C.ashlar,x+s*(radius+.125),y+H,z+.081,.38,.16,.313,'b')
  m.box(C.lime,x,y+h+.072,z+.12,.38,.41,.281,'b')
}

