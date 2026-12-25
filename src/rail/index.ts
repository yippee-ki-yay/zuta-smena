import type {Heights} from '../geo'
import type {Lamp} from '../lighting'
import type {Builder} from '../mesh'
import type {Collider} from '../physics'
import {bridges} from './bridges'
import {nearRailway} from './ground'
import {track} from './track'

/** Everything the railway west of the station adds to one tile. `fine` holds
 * what disappears a few hundred metres away. */
export function railwayWest(ox:number,oz:number,land:Heights,b:Builder,fine:Builder,lamps:Lamp[],collide:(c:Collider)=>void){
  if(!nearRailway(ox,oz,512))return
  track(ox,oz,b,fine,collide)
  bridges(ox,oz,b,fine,land,lamps,collide)
}
