// Shared by the West 65 tower, mall and avenue. The whole blok is one grid,
// turned 32.35 degrees. Plans use its own axes, in metres from the western
// corner of the tower: u to the southeast, v to the northeast, h up.
import {ground} from './ground.mjs'
import {rad} from './kit.mjs'

export const turn=32.35*rad
const C=Math.cos(turn),S=Math.sin(turn),X0=-4621.68,Z0=-313.3
export const world=(u,v)=>[X0+C*u+S*v,Z0+S*u-C*v]
export const plan=([x,z])=>[C*(x-X0)+S*(z-Z0),S*(x-X0)-C*(z-Z0)]
// Everything inside draws at (u, h, -v).
export function frame(m,[u,v],fn){
  const [x,z]=world(u,v)
  m.ref=[x,ground(x,z)+.115,z]
  m.at(0,0,0,turn,()=>m.at(-u,0,v,0,fn))
}
// Pavement level at a plan position, in the model's own heights.
export const grade=(m,u,v)=>{const [x,z]=world(u,v);return ground(x,z)+.115-m.ref[1]}
export const col=(...c)=>c.reduce((s,v)=>s<<8|Math.max(0,Math.min(255,Math.round(v))),0)
// A flat elevation between two plan points, seen from outside with a on the
// left. fn draws with x across its width, z out of the wall.
export function side(m,[a,b],[c,d],fn){
  m.at((a+c)/2,0,-(b+d)/2,Math.atan2(b-d,c-a),()=>fn(Math.hypot(c-a,d-b)))
}
