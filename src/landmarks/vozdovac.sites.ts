import {site} from './runtime'

export const vozdovacSites:ReturnType<typeof site>[]=[
  site('vozdovac-sumice','Voždovački centar Šumice',2419.7,2847.05,230,[134579246]),
  site('vozdovac-ustanicka','Ustanička 112–126',2354,2933,226,[
    282127839,282127840,282127841,282127842,282127843,282127844,282127845,282127846
  ]),
  site('vozdovac-srbija','Hotel Srbija · Ustanička 127c',2803.52,2861.76,265,[268511231,1073116693,1073116694]),
  site('voz-jajinci','Spomen-park Jajinci · Spomenik',2287.9,8760.8,420,[]),
  site('voz-opstina','Opština Voždovac · Ustanička 53',1340,2456,300,[262122412]),
  site('voz-saobracajni','Saobraćajni fakultet · Vojvode Stepe 305',1822,4903,320,[312812725]),
  site('voz-viser','Visoka škola elektrotehnike · Vojvode Stepe 283',1596,4627,290,[271226683,271226684]),
  site('voz-dusanovac','Dušanovačka pijaca',1490,2795,300,[403541718,403541719,403541720,1112539255,1373337396]),
  site('voz-konstantin','Crkva Svetih cara Konstantina i carice Jelene',1098.5,3636.65,280,[401979456]),
  site('voz-vasilije','Crkva Svetog Vasilija Ostroškog · Banjica',1491,5338,280,[308015705]),
  site('voz-trojica','Crkva Svete Trojice · Kumodraž',3418,8050,280,[420084849,420084850]),
  site('voz-stepa','Spomenik vojvodi Stepi Stepanoviću',3675.1,7889,200,[]),
  site('voz-fon','Fakultet organizacionih nauka · Jove Ilića 154',1188,4145,320,[392599562,810514513,810514512]),
  site('voz-fpn','Fakultet političkih nauka · Jove Ilića 165',1230,4066,320,[396093123]),
  site('voz-farmaceutski','Farmaceutski fakultet · Vojvode Stepe 450',2722,6962,420,[71417785]),
  site('voz-logor','Muzej banjičkog logora',655,4410,420,[429965859]),
  site('voz-pijaca','Pijaca Voždovac · Jove Ilića 72',892,3394,260,[271005445])
]

// Landing, two runners and the planters either side of the portico.
const a=-.04475
const at=(x:number,z:number)=>[2803.52+x*Math.cos(a)-z*Math.sin(a),2861.76+z*Math.cos(a)+x*Math.sin(a)]
export const vozdovacBoxes=[
  [...at(0,2.01),a,7.28,4.12,1.55],
  ...[-1,1].map(s=>[...at(s*4.361,4.015),a,.93,.879,.7])
]
export const vozdovacTrees=[
  [2399.4,2856.2,10.6,0],[2409.1,2851.3,8.2,0],[2430.7,2853.4,9.2,0],[2438.1,2858,10.1,0],
  [...at(-8.33,2.46),10.25,0],[...at(8.65,2.76),9.79,0],
  [...at(21.5,-11.13),9.95,0],[...at(31.42,-13.46),12.64,0]
]
export function vozdovacClear(x:number,z:number){
  if(x>2396&&x<2444&&z>2844&&z<2863)return true
  return x>2790&&x<2820&&z>2860&&z<2868.5
}
