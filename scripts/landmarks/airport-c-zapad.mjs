// The far half of pier C.
import {C_WEST,shell,gates,roof,stand} from './airport-terminal-kit.mjs'
export const site=[-13606,-1378]
export default function pier(m){
  const hall=shell(m,site,C_WEST,11.6,(w,g,i)=>gates(m,w,g,i))
  roof(m,site,hall,[[-12340,6020,10,7,2.2],[-12290,6020,16,6,2.6],[-12235,6020,9,8,2],[-12190,6020,14,6,2.4]])
  stand(m,site,-12302,6000,'e','a320','serbia',[-12283,6004])
  stand(m,site,-12259,6000,'e','a319','white',[-12240,6026])
  stand(m,site,-12216,6000,'e','a320','serbia',[-12197,6004])
  stand(m,site,-12345,6000,'e','a319','serbia',[-12328,6026])
}
