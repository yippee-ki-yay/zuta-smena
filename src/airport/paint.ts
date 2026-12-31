import {asphaltAt} from '../ground-grid'
import type {Builder,P} from '../mesh'
import type {Heights} from '../geo'
import {airfieldNear,runways,taxiways} from './field'

// Markings to the dimensions of ICAO Annex 14, on the surveyed centre lines.
const WHITE=0xf4f2ea,YELLOW=0xe8b21e,LIFT=.03
type Pt=[number,number]
/** Metres along, metres to the right, and back to the map. */
type Frame=(d:number,r:number)=>Pt
const frame=(a:Pt,b:Pt):Frame=>{
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,z=(b[1]-a[1])/l
  return (d,r)=>[a[0]+x*d-z*r,a[1]+z*d+x*r]
}
export interface Patch {at:Frame;from:number;to:number;left:number;right:number;colour:number}
// Strokes of the numbers, in thirds of the width and halves of the height.
const strokes:Record<string,number[][]>={
  0:[[0,0,0,2],[0,2,1,2],[1,2,1,0],[1,0,0,0]],1:[[.5,0,.5,2]],2:[[0,2,1,2],[1,2,1,1],[1,1,0,1],[0,1,0,0],[0,0,1,0]],
  3:[[0,2,1,2],[1,2,1,0],[1,0,0,0],[.2,1,1,1]],L:[[0,2,0,0],[0,0,1,0]],
  R:[[0,0,0,2],[0,2,1,2],[1,2,1,1],[1,1,0,1],[.5,1,1,0]]
}
function text(out:Patch[],at:Frame,d:number,word:string){
  const w=3,h=9,gap=2.4,t=.85,x0=-(word.length*w+(word.length-1)*gap)/2
  ;[...word].forEach((c,i)=>{
    const x=x0+i*(w+gap)
    for(const [a,b,u,v] of strokes[c]){
      const p:Pt=[d+b*h/2,x+a*w],q:Pt=[d+v*h/2,x+u*w],l=Math.hypot(q[0]-p[0],q[1]-p[1]),dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l
      const own:Frame=(e,r)=>at(p[0]+dx*e-dz*r,p[1]+dz*e+dx*r)
      out.push({at:own,from:-t/2,to:l+t/2,left:-t/2,right:t/2,colour:WHITE})
    }
  })
}
export const holding=90
function plan(){
  const out:Patch[]=[]
  for(const r of runways){
    const length=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),names=r.ref.split('/'),half=r.width/2
    for(const [i,end] of [frame(r.a,r.b),frame(r.b,r.a)].entries()){
      const shift=r.shift[i],at:Frame=(d,q)=>end(d+shift,q)
      const add=(from:number,to:number,left:number,right:number)=>out.push({at,from,to,left,right,colour:WHITE})
      for(let k=0;k<6;k++)for(const s of [-1,1]){const c=s*(2.7+k*3.6);add(6,36,c-.9,c+.9)}
      text(out,at,60,names[i].slice(-1))
      text(out,at,75,names[i].slice(0,2))
      for(const s of [-1,1]){
        for(const [d,n] of [[150,3],[300,3],[600,2],[750,1],[900,1]])for(let k=0;k<n;k++){const c=s*(10.5+k*4.5);add(d,d+22.5,c-1.5,c+1.5)}
        add(400,445,Math.min(s*9,s*17),Math.max(s*9,s*17))
      }
      // The two sides of the runway, one from each end.
      add(-shift,length-shift,half-.9,half)
      if(!i)for(let d=96;d<length-shift-r.shift[1]-126;d+=50)add(d,d+30,-.45,.45)
      // Arrows lead up to a displaced threshold.
      if(shift)add(-1.8,0,-half,half)
      for(let d=-30;d>-shift+30;d-=60){
        add(d-30,d,-.45,.45)
        for(const s of [-1,1])out.push({at:(e,q)=>at(d-e*.8,s*(e*.6)+q),from:0,to:9,left:-.45,right:.45,colour:WHITE})
      }
    }
  }
  for(const {line} of taxiways)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],length=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(length<.05)continue
    const at=frame(a,b)
    out.push({at,from:-.05,to:length+.05,left:-.15,right:.15,colour:YELLOW})
    for(const r of runways){
      const own=(p:Pt)=>{
        const l=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),x=(r.b[0]-r.a[0])/l,z=(r.b[1]-r.a[1])/l
        return {d:(p[0]-r.a[0])*x+(p[1]-r.a[1])*z,off:Math.abs((p[1]-r.a[1])*x-(p[0]-r.a[0])*z),l}
      }
      const u=own(a),v=own(b)
      if((u.off-holding)*(v.off-holding)>=0||Math.min(u.d,v.d)<-60||Math.max(u.d,v.d)>u.l+60)continue
      const d=(holding-u.off)/(v.off-u.off)*length,back=u.off>v.off?-1:1
      // Two whole lines on the side of the taxiway, two broken ones towards the runway.
      for(const [k,whole] of [[3,1],[2,1],[1,0],[0,0]]){
        const c=d+back*k*.6
        if(whole)out.push({at,from:c-.15,to:c+.15,left:-11,right:11,colour:YELLOW})
        else for(let x=-11;x<11;x+=1.8)out.push({at,from:c-.15,to:c+.15,left:x,right:x+.9,colour:YELLOW})
      }
    }
  }
  return out
}
let patches:Patch[]|undefined
/** A light every 60 m beside the runway, and red across its end. */
function lights(){
  const out:{p:Pt;colour:number}[]=[]
  for(const r of runways){
    const l=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),at=frame(r.a,r.b),h=r.width/2+1.5
    for(let d=0;d<=l;d+=60)for(const s of [-1,1])out.push({p:at(d,s*h),colour:0xfff1cf})
    for(let k=-9;k<=9;k++){out.push({p:at(-3,k*2.4),colour:0x4fd07a});out.push({p:at(l+3,k*2.4),colour:0x4fd07a})}
  }
  for(const {line} of taxiways){
    let left=20
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),at=frame(a,b)
      let d=left
      for(;d<l;d+=40)out.push({p:at(d,0),colour:0x3fbf6a})
      left=d-l
    }
  }
  return out
}
let bulbs:ReturnType<typeof lights>|undefined
export function airfieldPaint(ox:number,oz:number,land:Heights,paint:Builder,light:Builder){
  if(!airfieldNear(ox,oz,512))return
  patches??=plan();bulbs??=lights()
  const here=(p:Pt)=>p[0]>=ox&&p[0]<ox+512&&p[1]>=oz&&p[1]<oz+512
  const y=(p:Pt,h=LIFT):P=>[p[0],asphaltAt(land,p[0],p[1])+h,p[1]]
  for(const s of patches){
    const n=Math.max(1,Math.ceil((s.to-s.from)/8)),m=Math.max(1,Math.ceil((s.right-s.left)/8))
    // Skip a line that never comes near without cutting it up.
    const a=s.at(s.from,0),b=s.at(s.to,0)
    if(Math.max(a[0],b[0])<ox-30||Math.min(a[0],b[0])>ox+542||Math.max(a[1],b[1])<oz-30||Math.min(a[1],b[1])>oz+542)continue
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const d=s.from+(s.to-s.from)*i/n,e=s.from+(s.to-s.from)*(i+1)/n,l=s.left+(s.right-s.left)*j/m,r=s.left+(s.right-s.left)*(j+1)/m
      if(!here(s.at((d+e)/2,(l+r)/2)))continue
      paint.quad(y(s.at(d,l)),y(s.at(e,l)),y(s.at(e,r)),y(s.at(d,r)),s.colour,5,[0,0,r-l,e-d],1,[0,1,0])
    }
  }
  for(const {p,colour} of bulbs)if(here(p))light.box(p[0],asphaltAt(land,p[0],p[1])+.07,p[1],.24,.14,.24,colour)
}
