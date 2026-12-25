import type {City} from './city'
import {read} from './geo'
import {TramNetwork,type TramData} from './trams/network'
import {Vehicles} from './trams/render'
import {TramService,type Driver,type TramCar} from './trams/service'
import {Trackside} from './trams/track'
export type {Section as TramSection} from './trams/service'

/** Real mapped trackwork and six circulating Belgrade lines. */
export class Trams extends TramService {
  private view:Vehicles
  private infrastructure:Trackside
  constructor(city:City,data:TramData){
    super(new TramNetwork(city.roads,data))
    this.view=new Vehicles(this.network)
    this.infrastructure=new Trackside(city,this.network)
    city.scene.add(this.view.root)
  }
  trackAt=(x:number,z:number,buffer=1.6,y?:number)=>this.network.near(x,z,buffer,y)
  containsRail=(x:number,z:number,buffer=1.6,y?:number)=>this.trackAt(x,z,buffer,y)||this.network.onIsland(x,z,buffer)
  /** Tram masts take their places before the street furniture, however the taxi got here. */
  lay(){this.infrastructure.refresh()}
  prime(s:Driver,night:boolean){
    this.view.update(this.vehicles,s,night)
  }
  override update(dt:number,s:Driver,cars:TramCar[],clock:number,night=false){
    this.lay()
    super.update(dt,s,cars,clock)
    this.view.update(this.vehicles,s,night)
  }
}

export async function loadTrams(city:City){
  return new Trams(city,await read<TramData>('./trams/network.bg'))
}
