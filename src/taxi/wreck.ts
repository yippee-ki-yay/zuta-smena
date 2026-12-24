import {clamp,mix} from '../geo'
import type {Collider,Impact,Nearby,VehicleState} from '../physics'
import type {Shot,View} from '../view'

/** Real seconds from the final hit to the end-of-shift slip. */
export const sceneLength=4.8
/** A press meant for the car a moment ago must not skip the scene. */
const guard=1
export const shotRange=(progress:number)=>mix(4.3,13.5,progress)
export const shotRise=(progress:number)=>mix(.2,.58,progress)

function covers(c:Collider,x:number,y:number,z:number){
  if(y<c.y-.3||y>c.y+c.height+.3)return false
  if(c.kind==='pole')return c.radius>.4&&Math.hypot(x-c.x,z-c.z)<c.radius+.3
  if(c.kind==='box'){
    const dx=x-c.x,dz=z-c.z,s=Math.sin(c.heading),k=Math.cos(c.heading)
    return Math.abs(dx*k+dz*s)<c.width/2+.4&&Math.abs(dx*s-dz*k)<c.length/2+.4
  }
  const ax=c.x2-c.x1,az=c.z2-c.z1
  const t=clamp(((x-c.x1)*ax+(z-c.z1)*az)/(ax*ax+az*az||1))
  return Math.hypot(x-c.x1-ax*t,z-c.z1-az*t)<.45+(c.thickness??0)/2
}
/** The part of the camera's line back from the car that nothing stands in, from 0 to 1. */
function clearance(s:VehicleState,obstacles:readonly Collider[],spin:number,progress:number){
  const range=shotRange(progress),rise=shotRise(progress),flat=Math.cos(rise)
  for(let d=1.9;d<range;d+=.45){
    const x=s.x-Math.sin(spin)*flat*d,z=s.z+Math.cos(spin)*flat*d,y=s.y+1+Math.sin(rise)*d
    if(obstacles.some(c=>covers(c,x,y,z)))return d/range
  }
  return 1
}
/** Look at the damaged side, unless whatever the car hit is in the way. */
export function frameWreck(s:VehicleState,hit:Pick<Impact,'localX'|'localZ'>|undefined,nearby:Nearby):Shot{
  const obstacles=nearby(s.x,s.z,shotRange(1)+3)
  // The camera stands opposite the way it looks, hence the half turn.
  const side=s.heading+Math.PI+(hit?Math.atan2(hit.localX,-hit.localZ):0)
  let best:Shot|undefined,score=-1
  for(const angle of [.65,-.65,1.15,-1.15,1.7,-1.7,2.3,-2.3,Math.PI]){
    const yaw=side+angle,turn=Math.sign(angle)*.5
    const clear=Math.min(...[0,.5,1].map(p=>clearance(s,obstacles,yaw+turn*p,p)))
    if(clear>score+.04){score=clear;best={yaw,turn,progress:0}}
    if(clear===1)break
  }
  return best!
}

/** The last seconds of a written-off Yugo: slow motion, the colour drains
 * and the camera pulls back from the car. The slip follows. */
export class WreckScene{
  private elapsed=-1
  /** Whether the shift ended in the water, and how far the car has gone under in metres. */
  sunk=false
  get depth(){return this.sunk?.38*(this.view.shot?.progress??0):0}
  private title=document.createElement('section')
  private still=matchMedia('(prefers-reduced-motion: reduce)')
  get playing(){return this.elapsed>=0}
  constructor(private view:View,private canvas:HTMLElement,skip:()=>void){
    this.title.id='rekt';this.title.hidden=true
    this.title.setAttribute('role','status')
    this.title.innerHTML='<b>Rekt</b>'
    this.title.addEventListener('click',skip)
    document.body.append(this.title)
  }
  start(s:VehicleState,nearby:Nearby,sunk=false){
    this.sunk=sunk
    this.elapsed=0
    const hit=s.impacts.reduce<Impact|undefined>((a,b)=>a&&a.energy>=b.energy?a:b,undefined)
    this.view.reset()
    this.view.shot=frameWreck(s,hit,nearby)
    if(this.still.matches)this.view.shot.progress=.6
    this.canvas.classList.add('rekt')
    this.title.hidden=false
  }
  /** Takes a real frame and returns how much of it passes in the street. */
  advance(dt:number){
    this.elapsed+=dt
    const t=clamp(this.elapsed/sceneLength),shot=this.view.shot
    if(shot&&!this.still.matches)shot.progress=1-(1-t)**2
    if(t===1){this.elapsed=-1;this.title.hidden=true}
    return dt*mix(.28,.75,t)
  }
  skip(){if(this.elapsed>guard)this.elapsed=sceneLength}
  /** Back to colour for the next shift. */
  clear(){
    this.elapsed=-1
    this.sunk=false
    this.title.hidden=true
    this.canvas.classList.remove('rekt')
    this.view.shot=undefined
  }
}
