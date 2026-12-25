import {cab} from '../cars/shape'
import * as T from 'three'
import {clamp,mix} from '../geo'
import {ease,PassengerRig,radians,sides,V} from './passenger-rig'

const {sin,cos,PI}=Math,down=new V(0,-1,0)
type Floor=(x:number,z:number)=>number
type Key=[number,number,number,number]
function curve(t:number,keys:Key[]){
  const n=keys.length-1
  let j=1
  while(j<n&&t>keys[j][0])j++
  const a=keys[j-1],b=keys[j],prev=keys[Math.max(j-2,0)],next=keys[Math.min(j+1,n)]
  const d=b[0]-a[0],f=clamp((t-a[0])/d),u=1-f
  const coord=(k:number)=>{
    // Hermite tangents vanish at local extrema, including a planted foot.
    const m=(a[k]-prev[k])*(b[k]-a[k])>0?(b[k]-prev[k])/(b[0]-prev[0]):0
    const l=(next[k]-b[k])*(b[k]-a[k])>0?(next[k]-a[k])/(next[0]-a[0]):0
    return a[k]*u*u*(1+2*f)+b[k]*f*f*(1+2*u)+f*u*d*(m*u-l*f)
  }
  return new V(coord(1),coord(2),coord(3))
}

class Target{
  at=new V()
  toward=new V()
  q=new T.Quaternion()
  set(at:T.Vector3,toward:T.Vector3,q:T.Quaternion){
    this.at.copy(at);this.toward.copy(toward);this.q.copy(q)
  }
  blend(at:T.Vector3,toward:T.Vector3,q:T.Quaternion,amount:number){
    this.at.lerp(at,amount);this.toward.lerp(toward,amount);this.q.slerp(q,amount)
  }
}

/** Fraction shared with the actual passenger door in the vehicle renderer. */
export function swing(t:number){
  return ease(.94,1.62,t)*(1-ease(2.94,3.48,t))
}

/** Solve for the same handles in the reverse order at drop-off. */
export function reverseTime(seconds:number){
  if(seconds<=.55)return 3.48-seconds*.54/.55
  if(seconds<=1.94)return 2.94-(seconds-.55)*1.32/1.39
  return Math.max(0,1.62-(seconds-1.94)*.68/.62)
}

/** Supported share of the rider's weight as the hips come down on the seat. */
export const seatLoad = (time:number) => ease(1.871,2.429,time)

export class PassengerPose{
  private hips=new V()
  private hq=new T.Quaternion()
  private cq=new T.Quaternion()
  private gaze=new T.Quaternion()
  private feet=[new Target(),new Target()]
  private arms=[new Target(),new Target()]
  private seated=0
  private glance=0
  private grasp=0
  private breathe=0
  private clock=0
  private w=1
  private h=1
  begin(rig:PassengerRig,t:number){
    this.h=rig.height;this.w=rig.width
    this.clock=t
    this.breathe=sin(1.91*t)+.31*sin(t*1.147)
    this.seated=0;this.glance=0;this.grasp=0
  }
  walk(x:number,z:number,yaw:number,distance:number,speed:number,gaze:number,hail:number,floor:Floor){
    const {h,w,breathe:b,clock:t}=this
    const stride=1.321*h
    const pace=clamp(speed/1.26),run=clamp((speed-1.63)/1.66)
    const f=(Math.abs(distance)/stride)%1,p=2*PI*f
    const base=radians(0,yaw)
    const move=cos(p)*pace
    const side=sin(p)*pace
    const at=(u:number,y:number,v:number)=>new V(u*w,y*h,v*h).applyQuaternion(base).add(origin)
    const origin=new V(x,floor(x,z),z)
    this.hips.copy(at(-.023*side+.013*b*(1-pace),.922+.003*b-(.026+.023*cos(2*p))*pace,0))
    this.hq.copy(radians(0,yaw-.12*move,.037*side+.017*b))
    this.cq.copy(radians(-.036-.062*pace-.126*run,yaw+.13*move-.065*hail,.031*side+.014*b))
    this.gaze.copy(radians(-.047-.018*b-.045*hail,yaw+gaze+.034*move,.015*b+.031*hail))
    for(const s of sides){
      const j=s<0?0:1
      const phase=s<0?f:(f+.5)%1,swing=clamp((phase-.565)/.435)
      const advance=pace*(phase<.565?phase-.271:.294-.565*ease(0,1,swing))
      const pitch=pace*(.16*(1-ease(0,.173,phase))-.58*ease(.414,.601,phase)+.74*ease(.701,.959,phase))
      const lift=pace*(Math.max(.066*sin(pitch),-.166*sin(pitch))+(.089+.052*run)*sin(swing*PI))
      const step=at(s*.084*(1-.159*pace),.089+lift,advance*1.321)
      step.y+=floor(step.x,step.z)-origin.y
      this.feet[j].set(step,new V(s*.156,0,-1).applyQuaternion(base),radians(pitch,yaw-s*.087))
      const travel=-move*s*(.176+.048*run)
      const wrist=at(s*(.236+.024*pace),.885+.014*b+.053*pace+.091*run+.067*Math.abs(move),travel-.073-.052*run)
      const arm=this.arms[j]
      arm.set(wrist,new V(s*.021,-.12,1).applyQuaternion(base),radians(.063+.24*pace+move*s*.207,yaw,-s*.07))
      if(s>0&&hail>0){
        const wave=.57*sin(t*6.137)+.32*sin(t*9.37)
        const raise=at(.431+.112*wave,1.86+.053*wave,-.186+.077*sin(t*2.673))
        const palm=radians(2.787,yaw+.762,.272+.374*wave)
        arm.blend(raise,new V(.59,-.727,-.49).applyQuaternion(base),palm,hail)
      }
    }
  }

  private handle(t:number,inside:boolean){
    const contact=inside?ease(2.442,2.933,t)*(1-ease(3.312,3.49,t)):
      ease(.616,.955,t)*(1-ease(1.449,1.712,t))
    if(contact<=0)return
    const theta=1.04*swing(t)
    const yaw=radians(0,theta)
    const release=ease(1.157,1.358,t),clear=ease(1.307,1.587,t)
    const knob=inside?new V(-.158,.596,.642):
      new V(.059-.308*clear,.808+.049*release,.963+.247*release)
    if(!inside){knob.y+=cab.raise;knob.z+=cab.grip}
    knob.applyQuaternion(yaw).add(new V(.73+cab.door,0,-.648+cab.hinge))
    const unit=inside?new V(.522,-.71,-.436):new V(-.781,-.601,-.211)
    if(!inside)unit.lerp(new V(.31,-.83,.25),release)
    unit.normalize().applyQuaternion(yaw)
    const wrist=knob.addScaledVector(unit,inside?-.126:-.142)
    this.arms[1].blend(wrist,new V(.23,-.664,.811),new T.Quaternion().setFromUnitVectors(down,unit),contact)
  }

  board(t:number,floor:Floor){
    const f=ease(.528,.921,t)
    if(f===0)return
    const curb=floor(1.305,.673)
    const near=floor(1.087,.211)
    const height=this.h*.879
    const y=curb+height-.029
    // A backward step keeps the person behind the swept door edge. They
    // turn toward the windscreen, lead with the left foot, duck under the
    // roof rail, then lift the outside foot over the sill.
    const p=curve(t,[
      [.74,1.317,y,.664],[1.02,1.261,y-.037,.682],[1.33,1.429,y-.029,.716],
      [1.544,1.436,y-.011,.569],[1.816,1.157,height+near-.109,.314],
      [2.008,.911,.715,.217],[2.242,.639,.589,.142],[2.485,.454,.551,.104],
      [2.728,.409,.538,.113],[2.971,.419,.537,.106],[3.298,.347,.537,.122]
    ])
    // Clear of a wider door until they swing in over the sill.
    p.x+=cab.door*ease(.75,1.25,p.x)
    p.z+=(cab.hinge+Math.max(0,cab.grip)*.5)*ease(.75,1.25,p.x)
    this.hips.lerp(p,f)
    const orient=curve(t,[
      [.78,-.278,1.184,-.036],[1.025,-.318,1.032,-.068],[1.326,-.253,.537,-.069],
      [1.574,-.186,.193,.081],[1.896,-.397,-.034,-.065],[2.111,-.597,-.382,-.164],
      [2.344,-.552,-.314,-.291],[2.538,-.382,-.317,-.203],[2.79,-.508,-.092,-.451],
      [2.99,-.551,-.061,-.456],[3.146,-.331,-.052,-.324],[3.353,.154,-.062,.002],[3.5,.157,0,0]
    ])
    const yaw=orient.y
    this.hq.slerp(radians(0,yaw*.81,.022),f)
    this.cq.slerp(radians(orient.x,yaw,orient.z),f)
    this.gaze.slerp(radians(-.246-ease(1.671,2.079,t)*.181+ease(2.269,2.847,t)*.293,
      yaw+.347*(1-ease(1.066,1.685,t))-.826*ease(2.603,2.916,t),orient.z*.61),f)
    this.seated=seatLoad(t)
    const shoe=(x:number,z:number)=>floor(x,z)+.089*this.h
    const left=curve(t,[
      [.779,1.193,shoe(1.193,.756),.756],[1.268,1.193,shoe(1.193,.756),.756],
      [1.498,1.193,shoe(1.193,.477)+.098,.477],[1.712,1.006,shoe(1.006,.147)+.09,.147],
      [1.936,.827,.428,-.043],[2.103,.546,.473,-.231],[2.371,.303,.437,-.322],
      [2.641,.252,.419,-.373]
    ])
    const right=curve(t,[
      [.859,1.406,shoe(1.406,.622),.622],[1.192,1.552,shoe(1.552,.822)+.106,.822],
      [1.352,1.572,shoe(1.572,.827),.827],[1.604,1.511,shoe(1.511,.592)+.136,.592],
      [1.84,1.306,shoe(1.306,.273),.273],[2.048,1.202,shoe(1.202,.162),.162],
      [2.259,1.043,shoe(1.043,.093)+.092,.093],[2.471,.857,.414,-.051],
      [2.666,.663,.489,-.199],[2.929,.497,.417,-.337],[3.29,.455,.418,-.352]
    ])
    this.feet[0].blend(left,new V(-.024,0,-1),radians(.31*ease(1.711,2.133,t),yaw*.71+.093),f)
    this.feet[1].blend(right,new V(.373,0,-1),radians(.279*ease(2.209,2.667,t),yaw*.65-.092),f)
    const handA=curve(t,[
      [.81,1.116,y,.866],[1.35,1.114,y+.092,.635],[1.68,1.145,y+.155,.353],
      [1.926,.905,.903,.308],[2.206,.566,.784,.236],[2.531,.223,.773,-.061],
      [2.899,.201,.806,-.127],[3.37,.233,.827,-.142]
    ])
    const handB=curve(t,[
      [.78,1.208,y+.096,.391],[1.31,1.474,y+.084,.049],[1.63,1.466,y+.128,.221],
      [1.931,1.278,.938,-.036],[2.302,.963,.818,-.117],[2.613,.843,.795,-.184],
      [2.907,1.094,.714,-.191],[3.349,.597,.728,-.119],[3.5,.481,.819,-.131]
    ])
    this.arms[0].blend(handA,new V(-.166,-.68,.749),radians(1.066,yaw,.118),f)
    this.arms[1].blend(handB,new V(.227,-.724,.697),radians(1.117,yaw,-.137),f)
    this.handle(t,false)
    this.handle(t,true)
    if(t>3.18)this.ride(ease(3.18,3.5,t),0,0,0)
  }


  ride(alpha:number,talk:number,roll:number,nod:number){
    const t=this.clock,b=this.breathe
    const speech=sin(t*6.274)+.33*sin(t*10.013)
    const glance=ease(.813,.975,sin(.93*t))*ease(.38,.84,sin(.41*t))
    this.seated=mix(this.seated,1,alpha)
    this.glance=(talk+.136*Math.sin(2.107*t))*alpha
    this.hips.lerp(new V(.347,.537,.122),alpha)
    this.hq.slerp(radians(.038,.015*talk),alpha)
    this.cq.slerp(radians(.153+.013*b+nod*.66,.206*talk+.024*glance,.017*talk+roll*.57),alpha)
    this.gaze.slerp(radians(-.05+.024*b+.05*talk*speech+nod,
      .084*sin(.731*t)+1.316*talk-.657*glance*(1-talk),-.043*talk*speech+.014*b+roll),alpha)
    for(const s of sides){
      const j=s<0?0:1
      const x=.347+s*.096
      this.feet[j].blend(new V(x,.419,-.362+s*.01),new V(s*.136,.061,-1),radians(.294,-s*.084),alpha)
      const hand=new V(x+.013*s,.823-.003*b,-.153+.009*s)
      if(s<0)hand.addScaledVector(new V(-.013,.044+.026*sin(4.11*t),-.021),talk)
      this.arms[j].blend(hand,new V(.253*s,-.89,.714),radians(1.383,.167*s,-.107*s).multiply(radians(0,1.317*s)),alpha)
    }
  }
  /** Right palm comes up beneath the key ring and withdraws into the
   * cabin. The elbow stays inside the car even at full extension. */
  receiveKeys(reach:number){
    if(reach<=0)return
    const look=ease(.003,.753,reach)
    this.glance=mix(this.glance,-.733,look)
    this.gaze.slerp(radians(.107,-1.235,-.061),look)
    this.cq.slerp(radians(.098,-.381,-.065),look)
    this.grasp=ease(.144,.958,reach)
    const dir=new V(.771,.604,-.197).normalize()
    const palm=new T.Quaternion().setFromUnitVectors(down,dir).multiply(radians(0,PI))
    const wrist=new V(.662,1.091,-.094).sub(new V(-.021*this.w,-.109*this.h,-.011*this.h).applyQuaternion(palm))
    this.arms[1].blend(wrist,new V(-.312,-.956,-.279),palm,reach)
    this.arms[0].blend(new V(.276,.79,-.166),new V(-.063,-.82,.51),radians(1.285,-.731),.53*reach)
  }

  /** Applied after walking in the local car frame. Lean the giver in to
   * see the seated rider and present the ring through the open window. */
  giveKeys(reach:number,holding:number){
    this.grasp=holding
    if(reach<=0)return
    const gaze=ease(.012,.509,reach)
    this.gaze.slerp(radians(-.213,1.425,-.062),gaze)
    this.cq.slerp(radians(-.536,1.397,-.016),reach)
    this.hq.slerp(radians(-.186,1.477),reach)
    // Bend knees and counterbalance a forward lean so the face is visible
    // through the Yugo's low side window, including from a high curb.
    this.hips.y=mix(this.hips.y,1.271-.59*this.h,reach)
    this.hips.x+=.146*reach
    this.hips.z-=.096*reach
    const dir=new V(-.963,.175,.178).normalize()
    const palm=new T.Quaternion().setFromUnitVectors(down,dir).multiply(radians(0,PI))
    const wrist=new V(.678,1.161,-.094).sub(new V(-.021*this.w,-.109*this.h,-.011*this.h).applyQuaternion(palm))
    this.arms[1].blend(wrist,new V(.461,-.365,-.795),palm,reach)
  }

  finish(rig:PassengerRig,talking:number,mouth?:number){
    rig.spine(this.hips,this.hq,this.cq,this.gaze,this.seated,this.breathe)
    for(const s of sides){
      const i=s<0?0:1,foot=this.feet[i],arm=this.arms[i]
      rig.foot(s,foot.at,foot.toward,foot.q)
      rig.arm(s,arm.at,arm.toward,arm.q)
    }
    const t=this.clock
    const blink=Math.max(0,1-Math.abs((t+sin(.428*t)*.64)%3.949-.501)*14)
    const open=.47+.33*sin(t*31.27)+.187*sin(t*19.03)+.21*sin(t*49.11)
    rig.expression(blink,mouth??(talking*clamp(open)),this.glance,this.grasp)
  }
}

