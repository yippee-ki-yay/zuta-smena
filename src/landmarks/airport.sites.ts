import {site} from './runtime'

// Beyond the taxi zone, on the old map. The four parts of the terminal share
// one mapped outline, which the hall takes out.
export const airportSites:ReturnType<typeof site>[]=[
  site('airport-terminal','Aerodrom Nikola Tesla',-13290,-1098,520,[23926058,1204311323]),
  site('airport-c-istok','Izlazi C, istok · Aerodrom',-13436,-1272,460,[]),
  site('airport-c-zapad','Izlazi C, zapad · Aerodrom',-13606,-1378,460,[]),
  site('airport-a','Izlazi A · Aerodrom',-13376,-878,460,[638715057]),
  site('airport-toranj','Kontrolni toranj · Aerodrom',-13562,-1063,520,[1125801002]),
  site('airport-garaza','Garaža · Aerodrom',-13544,-952,420,[257265045]),
  site('airport-kontrola','Kontrola letenja · Aerodrom',-13630,-1045,460,[257264841]),
  site('airport-muzej','Muzej vazduhoplovstva',-13802,-1006,460,[23926095]),
  site('airport-hangar','JAT Tehnika · Aerodrom',-12954,-444,460,[271997639]),
  site('airport-hangar-2','Hangar 2 · Aerodrom',-12728,-303,460,[258412204]),
  site('airport-stajanka','Stajanka B · Aerodrom',-13055,-945,420,[]),
]

/** The lawn of the museum, its approach from the road, and the foot of the tower stay open. */
export const airportView=(x:number,z:number)=>{
  if(x>-13540||x< -13900)return false
  const u=x+13802,v=z+1006
  return u*u+v*v<78*78||u>0&&u<150&&Math.abs(v-u*.45)<26||(x+13562)**2+(z+1063)**2<20*20
}
