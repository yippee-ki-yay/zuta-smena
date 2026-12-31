import {TILE,CURB,mix,type Heights} from '../geo'
import {colorScale,type Builder,type P} from '../mesh'
import type {Collider} from '../physics'
import data from './power.json'

// The high-voltage lines, tanks, silos and masts on the fields round the city.
// Their places are mapped. scripts/gray/power.py tells what the numbers mean.
type Line=[kind:number,stands:string,points:number[]]
export const lines=data.lines as unknown as Line[]
/** Houses of the map that are really one of the tanks or silos. */
export const tanks=new Set(data.tanks)
export const round=data.round as [kind:number,x:number,z:number,radius:number,height:number][]
/** Height of a pylon, half width of its foot, and its arms: half length and share of the height. */
const pylons:[h:number,foot:number,arms:[half:number,at:number][]][]=[
  [8.6,.13,[[.8,.96]]],[24,1.6,[[2.9,.72],[3.6,.83],[2.6,.94]]],[31,2.3,[[7.4,.8]]],[37,2.9,[[9.8,.8]]]
]
const steel=0x8f9594,pale=0xa9aeab,concrete=0xb1aba0,wire=0x3c4043
/** Where the wires of a line hang on their pylon, seen along the line. */
const hooks=(kind:number):[number,number][]=>{
  const [h,,arms]=pylons[kind]
  if(!kind)return [[-.72,h*.97],[0,h+.12],[.72,h*.97]]
  const out=arms.flatMap(([half,at]):[number,number][]=>[[-half,h*at-1.5],[half,h*at-1.5]])
  if(kind>1)out.push([0,h*.8-1.5])
  // The earth wire on top.
  out.push([0,h]);return out
}
function pylon(m:Builder,x:number,y:number,z:number,a:number,kind:number){
  const [h,foot,arms]=pylons[kind],c=Math.cos(a),s=Math.sin(a)
  const p=(u:number,v:number,t:number):P=>[x+u*c-t*s,y+v,z+u*s+t*c]
  if(!kind){
    m.tube(p(0,-.4,0),p(0,h,0),foot*1.25,concrete,8,foot*.75);m.tube(p(-.85,h*.94,0),p(.85,h*.94,0),.05,0x6a6d6b,4)
    for(const [u,v] of hooks(0))m.tube(p(u,v-.18,0),p(u,v,0),.045,0x6d3f2c,5)
    return
  }
  const waist=h*arms[0][1]*.86,half=(v:number)=>v<waist?mix(foot,foot*.3,v/waist):mix(foot*.3,.12,(v-waist)/(h-waist))
  const r=.05+.012*kind,corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(const [i,j] of corners){
    m.tube(p(i*foot,-.5,j*foot),p(i*half(waist),waist,j*half(waist)),r*1.5,steel,4,r);m.tube(p(i*half(waist),waist,j*half(waist)),p(0,h,0),r,steel,4,r*.7)
    m.box(...p(i*foot,.02,j*foot),.7,.5,.7,0xaaa598,a)
  }
  // Crossed braces on the four faces, closer towards the top.
  const steps=[0,.3,.53,.71,.86,1].map(t=>t*waist)
  for(let n=0;n<steps.length-1;n++){
    const b=steps[n],t=steps[n+1],w=half(b),v=half(t)
    for(let k=0;k<4;k++){
      const [i,j]=corners[k],[u,o]=corners[(k+1)%4]
      m.tube(p(i*w,b,j*w),p(u*v,t,o*v),r*.55,pale,3);m.tube(p(u*w,b,o*w),p(i*v,t,j*v),r*.55,pale,3)
      m.tube(p(i*v,t,j*v),p(u*v,t,o*v),r*.55,pale,3)
    }
  }
  for(const [l,at] of arms){
    const v=h*at
    for(const e of [-1,1]){
      for(const t of [-1,1])m.tube(p(0,v,t*half(v)),p(e*l,v,0),r*.8,steel,3)
      m.tube(p(0,Math.min(h,v+l*.28),0),p(e*l,v,0),r*.7,steel,3)
      m.tube(p(e*l,v,0),p(e*l,v-1.5,0),.085,0x5d4a40,5)
    }
  }
  if(kind>1)m.tube(p(0,h*.8,0),p(0,h*.8-1.5,0),.085,0x5d4a40,5)
}
/** Draws what stands in a tile. A span belongs to the tile of its first pylon. */
export function power(m:Builder,walls:Collider[],ox:number,oz:number,land:Heights){
  const here=(x:number,z:number)=>x>=ox&&x<ox+TILE&&z>=oz&&z<oz+TILE,ground=(x:number,z:number)=>land.at(x,z)+CURB
  for(const [kind,stands,q] of lines){
    const n=stands.length
    /** Across the line, halfway between the two spans that meet here. */
    const across=(i:number)=>{
      const a=Math.max(0,i-1)*2,b=Math.min(n-1,i+1)*2
      return Math.atan2(q[b+1]-q[a+1],q[b]-q[a])+Math.PI/2
    }
    for(let i=0;i<n;i++){
      const x=q[i*2],z=q[i*2+1]
      if(!here(x,z))continue
      const y=ground(x,z),a=across(i)
      if(stands[i]==='1'){
        pylon(m,x,y,z,a,kind)
        const foot=pylons[kind][1]
        walls.push(kind?{kind:'box',id:`pylon${x}_${z}`,x,y,z,width:foot*2+.6,length:foot*2+.6,height:9,heading:a}:{kind:'pole',id:`pylon${x}_${z}`,x,y,z,radius:.17,height:8})
      }
      if(i===n-1)continue
      const u=q[i*2+2],v=q[i*2+3],w=ground(u,v),b=across(i+1),l=Math.hypot(u-x,v-z),sag=Math.min(kind?7:1.1,l*l*(kind?.00011:.0005)),parts=kind?8:4
      for(const [o,h] of hooks(kind)){
        let from:P=[x+Math.cos(a)*o,y+h,z+Math.sin(a)*o]
        const start=from,end:P=[u+Math.cos(b)*o,w+h,v+Math.sin(b)*o]
        for(let k=1;k<=parts;k++){
          const t=k/parts,to:P=[mix(start[0],end[0],t),mix(start[1],end[1],t)-sag*4*t*(1-t),mix(start[2],end[2],t)]
          m.tube(from,to,kind?.032:.014,wire,3);from=to
        }
      }
    }
  }
  for(const [kind,x,z,r,h] of round){
    if(!here(x,z))continue
    const y=ground(x,z)
    walls.push({kind:'pole',id:`round${x}_${z}`,x,y:y-1,z,radius:r,height:h})
    if(kind===2){
      for(let i=0;i<4;i++)m.tube([x,y+h*i/4,z],[x,y+h*(i+1)/4,z],mix(.55,.2,i/4),i%2?0xb8443a:0xdedad2,8,mix(.55,.2,(i+1)/4))
      for(let i=0;i<3;i++){const a=i*2.094,c=Math.cos(a),s=Math.sin(a);m.box(x+c*.7,y+h-1.6,z+s*.7,.32,2.3,.18,0xe3e4e2,a+Math.PI/2);m.tube([x,y+h-1.6,z],[x+c*.7,y+h-1.6,z+s*.7],.04,steel,4)}
      m.box(x+1.6,y+1.1,z,1.7,2.4,1.1,0xc9cbc8);continue
    }
    const col=kind?0xc6c9c7:0xe2e2dc,sides=kind?14:20
    m.tube([x,y-1,z],[x,y+h,z],r,col,sides,r,0);m.tube([x,y+h,z],[x,y+h+r*(kind?.6:.14),z],r,colorScale(col,.93),sides,kind?.3:.1,0)
    for(const t of kind?[.2,.4,.6,.8]:[.33,.66,.97])m.tube([x,y+h*t,z],[x,y+h*t+.12,z],r+.05,0xa7aaa7,sides,r+.05,0)
  }
}
