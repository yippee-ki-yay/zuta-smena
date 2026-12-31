import {site} from './runtime'

// Beyond the taxi zone, on the old map. The four parts of the terminal share
// one mapped outline, which the hall takes out.
export const airportSites:ReturnType<typeof site>[]=[
  site('airport-terminal','Aerodrom Nikola Tesla',-13290,-1098,520,[23926058,1204311323]),
  site('airport-c-istok','Aerodrom Nikola Tesla · Izlazi C1–C9',-13436,-1272,460,[]),
  site('airport-c-zapad','Aerodrom Nikola Tesla · Izlazi C10–C14',-13606,-1378,460,[]),
  site('airport-a','Aerodrom Nikola Tesla · Izlazi A i stari toranj',-13376,-878,460,[638715057]),
  site('airport-toranj','Aerodrom Nikola Tesla · Kontrolni toranj',-13562,-1063,520,[1125801002]),
  site('airport-muzej','Muzej vazduhoplovstva',-13802,-1006,460,[23926095]),
  site('airport-hangar','Aerodrom Nikola Tesla · JAT Tehnika',-12954,-444,460,[271997639]),
  site('airport-hangar-2','Aerodrom Nikola Tesla · Hangar 2',-12728,-303,460,[258412204]),
  site('airport-stajanka','Aerodrom Nikola Tesla · Stajanka B',-13055,-945,420,[]),
]

/** The lawn of the museum, its approach from the road, and the foot of the tower stay open. */
export const airportView=(x:number,z:number)=>{
  if(x>-13540||x< -13900)return false
  const u=x+13802,v=z+1006
  return u*u+v*v<78*78||u>0&&u<150&&Math.abs(v-u*.45)<26||(x+13562)**2+(z+1063)**2<20*20
}
