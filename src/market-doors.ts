import * as T from 'three'
import {clamp,type XYZ} from './geo'
import type {Market} from './market-interior'
import {Builder} from './mesh'
import {geometry} from './materials'

export function localPoint(m:Market,x:number,z:number){
  return {x:m.x+x*m.u-z*m.v,z:m.z+x*m.v+z*m.u}
}
export function localDepth(m:Market,p:{x:number;z:number}){
  return (p.z-m.z)*m.u-(p.x-m.x)*m.v
}

// One pair per suitable supermarket. No timers outside simulation time.
export class MarketDoors {
  readonly root=new T.Group()
  private leaves:T.Mesh[]=[]
  private travel=0
  private hold=0
  get clearance(){return this.travel*this.travel*(3-2*this.travel)}
  constructor(readonly market:Market,metal:T.Material,glass:T.Material){
    const {x,y,z,u,v,head,half}=market
    this.root.position.set(x,y,z)
    this.root.rotation.y=-Math.atan2(v,u)
    this.root.name='Automatic market entrance'
    this.root.visible=false
    for(const side of [-1,1]){
      const frame=new Builder()
      const bar=(x:number,y:number,w:number,h:number,c:number,d=.045,out=.106,k=65)=>
        frame.box(x,y,-out,w,h,d,c,0,k)
      const center=side*half/2
      for(const at of [side*.026,side*(half-.026)]){
        bar(at,head/2,.051,head-.028,0xcdd3d4)
        bar(at+side*.019,head/2,.009,head-.029,0x343738,.009,.132)
      }
      bar(center,.087,half,.12,0x969d9e)
      bar(center,head-.047,half,.085,0xcbd0cf)
      bar(center,1.08,half-.097,.075,0xc52024,.007,.113,64)
      bar(center,1.136,half-.097,.015,0xf9faf3,.007,.113,64)
      // Opposing white safety arrows follow the moving leaves.
      for(const dy of [-1,1]){
        const a=center+side*.092
        frame.quad([a,1.079,-.12],[a-side*.063,1.079+dy*.028,-.12],
          [a-side*.097,1.079+dy*.028,-.12],[a-side*.034,1.079,-.12],0xffffff,64)
      }
      const leaf=new T.Mesh(geometry(frame.finish()),metal)
      const pane=new T.Mesh(new T.PlaneGeometry(half-.085,head-.15),glass)
      pane.position.set(center,head/2,-.105)
      pane.rotation.y=Math.PI
      leaf.add(pane)
      leaf.position.z=-.032
      this.root.add(leaf)
      this.leaves.push(leaf)
    }
  }
  update(dt:number,people:readonly XYZ[]){
    const m=this.market
    let occupied=false
    for(const p of people){
      if(Math.abs(p.y-m.y)>1)continue
      const across=(p.x-m.x)*m.u+(p.z-m.z)*m.v,z=localDepth(m,p)
      if(Math.abs(across)<m.half+.18&&z>=-1.68&&z<1.49){occupied=true;break}
    }
    this.hold=occupied?.92:Math.max(0,this.hold-dt)
    this.travel=clamp(this.travel+dt*(this.hold>0?1/.68:-1/1.1))
    const offset=this.clearance*(m.half-.036)
    this.leaves[0].position.x=-offset
    this.leaves[1].position.x=offset
  }
  reset(){
    this.travel=this.hold=0
    this.root.visible=false
    for(const leaf of this.leaves)leaf.position.x=0
  }
}
