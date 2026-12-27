import {ASPHALT,LAWN} from './ground'
import {blokAt,noviEast} from './bloks'
import type {Segment} from '../geo'

// The wide streets of Novi Beograd have no footway at the kerb. A strip of
// grass comes first, then the asphalt path. Seen on every main street in the
// Panoramax pictures of 2023 to 2026 described in scripts/novi/README.md.

/** Width of the grass at the kerb. */
export const KERB_GRASS=3.6
/** Zemun and the old villages keep their footways. */
export function kerbGrass(s:Segment){
  const x=(s.a.x+s.b.x)/2,z=(s.a.z+s.b.z)/2
  if(x>noviEast||s.road.idx<4)return false
  return s.road.name==='Nehruova'||[0,45,-45].some(d=>!!blokAt(x-s.dz*d,z+s.dx*d))
}
/** Worker code. `rows` come from verges(), `walks` are the mapped footpaths in
 * metres of the tile. A strip gets a path of its own only where none is mapped. */
export function mowNovi(ctx:OffscreenCanvasRenderingContext2D,rows:Float32Array,walks:number[][],stops:number[][]){
  if(!rows.length)return
  const mapped=(x:number,z:number,dx:number,dz:number)=>walks.some(w=>{
    for(let i=2;i<w.length;i+=2){
      const ux=w[i]-w[i-2],uz=w[i+1]-w[i-1],l=Math.hypot(ux,uz)
      if(l<1||Math.abs(ux*dx+uz*dz)/l<.85)continue
      const t=((x-w[i-2])*ux+(z-w[i-1])*uz)/l/l
      if(t<-.1||t>1.1)continue
      if(Math.hypot(x-w[i-2]-t*ux,z-w[i-1]-t*uz)<5.5)return true
    }
    return false
  })
  ctx.save();ctx.lineCap='butt'
  const line=(x:number,z:number,u:number,v:number,wide:number,color:string)=>{
    ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(u,v);ctx.lineWidth=wide;ctx.strokeStyle=color;ctx.stroke()
  }
  for(const pass of [0,1])for(let i=0;i<rows.length;i+=6){
    const [x,z,u,v,wide,side]=rows.subarray(i,i+6),l=Math.hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l
    if(pass){line(x,z,u,v,wide,LAWN);continue}
    if(!side)continue
    for(let d=0,n=Math.ceil(l/6);d<n;d++){
      const at=(k:number,o:number)=>[x+dx*l*k-dz*o*side,z+dz*l*k+dx*o*side],m=at((d+.5)/n,wide*.5+4)
      if(mapped(m[0],m[1],dx,dz))continue
      const [a,b]=at(d/n,wide*.5+1.1),[c,e]=at((d+1)/n,wide*.5+1.1)
      line(a,b,c,e,2.3,ASPHALT)
    }
  }
  ctx.fillStyle=ASPHALT
  for(const [x,z] of stops){ctx.beginPath();ctx.arc(x,z,5.2,0,7);ctx.fill()}
  ctx.restore()
}
