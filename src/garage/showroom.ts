import * as T from 'three'
import type {Angle} from './catalogue'

/** A camera position in the car's own metres. Inside ones sit in the cabin. */
export interface Stage{eye:T.Vector3;aim:T.Vector3;fov:number;inside:boolean;
  /** Share of the screen the shop covers, on the right or below. */
  covered:number;below:boolean;
  /** Nobody at the wheel. Only the gloves need the driver's hands in them. */
  vacant:boolean}
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
// Yaw is measured from behind the car, clockwise as seen from above.
const around=(aim:T.Vector3,yaw:number,rise:number,range:number)=>({aim,yaw,rise,range,fov:38})
const outside={
  wheel:around(v(-.55,.36,-.75),-2.05,.12,2.3),rear:around(v(0,.85,.95),-.5,.24,4),
  front:around(v(0,.6,-1.1),-2.65,.17,3.9),roof:around(v(-.1,1.25,.1),-2.45,.34,3.3),side:around(v(0,.6,0),-2.2,.15,5.4)
}
const inside={
  mirror:{eye:v(-.2,1.08,.12),aim:v(.02,1.12,-.3),fov:42},dash:{eye:v(-.12,1.08,.06),aim:v(.3,.84,-.56),fov:44},
  lever:{eye:v(-.2,1.02,.3),aim:v(.02,.47,-.06),fov:44},shelf:{eye:v(.06,1.2,.5),aim:v(0,.87,1.27),fov:48},
  seats:{eye:v(-.33,1.17,-.42),aim:v(.33,.66,.42),fov:66},hands:{eye:v(-.3,1.12,.2),aim:v(-.34,.86,-.3),fov:58}
}
/** Where to stand for a part. `drift` turns slowly around it. */
export function stageFor(angle:Angle,drift:number,covered:number,below:boolean):Stage{
  if(angle in inside){
    const s=inside[angle as keyof typeof inside]
    return {eye:s.eye.clone().add(v(.035*Math.sin(drift),0,0)),aim:s.aim.clone(),fov:s.fov,inside:true,vacant:angle!=='hands',covered,below}
  }
  const {aim,yaw,rise,range,fov}=outside[angle as keyof typeof outside],a=yaw+.32*Math.sin(drift)
  return {aim:aim.clone(),eye:v(Math.sin(a)*Math.cos(rise),Math.sin(rise),Math.cos(a)*Math.cos(rise)).multiplyScalar(range).add(aim),fov,inside:false,vacant:false,covered,below}
}
