import {site} from './runtime'
import {francuskaBed} from './francuska-beds'

// From the Balkan cinema to Francuska and the Pašić house.
export const francuskaSites:ReturnType<typeof site>[]=[
  site('francuska-balkan','Bioskop Balkan i Bulevar despota Stefana 4–6',153,-717,142,[864972711,393068155,393068156]),
  site('francuska-kupola','Kuća Đoke Cvetkovića',229,-750,166,[39344610]),
  site('francuska-vasa','Spomenik Vasi Čarapiću',124.55,-764.21,96,[]),
  site('francuska-dom','Ratnički dom, galerija i toranj sa satom',201,-801,193,[-9877524]),
  site('francuska-jugovica','Braće Jugovića 17 i Francuska 5',143,-839,147,[168089375,168089373]),
  site('francuska-klub','Kuća Milana Piroćanca i Klub književnika',172,-855,123,[96687323]),
  site('francuska-plovput','Direkcija za vodne puteve i ugao Simine',215,-866,145,[392954538,149870026]),
  site('francuska-inn','Belgrade Inn i Francuska 13',226,-894,126,[392954546,392954547]),
  site('francuska-jevremova','Francuska 15–19 prema Gospodar Jevremovoj',245,-915,128,[392954548,392954549,392954550])
]

// Park plinth, raised gallery steps and closed garden gate.
export const francuskaBoxes=[
  [124.55,-764.21,.946,1.227,1.254,1.664],
  [170.11,-839.012,-.73723,6.51,.633,2.793],
  [182.678,-782.8253,.79705,28.527,2.493,1.356]
]
export function francuskaClear(x:number,z:number){
  if(x<118||x>208||z< -843||z> -740)return false
  // The two traffic islands on the approach to the copper dome are
  // paved. Only suppress the generated tree pits on those islands.
  if((x-198.56)**2+(z+744.68)**2<.81**2
    ||(x-206.66)**2+(z+748.77)**2<.81**2
    ||(x-194.02)**2+(z+749.63)**2<.81**2)return true
  if(francuskaBed(x,z))return true
  if((x-170.11)**2+(z+839.012)**2<3.423**2)return true
  if((x-124.55)**2+(z+764.21)**2<3.606**2)return true
  const dx=x-182.678,dz=z+782.8253
  return Math.abs(dx*.699+dz*.715)<14.874&&Math.abs(dz*.699-dx*.715)<2.147
}

// Individual tree positions are estimates inside the two planted beds.
// OSM footway 90624664 remains open between them.
export const francuskaTrees=[
  [130,-763,9.34,.097],[133,-770,12.51,.091],[140,-776,10.69,.107],
  [143,-761,7.95,.096],[147,-765,11.78,.084],[153,-763,10.54,.077],
  [159,-767,8.81,.086],[167,-760,8.15,.096],[153,-778,8.66,.112]
]
