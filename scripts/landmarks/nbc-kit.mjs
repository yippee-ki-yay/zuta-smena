// Shared parts for the famous offices, institutions and shops of Novi Beograd.
// Outlines come from the map tiles, so every wall stands on its collision wall.
import {place,outline,curtain,pane,glow,atan2,tint} from './nbw-kit.mjs'
export * from './nbw-kit.mjs'

export const roof=0x84878a
/** Building at a site origin: fn(points, base height) in metres about X, Z. */
export function building(m,X,Z,id,fn){
  const P=place(m,X,Z),pts=outline(id,X,Z)
  m.at(0,P.floor(pts),0,0,()=>fn(P.local(pts)))
}
/** Every wall of a ring; on a wall +X runs along it and +Z faces the street. */
export function walls(m,p,fn){
  p.forEach((a,i)=>{
    const b=p[(i+1)%p.length]
    along(m,a,b,w=>fn(w,i))
  })
}
export function along(m,a,b,fn){
  m.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,atan2(b[1]-a[1],b[0]-a[0]),()=>fn(Math.hypot(b[0]-a[0],b[1]-a[1])))
}
/** Strip windows between projecting parapets. */
export function bands(m,x0,x1,y0,floors,H,o={}){
  const {sill=1.4,band=0xe4e6e5,out=.24,z=0}=o,w=x1-x0,x=(x0+x1)/2
  curtain(m,x0,x1,y0,floors,H,{bay:2.6,split:1,...o,sill,band:o.reveal??0x46525a,z:z+.03})
  for(let f=0;f<floors;f++)m.box(m.shade(band,.012),x,y0+f*H+sill/2,z+out/2,w+out*2,sill,out,'b')
}
/** Heavy edge of a flat roof, h high and standing out by d. */
export const cornice=(m,col,w,y,h,d)=>m.box(col,0,y+h/2,d/2,w+d*2,h,d,'')
/** Shop windows and doors along a ground floor. */
export function lobby(m,w,h,o={}){
  const {frame=0x8b9296,glass=0x6b818c}=o,n=Math.max(1,Math.round(w/(m.near?2.9:8.7))),k=w/n
  m.wall(tint(glass,.42),0,h/2,.03,w,h)
  for(let i=0;i<n;i++){
    const x=-w/2+k*(i+.5),door=m.near&&i===n>>1&&w>8
    pane(m,tint(glass,.72+.55*m.random()),x,h/2+.12,.07,k-.08,h-.3)
    // A lit ceiling and the counters behind some of the panes.
    if(m.near&&m.random()<.4)glow(m,0xe9dcba,x,h-.55,.09,k-.5,.1)
    if(m.near&&m.random()<.3)m.wall(tint(glass,.5),x,1,.09,k*.6,1.1)
    if(door){for(const s of [-1,1])m.wall(frame,x+s*.95,1.2,.12,.09,2.4);m.wall(frame,x,2.4,.12,2,.12);m.wall(frame,x,1.2,.12,.07,2.4)}
  }
  if(m.near)for(let i=0;i<=n;i++)m.wall(frame,-w/2+k*i,h/2,.1,.1,h)
  m.wall(frame,0,.14,.11,w,.28);m.wall(frame,0,h-.06,.11,w,.14)
}
/** Vertical boards or louvres standing on a panel. */
export function louvres(m,col,x,y,z,w,h,n){
  m.wall(tint(col,.6),x,y,z,w,h)
  const k=m.near?n:Math.ceil(n/4)
  for(let i=0;i<k;i++)m.box(m.shade(col,.06),x,y-h/2+h*(i+.5)/k,z+.06,w,h/k*.62,.12,'b')
}
