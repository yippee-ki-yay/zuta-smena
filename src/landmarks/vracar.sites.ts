import {site} from './runtime'

export const vracarSites:ReturnType<typeof site>[]=[
  site('vracar-tesla','Genčićeva kuća · Krunska 51',843.78,546.74,198,[394475773])
]

const a=.800693,c=Math.cos(a),s=Math.sin(a)
const at=(x:number,z:number)=>[843.78+x*c-z*s,546.74+x*s+z*c]
export const vracarBoxes=[
  [...at(0,.93),a,14.24,2.07,3.22],
  [...at(0,4.237),a,15.19,.475,1.75],
  ...[-1,1].map(sign=>[...at(3.793*sign,4.556),a,.219,.219,6.654])
]
export const vracarTrees:number[][]=[]
export function vracarClear(x:number,z:number){
  if(x<832||x>864||z<524||z>558)return false
  const u=(x-843.78)*c+(z-546.74)*s,v=(z-546.74)*c-(x-843.78)*s
  return u> -9.7&&u<7.92&&v> -20&&v<5.6
}
