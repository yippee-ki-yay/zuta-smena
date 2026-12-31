import {opening} from './ground.mjs'
// Shared limestone vocabulary of the former royal residences on Kralja Milana.
// Each elevation is built looking out along local +z, in metres.
import { cos,sin,pi,tau,rad,range,tint,lerp } from './kit.mjs'
import { tricolor } from './ornament.mjs'

export const ashlar=0xbeb6a7,plinth=0x9d9587,stone=0xdcd1c0,lit=0xf1e7d8,
  chalk=0xfff9ef,grey=0x8f8679,railing=0x383732,glass=0x394451,copper=0x7dbcae,patina=0x42766f
export const sides=[-1,1]

// A profile drawn across the elevation. Face the stone at the ends so that a
// single moulding can return onto the neighbouring bay without open corners.
export function course(m,x,y,z,width,h,reach,color=stone,cap=true) {
  m.box(color,x,y,z+reach*.45,width,h,reach*1.15,cap?'b':'blr')
}
export function crown(m,x,y,z,w,size=1,carved=false) {
  course(m,x,y,z,w+.36*size,.26*size,.48*size,lit)
  if(!m.near)return
  course(m,x,y-.24*size,z,w+.2*size,.17*size,.35*size,stone)
  course(m,x,y-.62*size,z,w+.07*size,.61*size,.15*size,ashlar)
  course(m,x,y-.95*size,z,w+.1*size,.13*size,.24*size,stone)
  if(carved){
    const n=Math.max(2,Math.round(w/(size*.67)))
    range(n,x-w/2+.21*size,x+w/2-.21*size,u=>{
      m.box(stone,u,y-.32*size,z+.281*size,.135*size,.22*size,.24*size,'bt')
      m.wall(lit,u,y-.66*size,z+.16*size,.29*size,.21*size)
    })
  }
}
export function quoin(m,x,y0,y1,z,w=.86) {
  const n=Math.max(1,Math.round((y1-y0)/.55)),dh=(y1-y0)/n
  if(!m.near){m.wall(stone,x,(y1+y0)/2,z+.061,w,y1-y0);return}
  for(let j=0;j<n;j++){
    course(m,x,y0+(j+.5)*dh,z,w+(j%2?.14:.02),dh-.064,.14,j%2?stone:lit)
  }
}
export function balustrade(m,x,y,z,w,h=1,posts=3,col=stone){
  const span=w/(posts-1)
  m.box(col,x,y+h*.92,z,w+.12,.17*h,.38,'d')
  if(!m.near){
    m.box(tint(col,.83),x,y+h*.41,z,w,h*.82,.22,'td')
    return
  }
  m.box(col,x,y+h*.085,z,w+.06,.19*h,.34,'d')
  for(let i=0;i<posts;i++){
    const u=x-w/2+span*i
    m.box(col,u,y+h*.5,z,.5,h,.39,'d')
    m.box(lit,u,y+h*.96,z,.56,.17*h,.43,'d')
    if(i===posts-1)continue
    const count=Math.max(1,Math.round((span-.56)/.31))
    for(let k=0;k<count;k++){
      const f=u+.28+(span-.56)*(k+.5)/count
      // Two crossed lathe-like relief silhouettes, with light picked up on the neck.
      const profile=[[.18,.11],[.39,.081],[.49,.104],[.68,.064],[.85,.119]]
      for(let j=1;j<profile.length;j++){
        const [p,r]=profile[j-1],[q,s]=profile[j]
        const c=j%2?col:lit
        m.face(c,[f-r,y+h*p,z+.06],[f+r,y+h*p,z+.06],[f+s,y+h*q,z+.06],[f-s,y+h*q,z+.06])
        m.face(c,[f+r,y+h*p,z-.06],[f-r,y+h*p,z-.06],[f-s,y+h*q,z-.06],[f+s,y+h*q,z-.06])
      }
    }
  }
}
export function column(m,x,y,z,h,r,style='doric',col=stone){
  const n=m.near?12:7
  const rich=style==='corinthian'||style==='ionic'
  const ht=rich?1.64*r:r*.89
  if(!m.near){m.lathe(col,x,y,z,[[r,0],[r*.8,h]],n,0,true);return}
  m.box(col,x,y+r*.22,z,2.6*r,.44*r,2.6*r,'d')
  m.lathe(col,x,y,z,[[r*1.2,.44*r],[r*1.2,.59*r],[r,.68*r],[r,.8*r],[r*.84,h-ht-.17*r],[r*.98,h-ht-.17*r],[r*.98,h-ht],[r*.82,h-ht],[r*1.24,h-.35*r]],n)
  m.box(col,x,y+h-.17*r,z,2.64*r,.36*r,2.64*r,'t')
  if(style==='ionic')for(const s of sides){
    m.rod(lit,[x+s*r,y+h-r*.77,z-r],[x+s*r,y+h-r*.77,z+r],r*.45,8,r*.45,true)
    m.rod(grey,[x+s*r,y+h-r*.77,z+r],[x+s*r,y+h-r*.77,z+1.08*r],r*.2,7,r*.17,true)
  }
  if(style==='corinthian')for(let i=0;i<8;i++){
    const t=i*pi/4
    m.rod(lit,[x+.86*r*cos(t),y+h-ht,z+.86*r*sin(t)],[x+1.41*r*cos(t),y+h-r*.41,z+1.41*r*sin(t)],.12*r,4,r*.31,true)
  }
}
export function pediment(m,x,y,z,w,h,deep=.24,col=lit) {
  m.gable(col,x,y,z,w,h,deep,ashlar)
  if(!m.near)return
  m.tri(tint(col,.84),[x-w*.405,y+.08,z+.012],[x+w*.405,y+.08,z+.012],[x,y+h*.88,z+.012])
  m.box(col,x,y-.055,z-deep*.44,w+.11,.16,deep+.19,'b')
  for(const d of sides)m.rod(lit,[x+d*(w*.5+.04),y,z+.076],[x,y+h+.025,z+.076],w>.5?.096:.05,5)
  if(w>3){
    m.ball(stone,x,y+h*.39,z+.06,h*.26,h*.25,.115,9,5)
    for(const d of sides)for(let j=0;j<3;j++)
      m.ball(stone,x+d*w*(.09+j*.068),y+h*(.31-.043*j),z+.055,w*.05,h*.084,.084,6,3,0,d*(j===0?.29:-.31))
  }
}
export function pane(m,x,b,z,w,h,{arch=false,head='none',frame=stone,sash=chalk,bars=false,shield=false,depth=0,dark=glass}={}){
  const glassTint=m.shade(dark,.18),r=w*.5,top=b+h,baseArc=top-r
  const [,size]=opening(m,x,b+h/2,z,w,h)
  if(size<(arch?r:0)+.45)return
  h=size
  b=top-h
  m.reflect(()=>{
    if(arch)m.archFill(glassTint,x,baseArc,z+.048,r,r,m.near?10:5,h-r)
    else m.wall(glassTint,x,b+h*.5,z+.048,w,h)
  })
  if(!m.near)return
  // Stone architrave, reveal, lintel and sash. Project the frame from the wall
  // and reserve the centre for a deep tinted daylight reflection.
  const span=arch?h-r:h
  for(const s of sides){
    m.box(frame,x+s*(r+.061),b+span*.5,z+.079,.154,span+.045,.165,'btd')
    m.wall(sash,x+s*(r-.031),b+span*.5,z+.071,.062,span)
  }
  if(arch){
    m.arch(frame,x,baseArc,z+.166,r,r,.143,.17,10)
    m.arch(sash,x,baseArc,z+.081,r-.048,r-.048,.055,0,9)
    m.box(lit,x,top+.093,z+.13,.245,.295,.27,'b')
  }else{
    m.box(frame,x,top+.066,z+.077,w+.29,.153,.185,'b')
    m.wall(sash,x,top-.041,z+.076,w,.082)
  }
  const transom=arch?baseArc:b+h*.705
  m.wall(sash,x,transom,z+.074,w,.103)
  m.wall(sash,x,b+(transom-b)*.5,z+.074,.083,transom-b)
  if(bars)for(const s of sides){
    for(let j=1;j<3;j++){
      const d=r*.34*j
      m.wall(railing,x+s*d,b+span*.5,z+.083,.033,span)
    }
  }
  if(head==='triangle')pediment(m,x,top+.47,z+.34,w+.85,.45,.34)
  if(head==='straight'||head==='triangle'){
    course(m,x,top+.285,z,w+.395,.18,.218,stone)
    course(m,x,top+.455,z,w+.622,.16,.35,lit)
  }
  if(head==='key'){
    const W=r*1.22
    m.face(lit,[x-W*.78,top+.1,z+.101],[x+W*.78,top+.1,z+.101],[x+W,top+.55,z+.101],[x-W,top+.55,z+.101])
    for(const s of sides)m.rod(grey,[x+s*r*.355,top+.11,z+.11],[x+s*r*.46,top+.545,z+.11],.02,4)
  }
  m.box(frame,x,b-.082,z+.105,w+.47,.173,.315,'b')
  if(shield){
    m.wall(railing,x,b-.438,z+.083,w,.545)
    range(8,x-r+.079,x+r-.079,u=>m.wall(frame,u,b-.432,z+.113,.074,.561))
  }
}
export function flag(m,x,y,z,h,a=0){
  m.rod(0x999992,[x,y,z],[x,y+h,z],.049,6,.034)
  tricolor(m,x,y+h-.14,z,1.57,a)
}
export function lantern(m,x,y,z){
  m.ball(0x242b31,x,y,z,.37,.54,.37,9,6)
  m.lit(()=>m.ball(0xffe7b3,x,y,z,.364,.405,.379,9,6))
  m.rod(railing,[x,y+.39,z],[x,y+1.7,z],.044,6)
}
export function spire(m,x,b,z,r,ornate=true){
  const n=m.near?32:16
  const h=r*.962,turret=h+1.98
  // Eight-faced copper lantern with individual dormer hoods and seams.
  m.lathe(copper,x,b,z,[[r,0],[r,.2],[r*.94,h*.43],[r*.76,h*.77],[r*.43,h],[r*.36,h+.43],[r*.36,h+1.29],[r*.43,h+1.42],[r*.39,turret],[r*.084,turret+6.28],[0,turret+6.28]],n,pi/8)
  m.lathe(patina,x,b,z,[[r*.39,h+.33],[r*.39,h+.47],[r*.386,h+1.25],[r*.475,h+1.31],[r*.45,h+1.56]],8,pi/8,false)
  if(m.near)for(let j=0;j<16;j++){
    const a=j*tau/16,d=cos(a),e=sin(a)
    const line=[[r+.037,0],[r+.037,.2],[r*.948,h*.43],[r*.768,h*.77],[r*.438,h],[r*.37,h+.43],[r*.367,h+1.29],[r*.43,h+1.42],[r*.398,turret],[r*.091,turret+6.28]]
    for(let k=1;k<line.length;k++){
      const [r1,y]=line[k-1],[r2,v]=line[k]
      m.rod(patina,[x+r1*d,b+y,z+r1*e],[x+r2*d,b+v,z+r2*e],.024,4)
    }
    if(j%2===0)m.at(x+sin(a)*r,b,z+cos(a)*r,-a,()=>{
      m.box(patina,0,.86,-.22,1.3,1.69,.64)
      m.archFill(0x273333,0,1.03,.13,.38,.4,9,.85)
      m.arch(copper,0,1.03,.2,.38,.4,.11,.14,9,.85)
      pediment(m,0,1.68,.22,1.68,.55,1.05,copper)
    })
  }
  const atop=b+turret+6.28
  m.rod(railing,[x,atop,z],[x,atop+1,z],.109,7,.062)
  m.ball(0xb09a4d,x,atop+.44,z,.204,.241,.204,8,4)
  if(ornate){
    const gilded=0xce9c49
    m.ball(gilded,x,atop+1,z,.193,.391,.14,8,5)
    for(const d of sides){
      m.ball(gilded,x+d*.42,atop+1.09,z,.17,.54,.099,8,4,0,-d*1.07)
      if(m.near)for(let i=0;i<5;i++)m.rod(gilded,[x+d*(.12+.08*i),atop+1.01,z],[x+d*(.46+.13*i),atop+1.32+i*.067,z],.082,4,.011)
    }
  }
}

