import {site} from './runtime'

// Mihajla Pupina, from the municipal building to Blok 12. The shop square,
// boulevard buildings and three volumes on Trešnjinog cveta have separate
// detail ranges so that only the active street pays for close-up façades.
export const yubcSites:ReturnType<typeof site>[]=[
  site('yubc-opstina','Gradska opština Novi Beograd · Mihajla Pupina 167',-3668.9,-1456.6,217,[-2748744]),
  site('yubc-energoprojekt','Energoprojekt · Mihajla Pupina 12',-3516.3,-1644.3,233,[391760816]),
  site('yubc-zijin','Zijin Hotel i Danube Business Center · Mihajla Pupina 10k–l',-3454.7,-1536,225,[509061412,307104124]),
  site('yubc-vig','VIG Plaza · Trešnjinog cveta 1',-3384.6,-1572.6,215,[726863257,307104125]),
  site('yubc-centar','Kineski kulturni centar',-3287.1,-1655.5,212,[833523216]),
  site('yubc-crvenkapa','YU Biznis Centar · Crvenkapa',-3208.2,-1352.3,285,[-2658664,87359853,-446146]),
  site('yubc-trg','YU Biznis Centar · Trg lokala',-3155,-1434.2,259,[
    38967755,38967749,38967750,745978743,38967756,38967752
  ])
]
