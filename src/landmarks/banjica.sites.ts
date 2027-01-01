import {site} from './runtime'

export const banjicaSites:ReturnType<typeof site>[]=[
  site('south-vma','Banjica · Vojnomedicinska akademija',558,5082,472,[270242952]),
  site('south-bazeni','SC Voždovac · Bazeni Banjica',1116,5190,292,[34585297]),
  site('south-pijaca','Banjica · Pijaca na Crnotravskoj',1200,5496,227,[
    399053647,399053648,1314411819,399053646,1314411820,1315754634,
    1353192607,1353192606,1353192604,1353192603,1353192601,1353188094,1353192605,1353192602,1315754635,1315754636
  ]),
  site('south-soliteri','Banjica · Pet solitera',1135,5622,413,[
    308016274,308016275,308016276,308016277,308016278
  ]),
  site('south-banjica','TPC Banjica · Paunova 24',1297,5914,223,[150506107]),
]

// Pool surrounds follow the same long axes as the outdoor basins in south-bazeni.
export const banjicaBoxes=[
  [1156,5298.38,.998,54.48,29.94,1.1],
  [1222.78,5269.08,-.5766,55.08,31.02,1.1],
]
