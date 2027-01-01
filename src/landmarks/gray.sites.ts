import {site} from './runtime'

// Places on the old map outside the taxi zone and away from the airport.
// scripts/landmarks/gray.md lists the photographs behind each model.
export const graySites:ReturnType<typeof site>[]=[
  site('surcin-opstina','Opština Surčin i Šećer sokak',-15002,2063,340,[351483843,351483847]),
  site('surcin-petka','Crkva Svete Petke · Surčin',-14928,2052.4,300,[351445217]),
  site('surcin-trojstvo','Crkva Presvetog Trojstva · Surčin',-13275.8,1673.8,280,[474662188]),
  site('surcin-stadion','Nacionalni stadion · Surčin',-13511,4324.3,1400,[1387616260]),
  site('ostruznica-crkva','Crkva Svetog Nikole · Ostružnica',-11056.9,9013.5,240,[549710281,1006153929687]),
  site('ovca-crkva','Crkva Svete Petke · Ovča',2970,-8066,260,[426681408]),
  site('ikea','IKEA Beograd',8130,11095,460,[514435708]),
  site('avala-restorani','McDonald’s, KFC i Restoran Balkan',7990,10800,380,[1227349266,1046882860,1206287321]),
]
