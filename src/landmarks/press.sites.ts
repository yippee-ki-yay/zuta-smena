import {site} from './runtime'

// Makedonska and its main junctions. OSM building:part outlines are used
// for the stepped roof volumes inside the mapped parent building envelopes.
export const pressSites:ReturnType<typeof site>[]=[
  site('press-mornar','Mornar i škola Mokranjac, Dečanska 2–6',167,-614,172,[393068157,393169129,393169130,393169131]),
  site('press-dom','Dom omladine Beograda i ugao Dečanske',219,-594,189,[41234985,1382046520,393068175]),
  site('press-skadarska','Makedonska 11–19, ugao Braće Jugovića',228,-656,146,[392733867,392733865,393068160,393068161,393068162]),
  site('press-petar','Makedonska 21–25 i crkva Svetog Petra',301,-658,167,[393068158,794688668,393068163]),
  site('press-euro','Makedonska 24–30, prolaz ka Eurocentru',266,-600,149,[393188938,393188939,393188940,393188941]),
  site('press-grmec','Grmeč i kuća Jovana Smederevca, Makedonska 32–36',329,-592,141,[393068177,393068176,393068168]),
  site('press-politika','Politika i spomenik Moši Pijade',372,-636,245,[287379874]),
  site('press-grad','Opština Stari grad i M44, Makedonska 42–44',385,-572,156,[41235076,393190779]),
  site('press-sumatovac','Šumatovac i Radio česma, Trg Politika 3–7',420,-634,157,[393520201,393520202,393068165,393068166]),
  site('press-radio','Zanatski dom, Radio Beograd',476,-576,188,[54699958]),
  site('press-kiki','Trgovačka škola i Hilandarska 3',484,-621,149,[393520209,393520212]),
  site('press-kondina','Ugao Kondine i Svetogorske',452,-550,139,[393520261,393520264])
]
export const pressBoxes=[
  [386.35,-611.47,.12,3.06,1.59,2.936],
  [425.52,-608.23,.105,4.518,1.762,3.842]
]

// Keep the ends of both Makedonska verges clear at the crossing outside
// Radio Beograd, plus the actual entry under Kovač. Leave the avenue intact.
export function pressClear(x:number,z:number){
  // The lower crossing and post office colonnade in Nušićeva have
  // bollards and a clear pavement in the street photographs.
  if(x>237&&x<291&&z> -537&&z< -501){
    return (x-239.22)**2+(z+502.47)**2<1.21**2
      ||(x-247.61)**2+(z+508.06)**2<1.21**2
      ||(x-287.46)**2+(z+534.5)**2<1.21**2
  }
  if(x<431||x>450||z< -593||z> -573)return false
  return (x-433.29)**2+(z+588.52)**2<1.34**2
    ||(x-433.23)**2+(z+575.28)**2<1.34**2
    ||(x-447.4)**2+(z+589.73)**2<1.34**2
}

// The plane trees in the original photographs are not individually
// mapped. These trunk positions are estimates relative to the fountain,
// café tables and the line of the crossing at Cetinjska.
export const pressTrees=[
  [397.21,-607.79,13.661],[408.83,-606.94,14.558],
  [419.72,-605.72,13.563],[432.34,-604.44,15.721],
  [428.34,-612.46,12.831]
]
