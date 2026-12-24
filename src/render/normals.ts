import type {BufferAttribute,BufferGeometry} from 'three'

// Smooth normals for small skins rebuilt while they move. Same arithmetic
// and rounding as BufferGeometry.computeVertexNormals, straight on the arrays.
// The Three version reads every corner through accessors that allocate, which
// left over a megabyte of garbage per frame from the driver's two forearms.
export function smoothNormals(geo:BufferGeometry){
  const normal=geo.getAttribute('normal') as BufferAttribute|undefined
  if(!normal||!geo.index){geo.computeVertexNormals();return}
  const p=geo.getAttribute('position').array,out=normal.array,index=geo.index.array
  out.fill(0)
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3
    const bx=p[b],by=p[b+1],bz=p[b+2]
    const ux=p[c]-bx,uy=p[c+1]-by,uz=p[c+2]-bz
    const vx=p[a]-bx,vy=p[a+1]-by,vz=p[a+2]-bz
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    out[a]+=x;out[a+1]+=y;out[a+2]+=z
    out[b]+=x;out[b+1]+=y;out[b+2]+=z
    out[c]+=x;out[c+1]+=y;out[c+2]+=z
  }
  for(let i=0;i<out.length;i+=3){
    const x=out[i],y=out[i+1],z=out[i+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1)
    out[i]=x*k;out[i+1]=y*k;out[i+2]=z*k
  }
  normal.needsUpdate=true
}
