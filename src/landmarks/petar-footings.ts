import type {XZ} from '../geo'

// At 4 and 6 Zmaja od Noćaja, the simplified one-way centreline passes
// just 0.874 m from the common OSM corner. The street faces now share
// a building line 2.224 m from the lane, cut along the party walls.
// The landmark bake reads these exact rings, including the rear courts.
export const petarFootings:Record<number,number[][]>={
  38575541:[
    [-374.6,-1291],[-371,-1295.2],[-364.5545,-1300.4911],[-355.7932,-1289.6335],
    [-359.3,-1284.2],[-364.4,-1287.1],[-363,-1289.4],[-366.2,-1292.5],[-370.6,-1289.2],
  ],
  38575542:[
    [-358.4,-1285.8],[-355.7932,-1289.6335],[-344.5986,-1275.7604],[-346.9,-1270.5],
    [-350,-1274.5],[-352.1,-1272.5],[-353,-1272.5],[-354,-1273],[-354.5,-1273.8],
    [-354.6,-1275],[-352.1,-1277.4],
  ],
}

export function petarStreetLevel(id:number):XZ[][]|undefined{
  const ring=petarFootings[id]
  return ring?[ring.map(([x,z])=>({x,z}))]:undefined
}
