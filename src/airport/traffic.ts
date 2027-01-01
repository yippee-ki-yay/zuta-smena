import type {Scene,Vector3} from 'three'
import {clamp,mix,type Heights} from '../geo'
import {asphaltAt} from '../ground-grid'
import {fleet} from './airliner'
import {flight,flightTime,liftTime,lineUpTime} from './flights'

export class AirTraffic {
  private jets?:ReturnType<typeof fleet>
  update(scene:Scene,eye:Vector3,land:Heights,clock:number){
    // No models, terrain sampling or draw calls on the city side of the map.
    if(eye.x> -6650||eye.z>3700||eye.z< -5900){
      if(this.jets)for(const jet of this.jets)jet.root.visible=false
      return
    }
    if(!this.jets){
      this.jets=fleet()
      for(const jet of this.jets)scene.add(jet.root)
    }
    this.jets.forEach(({root,gear,beams,strobe},i)=>{
      const t=flightTime(clock,i)
      const {x,z,yaw,pitch,height,gear:extension}=flight(t)
      root.visible=(x-eye.x)**2+(z-eye.z)**2<3200**2
      if(!root.visible)return
      // Blend away the ground profile once airborne. Runway elevation
      // must not follow terrain on final or as the jet climbs out.
      const base=asphaltAt(land,x,z)
      const runway=t<0?flight(0):flight(liftTime)
      const level=height?mix(base,asphaltAt(land,runway.x,runway.z),clamp(height/12)):base
      const dx=Math.cos(yaw)*13,dz=-Math.sin(yaw)*13
      const grade=height>=1?0:(1-height)*Math.atan2(asphaltAt(land,x+dx,z+dz)-base,13)
      root.position.set(x,level+height+.025,z)
      root.rotation.set(0,yaw,pitch+grade,'YXZ')
      gear.visible=extension>0
      gear.scale.y=extension
      gear.position.y=(1-extension)*2.4
      beams.visible=t<25||t>lineUpTime&&t<liftTime+15
      const pulse=(clock+i*.37)%1.25
      strobe.visible=pulse<.075||pulse>.16&&pulse<.235
    })
  }
}
