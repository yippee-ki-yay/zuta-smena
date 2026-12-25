import {site,type Landmark} from './runtime'

// The big buildings on the hills above the Sava, from BIGZ to Prokop, and the
// Ineks tower. Sources and photo dates in scripts/landmarks/sava-hills.md.
export const savaHillsSites:Landmark[]=[
  site('shl-bigz','BIGZ',-1088.7,1408.1,300,[36896244]),
  site('shl-skyline','Skyline Belgrade',-615,1118,330,[640639582,883424566,883424567,1039198985]),
  site('shl-kcs','Univerzitetski klinički centar Srbije',-262,1292,320,[-13104412,436421134]),
  site('shl-ineks','Zgrada Ineks',1316,32,300,[395468050]),
  // The deck over the tracks is longer than one model may be.
  site('shl-prokop','Železnička stanica Beograd centar',-545,1825,330,[309442446,1213608110,1213608111,1213608112]),
  site('shl-prokop-west','Beograd centar · garaža i poslovne zgrade',-690,1755,300,[1225428386,1225428387,1225428388,1225428389,1225428390]),
  site('shl-prokop-east','Beograd centar · istočne poslovne zgrade',-415,1870,300,[1424881341,1424881342,1424881343,1424881344]),
]

// BIGZ in its own frame: metres along the front to the west and out to the street.
const uc=-.9364,us=.3508
const bigz=(u:number,v:number):[number,number]=>[uc*u-us*v-1088.7,us*u+uc*v+1408.1]
/** Things a car would hit outside the mapped walls: the brick chimney and the
 *  two walls that carry the canopy of BIGZ. */
export const savaHillsBoxes:number[][]=[
  [-1012.8,1472.8,0,2.6,2.6,32],
  ...[-4.6,12.6].map(u=>[...bigz(u,4.4),0,.8,.8,4.1])
]
// Kerb line of the station forecourt, from the west end of the deck to the east.
const kerb=[[-757,1796],[-642.4,1825.2],[-598.9,1838.4],[-561,1853.4],[-540.3,1863.5],[-501.8,1886],[-447.8,1921],[-378.2,1964.3]]
function kerbAt(x:number){
  const i=kerb.findIndex(p=>p[0]>x),[a,b]=[kerb[i-1],kerb[i]]
  return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
}
/** The paved forecourts of the station and of BIGZ stay free of trees. */
export function savaHillsClear(x:number,z:number){
  if(x>-1120&&x<-1050&&z>1385&&z<1425){
    const u=uc*(x+1088.7)+us*(z-1408.1),v=-us*(x+1088.7)+uc*(z-1408.1)
    return u>-7&&u<16&&v>0&&v<8
  }
  if(x<=-757||x>=-378.2||z<1690||z>1968)return false
  // Up to the kerb and as far back as the deck reaches.
  const edge=kerbAt(x)
  return z<edge+1.5&&z>edge-112
}
/** In 2023 only low shrubs grew between the two roads in front of the hall. */
export const savaHillsView=(x:number,z:number)=>x>-625&&x<-480&&z>1820&&z<1925&&z>kerbAt(x)&&z<kerbAt(x)+18
