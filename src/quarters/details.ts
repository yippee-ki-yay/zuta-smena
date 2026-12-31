import type {Plots} from './plots'
import type {Heights} from '../geo'
import {shopPoint,type ShopFace} from '../frontage-trim'
import {colorScale,type Builder,type P,type RGB,type UV} from '../mesh'
import {noviDetails} from '../novi/facade-details'
import {axisOf,kindOf,kits,type Skin} from './families'
import {NOVI} from '../novi/families'
import type {Look} from './looks'

export interface Front {land?:Heights;plots?:Plots;floor:number;story:number;floors:number;bays:number;start:number;phase:number;base:number;shops:boolean;doors:number[];street:boolean}
type Range=[left:number,right:number]
const AC:UV=[6.08/9,.5+.17/6,7.12/9,.5+1.03/6]

/** Balcony with a solid parapet whose front bows out, common on fronts of the thirties. */
function bowed(m:Builder,s:ShopFace,at:number,half:number,y:number,out:number,height:number,col:number){
  const n=6,inner:P[][]=[],outer:P[][]=[]
  for(let i=0;i<=n;i++){
    const t=-1+2*i/n,x=at+half*t,d=out*(1-Math.abs(t)**3.2)
    inner.push([shopPoint(s,x*.93+at*.07,y+.1,Math.max(0,d-.12)),shopPoint(s,x*.93+at*.07,y+height,Math.max(0,d-.12))])
    outer.push([shopPoint(s,x,y-.1,d),shopPoint(s,x,y+height,d)])
  }
  for(let i=0;i<n;i++){
    const [a,b]=outer[i],[d,c]=outer[i+1],[e,f]=inner[i],[h,g]=inner[i+1],w=shopPoint(s,at,y-.1,0)
    m.quad(a,b,c,d,col,0,undefined,.82);m.quad(b,f,g,c,colorScale(col,1.08))
    m.quad(h,g,f,e,colorScale(col,.7));m.tri(a,d,w,colorScale(col,.55))
  }
}
function slab(m:Builder,s:ShopFace,l:number,r:number,y:number,h:number,out:number,col:number,back=0){
  const p=(x:number,v:number,d:number)=>shopPoint(s,x,v,d)
  m.quad(p(l,y,out),p(l,h,out),p(r,h,out),p(r,y,out),col)
  m.quad(p(l,h,out),p(l,h,back),p(r,h,back),p(r,h,out),colorScale(col,1.05))
  m.quad(p(l,y,back),p(l,y,out),p(r,y,out),p(r,y,back),colorScale(col,.6))
  for(const x of [l,r])m.quad(p(x,y,back),p(x,h,back),p(x,h,out),p(x,y,out),colorScale(col,.85))
}
/** Everything on a front which stands clear of the wall. */
export function quarterDetails(m:Builder,s:ShopFace,look:Look,o:Front,rng:()=>number){
  const {floor,story,floors,bays,street,doors,shops,base}=o,l=s.len,bay=l/bays,top=floor+story*floors
  if(l<2.4||look.skin<0)return
  const f=kits[look.skin] as Skin,kind=NOVI+look.skin,own='cell' in f
  const balcony=f.balcony&&{...f.balcony,color:f.name==='slab'?f.balcony.color:colorScale(look.tint,1.12)}
  // Towards a yard only the balconies matter, and doors need no canopy.
  noviDetails(m,s,street?{...f,balcony}:{...f,band:undefined,rib:undefined,balcony},kind,{...o,tint:look.tint,doors:street&&f.name!=='cottage'?doors:[]},rng)
  if(!own)return
  const taken:Range[]=[]
  if(f.balcony)for(let i=0;i<bays;i++)if(((Math.floor(o.start*3+i+.001)%3)+3)%3===1)taken.push([bay*i,bay*(i+1)])
  if(street&&(f.name==='framed'||f.name==='banded')&&floors>2&&bays>1&&look.family==='F3'&&rng()<.62){
    // One stack over the entrance, or two at the ends of a long front.
    const spots=bays>5?[1,bays-2]:[doors.length?Math.min(bays-1,Math.floor(doors[0]/bay)):Math.floor(rng()*bays)]
    for(const i of spots){
      const half=Math.min(1.62,bay*.47,l/2-.1),x=Math.max(half+.06,Math.min(l-half-.06,bay*(i+.5)))
      for(let j=1;j<floors;j++)bowed(m,s,x,half,floor+story*j+.05,1.05,.92,colorScale(look.tint,1.1))
      taken.push([x-half-.1,x+half+.1])
    }
  }
  if(street&&f.name==='banded')for(let j=shops?1:0;j<floors;j++)for(const v of [.9,2.46]){
    const y=floor+story*j+v*story/3.2,q=(x:number,h:number,d:number)=>shopPoint(s,x,h,d),c=colorScale(look.tint,1.12)
    if(j===0&&doors.length)continue
    m.quad(q(0,y,.1),q(0,y+.11,.1),q(l,y+.11,.1),q(l,y,.1),c);m.quad(q(0,y+.11,.1),q(0,y+.11,0),q(l,y+.11,0),q(l,y+.11,.1),c)
    m.quad(q(0,y,0),q(0,y,.1),q(l,y,.1),q(l,y,0),colorScale(c,.6))
  }
  if(street&&f.name==='framed')for(let j=1;j<floors;j++)for(let i=0;i<bays;i++){
    // The cream frame as four thin plates, so that it keeps its depth from the side.
    const x=bay*(i+.5),w=1.06*bay/3.6,y=floor+story*j,b=y+.95*story/3.2,t=y+2.42*story/3.2,k=.14,q=(u:number,v:number,d:number)=>shopPoint(s,u,v,d),c=0xe6dac0
    m.quad(q(x-w-k,b-k,.13),q(x-w-k,b,.13),q(x+w+k,b,.13),q(x+w+k,b-k,.13),c);m.quad(q(x-w-k,t,.13),q(x-w-k,t+k,.13),q(x+w+k,t+k,.13),q(x+w+k,t,.13),c)
    for(const e of [x-w-k,x+w])m.quad(q(e,b,.13),q(e,t,.13),q(e+k,t,.13),q(e+k,b,.13),c)
    for(const e of [x-w-k,x+w+k,x-w,x+w])m.quad(q(e,b-k,0),q(e,t+k,0),q(e,t+k,.13),q(e,b-k,.13),colorScale(c,.8))
    m.quad(q(x-w-k,t+k,.13),q(x-w-k,t+k,0),q(x+w+k,t+k,0),q(x+w+k,t+k,.13),c);m.quad(q(x-w-k,b-k,0),q(x-w-k,b-k,.13),q(x+w+k,b-k,.13),q(x+w+k,b-k,0),colorScale(c,.6))
  }
  // Outdoor units hang between the windows, one for every two or three.
  if(!['cottage','villa','travertine','grid','white'].includes(f.name)){
    const chance=street?.3:.16
    for(let j=1;j<Math.min(floors,9);j++)for(let i=1;i<bays;i++){
      if(rng()>chance)continue
      const x=bay*i,y=floor+story*j+(.42+.2*rng())*story/3
      if(taken.some(([a,b])=>x+.45>a&&x-.45<b))continue
      const p=(u:number,v:number,d:number)=>shopPoint(s,u,v,d),c=[0xe0dfd8,0xcfcec6,0xd9d3c2][Math.floor(rng()*3)]
      m.quad(p(x-.4,y,.34),p(x-.4,y+.58,.34),p(x+.4,y+.58,.34),p(x+.4,y,.34),0xffffff,kindOf('hedge'),AC)
      m.quad(p(x-.4,y+.58,.34),p(x-.4,y+.58,.06),p(x+.4,y+.58,.06),p(x+.4,y+.58,.34),c);m.quad(p(x-.4,y,.06),p(x-.4,y,.34),p(x+.4,y,.34),p(x+.4,y,.06),colorScale(c,.5))
      for(const e of [x-.4,x+.4])m.quad(p(e,y,.06),p(e,y+.58,.06),p(e,y+.58,.34),p(e,y,.34),colorScale(c,.8))
    }
  }
  if(street&&l>4){
    // The downpipe at the plot line, from the gutter to the pavement.
    const p=(y:number,d=.11)=>shopPoint(s,.13,y,d),metal=[0x77766f,0x8b8579,0x5c5b56][Math.floor(rng()*3)]
    if(!doors.some(d=>d<1.3)&&!shops)m.tube(p(top-.05),p(base+.1),.055,metal,5,.055,65)
    else if(floors>1)m.tube(p(top-.05),p(floor+story+.2),.055,metal,5,.055,65)
  }
  const deep=f.name==='plain'?.38:f.name==='cottage'?.2:f.name==='villa'?.24:f.name==='framed'||f.name==='banded'?.26:0
  if(deep){
    slab(m,s,0,l,top-.24,top,deep,colorScale(look.tint,1.08))
    if(f.name==='plain')slab(m,s,0,l,top-.42,top-.24,deep*.45,look.tint)
  }
  // The slim concrete canopy over the shops of a modern front.
  if(street&&shops&&deep===.26)slab(m,s,.05,l-.05,floor+story-.02,floor+story+.12,.7,0xc9c3b8)
}
/** Balconies which follow the arc of a rounded corner. */
export function cornerBalconies(m:Builder,arc:P[],normals:RGB[],o:{floor:number;story:number;floors:number;tint:number}){
  const c=colorScale(o.tint,1.1),out=1,at=(i:number,y:number,d:number):P=>[arc[i][0]+normals[i][0]*d,y,arc[i][2]+normals[i][2]*d],n=arc.length-1
  for(let j=1;j<o.floors;j++){
    const y=o.floor+o.story*j,b=y-.12,h=y+.94
    for(let i=0;i<n;i++){
      m.quad(at(i,b,out),at(i,h,out),at(i+1,h,out),at(i+1,b,out),c,0,undefined,.82)
      m.quad(at(i,h,out),at(i,h,out-.12),at(i+1,h,out-.12),at(i+1,h,out),colorScale(c,1.06))
      m.quad(at(i+1,y,out-.12),at(i+1,h,out-.12),at(i,h,out-.12),at(i,y,out-.12),colorScale(c,.7))
      m.quad(at(i,b,0),at(i,b,out),at(i+1,b,out),at(i+1,b,0),colorScale(c,.55));m.quad(at(i,y,out),at(i,y,0),at(i+1,y,0),at(i+1,y,out),colorScale(c,.72))
    }
    for(const i of [0,n])m.quad(at(i,b,0),at(i,h,0),at(i,h,out),at(i,b,out),colorScale(c,.85))
  }
}
export const baysOf=(length:number,look:Look)=>Math.max(1,Math.round(length/axisOf(kits[look.skin])))
