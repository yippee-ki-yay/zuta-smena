// Cut a covered drive through an already detailed façade in its local
// survey frame. Split the stone, glass and trim at the same five planes.
// Each piece outside the opening is final. Only the inside continues.
export function passage(m,x,z,w,d,top,base,stone){
  const a=w/2,b=d/2
  const planes=[[0,-1,a],[0,1,a],[2,-1,b+.95],[2,1,b+.95],[1,1,top]]
  const [cx,cy,cz]=m.here([x,0,z])
  function local([u,y,v]){
    return [(u-cx)*m.c+(v-cz)*m.s,y-cy,(v-cz)*m.c-(u-cx)*m.s]
  }
  for(const bucket of m.buckets){
    const count=bucket.length
    let keep=0
    for(let i=0;i<count;i++){
      const tri=bucket[i]
      if(tri[1][1]>=top+cy&&tri[2][1]>=top+cy&&tri[3][1]>=top+cy){
        bucket[keep++]=tri
        continue
      }
      let poly=[1,2,3].map(j=>({p:tri[j],n:tri[j+3],q:local(tri[j])}))
      if(planes.some(([axis,k,end])=>poly.every(v=>v.q[axis]*k>=end))){
        bucket[keep++]=tri
        continue
      }
      for(const [axis,k,end] of planes){
        const inside=[],outside=[]
        for(let j=0;j<poly.length;j++){
          const u=poly[j],v=poly[(j+1)%poly.length]
          const r=u.q[axis]*k-end,s=v.q[axis]*k-end
          if(r<=0)inside.push(u)
          if(r>=0)outside.push(u)
          if(r*s<0){
            const mix=key=>u[key].map((t,i)=>t+(v[key][i]-t)*r/(r-s))
            const cross={p:mix('p'),n:mix('n'),q:mix('q')}
            inside.push(cross)
            outside.push(cross)
          }
        }
        for(let j=2;j<outside.length;j++){
          const [u,v,t]=[outside[0],outside[j-1],outside[j]]
          bucket.push([tri[0],u.p,v.p,t.p,u.n,v.n,t.n])
        }
        poly=inside
        if(!poly.length)break
      }
    }
    bucket.splice(keep,count-keep)
  }
  m.at(x,0,z,0,()=>{
    m.box(stone,0,top+.1,0,w+.44,.2,d+.55)
    for(const side of [-1,1]){
      m.box(stone,side*(a+.1),(base+top)/2,0,.2,top-base,d+.55)
      for(const end of [-1,1])m.box(stone,side*(a+.17),(base+top)/2,end*b,.34,top-base,.75)
      if(m.near)m.lit(()=>m.box(0xffe2b6,0,top-.05,side*d*.28,1.21,.08,.23))
    }
  })
}
