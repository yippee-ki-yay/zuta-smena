import {closestT,d2Seg,mix,type Roads} from '../geo'
import type {Builder,P} from '../mesh'
import type {AddCollider} from './sections'
import {overpass,wall} from './brankova'

/** Concrete between the upper streets and the sunken slip road. Under the
 * overpass it is the east abutment and ends below the slab. */
export function brankovaWall(roads:Roads,ox:number,oz:number,b:Builder,rail:Builder,add:AddCollider){
  const decks=[...overpass].flatMap(id=>roads.byId.get(id)?.segments??[])
  const slab=(x:number,z:number)=>{
    for(const s of decks){
      const t=closestT(s,x,z)
      if(d2Seg(s,x,z,t)<(s.road.width*.5+1.45)**2)return roads.height(s,t)
    }
  }
  for(let i=1;i<wall.length;i++){
    const [ax,az]=wall[i-1],[bx,bz]=wall[i],l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l/2.4)
    // The upper streets lie to the left of the line.
    const nx=(bz-az)/l,nz=-(bx-ax)/l
    const at=(t:number,back:number):P=>{
      const x=mix(ax,bx,t)+nx*back,z=mix(az,bz,t)+nz*back
      return [x,roads.land.at(x,z),z]
    }
    for(let j=0;j<n;j++){
      const t=j/n,u=(j+1)/n,mid=at((t+u)/2,0)
      if(mid[0]<ox||mid[2]<oz||mid[0]>=ox+512||mid[2]>=oz+512)continue
      const deck=[t,(t+u)/2,u].map(v=>{const q=at(v,1);return slab(q[0],q[2])}).find(y=>y!==undefined)
      const cap=(v:number)=>deck===undefined?at(v,2.05)[1]+.16:deck-.6
      const face=(v:number,back:number,y:number):P=>{const q=at(v,back);return [q[0],y,q[2]]}
      const ya=cap(t),yb=cap(u),fa=at(t,0)[1]-.3,fb=at(u,0)[1]-.3
      const h=Math.min(ya-fa,yb-fb)
      if(h<.5)continue
      b.quad(face(t,0,fa),face(t,0,ya),face(u,0,yb),face(u,0,fb),0xb7b1a5,3,[l*t,0,l*u,h],.62)
      b.quad(face(t,0,ya),face(t,2.1,ya),face(u,2.1,yb),face(u,0,yb),0xc9c5bb,3,[l*t,0,l*u,2.2])
      const [x1,,z1]=face(t,0,0),[x2,,z2]=face(u,0,0),y=Math.min(fa,fb)
      add({kind:'wall',id:'brankova'+i+'_'+j,x1,z1,x2,z2,y,height:Math.min(ya,yb)-y,thickness:.24})
      if(deck!==undefined)continue
      // The railing stands on the firm ground behind the ledge.
      const p=face(t,2,ya),q=face(u,2,yb)
      for(const k of [.5,.95])rail.tube([p[0],p[1]+k,p[2]],[q[0],q[1]+k,q[2]],.036,0x4f6f96,5)
      rail.tube(p,[p[0],p[1]+.98,p[2]],.045,0x4f6f96,5)
      add({kind:'wall',id:'brankova-rail'+i+'_'+j,x1:p[0],z1:p[2],x2:q[0],z2:q[2],y:Math.min(p[1],q[1])-.4,height:1.4,thickness:.12})
    }
  }
}
