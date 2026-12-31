import {ground as worldHeight,opening} from './ground.mjs'
// Shared components for the large, low buildings of Novi Beograd.
import {Vector2,ShapeUtils} from 'three'
import {cos,sin,range,tint} from './kit.mjs'

export const grade=(x,z)=>worldHeight(x,z)-60
export function ground(x,z,yaw){
  const h=grade(x,z)
  const a=cos(yaw),b=sin(yaw)
  return (u,v)=>grade(x+a*u-b*v,z+b*u+a*v)-h
}
export const signs=[-1,1]
export function stripe(m,col,points,z){
  for(let i=1;i<points.length-1;i++){
    const p=points[0],a=points[i],b=points[i+1]
    if((a[0]-p[0])*(b[1]-p[1])>(a[1]-p[1])*(b[0]-p[0]))m.tri(col,[...p,z],[...a,z],[...b,z])
    else m.tri(col,[...p,z],[...b,z],[...a,z])
  }
}
export function doors(m,count,width,h,y,z,frame=0x9fadb2,glass=0x304350){
  // Keep the transom level and extend the kick plate uphill.
  const [,height]=opening(m,0,y+h/2,z,width,h,.07)
  if(height<.4)return
  if(height<h)m.wall(frame,0,y+(h-height)/2,z,width,h-height)
  y+=h-height
  h=height
  m.reflect(()=>m.wall(glass,0,y+h/2,z,width,h,count,2))
  const a=width/count
  for(let j=0;j<=count;j++){
    const x=j*a-width/2
    m.wall(frame,x,y+h*.5,z+.038,j%2===0?.163:.087,h)
    if(j===count)break
    if(m.near){
      m.wall(tint(glass,1.2+m.random()*.5),x+a*.5,y+h*.51,z+.014,a*.83,.125)
      m.wall(frame,x+(j%2?.17:a-.17),y+h*.46,z+.057,.047,.439)
      m.wall(tint(frame,.69),x+a*.5,y+.091,z+.076,a-.102,.171)
    }
  }
  for(const i of [Math.min(2.38,h*.85),h])m.wall(frame,0,y+i,z+.049,width,.126)
}
export function railing(m,x,y,z,w,color=0xb8bfc1,h=1.08){
  m.box(color,x,y+h,z,w,.078,.078,'bd')
  m.wall(color,x,y+.4*h,z,w,.06)
  const n=Math.ceil(w/1.615)
  range(n+1,x-.5*w,x+.5*w,u=>m.box(color,u,y+h*.5,z,.076,h,.068,'b'))
}

// Work in local metres along an OSM edge. When the plan follows a
// clockwise loop, positive z on its facade is the exterior.
export function edge(m,[ax,az],[bx,bz],fn){
  const w=Math.hypot(bx-ax,bz-az)
  m.at((ax+bx)/2,0,(az+bz)/2,Math.atan2(bz-az,bx-ax),()=>fn(w))
}
export function under(m,col,points,y){
  // Use the same triangles as plan(), reversing the winding.
  const p=points.map(([x,z])=>new Vector2(x,z))
  const pt=i=>[p[i].x,y,p[i].y]
  for(const [i,j,k] of ShapeUtils.triangulateShape(p,[]))m.tri(col,pt(i),pt(j),pt(k))
}

export function tricolor(m,x,y,z,h=9,scale=1){
  m.at(x,y,z,.18,()=>{
    m.rod(0xb2b7b5,[0,0,0],[0,h+.17,0],.082,6,.046)
    if(m.near){
      m.drum(0x8f9192,0,.29,0,.127,.58,7,.115)
      m.drum(0xd2d1cc,0,.08,0,.273,.16,7)
      m.ball(0xcea864,0,h+.23,0,.094,.094,.094,6,4)
    }
    const n=m.near?9:3,phase=(x+z)*.17
    const pt=(i,j,d=0)=>{
      const t=i/n
      return [-t*2.53*scale,h-(j*.542+.104*t+.1*t*sin(t*7+phase))*scale,.296*scale*sin(t*6+phase)*t+d]
    }
    const flag=[0xb22634,0x244080,0xfaf7ea]
    for(let j=0;j<3;j++)for(let i=0;i<n;i++){
      const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1)
      m.face(flag[j],a,b,c,d)
      m.face(flag[j],d,c,b,a)
    }
    // Small heraldic device at the hoist.
    if(m.near)for(const s of signs){
      const a=pt(2,1.49,.031*s)
      m.at(...a,s===1?0:Math.PI,()=>{
        m.wall(0xab2030,0,0,0,.38*scale,.535*scale)
        m.wall(0xeba944,0,.34*scale,.013,.257*scale,.107*scale)
        m.wall(0xf7edda,0,0,.025,.277*scale,.115*scale)
        m.wall(0xf7edda,0,0,.026,.105*scale,.46*scale)
      })
    }
  })
}

// Sloping curtain walls shared by Sava Centar and the former
// InterContinental. The top span contracts at the corners of Hall B.
export function curtain(m,w,b,t,depth,top=w,color=0x366179,frame=0x637986,bay=1.63,course=2.472,offset=0){
  const h=t-b,cols=Math.round(w/bay),rows=Math.max(1,Math.round(h/course))
  const n=m.near?cols:Math.max(1,Math.ceil(cols/6)),r=m.near?rows:2
  const p=(u,v,d=0)=>[(u-.5)*(w+(top-w)*v)+offset*v,b+h*v,-depth*v+d]
  const q=(c,l,lo,j,hi,d)=>m.face(c,p(l,lo,d),p(j,lo,d),p(j,hi,d),p(l,hi,d))
  m.reflect(()=>{
    for(let i=0;i<n;i++){
      const fade=m.random()*.104-.071
      for(let j=0;j<r;j++){
        const factor=.958+.141*(j+.5)/r+fade+(m.random()>.967?.083:0)
        const col=m.shade(tint(color,factor),.043)
        const lo=j/r,hi=(j+1)/r
        let sill=lo
        if(m.pavement&&j===0){
          // Interpolate along the inclined mullions so the stone and
          // glass stay coplanar even on the sloping roof of Sava Centar.
          for(const u of [i/n,(i+1)/n]){
            const [x,,z]=p(u,0)
            sill=Math.max(sill,(m.pavement(x,z)+.18-b)/h)
          }
          sill=Math.min(hi,sill)
          if(sill>lo)m.dressed(()=>q(frame,i/n,lo,(i+1)/n,sill,0),0)
        }
        if(hi>sill)q(col,i/n,sill,(i+1)/n,hi,0)
      }
    }
  })
  if(m.near){
    for(let j=1;j<rows;j++){
      const v=j/rows,d=.034/h
      q(frame,0,v-d,1,v+d,.029)
      if(j%2===0)q(tint(color,.62),0,v-.093/h,1,v-d,.032)
    }
    for(let i=1;i<cols;i++){
      const u=i/cols,d=.029/w
      q(frame,u-d,0,u+d,1,.046)
      if(i%8===0){
        const a=p(u,0,.139),z=p(u,1,.139)
        m.rod(tint(frame,1.146),a,z,.105,5)
        if(h>7)for(const j of [.121,.561,.92])m.rod(frame,p(u,j,0),p(u,j,.371),.117,5)
      }
    }
  }else{
    for(let i=1;i<n;i++)q(frame,i/n-.082/w,0,i/n+.082/w,1,.087)
  }
  m.box(frame,offset,t,-depth,top+.192,.194,.336,'bd')
  m.box(frame,0,b,0,w+.178,.207,.324,'bt')
  for(const j of [0,1])m.rod(tint(frame,.842),p(j,0),p(j,1),.14,m.near?6:4)
}

const letters={
 a:[[[.063,.54],[.212,.65],[.454,.638],[.543,.537],[.543,0]],[[.54,.364],[.287,.371],[.068,.312],[.017,.196],[.067,.053],[.252,0],[.49,.091]]],
 c:[[[.52,.549],[.391,.644],[.209,.646],[.058,.524],[.016,.324],[.066,.114],[.233,.009],[.406,.031],[.545,.132]]],
 e:[[[.544,.128],[.414,.023],[.218,.013],[.074,.109],[.025,.304],[.076,.522],[.205,.645],[.405,.637],[.524,.537],[.564,.332],[.037,.332]]],
 g:[[[.574,.655],[.574,-.097],[.444,-.236],[.218,-.26],[.076,-.158]],[[.572,.496],[.384,.65],[.203,.635],[.063,.522],[.023,.325],[.065,.138],[.229,.013],[.403,.034],[.567,.175]]],
 n:[[[.041,.656],[.041,0]],[[.046,.438],[.232,.633],[.433,.639],[.558,.528],[.571,0]]],
 o:[[[.267,.652],[.105,.579],[.031,.349],[.079,.133],[.216,.023],[.417,.019],[.552,.159],[.593,.391],[.51,.563],[.398,.645],[.267,.652]]],
 r:[[[.056,0],[.056,.655]],[[.061,.432],[.226,.619],[.451,.662]]],
 s:[[[.518,.534],[.352,.65],[.149,.62],[.04,.516],[.087,.397],[.424,.296],[.525,.199],[.449,.061],[.236,.01],[.037,.105]]],
 t:[[[.217,.87],[.217,.123],[.309,.016],[.461,.036]],[[.024,.628],[.43,.628]]],
 v:[[[.015,.656],[.295,.02],[.578,.65]]]
}
export function savaLogo(m,label,x,y,z,scale){
  let advance=0
  const glyphs=[...label].map(c=>{
    const data=letters[c],w=c===' '?.271:c==='r'||c==='t'?.456:.591
    const begin=advance
    advance+=w+.162
    return [begin,data||[]]
  })
  m.lit(()=>{
    for(const [l,g] of glyphs)for(const stroke of g){
      const p=([u,v])=>[x+(l+u-(advance-.162)*.5)*scale,y+v*scale]
      for(let j=1;j<stroke.length;j++){
        const [a,b]=p(stroke[j-1]),[c,d]=p(stroke[j]),f=.0557*scale/Math.hypot(c-a,d-b)
        const u=(d-b)*f,v=(a-c)*f
        stripe(m,0xfffdf6,[[a+v*.45-u,b-u*.45-v],[c-v*.45-u,d+u*.45-v],[c-v*.45+u,d+u*.45+v],[a+v*.45+u,b-u*.45+v]],z)
      }
    }
  })
}
