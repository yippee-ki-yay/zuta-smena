/** Most pavement candidates are kilometres from the handful of reserved yards. */
export function containsAny(rings:number[][][]){
  const boxes=rings.map(points=>{
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
    return {points,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)}
  })
  return (x:number,z:number)=>{
    for(const {points,x0,x1,z0,z1} of boxes){
      if(x<x0||x>x1||z<z0||z>z1)continue
      let hit=false
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const [a,b]=points[i],[c,d]=points[j]
        if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
      }
      if(hit)return true
    }
    return false
  }
}
