import {CURB,TILE,Heights,inRing,mix,type Shape,rings} from './geo'
import {Builder,type P} from './mesh'

const contains=(s:Shape,x:number,z:number)=>rings(s).reduce((inside,r)=>inside!==inRing(x,z,r),false)

// The tile compiler stamps an asphalt pad at bridge endpoints, including
// intermediate way splits. Discard only fully submerged, disconnected kerbs.
// Real abutments still meet their approach pavement.
export function bankCurbs(edges:number[][],water:Shape[]){
  if(!water.length)return edges
  return edges.filter(line=>{
    if(line[0]!==line.at(-2)||line[1]!==line.at(-1))return true
    for(let i=0;i<line.length;i+=2){
      if(!water.some(s=>contains(s,line[i],line[i+1])))return true
    }
    return false
  })
}

// Water sits below the pavement. Run the bank into both surfaces so filtering
// the ground mask never reveals the sky between the two elevations. It is
// part of the street render batch and never changes the wheel/contact samples.
export function shore(line:number[],shape:Shape,water:Shape[],points:P[],first:number,
                      heights:Heights,street:Builder,beaches:Shape[]=[]){
  const n=line.length/2,pad=80,end=TILE*10+pad
  const at=(i:number)=>points[first+(i+n)%n]
  const directions=Array.from({length:n},(_,i)=>{
    const a=at(i),b=at(i+1),dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz)
    // Exterior rings wind clockwise in XZ. Holes wind the other way, so
    // this same normal points inland on islands and mainland alike.
    return {x:-dz/(d||1),z:dx/(d||1),d}
  })
  const join=(i:number)=>{
    const a=directions[(i+n-1)%n],b=directions[i%n]
    // Keep the return inside a short bevel at a tight bend.
    const k=Math.min(1/Math.max(.58,1+a.x*b.x+a.z*b.z),Math.min(a.d,b.d)*.095)
    return [(a.x+b.x)*k,(a.z+b.z)*k]
  }
  let distance=0
  for(let i=0;i<n;i++){
    const j=(i+1)%n,{x,z,d}=directions[i]
    if(d<.01)continue
    const ax=line[i*2],az=line[i*2+1],bx=line[j*2],bz=line[j*2+1]
    // Tile preparation clips outlines to an 8 m bleed. The four synthetic
    // cuts can cross the middle of the Sava and Danube.
    if((ax===bx&&(ax===-pad||ax===end))||(az===bz&&(az===-pad||az===end)))continue
    // Adjacent OSM water polygons also share internal edges.
    if(water.some(s=>s!==shape&&contains(s,(ax+bx)*.5+x*2,(az+bz)*.5+z*2)))continue
    // A narrow shingle slope laps into the lake in place of a vertical quay.
    const beach=beaches.some(s=>contains(s,(ax+bx)*.5+x*12,(az+bz)*.5+z*12))
    const run=beach?4.2:.46
    // Swimming floats run offshore, parallel to the long beach edges.
    // Use the tile interior to avoid duplicate floats in the 8 m bleed.
    if(beach&&d>7){
      const count=Math.max(1,Math.round(d/8))
      for(let k=0;k<count;k++){
        const t=(k+.5)/count,px=mix(ax,bx,t),pz=mix(az,bz,t)
        if(px<0||pz<0||px>=TILE*10||pz>=TILE*10)continue
        const u=mix(at(i)[0],at(j)[0],t)-x*19,v=mix(at(i)[2],at(j)[2],t)-z*19
        const y=mix(at(i)[1],at(j)[1],t)
        street.tube([u,y-.16,v],[u,y+.16,v],.27,0xf7a12d,7,.24)
        street.tube([u,y+.16,v],[u,y+.29,v],.24,0xffcf4a,7,.03)
      }
    }
    const a=at(i),b=at(j),[ua,va]=join(i),[ub,vb]=join(j)
    const section=(t:number)=>{
      const u=mix(a[0],b[0],t),v=mix(a[2],b[2],t),nx=mix(ua,ub,t),nz=mix(va,vb,t)
      const waterY=mix(a[1],b[1],t),top=heights.at(u,v)+CURB-.05
      const foot:P=[u-nx*run,waterY-.32,v-nz*run]
      const rim:P=beach?[u+nx*.39,top+.06,v+nz*.39]:[u-nx*.044,top,v-nz*.044]
      const back:P=[u+nx*1.37,heights.at(u+nx*1.37,v+nz*1.37)-.24,v+nz*1.37]
      return {foot,rim,back}
    }
    const parts=Math.ceil(d/6)
    let a0=section(0)
    for(let k=1;k<=parts;k++){
      const a1=section(k/parts),u=distance/2.8,v=(distance+d/parts)/2.8
      street.quad(a0.foot,a0.rim,a1.rim,a1.foot,beach?0xe3d2b0:0xa79b82,3,[u,0,v,beach?2.2:.91],beach?.68:.31)
      street.quad(a0.rim,a0.back,a1.back,a1.rim,0xa79b82,3,[u,.91,v,1.38])
      a0=a1
      distance+=d/parts
    }
  }
}
