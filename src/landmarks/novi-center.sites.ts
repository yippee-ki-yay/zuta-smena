import {site,type Landmark} from './runtime'

// See the matching notes in scripts/landmarks/nbc.md.
export const noviCenterSites:Landmark[]=[
  site('nbc-intesa','Banca Intesa · Milentija Popovića 7',-2130,-180,210,[203161877,166810218]),
  site('nbc-delta','Delta House',-1915,-35,210,[837654406]),
  site('nbc-popovic','Delta poslovne zgrade · Milentija Popovića',-1950,-95,210,[203354720,203354719]),
  site('nbc-navigator','Navigator Business Center',-2978,412,210,[516203574,914690748]),
  site('nbc-siv2','SIV 2 · Omladinskih brigada 1',-3799,-1255,210,[-2738741]),
  site('nbc-siv3','SIV 3 · Omladinskih brigada',-3699,-1325,210,[-2748745]),
  site('nbc-inhotel','IN Hotel',-2859,-189,190,[198464377]),
  site('nbc-b23','B23 Office Park',-2916,-16,230,[199236729]),
  site('nbc-gtc','GTC 19 Avenue',-2828,-930,200,[196914650,196914651]),
  site('nbc-crni','Crna poslovna zgrada · Milutina Milankovića',-3861,-148,190,[1085593296]),
  site('nbc-raif','Raiffeisen banka · Đorđa Stanojevića 16',-4514,31,200,[468408560]),
  site('nbc-immo','Immo Outlet Center',-5815,227,190,[189741606]),
  site('nbc-roda','Roda Mega · Milutina Milankovića',-4990,41,190,[199962127]),
  site('nbc-one','The One · Novi Beograd',-4849,90,200,[948404113]),
  site('nbc-simeon','Hram Svetog Simeona Mirotočivog',-2740,-692,190,[411475407,411475410]),
  site('nbc-ncr','NCR kampus',-3480,154,220,[825433794]),
  site('nbc-otp','OTP banka · Blok 19a',-2674,-504,180,[196504071]),
  site('nbc-grawe','GRAWE · Blok 19',-2624,-800,210,[498103263,498103261,1447735267,1447735266,1447735265,1447735264,169670170])
]

/** Letters, flags and entrances that street planting has to leave in view. */
const open:number[][]=[
  // x, z, half length, half depth, direction of the front in radians.
  [-2952,396,24,12,.565],[-2205.8,-134.7,16,5,.571],[-2182,-168,26,20,.56],[-3765,-1365,30,34,2.15],[-4541,66,20,12,.56],[-2700,-485,20,14,.56]
]
export function noviCenterClear(x:number,z:number){
  if(x>-1850||x<-4600||z>450||z<-1420)return false
  return open.some(([a,b,l,d,r])=>{
    const u=x-a,v=z-b,c=Math.cos(r),s=Math.sin(r)
    return Math.abs(u*c+v*s)<l&&Math.abs(v*c-u*s)<d
  })
}
