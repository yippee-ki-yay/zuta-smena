import {Matrix4,Quaternion,Vector3} from 'three'
import {clamp} from '../geo'
import type {Figure} from './ensemble'
import {Fabric} from './model'

/** What a hand is doing. The right hand owns the phone, the left hand owns
 * the shopping bag and coffee, so one person can do both at once. */
export const enum Hold {Free, Call, Text, Photo, Talk, Cross, Pocket, Strap, Coffee, Bag}
export type Habit='none'|'call'|'text'|'photo'|'coffee'|'pocket'|'bag'|'strap'
interface Hand {hold:Hold; weight:number}
export interface Activity {
  right:Hand; left:Hand
  /** Seconds before this person takes their phone out, or puts it away. */
  timer:number; busy:boolean
  speech:number; sip:number; nod:number
}

const {sin,abs,max}=Math
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
// Repeatable per-person variation without another random stream.
const chance=(seed:number,n:number)=>{
  const v=sin(seed*12.9898+n*78.233)*43758.5453
  return v-Math.floor(v)
}

export function activity(seed:number,habit:Habit):Activity{
  const phone=habit==='call'||habit==='text'||habit==='photo'
  const busy=phone&&chance(seed,1)<.72
  return {
    right:{hold:Hold.Free,weight:0},left:{hold:Hold.Free,weight:0},
    timer:2+chance(seed,2)*24,busy,speech:0,sip:0,nod:0
  }
}
function reach(hand:Hand,want:Hold,dt:number){
  // Finish lowering one thing before picking up another.
  if(hand.hold!==want){
    hand.weight=max(0,hand.weight-dt*2.6)
    if(hand.weight===0)hand.hold=want
  }else if(want!==Hold.Free)hand.weight=Math.min(1,hand.weight+dt*1.9)
}
/** Two people take turns. Both derive the same answer from the shared clock,
 * so a pair needs no extra messages or conversation object. */
function hasFloor(a:Figure,b:Figure,clock:number){
  const p=a.appearance.seed,q=b.appearance.seed,pair=p+q
  const turn=Math.floor(clock/(3.1+chance(pair,3)*2.2)+chance(pair,4)*9)
  return (chance(pair,turn+5)<.5)===(p<q||p===q&&a.x<b.x)
}

export interface Situation {standing:boolean; waiting:boolean; friend?:Figure}
export function act(a:Figure,dt:number,clock:number,now:Situation){
  const s=a.activity
  if(!s)return
  const {seed,habit}=a.appearance,friend=now.friend
  const startled=a.alarm>.35||a.pace>2
  s.timer-=dt
  if(s.timer<=0){
    const phone=habit==='call'||habit==='text'||habit==='photo'
    s.busy=!s.busy&&(phone||now.waiting)
    const n=Math.floor(clock)
    s.timer=s.busy?11+chance(seed,n)*27:phone?5+chance(seed,n)*13:3+chance(seed,n)*8
    // Someone without a phone habit still checks it while standing around.
    if(s.busy&&!phone)s.timer=5+chance(seed,n)*7
  }
  let right=Hold.Free,left=Hold.Free,speaking=false
  if(habit==='bag')left=Hold.Bag
  else if(habit==='coffee')left=Hold.Coffee
  else if(habit==='pocket')left=right=Hold.Pocket
  else if(habit==='strap')right=Hold.Strap
  if(friend){
    speaking=hasFloor(a,friend,clock)
    if(speaking)right=Hold.Talk
    else if(now.standing&&(left===Hold.Free||left===Hold.Pocket)&&chance(seed,7)<.34)left=right=Hold.Cross
    else if(now.standing&&left===Hold.Free&&right===Hold.Free&&chance(seed,8)<.5)left=right=Hold.Pocket
  }else if(s.busy){
    right=habit==='call'?Hold.Call:habit==='photo'&&now.standing?Hold.Photo:Hold.Text
    if(left===Hold.Pocket&&habit!=='call')left=Hold.Free
    // Listen to the other end between bursts of speech.
    speaking=habit==='call'&&sin(clock*.83+seed)+.62*sin(clock*.37+seed*1.7)>-.12
  }
  if(startled){speaking=false;right=Hold.Free;left=habit==='bag'?Hold.Bag:Hold.Free}
  reach(s.right,right,dt);reach(s.left,left,dt)
  // Whoever gets the floor mid-sip lowers the cup before the first word.
  const syllable=speaking&&s.sip<.3?.28+.72*abs(sin(clock*8.7+seed)*sin(clock*5.3+seed*.3)):0
  s.speech+=(syllable-s.speech)*(1-Math.exp(-dt*22))
  // A listener nods now and then. A speaker's head keeps a livelier rhythm.
  const beat=speaking?.045*sin(clock*3.7+seed)+.025*sin(clock*6.1):
    friend?.075*max(0,sin(clock*5.2+seed))*max(0,sin(clock*.9+seed*.7)):0
  s.nod+=(beat-s.nod)*(1-Math.exp(-dt*9))
  // Nobody drinks in the middle of their own sentence.
  const drink=habit==='coffee'&&!startled&&!speaking&&sin(clock*.41+seed)>.86
  s.sip+=clamp(+drink-s.sip,-dt*1.7,dt*1.4)
}
// A phone lies flat against the palm, so the fingers behind it stay nearly straight.
const curl=(h:Hold)=>h===Hold.Bag?1.5:h===Hold.Coffee?.95:h===Hold.Strap?1.25:h===Hold.Talk?.2:
  h===Hold.Call||h===Hold.Text||h===Hold.Photo?.06:.3
const held={phone:false,screen:0,cup:false,right:.3,left:.3,speech:0}
/** Palette flags for props and finger poses. Hidden props cost no fragments.
 * The answer is one shared record: read it before the next call. */
export function holding(a:Figure){
  const s=a.activity
  if(!s){
    held.phone=a.appearance.phone;held.screen=0;held.cup=false
    held.right=a.appearance.phone?.06:.3;held.left=.3;held.speech=0
    return held
  }
  const {right,left}=s,r=smooth(right.weight),l=smooth(left.weight)
  const phone=(right.hold===Hold.Call||right.hold===Hold.Text||right.hold===Hold.Photo)&&right.weight>.12
  held.phone=phone
  // The lit screen never shows without the phone behind it.
  held.screen=phone&&right.hold!==Hold.Call?r:0
  held.cup=left.hold===Hold.Coffee&&left.weight>.05
  held.right=.3+(curl(right.hold)-.3)*r;held.left=.3+(curl(left.hold)-.3)*l;held.speech=s.speech
  return held
}
/** Head pitch, yaw toward the hands and tilt toward a held phone. */
export function headPose(a:Figure,out:{pitch:number,yaw:number,tilt:number}){
  out.pitch=out.tilt=0;out.yaw=1
  const s=a.activity
  if(!s)return
  const w=smooth(s.right.weight),hold=s.right.hold
  out.pitch=s.nod
  if(hold===Hold.Text){out.pitch-=.43*w;out.yaw=1-.72*w}
  if(hold===Hold.Photo){out.pitch-=.03*w;out.yaw=1-.9*w}
  if(hold===Hold.Call){out.tilt=-.085*w;out.yaw=1-.35*w}
  // The cup comes up in front of the chest, so the face meets it there.
  const sip=smooth(s.sip)
  out.pitch+=.11*sip;out.yaw*=1-.9*sip
}

// Solve in the chest's rest coordinates. Rotating the result with the chest
// keeps a phone at the ear through every step, turn and shoulder sway.
const palm=new Vector3(),facing=new Vector3(),pole=new Vector3()
const start=new Vector3(),line=new Vector3(),middle=new Vector3(),dir=new Vector3(),axle=new Vector3()
const basis=new Matrix4(),x=new Vector3(),z=new Vector3()
const upperGoal=new Quaternion(),lowerGoal=new Quaternion(),elbow=new Quaternion(),elbowGoal=new Quaternion()
function frame(d:Vector3,n:Vector3,out:Quaternion){
  z.copy(n).addScaledVector(d,-n.dot(d)).normalize()
  x.crossVectors(d,z)
  return out.setFromRotationMatrix(basis.makeBasis(x,d,z))
}
// Limb lengths and the inverse rest frames depend only on sex and side.
interface RestArm {l1:number; l2:number; upper:Quaternion; lower:Quaternion}
const restArms:RestArm[]=[]
function restArm(female:boolean,s:number){
  const i=(female?2:0)+(s>0?1:0)
  let r=restArms[i]
  if(!r){
    // Rest directions: down the sleeve, with each palm facing the thigh.
    const ax=s*(female?.205:.221),thigh=new Vector3(-s,0,0)
    r=restArms[i]={l1:Math.hypot(ax*.132,.294,.014),l2:Math.hypot(.354,.080),upper:new Quaternion(),lower:new Quaternion()}
    frame(new Vector3(ax*.132,-.294,.014).normalize(),thigh,r.upper).invert()
    frame(new Vector3(0,-.354,-.080).normalize(),thigh,r.lower).invert()
  }
  return r
}
function target(hold:Hold,s:number,a:Figure,clock:number){
  const {seed,colors}=a.appearance,sway=sin(clock*1.1+seed)
  // A belly or a padded jacket pushes the front of the body out. Hands that
  // rest on it move out with it.
  const heavy=colors[Fabric.Build*4],padding=colors[Fabric.Build*4+2]
  const front=(y:number)=>.058*heavy*Math.exp(-(((y-1.075)/.135)**2))+padding
  switch(hold){
    case Hold.Call: palm.set(.134,1.552,-.036);facing.set(-1,.06,.12);pole.set(.16,-.62,-1);break
    case Hold.Text: palm.set(.06,1.315+.004*sway,-.28);facing.set(-.1,.35,.9);pole.set(.5,-1,.35);break
    case Hold.Photo: palm.set(.055,1.6+.004*sway,-.4);facing.set(-.02,-.05,1);pole.set(.75,-1,.1);break
    case Hold.Talk:{
      const v=sin(clock*2.9+seed),u=sin(clock*4.3+seed*1.3)
      palm.set(.205+.05*v,1.155+.055*u,-.30-.03*v);facing.set(-.62,.7+.25*v,.2);pole.set(.5,-1,.5);break
    }
    case Hold.Cross:{
      const y=s>0?1.175:1.215
      const out=1.3*front(y)+.9*padding
      // The elbows come forward too, so the forearms lie across the belly and not through it.
      palm.set(-.095,y,(s>0?-.185:-.205)-out);facing.set(0,-.12,1);pole.set(.8,-1,-.1-5*out);break
    }
    case Hold.Pocket: palm.set(.128*(1+.13*heavy*.64),.985,-.062-.5*front(.985));facing.set(-.7,.1,.6);pole.set(.75,-.2,.85);break
    case Hold.Strap: palm.set(.122,1.315,-.168-front(1.315));facing.set(-.35,0,1);pole.set(.55,-1,.2);break
    case Hold.Coffee:{
      const sip=smooth(a.activity?.sip??0)
      palm.set(.185-.125*sip,1.145+.375*sip,-.285+.055*sip);facing.set(-1,.05,.15);pole.set(.45,-1,.45);break
    }
    default: palm.set(.232,.775,-.018);facing.set(-1,0,0);pole.set(.2,0,1)
  }
  palm.x*=s;facing.x*=s;pole.x*=s
}
/** Blend one arm from its walking swing toward the current hold. The inputs
 * are the swing rotations and are overwritten in place. */
export function gestureArm(a:Figure,s:number,clock:number,chest:Quaternion,upper:Quaternion,lower:Quaternion){
  const hand=s<0?a.activity?.left:a.activity?.right
  let hold=hand?.hold??Hold.Free,w=smooth(hand?.weight??0)
  if(!a.activity&&s>0&&a.appearance.phone&&!a.alarm){hold=Hold.Call;w=1}
  if(hold===Hold.Free||w<=0)return
  target(hold,s,a,clock)
  const female=a.appearance.female,rest=restArm(female,s),{l1,l2}=rest
  // Shoulder, elbow and the centre of the palm in the neutral mesh.
  start.set(s*(female?.205:.221)*.868,1.414,0)
  line.subVectors(palm,start)
  const reachable=clamp(line.length(),abs(l1-l2)+.002,l1+l2-.002)
  line.normalize()
  const along=(l1*l1-l2*l2+reachable*reachable)/(2*reachable)
  pole.addScaledVector(line,-pole.dot(line)).normalize()
  middle.copy(line).multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,l1*l1-along*along)))
  palm.copy(line).multiplyScalar(reachable)
  // The elbow is a hinge. Its axle sets the roll of the upper arm, so the
  // sleeve keeps its width there, and only the forearm turns the palm.
  axle.crossVectors(pole,line).multiplyScalar(-s)
  frame(dir.copy(middle).normalize(),axle,upperGoal).multiply(rest.upper).premultiply(chest)
  frame(dir.subVectors(palm,middle).normalize(),facing,lowerGoal).multiply(rest.lower).premultiply(chest)
  // Blend the bend of the elbow rather than where the forearm points. The
  // hand then rises in front of the body instead of swinging round the back.
  elbow.copy(upper).invert().multiply(lower)
  elbowGoal.copy(upperGoal).invert().multiply(lowerGoal)
  upper.slerp(upperGoal,w)
  lower.copy(upper).multiply(elbow.slerp(elbowGoal,w))
}
