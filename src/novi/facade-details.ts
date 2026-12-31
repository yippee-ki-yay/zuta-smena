import type {Plots} from '../quarters/plots'
import type {Heights} from '../geo'
import {threshold} from '../foundation'
import {Builder,colorScale,type P} from '../mesh'
import {shopPoint,type ShopFace} from '../frontage-trim'
import type {Family} from './families'

interface Front {land?:Heights;plots?:Plots;floor:number;story:number;floors:number;bays:number;start:number;phase:number;tint:number;shops:boolean;doors:number[]}

// The parts of a slab which break its outline: parapets, piers, balconies and
// the thin canopy over each entrance. The faces towards the street reuse the
// wall's own sheet at the same coordinates, so nothing swims when the parts
// come into view.
export function noviDetails(m:Builder,s:ShopFace,f:Family,kind:number,o:Front,rng:()=>number){
  const {floor,story,floors,bays,start,phase,tint,plots}=o,l=s.len,bay=l/bays,scale=story/3
  if(l<2.4)return
  const p=(x:number,y:number,d:number):P=>shopPoint(s,x,y,d)
  const u=(x:number)=>start+x/bay/3,v=(y:number)=>phase+(y-floor)/(2*story)
  const face=(a:number,b:number,y:number,h:number,d:number)=>
    m.quad(p(a,y,d),p(a,h,d),p(b,h,d),p(b,y,d),tint,kind,[u(a),v(y),u(b),v(h)])
  const top=floor+story*floors,side=colorScale(f.side,1),under=colorScale(f.side,.62)
  const first=o.shops?1:0
  if(f.band){
    const [b,t,d]=f.band
    for(let i=first;i<=floors;i++){
      const y=Math.max(floor+(i===0?.02:0),floor+story*i+b*scale),h=Math.min(top,floor+story*i+t*scale)
      if(h-y<.1||i===0&&o.doors.length)continue
      face(0,l,y,h,d)
      m.quad(p(0,h,d),p(0,h,0),p(l,h,0),p(l,h,d),side)
      m.quad(p(0,y,0),p(0,y,d),p(l,y,d),p(l,y,0),under)
      for(const x of [0,l])m.quad(p(x,y,0),p(x,h,0),p(x,h,d),p(x,y,d),side)
    }
  }
  if(f.rib){
    const [w,d]=f.rib,base=floor+(o.shops||o.doors.length?story:.02)
    for(let i=0;i<=bays;i++){
      const a=Math.max(0,bay*i-w/2),b=Math.min(l,bay*i+w/2)
      face(a,b,base,top,d)
      for(const x of [a,b])m.quad(p(x,base,0),p(x,top,0),p(x,top,d),p(x,base,d),side)
    }
  }
  if(f.balcony&&floors>2){
    const {chance,out,height,color,column}=f.balcony
    for(let i=0;i<bays;i++){
      // Either a stack of balconies up the whole house or scattered boxes.
      // The bay of the sheet with the loggia is the middle one of three.
      const slot=((Math.floor(u(bay*(i+.5))*3)%3)+3)%3
      if(column&&(f.name==='brickgrid'||f.name==='tv28'?rng()>chance:slot!==1))continue
      for(let j=1;j<floors;j++){
        if(!column&&rng()>chance)continue
        const a=bay*i+.2,b=bay*(i+1)-.2,y=floor+story*j,h=y+height*scale
        const c=colorScale(color,.92+.12*rng())
        m.quad(p(a,y-.12,out),p(a,h,out),p(b,h,out),p(b,y-.12,out),c,0,undefined,.8)
        m.quad(p(a,h,out),p(a,h,out-.1),p(b,h,out-.1),p(b,h,out),colorScale(c,1.12))
        m.quad(p(a,y-.12,0),p(a,y-.12,out),p(b,y-.12,out),p(b,y-.12,0),colorScale(c,.55))
        m.quad(p(a,y+.03,out),p(a,y+.03,0),p(b,y+.03,0),p(b,y+.03,out),colorScale(c,.7))
        for(const x of [a,b])m.quad(p(x,y-.12,0),p(x,h,0),p(x,h,out),p(x,y-.12,out),colorScale(c,.86),0,undefined,.8)
      }
    }
  }
  // A flat white slab over the steps, on the slabs with their own forecourt.
  if(!o.shops&&floors>4)for(const at of o.doors){
    const entry=o.land?threshold(o.land,s,at-.7,at+.7,.67):floor
    const a=Math.max(.05,at-1.9),b=Math.min(l-.05,at+1.9),y=Math.min(floor+story-.12,entry+2.72),d=1.9
    // Keep the entire leading edge, including both supports, behind
    // the kerb even where the street meets the building at an angle.
    if(plots&&[a,(a+b)/2,b].some(x=>{
      const [u,,v]=p(x,y,d)
      return !plots.clearOfWays(u,v,.35)
    }))continue
    const c=shopPoint(s,(a+b)/2,y,d/2)
    m.box(c[0],y,c[2],b-a,.16,d,0xd9d8d2,s.angle)
    for(const x of [a+.14,b-.14]){
      const post=p(x,y,d-.16)
      const ground=o.land?.at(post[0],post[2])??floor
      m.tube(p(x,ground-.4,d-.16),post,.045,0x3d4244,6)
    }
  }
}
