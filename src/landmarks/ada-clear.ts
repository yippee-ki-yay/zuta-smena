// Keep generated trees and furniture out of the monuments, terraces and doorways.
export function adaClear(x:number,z:number){
  if(x> -5586&&x< -5526&&z>3030&&z<3098){
    const v=.414*(x+5552)+.91*(z-3060)
    return v> -17&&v<12
  }
  if(x< -4460||x> -3320||z<2360||z>3062)return false
  if(z<2490){
    if(x< -4280){
      const v=.25*(x+4386)+.968*(z-2423)
      return v> -17&&v<20
    }
    return (x> -3547&&x< -3503&&z>2380&&z<2399)||
      (x> -3490&&x< -3405&&z>2384&&z<2425)
  }
  return (x> -3351&&x< -3322&&z>2950&&z<2985)||
    (x> -3557&&x< -3479&&z>3029&&z<3052)
}
