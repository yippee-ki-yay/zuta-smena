// A loaded first-gear departure followed by a full stop. Run on the bare
// road during stop selection and with streamed obstacles in the browser.
export function departure(taxi,roads,q){
  const {x,z,heading:h}=q
  const y=roads.land.at(x,z)
  const rain=roads.wet
  taxi.setPassenger(0)
  taxi.reset(x,y,z,h)
  let creep=0,rollback=0,peak=0,side=0,air=0,hold=0,last=0,drift=0,stopX=0,stopZ=0
  const hits=new Set(),s=taxi.state
  for(let k=0;k<210;k++){
    const loading=k<60,gas=k>=60&&k<120
    if(loading)taxi.setPassenger(Math.min(1,k/18))
    taxi.step(1/30,{steer:0,throttle:+gas,brake:+!gas,brakeOnly:true,handbrake:false,
      digitalPedals:true,digitalSteer:true})
    const f=(s.x-x)*Math.sin(h)-(s.z-z)*Math.cos(h)
    if(loading)creep=Math.max(creep,Math.hypot(s.x-x,s.z-z))
    if(gas)rollback=Math.max(rollback,-f)
    if(k===119)last=f
    for(const hit of s.impacts)hits.add(hit.id)
    if(!s.grounded)air++
    peak=Math.max(peak,s.speed)
    side=Math.max(side,Math.abs((s.x-x)*Math.cos(h)+(s.z-z)*Math.sin(h)))
    // The sprung centre of mass still moves while the nose rises
    // after stopping. Measure drift of the axle midpoint from 1.33 s,
    // and also require the body to settle during the next second.
    if(k===159){stopX=s.x;stopZ=s.z}
    if(k>159)drift=Math.max(drift,Math.hypot(s.x-stopX,s.z-stopZ))
    if(k>=180)hold=Math.max(hold,Math.hypot(s.vx,s.vz))
  }
  const pass=creep<.08&&rollback<.08&&peak>1.5&&side<.35&&!air&&drift<.005&&hold<.02&&!hits.size
  return {rain,pass,creep,rollback,peak,side,hold,drift,air,hits:[...hits],advance:last,
    stop:Math.hypot(s.x-x,s.z-z)-last}
}
