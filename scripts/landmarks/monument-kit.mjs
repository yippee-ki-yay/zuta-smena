import {add} from './kit.mjs'
import {ground} from './ground.mjs'

export const sides=[-1,1]
// Convert world coordinates to a site's frame and sample its terrain.
export const place=(X,Z)=>({at:(x,z)=>[x-X,z-Z],level:(x,z)=>ground(x,z)-ground(X,Z)})

const normal=(a,b,c)=>{
  const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i])
  return [u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]
}
// Quads that choose their own winding: upwards, or away from a point.
export function up(m,col,...q){m.face(col,...(normal(q[0],q[1],q[2])[1]<0?q.reverse():q))}
export function away(m,col,ref,...q){
  const n=normal(q[0],q[1],q[2]),d=q[0].reduce((s,v,i)=>s+(v-ref[i])*n[i],0)
  m.face(col,...(d<0?q.reverse():q))
}

// Seated bronze figure with a book, facing +z. Simplified from photographs.
export function seated(m,col,x,y,z,s=1,hat=true){
  const p=(a,b,c)=>[x+a*s,y+b*s,z+c*s],k=m.near
  const ball=(a,b,c,r,h,d,n=k?10:6)=>m.ball(m.shade(col,.05),...p(a,b,c),r*s,h*s,d*s,n,k?7:4)
  const rod=(a,b,r,t=r)=>m.rod(col,p(...a),p(...b),r*s,k?8:5,t*s,true)
  m.lathe(col,...p(0,0,.02),[[1.02*s,0],[.96*s,.3*s],[.7*s,.46*s],[0,.5*s]],k?9:6,.2,false);ball(0,.98,.44,.44,.62,.32);ball(0,.72,.02,.62,.6,.62);m.box(col,...p(0,.78,-.27),.96*s,.95*s,.82*s)
  ball(0,1.02,.14,.54,.5,.6);rod([0,1.15,-.22],[0,2.12,-.13],.39,.42)
  ball(0,2.08,-.14,.54,.24,.31);ball(0,2.6,-.03,.23,.29,.25);if(k)ball(0,2.4,.06,.15,.14,.12)
  if(hat)m.drum(col,...p(0,2.83,-.06),.21*s,.19*s,k?12:7,.2*s)
  for(const q of sides){
    rod([q*.24,1.29,-.12],[q*.3,1.25,.6],.23,.2);rod([q*.3,1.22,.58],[q*.23,.42,.7],.2,.15)
    ball(q*.23,.4,.82,.13,.1,.24);ball(q*.46,.92,-.05,.2,.62,.5)
    rod([q*.5,2.06,-.13],[q*.62,1.6,.04],.16,.13);rod([q*.62,1.6,.04],[q*.36,1.5,.5],.13,.09)
    if(k)rod([0,2.51,.19],[q*.24,2.4,.15],.06,.02)
  }
  if(k){m.box(col,...p(-.36,1.66,.56),.42*s,.5*s,.12*s);rod([0,2.18,-.1],[0,2.42,-.05],.13)}
}

export function balustrade(m,col,x0,x1,y,z,h=.95,gap=.42){
  const w=x1-x0,c=(x0+x1)/2
  m.box(col,c,y+h-.09,z,w,.18,.36);m.box(col,c,y+.08,z,w,.16,.34,'d')
  if(!m.near){m.box(col,c,y+h/2,z,w,h*.7,.14,'td');return}
  const n=Math.max(1,Math.round(w/gap))
  for(let i=0;i<n;i++)m.box(col,x0+(i+.5)*w/n,y+h/2,z,.15,h-.3,.15,'td')
  const posts=Math.max(1,Math.round(w/4.2))
  for(let i=0;i<=posts;i++)m.box(col,x0+w*i/posts,y+h/2,z,.42,h+.06,.44,'d')
}
export {add}
