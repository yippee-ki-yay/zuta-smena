// Shared details on the route from the square to Gospodar Jevremova.
// X follows the surveyed frontage, +Z faces the pedestrian.
import {both,ink,pi,tint,range,bays,iron,steel,stone,glass,amber,trim,sash} from './press-kit.mjs'
export * from './press-kit.mjs'
export {francuska as plots,court} from './francuska-plots.mjs'

export const weather=0xa49583, umber=0x644f3f, patina=0x55665b
export function blockwork(m,w,b,t,c,n,z=.071,ratio=2.39,gap=.028){
  m.box(tint(c,.738),0,(b+t)/2,z*.475,w,t-b,z*1.047,'b')
  const h=(t-b)/n,d=h*ratio
  if(!m.near){m.wall(c,0,(b+t)/2,z+.022,w,t-b);return}
  for(let j=0;j<n;j++){
    const y=b+h*(j+.5)
    for(let left=-w*.5-(j%2)*d*.5;left<w*.5;left+=d){
      const u=Math.max(-w*.5,left),v=Math.min(w*.5,left+d)
      if(v-u>gap)m.wall(m.shade(c,.041),(u+v)*.5,y,z+.022,v-u-gap,h-gap)
    }
  }
}
export function lintel(m,x,y,z,w,c=stone){
  m.box(c,x,y,z,w,.21,.28,'b')
  if(!m.near)return
  m.box(tint(c,.884),x,y-.159,z-.027,w-.136,.098,.197,'b')
  m.box(c,x,y+.156,z+.041,w+.157,.106,.343,'b')
}
export function plaque(m,x,y,z,w,h,c,name,f,opts={}){
  m.box(c,x,y,z,w,h,.076,'b')
  if(!m.near)return
  ink(m,name,x,y,z+.061,w*.881,h*.568,f,{font:'narrow',lit:false,...opts})
  for(const s of both)for(const t of both)m.wall(steel,x+s*w*.45,y+t*h*.35,z+.059,.029,.027)
}
export function barred(m,x,y,z,w,h,step=.186,col=iron){
  if(!m.near)return
  m.wall(col,x,y+h*.281,z,w,.038)
  m.wall(col,x,y-h*.347,z,w,.044)
  bays(w,Math.max(1,Math.floor(w/step)),a=>m.wall(col,x+a,y,z+.012,.031,h),0)
}
export function arched(m,x,b,z,w,h,c=stone,opts={}){
  const {shade=glass,round=w*.5,stile=.138,depth=.204,frame=iron,blind=false,n=12}=opts
  const y=b+h-round,rx=w*.5
  const fill=()=>m.archFill(shade,x,y,z+.033,rx,round,m.near?n:7,h-round)
  if(blind)fill();else m.reflect(fill)
  if(!m.near)return
  m.arch(c,x,y,z+depth,rx,round,stile,depth,n,h-round)
  if(!blind){
    m.box(frame,x,y,z+.082,w,.092,.06,'b')
    m.wall(frame,x,y-(h-round)/2,z+.072,.077,h-round)
    m.wall(frame,x,y-(h-round)*.239,z+.071,w,.074)
    for(let j=1;j<6;j++){
      const a=pi*j/6
      m.rod(frame,[x,y,z+.077],[x+rx*Math.cos(a),y+round*Math.sin(a),z+.077],.026,4)
    }
  }
  m.box(c,x,b-.079,z+depth*.546,w+2*stile+.114,.158,depth+.111,'b')
}
export function dormer(m,x,y,z,w,h,r,clad=0x695d52){
  m.box(clad,x,y+h*.5,z-r*.493,w,h,r,'bd')
  m.gable(trim,x,y+h,z+.076,w+.184,w*.262,r+.21,clad)
  sash(m,x,y+h*.53,z+.024,w*.704,h*.676,{sill:false,frame:stone,blinds:.2})
  if(!m.near)return
  for(const s of both)m.rod(clad,[x,y+h+w*.263,z+.144],[x+s*w*.624,y+h-.028,z+.144],.065,5)
}
export function sconce(m,x,y,z,c=iron){
  if(!m.near)return
  m.box(c,x,y,z+.173,.082,.079,.451,'b')
  m.box(c,x,y+.122,z+.349,.272,.411,.271,'d')
  m.lit(()=>m.box(amber,x,y+.128,z+.359,.282,.293,.294,'dt'))
  m.drum(c,x,y+.407,z+.349,.274,.18,4,.058,pi*.25)
}
export function joints(m,w,b,t,n,z=.026,c=0x94897e){
  if(m.near)range(n,b,t,y=>m.wall(c,0,y,z,w,.035))
}
