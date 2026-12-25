import {clamp} from '../geo'

/** A last-second leap or dive out of the way of a car. */
export interface Dodge{
  roll:boolean
  age:number
  /** Unit vector of the way they go. */
  dx:number;dz:number
  /** Metres a second along it, for whatever they run into. */
  speed:number
}
/** Joint angles in radians from standing straight. Forward is negative for the body and positive for a limb. */
export interface Stance{
  /** Metres covered since the start, and the gap under the lowest part of the body. */
  reach:number;lift:number
  pitch:number;thigh:number;shin:number;split:number;bend:number
  arm:number;fore:number;out:number
}
const turn=-2*Math.PI
// Seconds, then the fields of a stance in the same order.
const leap=[
  [0,   0,   0,  0,   0,  0,   0,  -.03,-.10,.10,.05],
  [.10, .08, 0,  -.10,.66,-.66,.06,-.45,-.70,-.3,.20],
  [.26, .75, .30,-.22,.55,-.70,.50,-.15,2.1, 2.5,.50],
  [.42, 1.55,.32,-.12,.60,-.50,.50,-.12,2.0, 2.3,.75],
  [.58, 2.20,0,  -.04,.60,-.62,.22,-.50,1.0, 1.4,.65],
  [.72, 2.42,0,  -.05,.90,-.92,.10,-.72,.55, 1.1,.50],
  [1.15,2.55,0,  0,   0,  0,   0,  -.03,-.10,.10,.05]
]
const dive=[
  [0,   0,   0,  0,    0,  0,   0,  -.03,-.10,.10,.05],
  [.11, .12, 0,  -.30, .80,-.75,.05,-.50,.60, .90,.20],
  [.28, .95, .28,-1.30,.10,-.30,.18,-.15,2.6, 2.7,.22],
  [.42, 1.60,.04,-2.25,1.2,-.60,.10,-.95,2.0, 2.5,.20],
  [.60, 2.25,0,  -3.70,2.1,-.35,.04,-1.1,1.4, 2.0,.18],
  [.78, 2.80,0,  -5.10,2.0,-.70,.04,-.90,1.2, 1.7,.22],
  [.96, 3.15,0,  -6.05,1.2,-1.2,.12,-.70,.80, 1.3,.35],
  [1.50,3.30,0,  turn, 0,  0,   0,  -.03,-.10,.10,.05]
]
const length=(keys:number[][])=>keys[keys.length-1][0]
export const dodgeTime=(roll:boolean)=>length(roll?dive:leap)
/** How far a dodge carries someone with nothing in the way. */
export const dodgeReach=(roll:boolean)=>(roll?dive:leap)[(roll?dive:leap).length-1][1]

const fields=['reach','lift','pitch','thigh','shin','split','bend','arm','fore','out'] as const
const stance={} as Stance
/** The pose at `age` seconds. The same object is reused for every call. */
export function stanceAt(roll:boolean,age:number):Stance{
  const keys=roll?dive:leap,last=keys.length-1
  let i=0
  while(i<last-1&&keys[i+1][0]<=age)i++
  const a=keys[i],b=keys[i+1],before=keys[Math.max(0,i-1)],after=keys[Math.min(last,i+2)]
  const h=b[0]-a[0],t=clamp((age-a[0])/h),u=1-t
  for(let k=0;k<fields.length;k++){
    const n=k+1
    // A smooth curve through the keys that never overshoots one of them.
    const slope=(p:number[],q:number[],r:number[])=>{
      const l=q===p?0:(q[n]-p[n])/(q[0]-p[0]),m=r===q?0:(r[n]-q[n])/(r[0]-q[0])
      return l*m<=0?0:2*l*m/(l+m)
    }
    const ma=slope(before,a,b)*h,mb=slope(a,b,after)*h
    stance[fields[k]]=a[n]*u*u*(1+2*t)+b[n]*t*t*(3-2*t)+ma*t*u*u-mb*t*t*u
  }
  return stance
}
/** 1 in the middle of the move, easing in from and out to their usual pose. */
export const blend=(d:Dodge)=>clamp(Math.min(d.age/.09,(dodgeTime(d.roll)-d.age)/.16))
