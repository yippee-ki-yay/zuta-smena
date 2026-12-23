import {site} from './runtime'

// Bulevar umetnosti from Mihajla Pupina to Zorana Đinđića. Group the two
// ends separately so that walking past the mall does not keep every flat
// in the nearby high-rise cluster at full detail.
export const pupinSites:ReturnType<typeof site>[]=[
  site('pupin-mercator','Mercator Centar · Bulevar umetnosti 4',-3619.7,-1183.3,263,[203986611]),
  site('pupin-office','Blok 31 · Pupina 165 i Bulevar umetnosti 2a',-3495.9,-1353.5,242,[
    204171727,204171734,204171735,204171739,204171769,204171782,1395006393
  ]),
  site('pupin-towers','Blok 30 · pet solitera',-3297.3,-1239.1,226,[
    200282818,200282825,200282816,200282830,200282829
  ]),
  site('pupin-meandar','Blok 30 · Bulevar umetnosti 5–15',-3432.1,-1162.1,213,[
    200282844,200282854,200282861,200282842,200282856,200282838
  ]),
  site('pupin-lamela','Blok 30 · Bulevar Zorana Đinđića 80–100',-3389.1,-1001.4,277,[
    723581071,200282833,723581072,723581073,723581074,723581075,
    723581076,723581077,723581078,723581079,723581080
  ])
]
