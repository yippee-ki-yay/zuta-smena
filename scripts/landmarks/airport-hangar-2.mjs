import {hangar,parked} from './airport-hangar-kit.mjs'
export const site=[-12728,-303]
export default function hangar2(m){
  hangar(m,site,258412204,24,'')
  parked(m,site,-52,-98,-.55,'atr','serbia')
  parked(m,site,-12,-98,-.55,'atr','serbia')
}
