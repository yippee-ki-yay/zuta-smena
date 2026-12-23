// The concrete paved island (533983031) overlaps the park (60748034).
// Inset both plots 1.65 m and leave 3.29 m clear along footway 90624664.
export const francuskaBeds=[
  [[120.43,-759.87],[122.42,-758.78],[130.88,-758.11],[131.73,-761.66],[139.67,-770.53],
    [144.77,-775.49],[144.91,-780.98],[150.47,-786.17],[148.59,-787.82],[146.48,-788.06],
    [144.76,-787.84],[120.58,-766.25],[119.48,-764.25],[119.45,-761.89]],
  [[168.97,-755.26],[171.52,-755.85],[173.29,-757.22],[174.42,-758.74],[174.37,-761.5],
    [173.1,-763.69],[152.88,-783.92],[148.17,-779.52],[148.03,-774.07],[142.05,-768.25],
    [134.73,-760.08],[134.2,-757.85]]
]
export function francuskaBed(x:number,z:number){
  if(x<119||x>175||z< -789||z> -755)return false
  for(const p of francuskaBeds){
    let inside=false
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[j],b=p[i]
      if((a[1]>z)!==(b[1]>z)&&x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))inside=!inside
    }
    if(inside)return true
  }
  return false
}
