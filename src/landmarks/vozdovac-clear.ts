// Steps, doors, squares and walks in Voždovac that stay free of planted trees and billboards.
// Each entry is a strip from one point to another with its half width.
const strips:[number,number,number,number,number][]=[
  // Spomen-park Jajinci: the monument and the steps below it.
  [2288,8761,2288,8761,7],[2285,8760,2254,8754,6],
  // Opština stairs, FON, FPN, VIŠER and Saobraćajni entrances.
  [1340,2464,1330,2487,8.5],[1174,4150,1160,4160,13],[1221,4070,1212,4073,8],[1568,4621,1565,4623,7],[1806,4906,1786,4915,11],
  // Churches, the churchyard gate, and the circle round Vojvoda Stepa.
  [1088,3640,1080,3643,5],[1115,3611,1113,3614,5],[1478,5338,1470,5338,6],[1490.5,5326,1490.5,5350,5],[3411,8050,3402,8050,6.5],[3675,7889,3675,7889,7],
  // Farmaceutski fakultet walk, the Banjica gateway and memorial.
  [2716,6910,2745,6963,6],[547.4,4356.5,543,4350,7],[549,4336,545,4334,5],
  // Dušanovac stalls, fence, footbridge and its stairs, then Voždovac market.
  [1513,2792,1481,2778,8],[1484,2804,1472,2797,7],[1523,2777,1482,2754,2.5],[1521,2739,1503,2771,3.5],[1491,2765,1514,2778,3],[901,3372,914,3402,3.5]
]
export function vozdovacStreetClear(x:number,z:number){
  if(x<520||x>3690||z<2440||z>8780)return false
  for(const [a,b,c,d,r] of strips){
    if(x<Math.min(a,c)-r||x>Math.max(a,c)+r||z<Math.min(b,d)-r||z>Math.max(b,d)+r)continue
    const u=c-a,v=d-b,l=u*u+v*v,t=l?Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/l)):0
    if((x-a-u*t)**2+(z-b-v*t)**2<r*r)return true
  }
  return false
}
