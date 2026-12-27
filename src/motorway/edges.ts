import {CURB,TILE,type Heights,type Roads} from '../geo'
import {UP,type Builder,type P} from '../mesh'
import {isMouth} from '../spans/portals'

// The edge of the motorway has no kerb and no footway. A strip of concrete
// slabs runs out into grass, or the lane into a hard shoulder. Worker code:
// it knows the lanes only from the rows wearPaths sends along.

/** Numbers to a row: both ends, width, lanes, class of road, one-way. */
export const ROW=8
export const FAST=10
/** Send only lane endpoints, widths and class to the surface worker. A small bleed
 * covers the outer lanes of divided roads on the opposite side of a seam.
 * With `foot` it sends the footpaths and alleys instead, which no garden wall may close. */
export function wearPaths(roads:Roads,tx:number,tz:number,foot=false){
  const ox=tx*TILE,oz=tz*TILE,half=TILE*.5
  const paths:number[]=[]
  for(const s of roads.grid.within(ox+half,oz+half,half+22)){
    const r=s.road
    if(s.elevated||foot!==r.idx<2||!foot&&r.lanes<1||s.length<.15)continue
    paths.push(s.a.x-ox,s.a.z-oz,s.b.x-ox,s.b.z-oz,r.width,r.lanes,r.idx,+r.one)
  }
  return new Float32Array(paths)
}
/** Paved width beside the outer lane where there is no third lane. */
export const SHOULDER=2.7
export interface FastEdge {
  /** Tile coordinates in metres. */
  ax:number;az:number;bx:number;bz:number
  /** Unit vector away from the lanes. */
  nx:number;nz:number
  shoulder:boolean
}
/** Whether the lanes have a hard shoulder on the right. Shared with the rails. */
export const hasShoulder=(idx:number,lanes:number,one:boolean)=>idx===FAST&&one&&lanes===2
/** The motorway's part of the kerb lines, taken out of `edges`. */
export function fastEdges(edges:number[][],paths?:Float32Array){
  const fast:FastEdge[]=[]
  if(!paths?.length)return {edges,fast}
  const rows:number[]=[]
  for(let i=0;i<paths.length;i+=ROW)if(paths[i+6]>=FAST)rows.push(i)
  if(!rows.length)return {edges,fast}
  const beside=(x:number,z:number,skip:number)=>{
    let best=99
    for(let i=0;i<paths.length;i+=ROW){
      if(i===skip)continue
      const ux=paths[i+2]-paths[i],uz=paths[i+3]-paths[i+1],l=ux*ux+uz*uz||1
      const t=Math.max(0,Math.min(1,((x-paths[i])*ux+(z-paths[i+1])*uz)/l))
      best=Math.min(best,Math.hypot(x-paths[i]-t*ux,z-paths[i+1]-t*uz)-paths[i+4]/2)
    }
    return best
  }
  const rest:number[][]=[]
  for(const edge of edges){
    let line=[edge[0],edge[1]]
    for(let j=2;j<edge.length;j+=2){
      const ax=edge[j-2]*.1,az=edge[j-1]*.1,bx=edge[j]*.1,bz=edge[j+1]*.1,x=(ax+bx)/2,z=(az+bz)/2
      let near=-1,least=.75,nx=0,nz=0,right=false
      for(const i of rows){
        const ux=paths[i+2]-paths[i],uz=paths[i+3]-paths[i+1],l=Math.hypot(ux,uz)||1
        const t=Math.max(0,Math.min(1,((x-paths[i])*ux+(z-paths[i+1])*uz)/l/l))
        const cx=x-paths[i]-t*ux,cz=z-paths[i+1]-t*uz,d=Math.hypot(cx,cz),gap=Math.abs(d-paths[i+4]/2)
        if(gap<least&&d>.5){least=gap;near=i;nx=cx/d;nz=cz/d;right=(cz*ux-cx*uz)/l>0}
      }
      if(near<0){line.push(edge[j],edge[j+1]);continue}
      if(line.length>2)rest.push(line)
      line=[edge[j],edge[j+1]]
      // Square to this piece of the edge, on the side the lanes are not.
      const l=Math.hypot(bx-ax,bz-az)||1,k=(bz-az)*nx-(bx-ax)*nz>0?1:-1
      const ox=(bz-az)/l*k,oz=-(bx-ax)/l*k
      const shoulder=right&&hasShoulder(paths[near+6],paths[near+5],!!paths[near+7])&&beside(x+ox*2.4,z+oz*2.4,near)>1.9
      fast.push({ax,az,bx,bz,nx:ox,nz:oz,shoulder})
    }
    if(line.length>2)rest.push(line)
  }
  return {edges:rest,fast}
}
/** Paints the shoulders in the control map, `over` metres onto the lanes. */
export function shoulders(ctx:OffscreenCanvasRenderingContext2D,fast:FastEdge[],colour:string,over=.1){
  ctx.save()
  ctx.lineCap='butt';ctx.strokeStyle=colour;ctx.lineWidth=SHOULDER+over+.1
  ctx.beginPath()
  for(const e of fast){
    if(!e.shoulder)continue
    const o=(SHOULDER+.1-over)/2,l=Math.hypot(e.bx-e.ax,e.bz-e.az)||1,x=(e.bx-e.ax)/l*.4,z=(e.bz-e.az)/l*.4
    ctx.moveTo(e.ax+e.nx*o-x,e.az+e.nz*o-z);ctx.lineTo(e.bx+e.nx*o+x,e.bz+e.nz*o+z)
  }
  ctx.stroke();ctx.restore()
}
export function edgeStrip(fast:FastEdge[],ox:number,oz:number,heights:Heights,m:Builder){
  let along=0
  for(const e of fast){
    const l=Math.hypot(e.bx-e.ax,e.bz-e.az)
    if(l<.02)continue
    const n=Math.ceil(l/4)
    const p=(t:number,out:number,h:number):P=>{
      const x=ox+e.ax+(e.bx-e.ax)*t+e.nx*out,z=oz+e.az+(e.bz-e.az)*t+e.nz*out
      return [x,heights.at(x,z)+h,z]
    }
    // Keep the winding upward whichever way the outline runs.
    const flip=(e.bx-e.ax)*e.nz-(e.bz-e.az)*e.nx<0
    const face=(a:P,b:P,c:P,d:P,col:number,kind:number,uv:[number,number,number,number],n?:P)=>flip?m.quad(d,c,b,a,col,kind,[uv[2],uv[1],uv[0],uv[3]],1,n):m.quad(a,b,c,d,col,kind,uv,1,n)
    for(let i=0;i<n;i++){
      const t=i/n,u=(i+1)/n,d=l/n
      const x=ox+e.ax+(e.bx-e.ax)*(t+u)/2,z=oz+e.az+(e.bz-e.az)*(t+u)/2
      if(x<ox||z<oz||x>=ox+TILE||z>=oz+TILE||isMouth(x,z)){along+=d;continue}
      // The lane runs on into the shoulder: the same asphalt, lit as if level.
      face(p(t,-.2,.006),p(t,.02,CURB+.02),p(u,.02,CURB+.02),p(u,-.2,.006),e.shoulder?0xffffff:0xb9b3a7,e.shoulder?4:2,[along,0,along+d,.2],e.shoulder?UP:undefined)
      if(!e.shoulder)face(p(t,.02,CURB+.02),p(t,.62,CURB+.02),p(u,.62,CURB+.02),p(u,.02,CURB+.02),0xcfc8ba,2,[along,0,along+d,.6])
      along+=d
    }
  }
}
