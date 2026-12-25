import mouths from './mouths.json'
import {isWell} from '../novi/stairwells'

// Pure data module shared with terrain workers. Keep lookup independent of the
// main thread's full road graph. Each row describes a short open trench.
const cells=new Map<number,number[][]>()
const key=(x:number,z:number)=>Math.floor(x/32)*65536+Math.floor(z/32)
for(const row of mouths){
  const [x,z,u,v,w]=row
  const minX=Math.floor((Math.min(x,u)-w)/32),maxX=Math.floor((Math.max(x,u)+w)/32)
  const minZ=Math.floor((Math.min(z,v)-w)/32),maxZ=Math.floor((Math.max(z,v)+w)/32)
  for(let i=minX;i<=maxX;i++)for(let j=minZ;j<=maxZ;j++){
    const k=i*65536+j
    if(!cells.has(k))cells.set(k,[])
    cells.get(k)!.push(row)
  }
}
export function isMouth(px:number,pz:number){
  if(isWell(px,pz))return true
  const local=cells.get(key(px,pz))
  if(!local)return false
  for(const [x,z,u,v,w] of local){
    const a=u-x,b=v-z,t=((px-x)*a+(pz-z)*b)/(a*a+b*b)
    if(t>=0&&t<=1&&(px-x-a*t)**2+(pz-z-b*t)**2<w*w)return true
  }
  return false
}
export function portals(ox:number,oz:number,ctx:OffscreenCanvasRenderingContext2D){
  ctx.save()
  ctx.lineCap='butt';ctx.lineJoin='round';ctx.strokeStyle='#ffffa8'
  for(const [x,z,u,v,w] of mouths){
    if(Math.max(x,u)<ox-10||Math.max(z,v)<oz-10||Math.min(x,u)>ox+522||Math.min(z,v)>oz+522)continue
    const l=Math.hypot(x-u,z-v)
    const a=(x-u)*.28/l,b=(z-v)*.28/l
    ctx.lineWidth=w*2
    ctx.beginPath();ctx.moveTo(x-ox+a,z-oz+b);ctx.lineTo(u-ox-a,v-oz-b);ctx.stroke()
  }
  ctx.restore()
}
