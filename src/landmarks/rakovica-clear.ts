// Leave the retaining wall, shop entrances and stepped forecourts open.
export function rakovicaClear(x:number,z:number){
  if(z<6338||z>7465||x> -296||x< -2679)return false
  if(z>7409)return x> -1205&&x< -1152
  if(z>7143&&z<7211&&x> -1511&&x< -1457)return true
  if(z>7232&&z<7319&&x> -2679&&x< -2585){
    const d=.737*(x+2665.4)+.676*(z-7310.6)
    return d> -21&&d<3
  }
  if(z>6618&&z<6828&&x> -1235&&x< -1104){
    const d=.916*(x+1122.3)+.402*(z-6622.3)
    return d> -14&&d<11
  }
  return (z<6398&&x> -402&&x< -360)||(z>6650&&z<6722&&x> -335&&x< -308)
}
