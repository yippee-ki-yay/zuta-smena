import {ground as worldHeight} from './ground.mjs'
import {rad,cos,sin,lerp} from './kit.mjs'

export const axis=-60.08*rad
export const station=[-331.37,173.43], bronze=[-294.51,186.71], sides=[-1,1]
export const world=(u,v)=>[station[0]+u*cos(axis)-v*sin(axis),station[1]+u*sin(axis)+v*cos(axis)]
export const surface=worldHeight
const ref=surface(...station)
export const ground=(u,v)=>surface(...world(u,v))-ref+.02

export function hip(m,roof,x,y,z,w,d,h,tip=0){
  // Continuous hipped metal roof. The central ridgeline runs east-west.
  const a=x-w/2,b=x+w/2,f=z+d/2,r=z-d/2,t=y+h
  const L=[a+tip,t,z],R=[b-tip,t,z]
  m.face(roof,[a,y,f],[b,y,f],R,L)
  m.face(roof,[b,y,r],[a,y,r],L,R)
  m.tri(roof,[a,y,r],[a,y,f],L)
  m.tri(roof,[b,y,f],[b,y,r],R)
  if(!m.near)return
  const seam=0x625862
  m.rod(seam,L,R,.07,5)
  for(const s of sides){
    const back=z+s*d/2
    for(const P of [L,R])m.rod(seam,[P===L?a:b,y,back],P,.065,5)
    for(let i=a+.54;i<b;i+=.78){
      const q=tip>.01?Math.min(1,(i-a)/tip,(b-i)/tip):1
      const zz=lerp(back,z,q),yy=y+q*h
      m.rod(seam,[i,y,back],[i,yy,zz],.026,3)
    }
  }
}

export function siteFrame(m,anchor,world){
  const [ox,oz]=anchor,Y=surface(ox,oz)
  const pts=world.map(([x,z])=>[x-ox,z-oz])
  const face=(i,fn,j=(i+1)%pts.length)=>{
    const [x,z]=pts[i],[u,v]=pts[j],a=Math.atan2(v-z,u-x),w=Math.hypot(v-z,u-x)
    const current=(s=0,t=0)=>surface(ox+(u+x)/2+s*cos(a)-t*sin(a),oz+(v+z)/2+s*sin(a)+t*cos(a))-Y+.02
    m.at((x+u)/2,0,(z+v)/2,a,()=>fn(w,current))
  }
  return {pts,face}
}
export function frame(m,x,y,z,w,h,d=2,c=0xe4dfd7,glass=0x475667,upper=.26){
  m.reflect(()=>m.wall(m.shade(glass,.129),x,y,z+.034,w,h))
  if(!m.near)return
  for(const side of sides){
    m.box(c,x+w*.5*side,y,z+.087,.072,h+.09,.117,'b')
    m.box(c,x,y+h*.5*side,z+.083,w+.129,.096,.116,'b')
  }
  for(let i=1;i<d;i++)m.box(c,x+w*(i/d-.5),y,z+.092,.073,h,.098,'b')
  if(upper)m.box(c,x,y+(.5-upper)*h,z+.086,w+.03,.073,.127,'b')
  if(m.random()<.235)m.wall(0x9a9c94,x,y+h*.228,z+.056,w-.039,h*.514)
}
export function rear(m,face,edges,rows,step=3.21,y=3.39){
  for(const i of edges)face(i,w=>{
    const n=Math.floor(w/3.529)
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5)
      for(let k=0;k<rows;k++){
        const a=y+step*k
        m.wall(m.shade(0x55606a,.199),x,a,.038,1.639,1.824)
        if(!m.near)continue
        m.wall(0xc8c3ba,x,a,.072,.079,1.831)
        m.wall(0x9e9c90,x,a-.959,.054,1.898,.137)
      }
    }
  })
}
