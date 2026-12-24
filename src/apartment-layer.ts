import type {Group,Material,Mesh} from 'three'
import {apartmentDetails,type ApartmentFace} from './apartment-details'
import {Builder} from './mesh'
import {addBatch} from './materials'
import {clamp} from './geo'

// Only nearby walls get a mesh. Keep a buffer around the active radius
// so edging back and forth at a junction doesn't recreate geometry.
export class ApartmentLayer {
  private active=new Map<ApartmentFace,Mesh|undefined>()
  private pending:ApartmentFace[]=[]
  private x=Infinity
  private z=Infinity
  constructor(private faces:ApartmentFace[],private root:Group,private stone:Material){}
  update(x:number,z:number){
    if(Math.hypot(x-this.x,z-this.z)>6){
      this.x=x;this.z=z
      const range=(s:ApartmentFace)=>{
        const dx=x-s.x,dz=z-s.z,out=dx*s.v-dz*s.u
        if(out< -8)return Infinity
        const a=dx*s.u+dz*s.v
        return out*out+(a-clamp(a,0,s.len))**2
      }
      for(const [s,mesh] of this.active)if(range(s)>57**2){
        mesh?.removeFromParent()
        mesh?.geometry.dispose()
        this.active.delete(s)
      }
      this.pending=this.faces.filter(s=>range(s)<43**2&&!this.active.has(s))
        .sort((a,b)=>range(b)-range(a))
    }
    // Spread the work across frames after a long map jump.
    for(let i=0;i<2&&this.pending.length;i++){
      const s=this.pending.pop()!
      const m=new Builder()
      apartmentDetails(m,s)
      const mesh=addBatch(this.root,m.finish(),this.stone,true)
      if(mesh)mesh.name='Residential details'
      this.active.set(s,mesh)
    }
  }
}
