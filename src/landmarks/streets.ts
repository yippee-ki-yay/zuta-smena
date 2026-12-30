import {savaHillsBoxes,savaHillsClear} from './sava-hills.sites'
import {oldTownBoxes,oldTownClear,oldTownTrees} from './old-town.sites'
import {west65Trees,west65Boxes} from './west65.sites'
import {jgsBoxes,jgsClear,jgsTrees} from './jgs.sites'
import {jgwBoxes,jgwClear} from './jgw.sites'
import {vracarBoxes,vracarTrees,vracarClear} from './vracar.sites'
import {kolarBoxes,kolarClear} from './kolar.sites'
import {pressBoxes,pressClear,pressTrees} from './press.sites'
import {francuskaBoxes,francuskaClear,francuskaTrees} from './francuska.sites'
import {dusanTrees,dusanBoxes} from './dusan.sites'
import {dorstreetTrees,dorstreetBoxes} from './dorstreet.sites'
import {petarTrees,petarBoxes,petarClear} from './petar.sites'
import {drapsinTrees,drapsinBoxes,drapsinClear} from './drapsin.sites'
import {spojBoxes} from './spoj.sites'
import {blok30Boxes,blok30Trees} from './blok30.sites'
import {kaplariTrees,kaplariClear} from './kaplari.sites'
import {kalenicBoxes,kalenicTrees,kalenicClear} from './kalenic.sites'
import {marakanaBoxes,marakanaTrees,marakanaClear} from './marakana.sites'
import {partizanBoxes,partizanClear} from './partizan.sites'
import {grobljeBoxes,grobljeClear,grobljeTrees} from './groblje.sites'
import {zeleniClear} from './zeleni.sites'
import {tehnickiBoxes,tehnickiClear} from './tehnicki.sites'
import {konakBoxes,konakClear} from './konak.sites'
import {pijaceBoxes,pijaceClear} from './pijace.sites'
import {tasmajdanBoxes,tasmajdanClear} from './tasmajdan.sites'
import {dorcolBoxes,dorcolTrees,dorcolClear} from './dorcol.sites'
import {vozdovacBoxes,vozdovacTrees,vozdovacClear} from './vozdovac.sites'
import {slavijaSwClear,slavijaSwTrees,slavijaSwBoxes} from './slavija-sw.sites'
import {hramClear,hramTrees,hramBoxes} from './hram.sites'
import {fortClear,fortTrees,fortBoxes} from './fort.sites'
import {nemanjinaClear,nemanjinaTrees,nemanjinaBoxes} from './nemanjina.sites'
import {maderaClear,maderaTrees,maderaBoxes} from './madera.sites'
import {waterfrontClear,waterfrontTrees,waterfrontBoxes} from './waterfront.sites'
import {skadarlijaClear,skadarlijaTrees,skadarlijaBoxes} from './skadarlija.sites'
import {banovoClear,banovoBoxes} from './banovo.sites'
import {dedinjeClear} from './dedinje-clear'
import {banjicaClear} from './banjica-clear'
import {banjicaBoxes} from './banjica.sites'
import {rakovicaClear} from './rakovica-clear'
import {rakovicaTrees} from './rakovica.sites'
import {istokClear,istokTrees,istokBoxes} from './istok.sites'
import {slavijaEastTrees} from './slavija-east.sites'
import {slavijaNeClear,slavijaNeTrees,slavijaNeBoxes} from './slavija-ne.sites'
import {zemunClear,zemunTrees,zemunBoxes} from './zemun.sites'
import {slavijaNwClear,slavijaNwTrees,slavijaNwBoxes} from './slavija-nw.sites'

/** Surveyed landscaping shared by the grove, street furniture and walks. */
const gardens=[savaHillsClear,oldTownClear,jgsClear,jgwClear,francuskaClear,kaplariClear,drapsinClear,pressClear,petarClear,kolarClear,vracarClear,kalenicClear,
  marakanaClear,partizanClear,grobljeClear,zeleniClear,tehnickiClear,konakClear,pijaceClear,tasmajdanClear,dorcolClear,vozdovacClear,banovoClear,dedinjeClear,istokClear,banjicaClear,rakovicaClear,skadarlijaClear,waterfrontClear,
  maderaClear,nemanjinaClear,fortClear,hramClear,slavijaSwClear,slavijaNeClear,slavijaNwClear,zemunClear
]
export function customGarden(x:number,z:number){
  for(const reserved of gardens)if(reserved(x,z))return true
  return false
}
export const customTrees=[...oldTownTrees,...west65Trees,...jgsTrees,...francuskaTrees,...kaplariTrees,...drapsinTrees,...pressTrees,...petarTrees,...blok30Trees,...dorstreetTrees,...dusanTrees,...vracarTrees,...kalenicTrees,
  ...marakanaTrees,...grobljeTrees,...dorcolTrees,...vozdovacTrees,...istokTrees,...rakovicaTrees,...skadarlijaTrees,...waterfrontTrees,
  ...maderaTrees,...nemanjinaTrees,...fortTrees,...hramTrees,...slavijaSwTrees,
  ...slavijaEastTrees,...slavijaNeTrees,...slavijaNwTrees,...zemunTrees
]
const platoBoxes=[
  // Stone planters on the museum apron at Studentski trg 13.
  ...[-3,-2,2,3].map(j=>[-279.69+3.278*j*Math.cos(.8)+3.581*Math.sin(.8),
    -1087.79-3.278*j*Math.sin(.8)+3.581*Math.cos(.8),-.8,1.20,1.16,.59]),
  [-179.08,-907.5,-2.33,4.31,14.2,.86],
  [-175.53,-910.87,-2.33,2.74,3.38,5.6],
  ...[-1,1].map(d=>[-175.53+d*3.456,-910.87+d*3.38,-2.33,2.11,1.11,.71]),
  [-153.73,-914.64,2.414,23.96,3.99,.54]
]
/** The front steps of the Skupština, the pedestals of the horses on either side and the two flagpoles.
 * The outline of the building ends at the wall behind them. Same axes as scripts/landmarks/parliament.mjs. */
const parliamentTurn=42.76*Math.PI/180
export const parliamentBoxes=[
  // The bumper reaches over the lowest step and the wheels stop at it.
  [0,41.2,14.2,14.8,4],[-7.72,41.45,1.72,15.7,4.5],[7.72,41.45,1.72,15.7,4.5],
  [-27.42,46.12,1.4,1.4,4],[27.42,46.12,1.4,1.4,4]
].map(([u,v,w,l,h])=>[467.95+u*Math.cos(parliamentTurn)-v*Math.sin(parliamentTurn),
  -187.21+u*Math.sin(parliamentTurn)+v*Math.cos(parliamentTurn),parliamentTurn,w,l,h])
export const customBoxes=[...parliamentBoxes,...savaHillsBoxes,...oldTownBoxes,...west65Boxes,...francuskaBoxes,...spojBoxes,...drapsinBoxes,...pressBoxes,...platoBoxes,...petarBoxes,...blok30Boxes,...dorstreetBoxes,...dusanBoxes,...kolarBoxes,...vracarBoxes,...kalenicBoxes,
  ...marakanaBoxes,...partizanBoxes,...grobljeBoxes,...tehnickiBoxes,...konakBoxes,...pijaceBoxes,...tasmajdanBoxes,...dorcolBoxes,...vozdovacBoxes,...banovoBoxes,...istokBoxes,...banjicaBoxes,...skadarlijaBoxes,
  ...waterfrontBoxes,...maderaBoxes,...nemanjinaBoxes,...fortBoxes,...hramBoxes,...slavijaSwBoxes,
  ...slavijaNeBoxes,...slavijaNwBoxes,...jgwBoxes,...jgsBoxes,...zemunBoxes
]
