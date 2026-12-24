import type {Builder} from './mesh'
import {moulding,shopPoint,type ShopFace} from './frontage-trim'

// The worker sends only dimensions and the threshold transform. Local x is
// along the frontage and positive z goes into the shop.
export interface Market {
  x:number;y:number;z:number;u:number;v:number
  half:number;head:number;depth:number;seed:number
}
export const aisleHalf=2.05
export const aisleStart=1.64

export function marketInterior(shell:Builder,m:Builder,s:ShopFace,at:number,height:number,market:Market){
  const {half,depth,head,y,seed}=market
  const h=half-.013,w=aisleHalf,a=aisleStart
  const p=(x:number,b:number,d:number)=>shopPoint(s,at+x,y+b,-d)
  const strip=(l:number,r:number,b:number,t:number,back:number,out:number,col:number,kind=65)=>
    moulding(m,s,at+l,at+r,y+b,y+t,-back,-out,col,kind)
  const wall=64,light=66,ivory=0xe1dccb,aluminium=0xb8c3c6
  const panel=(l:number,r:number,b:number,t:number,d:number,col:number,k=wall)=>
    shell.quad(p(l,b,d),p(l,t,d),p(r,t,d),p(r,b,d),col,k)
  // Close the aisle all the way around, including the returns behind the
  // window displays. The shop remains sealed when near details disappear.
  for(const [span,from,to] of [[half,0,a],[w,a,depth]]){
    for(const b of [0,height])shell.quad(p(-span,b,from),p(-span,b,to),p(span,b,to),p(span,b,from),
      b?0xe7e3db:0xb1aea6,wall)
  }
  for(const side of [-1,1]){
    const x=side*h
    shell.quad(p(x,0,0),p(x,height,0),p(x,height,a),p(x,0,a),0x848787,wall)
    panel(side*h,side*w,0,height,a,0xc6b497)
    const edge=side*w
    shell.quad(p(edge,0,a),p(edge,height,a),p(edge,height,depth),p(edge,0,depth),0xbeb7aa,wall)
    strip(x-.038,x+.038,0,head,.1,-.056,aluminium)
    strip(x-.025,x+.025,0,.11,a,.11,0x434742)
    // Stock on the inside faces of both display cases.
    const u=side<0?.103:.746,v=side<0?.24:.95
    shell.quad(p(x*.989,.13,.18),p(x*.989,head-.18,.18),p(x*.989,head-.18,a),p(x*.989,.13,a),
      0xffffff,46,[u,.413,v,.715])
  }
  panel(-w,w,0,height,depth,ivory)
  // Fixed clerestory above the sensor. Keep the glass clear of the
  // track and continue the reflected ceiling across both side windows.
  shell.quad(p(-half,head,.02),p(-half,height,.02),p(half,height,.02),p(half,head,.02),
    0xffffff,46,[.72,.831,.304,.953])
  strip(-half,half,height-.068,height,.05,-.055,aluminium)
  for(const x of [-half,half])strip(x-.038,x+.038,head,height,.085,-.042,aluminium)
  // Cut the refrigerator and shelves from the supplied market panel.
  // Position each on a separate plane to keep the aisle free of baked doors.
  const level=Math.min(2.01,head-.155)
  for(const [l,r,u,v] of [[-w,-.81,.105,.237],[-.81,.81,.385,.481],[.81,w,.746,.94]]){
    const d=depth-(l===-.81?.045:.16)
    shell.quad(p(l,.095,d),p(l,level,d),p(r,level,d),p(r,.095,d),
      0xffffff,46,[seed%113+v,l===-.81?.31:.402,seed%113+u,l===-.81?.59:.696])
    strip(l,r,0,.1,d+.01,d-.063,0x383939)
    strip(l,r,level,level+.099,d+.01,d-.06,0xa82524,wall)
    strip(l,r,level-.035,level,d+.01,d-.045,0xffefca,light)
    for(let i=1;i<4;i++){
      const b=.09+(level-.09)*i/4
      strip(l,r,b,b+.026,d+.012,d-.049,aluminium)
      const mid=(l+r)*.5
      strip(mid-.054,mid+.054,b-.025,b+.028,d-.05,d-.059,0xffde88,wall)
    }
  }
  strip(-w,w,level+.115,height,depth,depth-.039,0xaaa39a,wall)
  for(const b of [level+.224,level+.292]){
    if(b+.037<height)strip(-w,w,b,b+.037,depth-.042,depth-.072,0x993c2b,wall)
  }
  for(const x of [-.81,0,.81])strip(x-.029,x+.029,.095,level,depth-.038,depth-.119,0x484e51)
  // Mat and metal threshold, automatic operator, infrared receiver and
  // recessed light strips. Depths are relative to the sliding glass.
  strip(-h,h,-.02,.024,.156,-.162,aluminium)
  strip(-h+.067,h-.067,0,.022,1.07,.153,0x393c3b,0)
  strip(-half*2,half*2,head-.012,head+.134,.06,-.192,aluminium)
  strip(-half*2,half*2,head+.095,head+.135,-.191,-.2,0x4b5052)
  strip(-half*2,half*2,-.02,.025,-.085,-.16,0x777c7a)
  strip(-half*2,half*2,head-.011,head+.014,-.19,-.198,0x383e40)
  strip(-.144,.144,head+.017,head+.107,-.19,-.244,0x232728)
  strip(-.03,.03,head+.037,head+.05,-.244,-.249,0x67ffa5,light)
  for(const d of [.61,1.72,depth-.67]){
    strip(-h*.72,h*.72,height-.086,height-.018,d+.13,d-.13,aluminium)
    strip(-h*.68,h*.68,height-.103,height-.085,d+.105,d-.105,0xfff4e1,light)
  }
}
