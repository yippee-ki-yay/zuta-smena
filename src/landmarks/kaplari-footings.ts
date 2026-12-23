import type {XZ} from '../geo'

// Blok 21 upper floors keep their measured perimeters. Only the ground
// level retreats from the service lanes. The bake and collision code both
// use these same points in the map projection, ordered as the upper rings.
// The long block's first floor stands on separate concrete piers. Use the
// surveyed corners as a local basis so the rows follow the slight skew.
function arcade(left:number,right:number,front:number,back:number){
  function corner(x:number,z:number){
    const u=x/18.75,v=z/13.7
    return [-2229.8+15.7*u-7.5*v,-255.7+10.2*u+11.4*v+.1*u*v]
  }
  return [corner(left,back),corner(left,front),corner(right,front),corner(right,back)]
}
export const kaplariFootings:Record<number,number[][][]>={
  // Through passage on way 508955384, beneath entrances 30 and 32.
  516512532:[[[-2361.8,-411.6],[-2354.4,-422.8],[-2342.9284,-415.5272],[-2350.2131,-404.1513]]],
  516512531:[[[-2344.0905,-400.233],[-2336.7948,-411.6264],[-2323.3,-403],[-2330.5,-391.6]]],
  // Recess at the end of the tall lamela alongside way 196603659.
  497702916:[
    arcade(0,12.45,2.45,11.25),
    arcade(3.14,3.76,1.13,1.77),arcade(3.14,3.76,11.93,12.57),
    arcade(9.20,9.82,1.13,1.77),arcade(9.20,9.82,11.93,12.57),
    arcade(15.26,15.88,1.13,1.77),arcade(15.26,15.88,6.53,7.17),arcade(15.26,15.88,11.93,12.57)
  ]
}

export function kaplariStreetLevel(id:number):XZ[][]|undefined{
  return kaplariFootings[id]?.map(points=>points.map(([x,z])=>({x,z})))
}
