// Keep procedural trees and furniture off the market, decks and entrance aprons.
export function banjicaClear(x:number,z:number){
  if(x<540||x>1346||z<4950||z>5946)return false
  if(z<5015)return x>700&&x<755
  if(z<5202)return x<649&&z>5135
  if(z<5338)return x>1120&&x<1260&&z>5235
  if(z<5533)return x>1160&&x<1240&&z>5459
  return x>1253&&z>5873
}
