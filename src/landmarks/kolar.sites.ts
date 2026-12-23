import {site} from './runtime'

// December OSM outlines. Keep the adjacent Albanija, Hempro, Balkan and RKB
// sites in the independent landmark layers that already model those parcels.
export const kolarSites:ReturnType<typeof site>[]=[
  site('kolar-dom','Dom štampe i Dvorana KCB, Kolarčeva 2–8',6,-611,186,[169469875,169469879,23168079]),
  site('kolar-centar','Hotel Centar Nº 1 i Makedonska 4',82,-617,179,[96940978,96940981]),
  site('kolar-trg','TC Trg republike, Makedonska 5',139,-690,175,[60746887,1370990329]),
  site('kolar-makedonska','Makedonska 6–16',140,-613,149,[393169125,393169126,393169127,393169128]),
  site('kolar-odd','Kolarčeva 3–7',73,-574,162,[96940977,96940979,96941236]),
  site('kolar-zaduzbina','Zadužbina Naumović, Kolarčeva 9 i Terazije 1–3',52,-529,169,[393169139,393169166,393169141]),
  site('kolar-izvozna','Izvozna banka i Terazije 5–13',65,-477,176,[393169142,393169143,393169167]),
  site('kolar-evropa','Hotel Evropa i Terazije 2–6',-9,-502,168,[38539629,295686325,295686324]),
  site('kolar-batinjol','Palata Batinjol i Terazije 10–16',9,-431,164,[38539631,38539633,295686313,1375675401]),
  site('kolar-riunione','Palata Riunione, Trg republike',-38,-687,191,[170353929,170353927,23067344]),
  site('kolar-sremska','Sremska 2 i Knez Mihailova 1–3',-49,-576,156,[393255585,393255584,393255586,393255593])
]

// Octagonal stone clock base and circular metal artwork off Sremska.
export const kolarBoxes=[
  [91.58,-659.19,0,4.12,4.12,1.033],
  [91.58,-659.19,Math.PI*.25,4.12,4.12,1.033],
  [-1.27,-543.86,0,3.55,3.55,2.847],
  [-1.27,-543.86,Math.PI*.25,3.55,3.55,2.847]
]

// The paved clock island is free of trees. Preserve the trees in front of
// TC Trg republike and on Kolarčeva, clearing only the projecting shop piers.
export function kolarClear(x:number,z:number){
  if(x< -45||x>175||z< -727||z> -380)return false
  if((x-91.58)**2+(z+659.19)**2<6.71**2)return true
  if(x<43&&x>31&&z> -574&&z< -552){
    const dx=x-42.5,dz=z+573.72
    return Math.abs(dx*.963+dz*.269)<2.43
  }
  return false
}
