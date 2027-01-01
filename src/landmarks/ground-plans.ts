import dedinjeDrive from './dedinje-drive.json'
import pozeska from './pozeska.json'
import garage from './cukarica-garage.json'
import {rudoBase} from './rudo'
import {courtyardDrives} from './drives'
import {setbackRings} from './setbacks'
import {dist, type XZ} from '../geo'
import {pressStreetLevel} from './press-footings'
import {kaplariStreetLevel} from './kaplari-footings'
import {petarStreetLevel} from './petar-footings'
import exit from './rajiceva-exit.json'
import pmf from './pmf-ground.json'

// Cara Dušana 62 and 64. The roof outline spans two service ways.
// Recess the west edge under the overhang and keep closed jambs either
// side of the covered cross lane, including the inside faces of the cut.
export function streetLevel(id:number, rings:XZ[][]) {
  const point=([x,z]:number[])=>({x,z})
  // Institut Dedinje. Service way 1262022104 runs beneath the ward.
  if(id===914393316){
    const [a,b,c,,,,g,h]=rings[0]
    return [[a,b,c,...dedinjeDrive.map(point),g,h]]
  }
  // Požeška. Way 1331094589 runs through the ground floor under the
  // apartments. Keep each wing closed, including both inner tunnel walls.
  if(id===404314490){
    const [a,b,c,d]=pozeska.passage.map(point),[p,q,r,s,t,u]=rings[0]
    return [[p,q,a,b],[c,d,r,s,t,u]]
  }
  if(id===404523588||id===404569368){
    const front=rings[0].slice()
    if(id===404523588)front.splice(9,2,...pozeska.park.map(point))
    else front.splice(2,2,...pozeska.south.map(point))
    return [front,...rings.slice(1)]
  }
  // The Šumadijski trg driveway runs under the first parking bay.
  if(id===404277667){
    return [[...garage.map(([x,z])=>({x,z})),...rings[0].slice(2)],...rings.slice(1)]
  }
  const custom=rudoBase(id)??courtyardDrives(id,rings)??pressStreetLevel(id)??kaplariStreetLevel(id)??petarStreetLevel(id)
  if(custom)return custom
  // Studentski trg 12–16. The gallery sits above an arcade and the two
  // streets through it meet daylight in the small central courtyard.
  if(id===-16766243)return pmf.flatMap(shape=>shape.map(r=>r.map(([x,z])=>({x,z}))))
  // Partizan's entrance stands on columns over the service road, and only
  // the columns reach the ground. Their boxes are in partizan.sites.ts.
  if(id===-138187)return rings.map((ring,i)=>i?ring:ring.filter(p=>
    ![[-139.4,2419.6],[-146.7,2410.7],[-149.6,2406.1]].some(([x,z])=>Math.hypot(p.x-x,p.z-z)<.1)))
  // Metropol's canopy covers the hotel drive. Only the lobby and the two
  // columns stand on the ground.
  if(id===743821435){
    const at=(u:number,v:number)=>({x:1067.7+u*.854-v*.521,z:359.1+u*.521+v*.854})
    return [[2.4,-.5,16.8,4.1],[3.75,9.05,4.25,9.55],[14.95,9.05,15.45,9.55]].map(([a,b,c,d])=>
      [at(a,b),at(c,b),at(c,d),at(a,d)])
  }
  if(id===38575554){
    // The roof line spans the garage mouth at the end of way 610050176.
    // The final six metres of the exit are recessed under the shopping centre.
    const wall=rings[0],start=wall.findIndex(p=>Math.hypot(p.x+404.21,p.z+1089.6)<.1)
    const end=wall.findIndex(p=>Math.hypot(p.x+414.67,p.z+1075.97)<.1)
    if(start>=0&&end>start)return [[...wall.slice(0,start+1),
      ...exit.map(([x,z])=>({x,z})).reverse(),...wall.slice(end)],...rings.slice(1)]
  }
  if ((id!==393057209 && id!==473148380 && id!==392651895) || rings[0]?.length!==4) return setbackRings(id,rings)
  const [a,b,c,d]=rings[0]
  const left=dist(a,b),right=dist(d,c)
  const at=(a:XZ,b:XZ,k:number)=>({x:a.x+k*(b.x-a.x),z:a.z+k*(b.z-a.z)})
  // The recessed shop wall of Kralja Petra 70 follows lane 865469062.
  if (id===392651895)return [[a,at(b,a,1.5/left),at(c,d,1.5/right),d]]
  const post=(s:number,t:number)=>{
    const u=at(a,b,s/left),v=at(d,c,t/right)
    return [at(u,v,2.55/dist(u,v)),v]
  }
  const [l1,r1]=post(0,0),[l2,r2]=post(left,right)
  if(id===473148380)return [[l1,l2,r2,r1]]
  const [inL,inR]=post(7.14-3.4,right-18.12-3.4)
  const [outL,outR]=post(7.14+3.4,right-18.12+3.4)
  return [[l1,inL,inR,r1],[outL,l2,r2,outR]]
}
