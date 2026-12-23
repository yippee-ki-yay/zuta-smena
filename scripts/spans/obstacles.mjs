// This function executes inside the actual dev page, with the environment
// models, collision hulls and streaming enabled. Dynamic traffic is excluded.
export async function scan(){
  const {roads,city,props}=window.game
  const ids=new Set([23650408,1360181825,1360181826,705363890,822320893,676108741,23789021,23789072,704657434,
    593948550,593948551,724298010,23428571,919864848,919864847,23428586,147150003,311139077,162252947,705814578])
  const checks=roads.roads.filter(r=>ids.has(r.id)||r.tunnel||r.segments.some(s=>s.elevated&&!r.bridge))
  const pending=new Set(checks.flatMap(r=>r.segments.filter(s=>s.elevated)))
  const errors=new Map()
  let samples=0,tiles=0
  while(pending.size){
    const s=pending.values().next().value
    const x=s.a.x,z=s.a.z
    await window.game.go(x,z,s.angle)
    tiles+=city.tiles.size
    for(const q of pending){
      if(Math.hypot((q.a.x+q.b.x)/2-x,(q.a.z+q.b.z)/2-z)>194)continue
      pending.delete(q)
      const r=q.road,n=Math.ceil(q.length/1.27)
      for(let lane=0;lane<r.lanes;lane++){
        const off=((lane+.5)/r.lanes-.5)*r.width
        for(let i=0;i<=n;i++){
          const d=q.length*i/n,px=q.a.x+q.dx*d-q.dz*off,pz=q.a.z+q.dz*d+q.dx*off,y=roads.height(q,i/n)
          const list=city.obstacles(px,pz,4)
          props?.collide(px,pz,4,list)
          samples++
          for(const c of list){
            if(c.y>=y+1.34||c.y+c.height<y+.16)continue
            let dist
            if(c.kind==='wall'){
              const a=c.x2-c.x1,b=c.z2-c.z1
              const t=Math.max(0,Math.min(1,((px-c.x1)*a+(pz-c.z1)*b)/(a*a+b*b||1)))
              dist=Math.hypot(px-c.x1-t*a,pz-c.z1-t*b)-(c.thickness??.12)*.5
            }else if(c.kind==='pole'){
              dist=Math.hypot(px-c.x,pz-c.z)-c.radius
            }else{
              const a=Math.cos(c.heading),b=Math.sin(c.heading),u=px-c.x,v=pz-c.z
              dist=Math.hypot(Math.max(0,Math.abs(u*a+v*b)-c.width/2),Math.max(0,Math.abs(v*a-u*b)-c.length/2))
            }
            if(dist<.79&&!errors.has(c.id))errors.set(c.id,[r.id,c.id,Math.round(px),Math.round(pz),Math.round(y)])
          }
        }
      }
    }
  }
  return {samples,tiles,errors:[...errors.values()]}
}
