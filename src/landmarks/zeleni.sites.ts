import {site} from './runtime'

export const zeleniSites:ReturnType<typeof site>[]=[
  site('zeleni-pijaca','Pijaca Zeleni venac',-200,-375,330,[
    1242290322,1242290323,1242290324,1242290325,1242290326,1242290327,1242290328,
    1242290329,1242290330,1242290331,1242290332,1242290333,1242290354
  ])
]
// The shops along the lower street replace the generic retaining wall here.
export function zeleniBarrier(x:number,z:number){
  return x> -238.5&&x< -226&&z> -372&&z< -328
}
export function zeleniClear(x:number,z:number){
  return x> -245&&x< -164&&z> -424&&z< -330&&(x+200)*.928-(z+375)*.373<30&&(x+200)*.928-(z+375)*.373> -30
}
