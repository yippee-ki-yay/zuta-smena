import {type Heights, type Shape, CURB, TILE, inRing, mix, random, rings} from './geo'
import {type Builder, type P, UP} from './mesh'
import {isMouth} from './spans/portals'
import {gridStep} from './ground-grid'
import {FAST,ROW} from './motorway/edges'

/** Fit dry utilities to the actual carriageway cuts, including curved
 * islands. No changes to the triangles used by tyre or pedestrian tests. */
export function roadHardware(batch:Builder, land:Heights, ox:number, oz:number,
  edges:number[][], cut:Map<number,Shape[]>, paths?:Float32Array){
  if(!paths?.length)return
  const urban=ox>=-5632 && ox<2560 && oz>=-3072 && oz<=2048
  if(!urban)return
  const onRoad=(x:number,z:number)=>{
    x-=ox;z-=oz
    if(x<0||z<0||x>=TILE||z>=TILE)return false
    const parts=cut.get(Math.floor(z/32)*16+Math.floor(x/32))
    if(!parts)return false
    for(const shape of parts){
      let inside=false
      for(const loop of rings(shape))if(inRing(x*10,z*10,loop))inside=!inside
      if(inside)return false
    }
    return true
  }
  // Match the diagonal split in the road mesh, even when a drain
  // straddles adjacent height-field cells with slightly different grades.
  const floor=(x:number,z:number)=>{
    const n=gridStep(land,Math.floor(x/32)*32,Math.floor(z/32)*32,true)
    const x0=Math.floor(x/n)*n,z0=Math.floor(z/n)*n,u=(x-x0)/n,v=(z-z0)/n
    const a=land.at(x0,z0),b=land.at(x0+n,z0+n)
    return a*(1-Math.max(u,v))+b*Math.min(u,v)+(u>v?land.at(x0+n,z0):land.at(x0,z0+n))*Math.abs(u-v)
  }
  const place=(x:number,z:number,dx:number,dz:number,w:number,d:number,kind:number)=>{
    const walk=kind===42||kind===43
    const p=(u:number,v:number):P=>{
      const a=x+w*u*dx-d*v*dz,b=z+w*u*dz+d*v*dx
      return [a,walk?land.at(a,b)+CURB+.017:floor(a,b)+.014,b]
    }
    // A flat cover does not lie on the foot of a bank.
    const middle=land.at(x,z)
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])
      if(Math.abs(land.at(x+u,z+v)-middle)>.22)return
    batch.quad(p(-.5,-.5),p(-.5,.5),p(.5,.5),p(.5,-.5),kind===41?0x777675:0x8d8c89,kind,[0,0,1,1],1,UP)
  }
  const rng=random(337+ox*53+oz*151)
  const spaced=new Set<number>()
  for(let j=0;j<paths.length;j+=ROW){
    const ax=paths[j]+ox,az=paths[j+1]+oz,ux=paths[j+2]+ox-ax,uz=paths[j+3]+oz-az
    const length=Math.hypot(ux,uz),width=paths[j+4],lanes=paths[j+5]
    if(width<3.4||length<8||paths[j+6]>=FAST)continue
    const dx=ux/length,dz=uz/length
    const seed=random(Math.round(ax*30+az*120))
    const step=34+seed()*18
    for(let t=3+step*seed();t<length-3;t+=step){
      const shift=Math.floor(seed()*lanes)+.5
      const lane=width*(shift/lanes-.5)+(seed()-.5)*1.19
      const x=ax+t*dx-lane*dz,z=az+t*dz+lane*dx
      if(x<ox||x>=ox+TILE||z<oz||z>=oz+TILE||isMouth(x,z)||!onRoad(x,z))continue
      const key=Math.floor((x-ox)/6)+86*Math.floor((z-oz)/6)
      if(spaced.has(key))continue
      spaced.add(key)
      const a=Math.atan2(dz,dx)+seed()*.71
      const w=seed()>.32?.732:.861
      place(x,z,Math.cos(a),Math.sin(a),w,w,40)
    }
  }
  for(const edge of edges){
    let next=2+rng()*22
    for(let j=2;j<edge.length;j+=2){
      const x0=edge[j-2]*.1+ox,z0=edge[j-1]*.1+oz,x1=edge[j]*.1+ox,z1=edge[j+1]*.1+oz
      const len=Math.hypot(x1-x0,z1-z0)
      if(len<.01)continue
      const dx=(x1-x0)/len,dz=(z1-z0)/len
      for(;next<len;next+=20+rng()*14){
        if(next<.53||len-next<.53)continue
        const x=mix(x0,x1,next/len),z=mix(z0,z1,next/len)
        if(x-ox<1.9||x-ox>TILE-1.9||z-oz<1.9||z-oz>TILE-1.9||isMouth(x,z))continue
        const plus=onRoad(x-dz*.6,z+dx*.6)
        if(plus===onRoad(x+dz*.6,z-dx*.6))continue
        const u=plus?-dz:dz,v=plus?dx:-dx
        place(x+.39*u,z+.39*v,dx,dz,.625,.476,41)
        if(rng()>.58&&!onRoad(x-u*1.14,z-v*1.14)){
          const large=rng()>.38
          place(x-u*1.14,z-v*1.14,dx,dz,large?.83:.285,large?.546:.285,large?42:43)
        }
      }
      next-=len
    }
  }
}
