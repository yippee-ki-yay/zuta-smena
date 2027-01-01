// From the inner end towards the low outer wing. The driveway follows
// the circular street through all three blocks. Keep a clear span at grade.
export const towers=[
  {id:263734205,x:4172.4,z:2864.9,a:1.03312,length:56.23,road:34.01},
  {id:263734207,x:4169.15,z:2816.05,a:-1.10120,length:56.35,road:36.38},
  {id:263734204,x:4127.3,z:2842.75,a:3.11875,length:56.91,road:35.41}
]
export const halfDepth=9.47
export const piers=({road,length}:typeof towers[number])=>[[.84,road-3.77],[road+3.77,length]]

// The compiler splits each footprint at the covered road. Keep the
// suspended part at its mapped height, and align both solid ends.
export function rudoBase(id:number){
  if(Math.abs(id)<263734204||Math.abs(id)>2637342071)return
  for(const tower of towers){
    if(id!==tower.id&&id!==-tower.id*10-1)continue
    const [lo,hi]=piers(tower)[id>0?0:1]
    const {x,z,a}=tower,c=Math.cos(a),s=Math.sin(a)
    return [[[lo,-halfDepth],[hi,-halfDepth],[hi,halfDepth],[lo,halfDepth]].map(([u,v])=>({x:x+u*c-v*s,z:z+u*s+v*c}))]
  }
}

// Raised beds on either side of the access lane into the central court.
export const gardenBeds=[[4148,2831],[4149,2856],[4202,2831],[4203,2853]]
export const gardenTrees=gardenBeds.flatMap(([x,z],j)=>[-4,4].map((offset,i)=>
  [x+offset,z,8.4+(j*3+i*2)%5,0]))
