import {inService} from './area'
import {clamp,onSeg,type Segment,type XZ} from './geo'

// Find the actual outbound crossing for a roadside board. The inward lane
// of a divided avenue must not display an exit sign.
export function zoneExit(s:Segment){
  if(s.road.idx<2||s.road.tunnel||s.a.service===s.b.service)return
  const rev=!s.a.service
  if(rev&&s.road.one)return
  let start=rev?1:0,end=1-start
  for(let k=0;k<11;k++){
    const t=(start+end)/2,p=onSeg(s,t)
    if(inService(p.x,p.z,20))start=t
    else end=t
  }
  return {t:(start+end)/2,rev,heading:s.angle+(rev?Math.PI:0)}
}

// Predict exits on the current course, so a driver travelling along the edge
// or following a legal turn in the last block does not get constant warnings.
export function leavingZone(p:XZ&{speed:number,heading:number}){
  const speed=Math.abs(p.speed)
  if(speed<1.5||inService(p.x,p.z,165))return false
  const d=Math.sign(p.speed)*clamp(speed*5.5,38,165)
  return !inService(p.x+Math.sin(p.heading)*d,p.z-Math.cos(p.heading)*d)
}
