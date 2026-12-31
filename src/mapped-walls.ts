import {closestT,d2Seg,decode,mix,type Heights,type RawSurface,type Roads,type XZ} from './geo'
import {UP,type Builder} from './mesh'
import type {Collider} from './physics'
import {flowerGarden,plazaBeds,sivBasin} from './gardens'
import {fortBarrier} from './landmarks/fort.sites'
import {grobljeBarrier} from './landmarks/groblje.sites'
import {tasmajdanBarrier} from './landmarks/tasmajdan.sites'
import {zeleniBarrier} from './landmarks/zeleni.sites'
import {zemunBarrier} from './landmarks/zemun.sites'
import {ROW} from './motorway/edges'
import {onBank as onRailway} from './rail/surface'
import {isMouth} from './spans/portals'

/** Walls of the fortress, retaining walls, guard rails and other walls stop a
 * car. A hedge gives way. */
const SOLID=new Set([6,7,9,10])
/** The axis of a street or alley, in metres of the city. */
interface Axis {x:number;z:number;dx:number;dz:number;length:number;half:number;alley:boolean}
/** Reads the rows that wearPaths sends for streets and for alleys. */
export function streetRows(...lists:(Float32Array|undefined)[]){
  const out:number[][]=[]
  for(const rows of lists)if(rows)for(let i=0;i<rows.length;i+=ROW)out.push([...rows.subarray(i,i+ROW)])
  return out
}
const STEP=.5
/** The parts of a wall from a to b that stand, leaving every street it would
 * cross open. The survey draws walls on past gates and over narrow streets,
 * and the game's lanes are wider than some real ones. */
function standing(a:XZ,b:XZ,length:number,streets:Axis[],hedge:boolean):[number,number][]{
  const ux=(b.x-a.x)/length,uz=(b.z-a.z)/length
  const near=streets.filter(s=>{
    const r=s.half+1,x=s.x+s.dx*s.length,z=s.z+s.dz*s.length
    return Math.min(s.x,x)-r<Math.max(a.x,b.x)&&Math.max(s.x,x)+r>Math.min(a.x,b.x)&&
      Math.min(s.z,z)-r<Math.max(a.z,b.z)&&Math.max(s.z,z)+r>Math.min(a.z,b.z)
  })
  if(!near.length)return [[0,length]]
  const n=Math.ceil(length/STEP),spans:[number,number][]=[]
  let open=true
  for(let i=0;i<n;i++){
    const d=(i+.5)*length/n,x=a.x+ux*d,z=a.z+uz*d
    const free=near.every(s=>{
      const t=Math.max(0,Math.min(s.length,(x-s.x)*s.dx+(z-s.z)*s.dz)),gap=Math.hypot(x-s.x-s.dx*t,z-s.z-s.dz*t)
      // A wall along a street may take the very edge of it.
      const across=Math.abs(ux*s.dz-uz*s.dx)>.5
      return gap>(hedge?s.half+.3:across?s.half+.4:s.alley?1.15:s.half-.6)
    })
    if(free){
      if(open)spans.push([i*length/n,(i+1)*length/n])
      else spans[spans.length-1][1]=(i+1)*length/n
    }
    open=!free
  }
  return spans
}
/** Railway tracks, hedges and walls of the map, and what of them is solid. */
export function mappedWalls(traces:RawSurface[3],ox:number,oz:number,heights:Heights,rows:number[][],street:Builder){
  const streets=rows.map(([x,z,u,v,width,,idx]):Axis=>{
    const length=Math.hypot(u-x,v-z)||1
    return {x:ox+x,z:oz+z,dx:(u-x)/length,dz:(v-z)/length,length,half:width/2,alley:idx<2}
  })
  const walls:Collider[]=[]
  for(const [type,w,a] of traces){
    if(type<5||type===11)continue
    // The railway lays its own track.
    if(type===5&&onRailway(heights,ox+(a[0]+a[2])*.05,oz+(a[1]+a[3])*.05))continue
    // Keep the detailed open railing and low stone plinth at Sveti
    // Dimitrije and the steps around Njegoš in the baked geometry.
    if(w===18&&(
      type===10&&ox===-4096&&oz===-1536&&a.length===12&&a[0]===2598&&a[1]===3856||
      type===7&&ox===-512&&oz===-1024&&a.length===6&&a[0]===3395&&a[1]===1131
    ))continue
    // The two L-shaped abutment outlines lie below Brankova. Their upper
    // edges are modelled with the bridge, never across the travel lanes.
    if(type===10&&ox===-1024&&oz===-1024&&a.length===8&&
      ((a[0]===3206&&a[1]===4641)||(a[0]===3209&&a[1]===4683)))continue
    const p=decode(a,ox,oz)
    for(let j=1;j<p.length;j++){
      const a=p[j-1],b=p[j],l=Math.hypot(a.x-b.x,a.z-b.z)
      if(!l)continue
      const vx=(b.z-a.z)/l,vz=(a.x-b.x)/l,solid=SOLID.has(type)
      for(const [from,to] of solid||type===8?standing(a,b,l,streets,type===8):[[0,l]])for(let k=0,n=Math.ceil((to-from)/5);k<n;k++){
        const d=(from+(to-from)*k/n)/l,e=(from+(to-from)*(k+1)/n)/l
        const x=mix(a.x,b.x,d),z=mix(a.z,b.z,d),u=mix(a.x,b.x,e),v=mix(a.z,b.z,e)
        if(isMouth((x+u)*.5,(z+v)*.5))continue
        const mx=(x+u)*.5,mz=(z+v)*.5
        if(type===10&&(sivBasin(mx,mz)||plazaBeds(mx,mz)||plazaBeds(mx-.4,mz+.4)||plazaBeds(mx+.4,mz-.4)))continue
        if(type===10&&((mx-262.57)**2+(mz-35.7)**2<23**2||(mx-220.63)**2+(mz+31.51)**2<7**2))continue
        if(type===10&&(grobljeBarrier(mx,mz)||zeleniBarrier(mx,mz)||tasmajdanBarrier(mx,mz)))continue
        if(type===8&&flowerGarden(mx,mz))continue
        if(type===8&&((x+u)*.5-285)**2+((z+v)*.5+133)**2<38**2)continue
        // The Sava Promenada has a surveyed cap and open metal rails.
        // In this stretch the mapped retaining walls run down to the river.
        if(type===7&&mz>=396.6&&mz<=852.6&&mx< -1031&&mx> -1349&&Math.abs(mx+1034+(mz-396.6)*.666)<27)continue
        if(type===6&&(fortBarrier((x+u)*.5,(z+v)*.5)||zemunBarrier((x+u)*.5,(z+v)*.5)))continue
        if(type===6&&((x+u)*.5+737.05)**2+((z+v)*.5+1460.39)**2<13.6**2)continue
        if(type<=5){
          for(const rail of [-.7,.7]){
            const a=heights.at(x+rail*vx,z+rail*vz)+.18,b=heights.at(u+rail*vx,v+rail*vz)+.18
            street.quad([x+vx*(rail-.066),a,z+vz*(rail-.066)],[x+vx*(rail+.066),a,z+vz*(rail+.066)],[u+vx*(rail+.066),b,v+vz*(rail+.066)],[u+vx*(rail-.066),b,v+vz*(rail-.066)],0x444241,14,[0,0,(to-from)/n,1],1,UP)
          }
        }else{
          const h=w*.1,ya=heights.at(x,z),yb=heights.at(u,v),f=type===9?.58:0
          const col=type===8?0x496128:type===9?0x96979a:0xccc0ab
          street.quad([x,ya+f,z],[x,ya+h,z],[u,yb+h,v],[u,yb+f,v],col,3,[0,0,(to-from)/n/3,h/3],.58)
          if(solid){
            const y=Math.min(ya,yb)-.4
            walls.push({kind:'wall',id:'mapped'+ox+'_'+oz+':'+walls.length,x1:x,z1:z,x2:u,z2:v,y,height:Math.max(ya,yb)+h-y,thickness:.16})
          }
        }
      }
    }
  }
  return walls
}
/** Whether a bridge carries its lanes through this wall. The worker, which
 * draws the walls, knows only the streets on the ground. */
export function underLanes(w:Collider,roads:Roads){
  if(w.kind!=='wall')return false
  return [0,.5,1].some(k=>{
    const x=mix(w.x1,w.x2,k),z=mix(w.z1,w.z2,k)
    for(const s of roads.grid.at(x,z)){
      if(!s.elevated||s.road.tunnel)continue
      const t=closestT(s,x,z),y=mix(s.ya,s.yb,t)
      if(d2Seg(s,x,z,t)<(s.road.width/2)**2&&y>w.y-1.3&&y<w.y+w.height)return true
    }
    return false
  })
}
