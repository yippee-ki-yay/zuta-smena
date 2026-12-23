import { range, sin, pi } from './kit.mjs'
import { relative } from './ground.mjs'
import { sign } from './lettering.mjs'

// All rings here follow the positive x/z winding from the Belgrade extract.
// Turn each working face towards the street. At the mapped door fraction
// (measured from a towards b), local X is positive on the a end of the face.
export function edge(m, plan, i, run) {
  const [x,z] = plan[i], [u,v] = plan[(i+1)%plan.length]
  const w = Math.hypot(u-x,v-z)
  m.at((x+u)/2,0,(z+v)/2,Math.atan2(z-v,x-u),()=>run(w))
}
export const skin = (m, f) => m.near ? m.dressed(f,6) : f()
export const glass = (m, f) => m.near ? m.reflect(f) : f()
export const scale = (plan, k) => plan.map(([x,z])=>[k*x,k*z])
export function level(m, [cx,cz], x=0,z=0) {
  const [u,,v] = m.here([x,0,z])
  return relative(cx+u,cz+v,cx,cz)
}

// Use short sections over the bilinear terrain. The landmark origin is
// 115 mm above grade, 20 mm below the nominal top of the pavement.
export function paving(m,site,x,z,w,d,col=0xb2aba1,offset=.046) {
  const nx=Math.ceil(w/2.37),nz=Math.ceil(d/2.19)
  const p=(i,j)=>{
    const u=x+w*(i/nx-.5),v=z+d*(j/nz-.5)
    return [u,level(m,site,u,v)-m.pos[1]+offset,v]
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    m.face(m.shade(col,.041),p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j))
  }
}

// Broad cast steps. Riser depth follows the elevation at the outer edge.
export function steps(m,site,w,top,depth,land=1.4,x=0,z=0) {
  const foot = level(m,site,x,z+depth)-.09
  const n = Math.max(1,Math.round((top-foot)/.17))
  const end = depth-land
  m.box(0xada79f,x,top-.35,z+land*.5,w,.7,land,'b')
  for(let i=0;i<n;i++) {
    const y=top-(i+1)*(top-foot)/n
    m.box(i%2 ? 0xadaaa3 : 0xbeb8af,x,y-.26,z+land+end*(i+.5)/n,w,.52,end/n,'bd')
  }
}

// Storefront doors with a glazed transom and push bars.
export function doors(m,x,y,z,w,count=4,frame=0x324656,h=2.76) {
  m.box(frame,x,y+h/2,z+.08,w,h,.15,'b')
  const pitch=(w-.12)/count
  range(count,x-(count-1)*pitch/2,x+(count-1)*pitch/2,(u,i)=>{
    const back=i===0||i===count-1
    const pane=()=>m.wall(back?0x385261:0x947053,u,y+1.07,z+.19,pitch-.09,1.98)
    if(back)m.reflect(pane)
    else m.lit(pane)
    m.reflect(()=>m.wall(0x526776,u,y+h/2+1.08,z+.19,pitch-.09,h-2.25))
    m.wall(0xcbcfcd,u,y+1.17,z+.22,pitch-.08,.052)
    m.box(0xdfd6be,u+(i%2?-1:1)*pitch*.33,y+1.07,z+.26,.046,.46,.088,'b')
  })
}

export function plate(m,txt,x,y,z) {
  m.box(0xebe3cc,x,y,z,.39,.32,.068,'b')
  m.wall(0x143986,x,y,z+.048,.36,.287)
  sign(m,0xf4f2e6,txt,x,y-.094,z+.063,.185,.126,0,.86)
}

// Three metal flagpoles. A sculpted fold on both sides of every stripe
// keeps the flags legible from either direction of travel.
export function flags(m,site,x,z,yaw=0) {
  m.at(x,0,z,yaw,()=>range(3,-3.45,3.45,(u,i)=>{
    const y=level(m,site,u)
    m.drum(0xa39e90,u,y-.03,0,.25,.65,6)
    m.rod(0xc4c6c3,[u,y,0],[u,y+8.2,0],.075,6,.044)
    m.ball(0xb69c59,u,y+8.23,0,.093,.093,.093,5,3)
    const stripes=i===1?[0xb72232,0x19468a,0xefece4]:[0x214986,0xf3f1e9,0x214986]
    const pt=(j,k)=>[u+2.16*j,y+8.08-.46*k-.27*j,.18*sin(pi*(2.7*j+.08*k))]
    for(let k=0;k<3;k++)for(let f=0;f<6;f++) {
      const a=f/6,b=(f+1)/6
      const q=[pt(a,k+1),pt(b,k+1),pt(b,k),pt(a,k)]
      m.face(stripes[k],...q)
      m.face(stripes[k],...q.reverse())
    }
  }))
}
