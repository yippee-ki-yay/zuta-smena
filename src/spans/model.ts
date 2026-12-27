import * as T from 'three'
import {Builder,add,sub,unit,cross,mul,UP,type P} from '../mesh'
import {addBatch,type Palette} from '../materials'
import {mix,closestT,d2Seg,type Roads} from '../geo'
import {lens} from './skin'
import {flat,wall,type Section,type AddCollider} from './sections'
import type {Collider} from '../physics'
const supports=new WeakMap<Roads,Collider[]>()
export function pierColliders(roads:Roads,ox:number,oz:number,add:AddCollider){
  for(const c of supports.get(roads)??[]){
    if(c.kind!=='wall')continue
    const x=(c.x1+c.x2)/2,z=(c.z1+c.z2)/2
    if(x>=ox&&x<ox+512&&z>=oz&&z<oz+512)add(c)
  }
}
export function preparePiers(roads:Roads){supports.set(roads,[])}

/** The first axis follows a bridge from its first OSM bank to the other.
 * Road profiles and the skyline structure share a height at every station. */
export class SpanModel{
  body=new Builder()
  detail=new Builder()
  lamps=new Builder()
  bulbs:P[]=[]
  angle:number
  length:number
  point:Section
  constructor(public roads:Roads,x:number,z:number,u:number,v:number,ids:number[],readonly name:string,curve?:(d:number)=>number,opposite:number[]=[]){
    const length=this.length=Math.hypot(u-x,v-z)
    const dx=(u-x)/length,dz=(v-z)/length
    this.angle=Math.atan2(dx,-dz)
    const heights=(ids:number[])=>{
      const profile=ids.flatMap(i=>roads.byId.get(i)?.segments||[]).map(s=>{
        const a=(s.a.x-x)*dx+(s.a.z-z)*dz,b=(s.b.x-x)*dx+(s.b.z-z)*dz
        return a<b?[a,b,s.ya,s.yb]:[b,a,s.yb,s.ya]
      }).sort((a,b)=>a[0]-b[0])
      return (d:number)=>{
        let j=0,k=profile.length-1
        while(j<k){const m=(j+k)>>1;if(profile[m][1]<d)j=m+1;else k=m}
        const [a,b,lo,hi]=profile[j]||[0,1,90,90]
        return mix(lo,hi,Math.min(1,Math.max(0,(d-a)/(b-a||1))))
      }
    }
    const at=heights(ids),other=opposite.length?heights(opposite):at
    // A divided deck can have a different camber or approach ramp on each
    // carriageway. Keep the permanent structural cap below both road surfaces.
    this.point=(d,r,h)=>[x+dx*d-dz*r,(curve?curve(d):Math.min(at(d),other(d)))+h,z+dz*d+dx*r]
  }
  box(b:Builder,d:number,r:number,h:number,w:number,y:number,l:number,col:number,material=0){
    b.box(...this.point(d,r,h),w,y,l,col,this.angle,material)
  }
  rail(b:Builder,d:number,e:number,r:number,h:number,size:number,col:number){
    b.tube(this.point(d,r,h),this.point(e,r,h),size,col,5)
  }
  // For masonry abutments with individual faces. Heights are absolute so
  // their collisions can stop below the moving traffic on the upper deck.
  solidFace(d:number,r:number,e:number,s:number,y:number,top:number,thickness=.24){
    const a=this.point(d,r,0),b=this.point(e,s,0)
    const list=supports.get(this.roads)
    if(list)list.push({kind:'wall',id:'span_pier_'+list.length,x1:a[0],z1:a[2],x2:b[0],z2:b[2],y,height:top-y,thickness})
  }
  /** The driving surfaces are streamed. Keep the whole structural slab visible. */
  slab(start:number,end:number,w:number,h:number,col:number,step=12){
    const p=this.point,b=this.body
    for(let d=start;d<end;d+=step){
      const e=Math.min(d+step,end)
      flat(b,p,-w,w,-.165,d,e,0x625e56)
      flat(b,p,-w+.4,w-.4,-h,d,e,0x635e56)
      for(const k of [-1,1])wall(b,p,k*(w-.2),-h,-.16,d,e,col,0,0,.43)
    }
  }
  clear(d:number,r:number,w:number,len:number){
    const [x,y,z]=this.point(d,r,0)
    for(const s of this.roads.grid.within(x,z,Math.max(w,len)*.5+4)){
      const t=closestT(s,x,z),h=this.roads.height(s,t)
      if(h>=y-2||h<this.roads.land.at(x,z)-2)continue
      const dot=Math.abs(Math.cos(s.angle-this.angle))
      if(d2Seg(s,x,z,t)<(s.road.width*.5+(w*dot+len*Math.sqrt(1-dot*dot))*.5+.92)**2)return false
    }
    return true
  }
  pier(d:number,w:number,t:number,top:number,col=0xb7b5aa,round=false,r=0){
    const p=this.point,b=this.body,[x,y,z]=p(d,r,0)
    if(!this.clear(d,r,w,t))return
    const h=y-Math.min(this.roads.land.at(x,z)-1,67)
    if(h+top<.3)return
    const a=p(d,r-w*.5+.19,top),z2=p(d,r+w*.5-.19,top)
    const list=supports.get(this.roads)
    if(list&&!this.roads.isWater(x,z)&&this.roads.land.at(x,z)<y+top-.25){
      list.push({kind:'wall',id:'span_pier_'+list.length,x1:a[0],z1:a[2],x2:z2[0],z2:z2[2],y:y-h,height:h+top,thickness:t})
    }
    const fill=(lo:number,hi:number,width:number,depth:number,c:number)=>{
      if(round){
        this.box(b,d,r,(hi+lo)*.5,width-depth*.69,hi-lo,depth,c,3)
        for(const k of [-1,1]){
          const off=r+k*(width-depth)*.5
          b.tube(p(d,off,lo),p(d,off,hi),depth*.5,c,10,depth*.5,3,.7)
        }
      }else this.box(b,d,r,(hi+lo)*.5,width,hi-lo,depth,c,3)
    }
    fill(-h,top,w,t,col)
    fill(-h,Math.min(top,73.16-y),w+.8,t+.8,0x857b6c)
    fill(top-.88,top,w+.7,t+.6,0xc4c2b9)
  }
  /** Sparse, self-contained distance levels. Detail is a separate additive pass. */
  mount(scene:T.Scene,palette:Palette){
    const center=this.point(this.length/2,0,0),size=this.length/2
    const mount=(name:string,m:T.Group,radius:number)=>{
      const lod=new T.LOD()
      lod.name=this.name+' '+name;lod.position.set(...center)
      m.position.set(-center[0],-center[1],-center[2])
      lod.addLevel(m,0);lod.addLevel(new T.Group(),radius)
      scene.add(lod)
    }
    const near=new T.Group(),far=new T.Group()
    addBatch(far,this.body.finish(),palette.streets,true)
    for(const [x,y,z] of this.bulbs)palette.lamps.fixed.push({x,y,z,warm:true,reach:22.8})
    addBatch(far,this.lamps.finish(),lens(palette),false,false)
    addBatch(near,this.detail.finish(),palette.streets,true)
    mount('structure',far,2350+size);mount('fittings',near,530+size)
  }
}

// Rectangular steelwork, including inclined members and triangular braces.
export function stick(b:Builder,a:P,z:P,w:number,t:number,col:number,axis:P=UP){
  const d=unit(sub(z,a)),v=unit(cross(d,axis))
  const u=mul(v,w/2),q=mul(cross(v,d),t/2)
  const points=(p:P)=>[sub(sub(p,u),q),add(sub(p,q),u),add(add(p,q),u),add(sub(p,u),q)]
  const A=points(a),B=points(z)
  for(let j=0;j<4;j++){
    const i=(j+1)%4
    b.quad(A[j],A[i],B[i],B[j],col,0,undefined,.72)
  }
}
export function tracks(m:SpanModel,start:number,end:number,centers:number[],board:number,tram=false){
  const p=m.point,b=m.body,f=m.detail
  for(let d=start;d<end;d+=14){
    const e=Math.min(d+14,end)
    flat(b,p,-board,board,.028,d,e,tram?0x99948a:0x786f60,3,d)
    for(const r of centers){
      for(const k of [-1,1]){
        const offset=r+k*(tram?.536:.7175)
        wall(f,p,offset,.06,.222,d,e,0x604e42,14)
        flat(f,p,offset-.057,offset+.057,.225,d,e,0xa5a7a2,15)
      }
      for(let j=d;j<e;j+=.79)flat(f,p,r-1.31,r+1.31,.063,j,j+.24,tram?0x7e7c73:0x4a3d35)
    }
  }
  const gap=tram?33:42
  for(let d=start;d<=end;d+=gap){
    const h=tram?7.08:7.7
    const r=tram?4.13:board-.35
    for(const k of [-1,1]){
      f.tube(p(d,k*r,.01),p(d,k*r,h-.65),.101,0x444d4e,5,.082)
      f.tube(p(d,k*r,h-.65),p(d,k*(r-.68),h),.082,0x444d4e,5)
      f.tube(p(d,k*r,5),p(d,k*(r-1.6),6.1),.041,0x494744,4)
    }
    f.tube(p(d,-r+.68,h),p(d,r-.68,h),.083,0x444d4e,5)
    for(const r of centers){
      const e=Math.min(d+gap,end),v=(d+e)*.5
      f.tube(p(d,r,5.89),p(e,r,5.89),.022,0x625a4b,4)
      f.tube(p(d,r,h),p(v,r,6.14),.016,0x5e5953,4)
      f.tube(p(v,r,6.14),p(e,r,h),.016,0x5e5953,4)
      f.tube(p(d,r,h),p(d,r,5.89),.029,0x5d574c,4)
    }
  }
}
export function streetlight(m:SpanModel,d:number,r:number,arms:number[],type:'y'|'single'|'double'='single'){
  const p=m.point,b=m.body,detail=m.detail
  if(type==='y'){
    // Slim arms part from the post like the bowl of a glass. The small heads
    // hang just below the tips and point away from it.
    const c=0x92999a
    b.tube(p(d,r,.09),p(d,r,4.7),.13,c,8,.1)
    m.box(detail,d,r,.42,.2,.6,.3,c)
    for(const k of arms){
      const bow=[[0,4.6],[.22,5.7],[.62,6.9],[1.16,8.3],[1.78,9.9]]
      for(let i=1;i<bow.length;i++)b.tube(p(d,r+k*bow[i-1][0],bow[i-1][1]),p(d,r+k*bow[i][0],bow[i][1]),.078-.009*(i-1),c,6,.078-.009*i)
      const x=r+k*2.12,h=9.42
      b.tube(p(d,r+k*1.62,h+.06),p(d,r+k*1.9,h+.04),.03,c,5)
      m.box(b,d,x,h+.03,.26,.09,.74,0x646c6e)
      m.bulbs.push(p(d,x,h-.1))
      m.box(m.lamps,d,x,h-.03,.2,.03,.56,0xffe9c2)
    }
    return
  }
  const c=0x5a6466,h=type==='double'?13.5:10.65
  b.tube(p(d,r,.09),p(d,r,h),.132,c,7,.061)
  m.box(detail,d,r,.52,.284,.84,.284,0x707577)
  for(const k of arms){
    const reach=type==='double'?3.31:1.86,x=r
    b.tube(p(d,x,h-.05),p(d,x+k*reach,h+.23),.045,c,6)
    m.box(b,d,x+k*reach,h+.26,1.03,.15,.383,0x464e4f)
    m.bulbs.push(p(d,x+k*reach,h+.113))
    m.box(m.lamps,d,x+k*reach,h+.174,.847,.034,.327,0xffe9c2)
  }
}
