import {CURB,mix,onSeg,type Roads,type Segment,type XYZ} from '../geo'
import type {Builder,P} from '../mesh'
import {POLES} from '../city-trees/lamps'

const concrete=0xa9a59b,wood=0x6e5a48,wire=0x34373a,H=7.9
/** Village streets have their wires on poles, and the street lamp on the same pole. */
export const wired=(s:Segment)=>s.road.idx<5&&!s.road.tunnel
export function pole(m:Builder,x:number,y:number,z:number,a:number,side:number,id:number,light:(p:P,warm:boolean,reach:number)=>void){
  const p=(d:number,h:number):P=>[x+Math.cos(a)*d*side,y+h,z+Math.sin(a)*d*side],timber=id%5<2
  m.tube(p(0,-.2),p(0,H+.45),timber?.13:.15,timber?wood:concrete,timber?7:4,timber?.095:.09)
  if(timber)m.box(...p(0,.75),.24,1.5,.22,concrete,a)
  // Four porcelain knobs, a bracket and a lamp over the street.
  for(const h of [0,.28,.56,.84])m.tube(p(.1,H-h-.05),p(.17,H-h+.05),.035,0xe4e0d6,5)
  m.tube(p(0,H-1.2),p(-1.25,H-.75),.028,0x8b8f8d,4)
  m.box(...p(-1.45,H-.74),.56,.11,.2,0x9ea3a1,a);m.box(...p(-1.5,H-.81),.36,.04,.15,0xfff5d9,a,12)
  light(p(-1.5,H-.9),id%3>0,16)
}
/** The place of the pole `d` metres along the road, if that is still on the ground. */
function along(roads:Roads,s:Segment,d:number,side:number):XYZ|undefined{
  const {segments}=s.road,q=segments.find(q=>d>=q.along&&d<q.along+q.length)
  if(!q||q.elevated)return
  const p=onSeg(q,(d-q.along)/q.length,side*(q.road.width*.5+1.08))
  return {x:p.x,z:p.z,y:roads.land.at(p.x,p.z)+CURB}
}
/** Wires to the next pole of the street. `stands` tells whether there is one. */
export function wires(m:Builder,roads:Roads,s:Segment,d:number,side:number,from:P,stands:(x:number,z:number)=>boolean){
  const at=s.along+d,q=[POLES,POLES*2].map(l=>along(roads,s,at+l,side)).find(q=>q&&stands(q.x,q.z))
  if(!q)return
  const bend=(t:number)=>4*t*(1-t)*(Math.hypot(q.x-from[0],q.z-from[2])>POLES*1.3?1.5:.42)
  // Four bare wires in the old streets, one thick bundle in the others.
  const bundle=s.road.id%3===0
  for(const h of bundle?[.4]:[0,.28,.56,.84])for(let i=0,n=5;i<n;i++){
    const w=(t:number):P=>[mix(from[0],q.x,t),mix(from[1],q.y,t)+H-h-bend(t),mix(from[2],q.z,t)]
    m.tube(w(i/n),w((i+1)/n),bundle?.028:.012,wire,3)
  }
}
