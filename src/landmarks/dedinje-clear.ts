// Forecourts, garden walls and entries that have their own paving or planting.
export function dedinjeClear(x:number,z:number){
  if(x< -166||x> -66||z<3440||z>3690)return false
  if(z>3612&&z<3668){
    const u=x+92.6,v=z-3639
    if(Math.abs(u*.64+v*.77)<12.25&&Math.abs(v*.64-u*.77-6.7)<7.6)return true
    if((x+134.6)**2+(z-3628.6)**2<70)return true
  }
  if(z>3665&&x> -128&&x< -105&&z<3676)return true
  if(x> -118&&x< -108&&z>3510&&z<3567)return true
  return x> -117&&x< -95&&z>3460&&z<3481
}
