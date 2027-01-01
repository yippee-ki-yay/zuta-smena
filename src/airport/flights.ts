import {CatmullRomCurve3,Vector3,MathUtils} from 'three'
import {runways} from './field'

// Distances along the surveyed centre lines. A jet lands on 12R, rolls off
// at D6 and returns via Alpha and Bravo to line up on 12L.
function axis(ref:string){
  const {a,b}=runways.find(r=>r.ref.startsWith(ref))!
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
  return (d:number)=>new Vector3(a[0]+dx*d/l,0,a[1]+dz*d/l)
}
const arrival=axis('12R'),departure=axis('12L')
const touchdown=320,exit=2320,lineUp=175
// Keep the curve tangent to each runway. The extra points follow the fillets
// through the two tight turns rather than cutting across their grass islands.
const taxi=new CatmullRomCurve3([
  arrival(exit),arrival(2360),
  ...[
    [-11507,-451],[-11494,-433],[-11493,-413],[-11517,-368],[-11539,-355],[-11572,-361],
    [-11687,-432],[-11882,-553],[-12189,-745],[-12497,-936],[-12837,-1149],[-12981,-1240],
    [-13166,-1355],[-13352,-1470],[-13435,-1522],[-13526,-1579],
    [-13551,-1607],[-13563,-1647],[-13555,-1683],[-13537,-1717],[-13505,-1753],
    [-13460,-1781],[-13401,-1797],[-13347,-1794],[-13294,-1780],[-13242,-1755]
  ].map(([x,z])=>new Vector3(x,0,z)),
  departure(lineUp-12),departure(lineUp)
])
taxi.arcLengthDivisions=(taxi.points.length-1)*128
const approach=70,taxiSpeed=10,liftSpeed=76,roll=34
const braking=2*(exit-touchdown)/(approach+taxiSpeed)
export const lineUpTime=braking+taxi.getLength()/taxiSpeed
export const liftTime=lineUpTime+roll
const lift=lineUp+(taxiSpeed+liftSpeed)*roll/2
const smooth=MathUtils.smoothstep
// Seconds relative to main gear touchdown. Return the main gear position
// and pitch about that axle, so rotation leaves the tyres on the tarmac.
export function flight(t:number){
  let point:Vector3,heading:Vector3,height=0,pitch=0,gear=1
  if(t<braking){
    const d=touchdown+approach*t-(approach-taxiSpeed)*Math.max(t,0)**2/(2*braking)
    point=arrival(d)
    heading=arrival(d+1).sub(point)
    // Three degrees on final, round out over the last three seconds.
    height=3.66*(t< -3?-t-1.5:Math.min(0,t)**2/6)
    pitch=(.042+.044*smooth(t,-4,0))*(1-smooth(t,0,3))
  }else if(t<lineUpTime){
    const u=(t-braking)/(lineUpTime-braking)
    point=taxi.getPointAt(u)
    heading=taxi.getTangentAt(u)
  }else{
    const s=t-lineUpTime,air=Math.max(0,t-liftTime)
    const d=air?lift+liftSpeed*air+.22*air*air:lineUp+taxiSpeed*s+(liftSpeed-taxiSpeed)*s*s/(2*roll)
    point=departure(d)
    heading=departure(d+1).sub(point)
    pitch=.19*smooth(t,liftTime-3,liftTime+2)
    height=11*(air<4?air*air/8:air-2)
    gear=1-smooth(air,2,7)
  }
  return {x:point.x,z:point.z,yaw:-Math.atan2(heading.z,heading.x),height,pitch,gear}
}

// One arrival every 92 seconds. Bravo crosses 12R about 319 seconds
// after touchdown, midway between two incoming jets.
export const interval=92
export const count=7
export const cycle=count*interval
export function flightTime(clock:number,index:number){
  return (clock+index*interval+96)%cycle-96
}
