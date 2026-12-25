// Shared parts for the western Novi Beograd landmarks. Outlines come from the
// same map tiles as the collision walls. On a facade +X runs along the wall and
// +Z points at the street.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {ground} from './ground.mjs'
import {pi,cos,sin,atan2,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {ShapeUtils,Vector2} from 'three'

const tiles=new Map()
function tile(i,j){
  const key=i+'_'+j
  if(!tiles.has(key)){
    const f=new URL('../../public/map/b/'+key+'.bg',import.meta.url)
    tiles.set(key,existsSync(f)?JSON.parse(gunzipSync(readFileSync(f))):[])
  }
  return tiles.get(key)
}
/** World outline with every edge facing out. */
export function outline(id,x,z){
  const I=Math.floor(x/512),J=Math.floor(z/512)
  for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++)for(const b of tile(i,j))if(b[0]===id){
    const raw=Array.isArray(b[5][0])?b[5][0]:b[5],p=[]
    for(let k=0;k<raw.length;k+=2)p.push([raw[k]*.1+i*512,raw[k+1]*.1+j*512])
    let area=0
    p.forEach(([u,v],k)=>{const [a,c]=p[(k+1)%p.length];area+=u*c-a*v})
    return area>0?p.reverse():p
  }
  throw Error('Missing Novi Beograd outline '+id)
}
export function place(m,ox,oz){
  const ref=ground(ox,oz)
  const level=(x,z)=>ground(x,z)-ref
  /** Straight walls of an outline: fn(width, index) in facade coordinates. */
  function walls(pts,y,fn){
    pts.forEach(([a,b],i)=>{
      const [c,d]=pts[(i+1)%pts.length]
      m.at((a+c)/2-ox,y,(b+d)/2-oz,atan2(d-b,c-a),()=>fn(Math.hypot(c-a,d-b),i))
    })
  }
  const floor=pts=>{const h=pts.map(p=>level(...p));return (Math.min(...h)+Math.max(...h))/2}
  /** Rectangle: local X along the edge from corner 0 to corner 1 of the ring. */
  function block(id,edge,fn){
    const pts=outline(id,ox,oz),n=pts.length
    const [a,b]=pts[edge],[c,d]=pts[(edge+1)%n],[e,f]=pts[(edge+2)%n]
    const cx=(a+e)/2,cz=(b+f)/2
    m.at(cx-ox,floor(pts),cz-oz,atan2(d-b,c-a),()=>fn(Math.hypot(c-a,d-b),Math.hypot(e-c,f-d)))
  }
  const local=pts=>pts.map(([x,z])=>[x-ox,z-oz])
  return {ref,level,walls,floor,block,local,outline:id=>outline(id,ox,oz)}
}
/** Outline moved inwards by d, or outwards if d is negative. */
export function inset(pts,d){
  const n=pts.length,line=pts.map(([x,z],i)=>{
    const [a,b]=pts[(i+1)%n],l=Math.hypot(a-x,b-z),u=(a-x)/l,v=(b-z)/l
    return [x+v*d,z-u*d,u,v]
  })
  return line.map(([x,z,u,v],i)=>{
    const [a,b,p,q]=line[(i+n-1)%n],c=p*v-q*u
    if(Math.abs(c)<.02)return [x,z]
    const t=((x-a)*v-(z-b)*u)/c
    return [a+p*t,b+q*t]
  })
}
/** Underside of a projecting storey or roof. */
export function soffit(m,col,pts,y){
  const p=pts.map(([x,z])=>new Vector2(x,z))
  if(ShapeUtils.isClockWise(p))p.reverse()
  for(const [a,b,c] of ShapeUtils.triangulateShape(p,[]))m.tri(col,...[a,b,c].map(i=>[p[i].x,y,p[i].y]))
}
/** Four sides of a box plan w (X) by d (Z): 0 front, 1 right, 2 back, 3 left. */
export function side(m,w,d,k,fn){
  const x=k===1?w/2:k===3?-w/2:0,z=k===0?d/2:k===2?-d/2:0
  m.at(x,0,z,[0,-pi/2,pi,pi/2][k],()=>fn(k%2?d:w))
}
export const pane=(m,c,x,y,z,w,h)=>m.reflect(()=>m.wall(c,x,y,z,w,h))
export const glow=(m,c,x,y,z,w,h)=>m.lit(()=>m.wall(c,x,y,z,w,h))
export const slab=(m,c,x,y,z,w,h,d,skip='b')=>m.box(c,x,y,z,w,h,d,skip)

/** Glass wall in whole rooms. Each pane is separate, so its light at night
 *  belongs to one office. Far models use wide panes and no mullions. */
export function curtain(m,x0,x1,y0,floors,H,o={}){
  const {z=.03,bay=3,glass=0x2f7f7b,band=0x1c5a55,frame=0x9fb3b1,sill=.98,split=2,skip}=o
  const w=x1-x0,n=Math.max(1,Math.round(w/(m.near?bay:7))),p=w/n,x=(x0+x1)/2
  m.wall(band,x,y0+floors*H/2,z,w,floors*H)
  for(let f=0;f<floors;f++)for(let i=0;i<n;i++){
    if(skip?.(f,i,n))continue
    const h=H-sill,u=x0+p*(i+.5),shade=.84+.32*m.random()
    pane(m,tint(glass,shade),u,y0+H*f+sill+h/2,z+.03,p-(m.near?.09:.3),h-.05)
    if(m.near&&m.random()<.17){
      const k=.25+.5*m.random()
      m.wall(0xa9c3bb,u,y0+H*(f+1)-h*k/2-.03,z+.045,p-.2,h*k)
    }
  }
  if(!m.near)return
  for(let i=0;i<=n*split;i++)m.wall(frame,x0+w*i/(n*split),y0+floors*H/2,z+.075,i%split?.045:.075,floors*H)
  for(let f=0;f<=floors;f++){
    m.wall(frame,x,y0+f*H,z+.07,w,.06)
    if(f<floors)m.wall(frame,x,y0+f*H+sill,z+.07,w,.05)
  }
}
/** Air conditioner on brackets. */
export function cooler(m,x,y,z){
  m.box(0xd0d1c9,x,y,z+.17,.8,.54,.32,'b')
  m.wall(0x4b5255,x-.12,y,z+.335,.42,.42)
  m.wall(0xb8bab4,x-.12,y,z+.34,.36,.05)
}
const word=(s)=>s.normalize('NFD').replace(/[\u0300-\u0302\u0306-\u036f]/g,'').toUpperCase()
export function text(m,ink,s,x,y,z,w,h,lit=true,weight=.17,pitch=1){
  const t=word(s),k=Math.min(h,w/((t.length-1)*pitch+.8))
  const draw=()=>sign(m,ink,t,x,y-k/2,z,k,weight,0,pitch)
  if(lit)m.lit(draw);else draw()
}
/** Lettering painted on a level or tilted surface, one stroke per quad. */
export function painted(m,ink,s,to,size,weight=.2,pitch=1){
  const flat={face:(c,...p)=>m.face(c,...p.map(q=>to(q[0],q[1])))}
  sign(flat,ink,s,0,0,0,size,weight,0,pitch)
}
export function board(m,s,x,y,z,w,h,base,ink,lit=true){
  m.box(base,x,y,z+.06,w,h,.12,'b')
  if(m.near||h>.9)text(m,ink,s,x,y,z+.14,w*.9,h*.62,lit)
}
/** Shop glazing with a door, posters and light behind. */
export function shopfront(m,w,h,z,o={}){
  const {n=Math.max(2,Math.round(w/1.7)),frame=0xd3d4cf,glass=0x46565c,sill=.35,door=n>>1}=o
  pane(m,glass,0,h/2+sill/2,z,w,h-sill)
  if(!m.near)return
  m.wall(tint(frame,.8),0,sill/2,z+.03,w,sill)
  const p=w/n
  for(let i=0;i<=n;i++)m.wall(frame,p*(i-n/2),h/2,z+.05,.09,h)
  m.wall(frame,0,h-.62,z+.045,w,.08)
  m.wall(frame,0,h-.04,z+.045,w,.1)
  m.lit(()=>m.wall(0xe8d9b4,0,h-.33,z+.03,w-.3,.14))
  if(door>=0){
    const u=p*(door+.5-n/2)
    m.wall(tint(glass,.6),u,1.12,z+.06,p-.12,2.2)
    m.wall(frame,u,2.24,z+.07,p,.09)
    m.wall(0xb9bcbb,u+p*.28,1.08,z+.08,.045,.7)
  }
}
/** Rooftop machines behind a louvred screen. */
export function plant(m,x,y,z,w,d,h){
  m.box(0x9a9f9f,x,y+h/2,z,w,h,d,'d')
  if(!m.near)return
  for(const s of [-1,1])for(let k=1;k<5;k++)
    m.box(0x7f8586,x,y+h*k/5,z+s*(d/2+.04),w-.3,.1,.08,s>0?'b':'f')
}
export {ground,pi,cos,sin,atan2,tint}
